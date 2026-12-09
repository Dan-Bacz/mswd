"use server";

import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin, requireRole, type CurrentUser } from "@/lib/auth/permissions";
import { ASSISTANCE_TYPE_VALUES } from "@/lib/assistance";
import { assistanceDocuments, MAX_ASSISTANCE_DOCUMENT_BYTES, validIdRequirement } from "@/lib/assistance-workflow";
import { db } from "@/lib/db";

export type CaseActionState = { message: string; ok?: boolean };

const requestSchema = z.object({
  caseId: z.uuid(),
  beneficiaryId: z.string().min(1),
  type: z.enum(ASSISTANCE_TYPE_VALUES),
  otherType: z.string().trim().max(160),
  visitDate: z.iso.date(),
  purpose: z.string().trim().min(1).max(300),
  requestedDescription: z.string().trim().min(1).max(3000),
});

function text(data: FormData, field: string) {
  const value = data.get(field);
  return typeof value === "string" ? value : "";
}

function todayAtOffice() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Manila" }).format(new Date());
}

function caseHref(id: string, adminMode = false) {
  return `${adminMode ? "/admin" : "/officer"}/assistance/${encodeURIComponent(id)}`;
}

function caseScope(user: CurrentUser, id: string, adminMode = false) {
  return adminMode ? { id } : { id, beneficiary: { categoryId: { in: user.categoryIds } } };
}

function refreshCase(id: string, adminMode = false) {
  revalidatePath(caseHref(id, adminMode));
  revalidatePath("/officer/assistance");
  revalidatePath("/admin/assistance");
  revalidatePath("/officer/dashboard");
  revalidatePath("/admin/dashboard");
  revalidatePath("/officer/reports");
  revalidatePath("/admin/reports");
}

async function startAssistanceCaseInternal(
  categoryId: string,
  _state: CaseActionState,
  data: FormData,
  adminMode = false,
): Promise<CaseActionState> {
  const user = adminMode ? await requireAdmin() : await requireRole("OFFICER");
  if (!adminMode && !user.categoryIds.includes(categoryId)) return { message: "Choose one of your assigned categories." };

  const request = requestSchema.safeParse(Object.fromEntries(
    ["caseId", "beneficiaryId", "type", "otherType", "visitDate", "purpose", "requestedDescription"]
      .map((field) => [field, text(data, field)]),
  ));
  if (!request.success) return { message: "Review the beneficiary, assistance type, visit date, purpose, and description." };
  const { caseId, beneficiaryId, type, otherType, visitDate, purpose, requestedDescription } = request.data;
  if (visitDate > todayAtOffice()) return { message: "The visit date cannot be in the future." };
  if (type === "OTHER" && !otherType) return { message: "Enter the name of the other assistance type." };

  const beneficiary = await db.beneficiary.findFirst({
    where: { id: beneficiaryId, categoryId, ...(adminMode ? {} : { status: "ACTIVE" }) },
    select: { id: true },
  });
  if (!beneficiary) return { message: adminMode ? "Choose a beneficiary in the selected category." : "Assistance can only be recorded for an approved beneficiary." };

  try {
    await db.$transaction(async (transaction) => {
      await transaction.beneficiaryAssistance.create({
        data: {
          id: caseId,
          referenceNumber: `MSWD-${visitDate.replaceAll("-", "")}-${randomUUID().replaceAll("-", "").slice(0, 14).toUpperCase()}`,
          beneficiaryId,
          type,
          otherType: type === "OTHER" ? otherType : null,
          visitDate: new Date(`${visitDate}T00:00:00Z`),
          purpose,
          requestedDescription,
          outcome: "FOLLOW_UP",
          workflowStep: 1,
          providedById: user.id,
        },
      });
      await transaction.auditLog.create({
        data: { userId: user.id, action: "CREATE", module: "ASSISTANCE", recordId: caseId, description: "Completed the assistance form and opened a pending case." },
      });
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    const existing = await db.beneficiaryAssistance.findFirst({
      where: { ...caseScope(user, caseId, adminMode), beneficiaryId, providedById: user.id, workflowStep: { not: null } },
      select: { id: true },
    });
    if (!existing) return { message: "The case could not be created. Reload the page and try again." };
  }
  refreshCase(caseId, adminMode);
  redirect(caseHref(caseId, adminMode));
}

export async function startAssistanceCase(categoryId: string, state: CaseActionState, data: FormData) {
  return startAssistanceCaseInternal(categoryId, state, data);
}

export async function startAdminAssistanceCase(categoryId: string, state: CaseActionState, data: FormData) {
  return startAssistanceCaseInternal(categoryId, state, data, true);
}

function documentMime(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)) return "image/png";
  const header = Buffer.from(bytes.subarray(0, 12)).toString("ascii");
  if (header.startsWith("RIFF") && header.slice(8) === "WEBP") return "image/webp";
  if (header.startsWith("%PDF-")) return "application/pdf";
  return null;
}

