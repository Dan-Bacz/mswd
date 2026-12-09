import { notFound } from "next/navigation";
import { PendingBeneficiaryReview } from "@/components/admin/pending-beneficiary-review";
import { requireAdmin } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function formData(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

export default async function PendingBeneficiaryReviewPage({ params }: { params: Promise<{ beneficiaryId: string }> }) {
  await requireAdmin();
  const { beneficiaryId } = await params;
  const beneficiary = await db.beneficiary.findUnique({
    where: { id: beneficiaryId },
    include: {
      category: { select: { id: true, name: true } },
      documents: {
        where: { storageUrl: "database", deletedAt: null },
        select: { id: true, fileType: true, originalName: true, reviewStatus: true, reviewNote: true, deletedAt: true },
        orderBy: { uploadedAt: "asc" },
      },
    },
  });
  if (!beneficiary || beneficiary.status !== "PENDING_APPROVAL") notFound();

  const identity = {
    firstName: beneficiary.firstName,
    middleName: beneficiary.middleName ?? "",
    lastName: beneficiary.lastName,
    sex: beneficiary.sex,
    dateOfBirth: beneficiary.dateOfBirth?.toISOString().slice(0, 10) ?? "",
    address: beneficiary.address,
    age: beneficiary.age ?? "",
    barangay: beneficiary.barangay ?? "",
    civilStatus: beneficiary.civilStatus ?? "",
    contactNumber: beneficiary.contactNumber ?? "",
    remarks: beneficiary.remarks ?? "",
  };

  return <PendingBeneficiaryReview beneficiary={{ id: beneficiary.id, beneficiaryNumber: beneficiary.beneficiaryNumber, firstName: beneficiary.firstName, middleName: beneficiary.middleName ?? "", lastName: beneficiary.lastName, categoryId: beneficiary.category.id, categoryName: beneficiary.category.name, status: beneficiary.status, generalIntakeData: formData(beneficiary.generalIntakeData) ? { ...formData(beneficiary.generalIntakeData), ...identity } : null, soloParentData: formData(beneficiary.soloParentData) ? { ...formData(beneficiary.soloParentData), ...identity } : null, reviewNote: beneficiary.reviewNote, missingRequirements: beneficiary.missingRequirements, documents: beneficiary.documents.map((document) => ({ ...document, deletedAt: document.deletedAt?.toISOString() ?? null })) }} backHref="/admin/beneficiaries?status=pending" />;
}
