import { notFound } from "next/navigation";
import { BeneficiaryProfile } from "@/components/beneficiaries/beneficiary-profile";
import { requireRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function formData(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export default async function OfficerBeneficiaryProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ beneficiaryId: string }>;
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const user = await requireRole("OFFICER");
  const [{ beneficiaryId }, { view }] = await Promise.all([params, searchParams]);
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
  const documents = canEdit && view !== "intake" ? await db.document.findMany({
    where: {
      beneficiaryId,
      fileType: { in: ["PROFILE_IMAGE", "VALID_ID_FRONT", "VALID_ID_BACK"] },
      storageUrl: "database",
    },
    select: { id: true, fileType: true, originalName: true, uploadedAt: true },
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
  const intakeMode = view === "intake";
  if (intakeMode && !general && !solo) notFound();

  return (
    <BeneficiaryProfile
      key={intakeMode ? "intake" : "profile"}
      beneficiary={{
        ...beneficiary,
        categoryName: beneficiary.category.name,
        assignedOfficerName: beneficiary.assignedOfficer?.name ?? null,
        hasPhoto: documents.some((document) => document.fileType === "PROFILE_IMAGE"),
        assistanceCount: beneficiary._count.assistanceRecords,
        dateOfBirth: beneficiary.dateOfBirth?.toISOString() ?? null,
        generalIntakeData: general ? { ...general, ...identity } : null,
        soloParentData: solo ? { ...solo, ...identity } : null,
      }}
      canEdit={canEdit}
      backHref={intakeMode ? profileHref : `/officer/beneficiaries?categoryId=${encodeURIComponent(beneficiary.categoryId)}`}
      officerDocuments={documents.map(({ uploadedAt, ...document }) => ({ ...document, uploadedAt: uploadedAt.toISOString() }))}
      intakeHref={`${profileHref}?view=intake`}
      intakeMode={intakeMode}
    />
  );
}
