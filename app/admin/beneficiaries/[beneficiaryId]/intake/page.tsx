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

export default async function AdminBeneficiaryIntakePage({ params }: { params: Promise<{ beneficiaryId: string }> }) {
  await requireAdmin();
  const { beneficiaryId } = await params;
  const beneficiary = await db.beneficiary.findUnique({
    where: { id: beneficiaryId },
    include: { category: { select: { id: true, name: true } } },
  });
  if (!beneficiary) notFound();

  const general = formData(beneficiary.generalIntakeData);
  const solo = formData(beneficiary.soloParentData);
  if (!general && !solo) notFound();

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
        assignedOfficerName: null,
        hasPhoto: false,
        assistanceCount: 0,
        dateOfBirth: beneficiary.dateOfBirth?.toISOString() ?? null,
        generalIntakeData: general ? { ...general, ...identity } : null,
        soloParentData: solo ? { ...solo, ...identity } : null,
      }}
      canEdit={false}
      backHref={`/admin/beneficiaries/${encodeURIComponent(beneficiary.id)}`}
      intakeMode
    />
  );
}
