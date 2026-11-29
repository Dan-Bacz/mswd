import Link from "next/link";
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
  if (beneficiaryId !== undefined && typeof beneficiaryId !== "string") notFound();

  if (categoryId === undefined) {
    const categories = await db.category.findMany({
      where: { id: { in: user.categoryIds } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    });

    return (
      <section className="mx-auto max-w-3xl space-y-5">
        <Link href="/officer/assistance" className="text-sm font-semibold text-[#0B4599] hover:underline">
          Back to assistance records
        </Link>
        <h1 className="text-3xl font-bold text-[#0B1A3E]">Select an assistance category</h1>
        {categories.length > 0 ? (
          <ul className="divide-y divide-[#E8EDF4] rounded-xl border border-[#DCE3EE] bg-white shadow-sm">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={`/officer/assistance/new?categoryId=${encodeURIComponent(category.id)}`}
                  className="block rounded-lg px-4 py-3 text-sm font-semibold text-[#0B4599] hover:bg-sky-50 hover:underline focus-visible:outline-2 focus-visible:outline-[#0B4599]"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[#405B80]">No categories assigned.</p>
        )}
      </section>
    );
  }

  if (typeof categoryId !== "string" || !user.categoryIds.includes(categoryId)) notFound();

  const beneficiaries = await db.beneficiary.findMany({
    where: { id: beneficiaryId, categoryId },
    include: { category: { select: { name: true } } },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
  if (beneficiaryId !== undefined && beneficiaries.length === 0) notFound();

  const backHref = beneficiaryId
    ? `/officer/beneficiaries?categoryId=${encodeURIComponent(categoryId)}${status === "closed" ? "&status=closed" : ""}`
    : `/officer/assistance?categoryId=${encodeURIComponent(categoryId)}`;

  return (
    <>
      {!beneficiaryId && (
        <div className="mx-auto mb-4 max-w-6xl text-sm">
          <Link href="/officer/assistance/new" className="font-semibold text-[#0B4599] hover:underline">
            Change category
          </Link>
          {beneficiaries.length === 0 && (
            <div className="mt-3 space-y-2">
              <p className="text-[#405B80]">This category has no beneficiaries.</p>
              <Link href={backHref} className="font-semibold text-[#0B4599] hover:underline">Back to assistance records</Link>
            </div>
          )}
        </div>
      )}
      {beneficiaries.length > 0 && (
        <AssistanceRecordForm
          key={beneficiaryId ?? categoryId}
          beneficiaries={beneficiaries}
          initialBeneficiaryId={beneficiaryId}
          backHref={backHref}
          backLabel={beneficiaryId ? "Back to category beneficiaries" : undefined}
        />
      )}
    </>
  );
}
