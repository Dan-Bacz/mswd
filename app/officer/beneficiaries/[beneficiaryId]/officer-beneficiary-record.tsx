import { notFound } from "next/navigation";
import { BeneficiaryProfile } from "@/components/beneficiaries/beneficiary-profile";
import { requireRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

export function officerIntakeHref(beneficiaryId: string) {
  return `/beneficiary-intake/${encodeURIComponent(beneficiaryId)}`;
}

function formData(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export async function OfficerBeneficiaryRecord({ beneficiaryId, intakeMode = false }: {
  beneficiaryId: string;
  intakeMode?: boolean;
}) {
  const user = await requireRole("OFFICER");
  const beneficiary = await db.beneficiary.findFirst({
    where: { id: beneficiaryId, categoryId: { in: user.categoryIds } },
    include: {
      category: { select: { name: true } },
      assignedOfficer: { select: { name: true } },
      _count: { select: { assistanceRecords: true } },
    },
  });
  if (!beneficiary) notFound();

  const canEdit = beneficiary.assignedOfficerId === user.id;
  const documents = canEdit && !intakeMode ? await db.document.findMany({
    where: {
      beneficiaryId,
      fileType: { in: ["PROFILE_IMAGE", "VALID_ID_FRONT", "VALID_ID_BACK"] },
      storageUrl: "database",
    },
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
  }) : [];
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
  const profileHref = `/officer/beneficiaries/${encodeURIComponent(beneficiary.id)}`;
  if (intakeMode && !general && !solo) notFound();

  return (
    <BeneficiaryProfile
      key={intakeMode ? "intake" : "profile"}
      beneficiary={{
        ...beneficiary,
        categoryName: beneficiary.category.name,
        assignedOfficerName: beneficiary.assignedOfficer?.name ?? null,
        hasPhoto: documents.some((document) => document.fileType === "PROFILE_IMAGE" && !document.deletedAt),
        assistanceCount: beneficiary._count.assistanceRecords,
        dateOfBirth: beneficiary.dateOfBirth?.toISOString() ?? null,
        generalIntakeData: general ? { ...general, ...identity } : null,
        soloParentData: solo ? { ...solo, ...identity } : null,
      }}
      canEdit={intakeMode || canEdit}
      backHref={intakeMode ? profileHref : `/officer/beneficiaries?categoryId=${encodeURIComponent(beneficiary.categoryId)}`}
      officerDocuments={documents.map(({ uploadedAt, recoveryRequests, ...document }) => ({ ...document, uploadedAt: uploadedAt.toISOString(), deletedAt: document.deletedAt?.toISOString() ?? null, recoveryRequests: recoveryRequests.map((request) => ({ ...request, requestedByName: request.requestedBy.name, createdAt: request.createdAt.toISOString() })) }))}
      intakeHref={officerIntakeHref(beneficiary.id)}
      intakeMode={intakeMode}
    />
  );
}