async function uploadAssistanceDocumentInternal(
  id: string,
  documentKey: string,
  _state: CaseActionState,
  data: FormData,
  adminMode = false,
): Promise<CaseActionState> {
  const user = adminMode ? await requireAdmin() : await requireRole("OFFICER");
  const record = await db.beneficiaryAssistance.findFirst({
    where: caseScope(user, id, adminMode),
    select: { workflowStep: true, type: true },
  });
  if (!record || (record.workflowStep !== 1 && record.workflowStep !== 2)) return { message: "This document step is unavailable." };
  const step = record.workflowStep;
  const options = step === 1 ? assistanceDocuments(record.type) : [validIdRequirement];
  const requirement = options.find((option) => option.key === documentKey);
  if (!requirement) return { message: "Choose a document from the current checklist." };

  const file = data.get("document");
  if (!(file instanceof File) || !file.size || file.size > MAX_ASSISTANCE_DOCUMENT_BYTES) {
    return { message: "Choose a PDF or image up to 3 MB." };
  }
  const content = new Uint8Array(await file.arrayBuffer());
  const mimeType = documentMime(content);
  if (!mimeType) return { message: "Upload a valid PDF, JPEG, PNG, or WebP file." };
  const originalName = file.name.replace(/[\\/\u0000-\u001f]/g, "_").slice(0, 200) || requirement.label;

  const saved = await db.$transaction(async (transaction) => {
    // Lock the current workflow step before writing an attachment.
    const lock = await transaction.beneficiaryAssistance.updateMany({
      where: { ...caseScope(user, id, adminMode), workflowStep: step },
      data: { updatedAt: new Date() },
    });
    if (!lock.count) return false;
    await transaction.assistanceCaseDocument.upsert({
      where: { assistanceId_documentKey: { assistanceId: id, documentKey } },
      update: { originalName, mimeType, content, uploadedAt: new Date() },
      create: { assistanceId: id, documentKey, originalName, mimeType, content },
    });
    return true;
  });
  if (!saved) return { message: "The case moved to another step. Refresh to see its current status." };
  refreshCase(id, adminMode);
  return { ok: true, message: `${requirement.label} saved.` };
}

export async function uploadAssistanceDocument(id: string, documentKey: string, state: CaseActionState, data: FormData) {
  return uploadAssistanceDocumentInternal(id, documentKey, state, data);
}

export async function uploadAdminAssistanceDocument(id: string, documentKey: string, state: CaseActionState, data: FormData) {
  return uploadAssistanceDocumentInternal(id, documentKey, state, data, true);
}

async function completeAssistanceStepInternal(
  id: string,
  step: 1 | 2,
  _state: CaseActionState,
  data: FormData,
  adminMode = false,
): Promise<CaseActionState> {
  const user = adminMode ? await requireAdmin() : await requireRole("OFFICER");
  if (step !== 1 && step !== 2) return { message: "Choose the current document step." };
  const saveForLater = step === 1 && text(data, "intent") === "save";
  if (!saveForLater && text(data, "reviewed") !== "yes") return { message: "Confirm that you reviewed the submitted documents." };

  const result = await db.$transaction(async (transaction) => {
    const scope = { ...caseScope(user, id, adminMode), workflowStep: step };
    const lock = await transaction.beneficiaryAssistance.updateMany({ where: scope, data: { updatedAt: new Date() } });
    if (!lock.count) return { message: "This step is no longer available." };

    const record = await transaction.beneficiaryAssistance.findUniqueOrThrow({
      where: { id },
      select: { type: true, beneficiary: { select: { categoryId: true } }, caseDocuments: { select: { documentKey: true } } },
    });
    const requirements = step === 1 ? assistanceDocuments(record.type) : [validIdRequirement];
    const requested = new Set(data.getAll("requiredDocument"));
    const requiredDocumentKeys = requirements.filter((item) => !item.required && requested.has(item.key)).map((item) => item.key);
    if (step === 1) {
      await transaction.beneficiaryAssistance.update({ where: { id }, data: { requiredDocumentKeys } });
      if (saveForLater) {
        return { ok: true, message: "Checklist saved.", categoryId: record.beneficiary.categoryId };
      }
    }
    const uploaded = new Set(record.caseDocuments.map((document) => document.documentKey));
    const missing = requirements.filter((item) => (item.required || requiredDocumentKeys.includes(item.key)) && !uploaded.has(item.key));
    if (missing.length) return { message: `Upload these required documents before continuing: ${missing.map((item) => item.label).join(", ")}.` };

    await transaction.beneficiaryAssistance.update({ where: { id }, data: { workflowStep: step + 1 } });
    await transaction.auditLog.create({
      data: { userId: user.id, action: "UPDATE", module: "ASSISTANCE", recordId: id, description: step === 1 ? "Completed supporting document review." : "Completed valid ID review." },
    });
    return { ok: true, message: "Step completed." };
  });
  refreshCase(id, adminMode);
  if (saveForLater && result.categoryId) {
    redirect(`${adminMode ? "/admin" : "/officer"}/assistance?categoryId=${encodeURIComponent(result.categoryId)}&view=pending`);
  }
  return result;
}

