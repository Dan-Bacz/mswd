"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/permissions";

function value(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

export async function saveBeneficiaryRequirementsAction(formData: FormData) {
  const admin = await requireAdmin();
  const beneficiaryId = value(formData, "beneficiaryId");
  const reviewNote = value(formData, "reviewNote").slice(0, 1000);
  const missingRequirements = value(formData, "missingRequirements")
    .split(/[\r\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 20);
  if (!beneficiaryId) return;

  const beneficiary = await db.beneficiary.findUnique({
    where: { id: beneficiaryId },
    select: { id: true, status: true, firstName: true, lastName: true, createdById: true },
  });
  if (!beneficiary || beneficiary.status !== "PENDING_APPROVAL") return;

  await db.$transaction(async (transaction) => {
    await transaction.beneficiary.update({
      where: { id: beneficiary.id },
      data: { reviewNote: reviewNote || null, missingRequirements },
    });
    if (beneficiary.createdById) {
      await transaction.notification.create({
        data: {
          userId: beneficiary.createdById,
          title: "Beneficiary requirements updated",
          message: `${admin.name} updated the requirements for ${beneficiary.firstName} ${beneficiary.lastName}. The registration is still pending approval.`,
          type: "BENEFICIARY_REQUIREMENTS",
          link: `/officer/beneficiaries/${beneficiary.id}`,
          dedupeKey: `beneficiary-requirements:${beneficiary.id}:${Date.now()}`,
        },
      });
    }
  });

  revalidatePath(`/admin/beneficiaries/${beneficiary.id}`);
  revalidatePath(`/admin/beneficiaries/${beneficiary.id}/intake`);
  revalidatePath(`/officer/beneficiaries/${beneficiary.id}`);
  revalidatePath("/admin/notifications");
  revalidatePath("/officer/notifications");
}

export async function reviewBeneficiaryDocumentAction(formData: FormData) {
  const admin = await requireAdmin();
  const documentId = value(formData, "documentId");
  const beneficiaryId = value(formData, "beneficiaryId");
  const status = value(formData, "status");
  const reviewNote = value(formData, "reviewNote").slice(0, 500);
  if (!documentId || !beneficiaryId || !["VERIFIED", "REJECTED"].includes(status)) return;

  const document = await db.document.findFirst({
    where: { id: documentId, beneficiaryId, beneficiary: { status: "PENDING_APPROVAL" } },
    select: { id: true, originalName: true, beneficiary: { select: { createdById: true, firstName: true, lastName: true } } },
  });
  if (!document) return;

  await db.$transaction(async (transaction) => {
    await transaction.document.update({ where: { id: document.id }, data: { reviewStatus: status as "VERIFIED" | "REJECTED", reviewNote: reviewNote || null } });
    if (document.beneficiary?.createdById) {
      await transaction.notification.create({
        data: {
          userId: document.beneficiary.createdById,
          title: status === "VERIFIED" ? "Supporting document verified" : "Supporting document needs correction",
          message: `${admin.name} marked ${document.originalName} as ${status === "VERIFIED" ? "verified" : "requiring correction"} for ${document.beneficiary.firstName} ${document.beneficiary.lastName}.`,
          type: "BENEFICIARY_DOCUMENT_REVIEW",
          link: `/officer/beneficiaries/${beneficiaryId}`,
          dedupeKey: `beneficiary-document-review:${document.id}:${Date.now()}`,
        },
      });
    }
  });

  revalidatePath(`/admin/beneficiaries/${beneficiaryId}/review`);
  revalidatePath(`/officer/beneficiaries/${beneficiaryId}`);
  revalidatePath("/admin/notifications");
  revalidatePath("/officer/notifications");
}

export async function updateBeneficiaryApprovalAction(formData: FormData) {
  const admin = await requireAdmin();
  const beneficiaryId = value(formData, "beneficiaryId");
  const decision = value(formData, "decision");
  const submittedRejectionReason = value(formData, "rejectionReason").slice(0, 1000);
  if (!beneficiaryId || !["ACTIVE", "INACTIVE"].includes(decision)) return;

  const beneficiary = await db.beneficiary.findUnique({
    where: { id: beneficiaryId },
    select: { id: true, status: true, firstName: true, lastName: true, createdById: true, reviewNote: true },
  });
  if (!beneficiary || beneficiary.status !== "PENDING_APPROVAL") return;
  const rejectionReason = submittedRejectionReason || (decision === "INACTIVE" ? beneficiary.reviewNote?.trim().slice(0, 1000) ?? "" : "");
  if (decision === "INACTIVE" && !rejectionReason) return;

  await db.$transaction(async (transaction) => {
    await transaction.beneficiary.update({
      where: { id: beneficiary.id },
      data: {
        status: decision as "ACTIVE" | "INACTIVE",
        ...(decision === "INACTIVE" ? { reviewNote: rejectionReason } : {}),
      },
    });
    if (beneficiary.createdById) {
      await transaction.notification.create({
        data: {
          userId: beneficiary.createdById,
          title: decision === "ACTIVE" ? "Beneficiary registration approved" : "Beneficiary registration needs attention",
          message: decision === "ACTIVE"
            ? `${beneficiary.firstName} ${beneficiary.lastName}'s beneficiary registration was approved by ${admin.name}.`
            : `${beneficiary.firstName} ${beneficiary.lastName}'s beneficiary registration was rejected by ${admin.name}. Reason: ${rejectionReason}`,
          type: "BENEFICIARY_APPROVAL",
          link: `/officer/beneficiaries/${beneficiary.id}`,
          dedupeKey: `beneficiary-approval:${beneficiary.id}:${decision}`,
        },
      });
    }
  });

  revalidatePath("/admin/beneficiaries");
  revalidatePath(`/admin/beneficiaries/${beneficiary.id}`);
  revalidatePath("/officer/beneficiaries");
  revalidatePath(`/officer/beneficiaries/${beneficiary.id}`);
  revalidatePath("/admin/notifications");
  revalidatePath("/officer/notifications");
  redirect(`/admin/beneficiaries?status=${decision === "ACTIVE" ? "active" : "closed"}`);
}
