import { notFound } from "next/navigation";
import { OfficerPendingBeneficiaryReview } from "@/components/officer/pending-beneficiary-review";
import { requireRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function formData(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

export default async function OfficerPendingBeneficiaryReviewPage({ params }: { params: Promise<{ beneficiaryId: string }> }) {
  const user = await requireRole("OFFICER");
  const { beneficiaryId } = await params;
  const beneficiary = await db.beneficiary.findFirst({
    where: { id: beneficiaryId, categoryId: { in: user.categoryIds }, status: "PENDING_APPROVAL" },
    include: { category: { select: { id: true, name: true } }, documents: { where: { storageUrl: "database", deletedAt: null }, select: { id: true, originalName: true, fileType: true, reviewStatus: true, reviewNote: true }, orderBy: { uploadedAt: "asc" } } },
  });
  if (!beneficiary) notFound();
  const general = formData(beneficiary.generalIntakeData);
  const identity = { firstName: beneficiary.firstName, middleName: beneficiary.middleName ?? "", lastName: beneficiary.lastName, sex: beneficiary.sex, dateOfBirth: beneficiary.dateOfBirth?.toISOString().slice(0, 10) ?? "", address: beneficiary.address, age: beneficiary.age ?? "", barangay: beneficiary.barangay ?? "", civilStatus: beneficiary.civilStatus ?? "", contactNumber: beneficiary.contactNumber ?? "", remarks: beneficiary.remarks ?? "" };
  return <OfficerPendingBeneficiaryReview beneficiary={{ id: beneficiary.id, beneficiaryNumber: beneficiary.beneficiaryNumber, firstName: beneficiary.firstName, middleName: beneficiary.middleName ?? "", lastName: beneficiary.lastName, categoryId: beneficiary.category.id, categoryName: beneficiary.category.name, generalIntakeData: general ? { ...general, ...identity } : null, documents: beneficiary.documents }} backHref={`/officer/beneficiaries?categoryId=${encodeURIComponent(beneficiary.category.id)}&status=pending`} />;
}
