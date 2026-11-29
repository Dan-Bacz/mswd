import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";
import { AssistanceRecordForm } from "@/components/assistance/assistance-record-form";

export const dynamic = "force-dynamic";

export default async function NewOfficerAssistancePage({
  searchParams,
}: {
  searchParams: Promise<{ categoryId?: string | string[]; beneficiaryId?: string | string[]; status?: string | string[] }>;
}) {
  const user = await requireRole("OFFICER");
  const { categoryId, beneficiaryId, status } = await searchParams;
  if (categoryId !== undefined && (typeof categoryId !== "string" || !user.categoryIds.includes(categoryId))) notFound();
  if (beneficiaryId !== undefined && typeof beneficiaryId !== "string") notFound();

  const beneficiaries = await db.beneficiary.findMany({
    where: { id: beneficiaryId, categoryId: categoryId ?? { in: user.categoryIds } },
    include: { category: { select: { name: true } } },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
  if (beneficiaryId !== undefined && beneficiaries.length === 0) notFound();

  const backHref = categoryId
    ? `/officer/beneficiaries?categoryId=${encodeURIComponent(categoryId)}${status === "closed" ? "&status=closed" : ""}`
    : "/officer/assistance";

  return (
    <AssistanceRecordForm
      key={beneficiaryId}
      beneficiaries={beneficiaries}
      initialBeneficiaryId={beneficiaryId}
      backHref={backHref}
      backLabel={categoryId ? "Back to category beneficiaries" : undefined}
    />
  );
}
