import { OfficerBeneficiaryRecord } from "@/app/officer/beneficiaries/[beneficiaryId]/officer-beneficiary-record";

export const dynamic = "force-dynamic";
export const metadata = { title: "Beneficiary intake form" };

export default async function BeneficiaryIntakePage({ params }: { params: Promise<{ beneficiaryId: string }> }) {
  const { beneficiaryId } = await params;

  return (
    <main className="px-3 py-5 sm:px-6">
      <OfficerBeneficiaryRecord beneficiaryId={beneficiaryId} intakeMode />
    </main>
  );
}