export async function completeAssistanceStep(id: string, step: 1 | 2, state: CaseActionState, data: FormData) {
  return completeAssistanceStepInternal(id, step, state, data);
}

export async function completeAdminAssistanceStep(id: string, step: 1 | 2, state: CaseActionState, data: FormData) {
  return completeAssistanceStepInternal(id, step, state, data, true);
}

const releaseSchema = z.object({
  method: z.enum(["cash", "service"]),
  providedAt: z.iso.date(),
  description: z.string().trim().min(1).max(3000),
  amount: z.string().trim(),
  transactionDetails: z.string().trim().max(300),
});

async function releaseAssistanceCaseInternal(
  id: string,
  _state: CaseActionState,
  data: FormData,
  adminMode = false,
): Promise<CaseActionState> {
  const user = adminMode ? await requireAdmin() : await requireRole("OFFICER");
  const release = releaseSchema.safeParse(Object.fromEntries(
    ["method", "providedAt", "description", "amount", "transactionDetails"].map((field) => [field, text(data, field)]),
  ));
  if (!release.success || text(data, "released") !== "yes") return { message: "Enter the release details and confirm that assistance was delivered." };
  const { method, amount, description, providedAt, transactionDetails } = release.data;
  if (method === "cash" && (!/^\d{1,10}(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0)) {
    return { message: "Enter a positive peso amount with up to two decimal places." };
  }
  const date = new Date(`${providedAt}T00:00:00Z`);
  const officeToday = todayAtOffice();
  const saved = await db.$transaction(async (transaction) => {
    const scope = { ...caseScope(user, id, adminMode), workflowStep: 3, outcome: "FOLLOW_UP" as const };
    const record = await transaction.beneficiaryAssistance.findFirst({ where: scope, select: { visitDate: true, type: true } });
    if (!record) return { message: "Complete the form, document review, and valid ID before recording release." };
    if (date < record.visitDate || providedAt > officeToday) return { message: "Choose a release date between the visit date and today." };
    if (record.type === "FINANCIAL_ASSISTANCE" && method !== "cash") return { message: "Enter the amount released for this financial assistance case." };
    const updated = await transaction.beneficiaryAssistance.updateMany({
      where: scope,
      data: {
        workflowStep: 4,
        outcome: "PROVIDED",
        providedAt: date,
        providedDescription: description,
        financialAmount: method === "cash" ? new Prisma.Decimal(amount) : null,
        financialType: method === "cash" ? "Cash" : "Goods or service",
        transactionDetails: transactionDetails || null,
        providedById: user.id,
      },
    });
    if (!updated.count) return { message: "This case was already completed. Refresh to see the receipt." };
    await transaction.auditLog.create({
      data: { userId: user.id, action: "UPDATE", module: "ASSISTANCE", recordId: id, description: "Recorded delivery of assistance and completed the case." },
    });
    return { ok: true, message: "Assistance released and case completed." };
  });
  refreshCase(id, adminMode);
  return saved;
}

export async function releaseAssistanceCase(id: string, state: CaseActionState, data: FormData) {
  return releaseAssistanceCaseInternal(id, state, data);
}

export async function releaseAdminAssistanceCase(id: string, state: CaseActionState, data: FormData) {
  return releaseAssistanceCaseInternal(id, state, data, true);
}
