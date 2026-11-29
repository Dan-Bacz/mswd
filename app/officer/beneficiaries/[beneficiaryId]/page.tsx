import { redirect } from "next/navigation";
import { OfficerBeneficiaryRecord, officerIntakeHref } from "./officer-beneficiary-record";

export const dynamic = "force-dynamic";

export default async function OfficerBeneficiaryProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ beneficiaryId: string }>;
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const [{ beneficiaryId }, { view }] = await Promise.all([params, searchParams]);
  if (view === "intake") redirect(officerIntakeHref(beneficiaryId));
  return <OfficerBeneficiaryRecord beneficiaryId={beneficiaryId} />;
}
