import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";
import { StartAssistanceCase } from "@/components/assistance/assistance-case-workflow";
import { officerCategoryColor } from "@/lib/officer-category-colors";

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
        <h1 className="rounded-[26px] bg-linear-to-br from-[#091F3B] to-[#16675D] px-6 py-7 text-3xl font-bold text-white shadow-lg">Select an assistance category</h1>
        {categories.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {categories.map((category, index) => (
              <li key={category.id}>
                <Link
                  href={`/officer/assistance/new?categoryId=${encodeURIComponent(category.id)}`}
                  className={`flex min-h-16 items-center rounded-xl bg-linear-to-br px-4 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599] ${officerCategoryColor(index).header}`}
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
    select: { id: true, firstName: true, middleName: true, lastName: true, suffix: true, beneficiaryNumber: true, category: { select: { name: true } } },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
  if (beneficiaryId !== undefined && beneficiaries.length === 0) notFound();

  const backHref = beneficiaryId
    ? `/officer/beneficiaries?categoryId=${encodeURIComponent(categoryId)}${status === "closed" ? "&status=closed" : ""}`
    : `/officer/assistance?categoryId=${encodeURIComponent(categoryId)}`;

  return (
    <>
      {!beneficiaryId && (
        <div className="mx-auto mb-4 max-w-5xl text-sm">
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
        <StartAssistanceCase
          key={beneficiaryId ?? categoryId}
          categoryId={categoryId}
          categoryName={beneficiaries[0].category.name}
          caseId={randomUUID()}
          beneficiaries={beneficiaries.map((entry) => ({
            id: entry.id,
            name: [entry.firstName, entry.middleName, entry.lastName, entry.suffix].filter(Boolean).join(" "),
            number: entry.beneficiaryNumber,
          }))}
          initialBeneficiaryId={beneficiaryId}
          backHref={`/officer/assistance?categoryId=${encodeURIComponent(categoryId)}`}
          today={new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Manila" }).format(new Date())}
        />
      )}
    </>
  );
}
