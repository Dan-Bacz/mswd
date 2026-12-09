import { notFound } from "next/navigation";
import { BeneficiaryProfile } from "@/components/beneficiaries/beneficiary-profile";
import { requireAdmin } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function formData(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export default async function AdminBeneficiaryProfilePage({ params }: { params: Promise<{ beneficiaryId: string }> }) {
  await requireAdmin();
  const { beneficiaryId } = await params;
  const beneficiary = await db.beneficiary.findUnique({
    where: { id: beneficiaryId },
    include: {
      category: true,
      assignedOfficer: { select: { name: true } },
      documents: {
        where: { fileType: { in: ["PROFILE_IMAGE", "VALID_ID_FRONT", "VALID_ID_BACK"] }, storageUrl: "database" },
        select: {
          id: true,
          fileType: true,
          originalName: true,
          uploadedAt: true,
          deletedAt: true,
          recoveryRequests: {
            orderBy: { createdAt: "desc" },
            take: 5,
            select: { id: true, status: true, reason: true, createdAt: true, requestedBy: { select: { name: true } } },
          },
        },
        orderBy: [{ uploadedAt: "desc" }, { id: "desc" }],
      },
      _count: { select: { assistanceRecords: true } },
    },
  });
  if (!beneficiary || beneficiary.status === "INACTIVE" || beneficiary.status === "ARCHIVED") notFound();

  const general = formData(beneficiary.generalIntakeData);
  const solo = formData(beneficiary.soloParentData);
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

  return (
    <BeneficiaryProfile
      beneficiary={{
        ...beneficiary,
        categoryName: beneficiary.category.name,
        assignedOfficerName: beneficiary.assignedOfficer?.name ?? null,
        hasPhoto: beneficiary.documents.some((document) => document.fileType === "PROFILE_IMAGE" && !document.deletedAt),
        assistanceCount: beneficiary._count.assistanceRecords,
        dateOfBirth: beneficiary.dateOfBirth?.toISOString() ?? null,
        generalIntakeData: general ? { ...general, ...identity } : null,
        soloParentData: solo ? { ...solo, ...identity } : null,
      }}
      canEdit
      backHref="/admin/beneficiaries"
      officerDocuments={beneficiary.documents.map(({ uploadedAt, recoveryRequests, ...document }) => ({ ...document, uploadedAt: uploadedAt.toISOString(), deletedAt: document.deletedAt?.toISOString() ?? null, recoveryRequests: recoveryRequests.map((request) => ({ ...request, requestedByName: request.requestedBy.name, createdAt: request.createdAt.toISOString() })) }))}
      adminMode
      intakeHref={general || solo ? `/admin/beneficiaries/${encodeURIComponent(beneficiary.id)}/intake` : undefined}
    />
  );
}
