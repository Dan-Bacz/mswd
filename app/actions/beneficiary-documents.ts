"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireAuth } from "@/lib/auth/permissions";

function textValue(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

async function documentForUser(documentId: string, user: Awaited<ReturnType<typeof requireAuth>>) {
  return db.document.findFirst({
    where: {
      id: documentId,
      beneficiary: user.role === "ADMIN"
        ? { isNot: null }
        : { assignedOfficerId: user.id, categoryId: { in: user.categoryIds } },
    },
    select: {
      id: true,
      beneficiaryId: true,
      deletedAt: true,
      originalName: true,
      beneficiary: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });
}

export async function archiveBeneficiaryDocumentAction(formData: FormData) {
  const user = await requireAuth();
  const documentId = textValue(formData, "documentId");
  const beneficiaryId = textValue(formData, "beneficiaryId");
  if (!documentId || !beneficiaryId) return;

  const document = await documentForUser(documentId, user);
  if (!document || document.beneficiaryId !== beneficiaryId || document.deletedAt) return;

  await db.document.update({
    where: { id: document.id },
    data: { deletedAt: new Date() },
  });

  revalidatePath(`/admin/beneficiaries/${encodeURIComponent(beneficiaryId)}`);
  revalidatePath(`/officer/beneficiaries/${encodeURIComponent(beneficiaryId)}`);
}

export async function requestBeneficiaryDocumentRecoveryAction(formData: FormData) {
  const user = await requireAuth();
  if (user.role !== "OFFICER") return;

  const documentId = textValue(formData, "documentId");
  const beneficiaryId = textValue(formData, "beneficiaryId");
  const reason = textValue(formData, "reason").slice(0, 500);
  if (!documentId || !beneficiaryId) return;

  const document = await documentForUser(documentId, user);
  if (!document || document.beneficiaryId !== beneficiaryId || !document.deletedAt) return;

  const existing = await db.documentRecoveryRequest.findFirst({
    where: { documentId: document.id, status: "PENDING" },
    select: { id: true },
  });
  if (existing) return;

  await db.$transaction(async (transaction) => {
    const request = await transaction.documentRecoveryRequest.create({
      data: {
        documentId: document.id,
        requestedById: user.id,
        reason: reason || null,
      },
    });
    const admins = await transaction.user.findMany({
      where: { role: { name: "ADMIN" }, status: "ACTIVE" },
      select: { id: true },
    });
    await transaction.notification.createMany({
      data: admins.map((admin) => ({
        userId: admin.id,
        title: "Supporting document recovery requested",
        message: `${user.name} requested recovery of ${document.originalName} for ${document.beneficiary?.firstName ?? ""} ${document.beneficiary?.lastName ?? ""}.`,
        type: "DOCUMENT_RECOVERY",
        link: `/admin/beneficiaries/${encodeURIComponent(beneficiaryId)}?documentRecovery=${encodeURIComponent(request.id)}`,
        dedupeKey: `document-recovery:${request.id}:${admin.id}`,
      })),
      skipDuplicates: true,
    });
  });

  revalidatePath(`/admin/beneficiaries/${encodeURIComponent(beneficiaryId)}`);
  revalidatePath(`/officer/beneficiaries/${encodeURIComponent(beneficiaryId)}`);
  revalidatePath("/admin/notifications");
}

export async function restoreBeneficiaryDocumentAction(formData: FormData) {
  const user = await requireAdmin();
  const documentId = textValue(formData, "documentId");
  const beneficiaryId = textValue(formData, "beneficiaryId");
  const requestId = textValue(formData, "requestId");
  if (!documentId || !beneficiaryId) return;

  const document = await db.document.findFirst({
    where: { id: documentId, beneficiaryId },
    select: { id: true },
  });
  if (!document) return;

  await db.$transaction(async (transaction) => {
    await transaction.document.update({
      where: { id: document.id },
      data: { deletedAt: null },
    });
    if (requestId) {
      await transaction.documentRecoveryRequest.updateMany({
        where: { id: requestId, documentId: document.id, status: "PENDING" },
        data: { status: "APPROVED", reviewedById: user.id, reviewedAt: new Date() },
      });
      await transaction.notification.updateMany({
        where: {
          type: "DOCUMENT_RECOVERY",
          dedupeKey: { startsWith: `document-recovery:${requestId}:` },
        },
        data: { isRead: true },
      });
    }
  });

  revalidatePath(`/admin/beneficiaries/${encodeURIComponent(beneficiaryId)}`);
  revalidatePath(`/officer/beneficiaries/${encodeURIComponent(beneficiaryId)}`);
  revalidatePath("/admin/notifications");
}
