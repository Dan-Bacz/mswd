import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, FolderOpen, FolderTree, Users } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";
import { CaseHeader, StartAssistanceCase } from "@/components/assistance/assistance-case-workflow";
import { officerCategoryColor } from "@/lib/officer-category-colors";

export const dynamic = "force-dynamic";

export default async function NewOfficerAssistancePage({
  searchParams,
}: {
  searchParams: Promise<{ categoryId?: string | string[]; beneficiaryId?: string | string[]; status?: string | string[] }>;
}) {
  const user = await requireRole("OFFICER");
  const { categoryId, beneficiaryId } = await searchParams;
  if (beneficiaryId !== undefined && typeof beneficiaryId !== "string") notFound();

  if (categoryId === undefined) {
    const categories = await db.category.findMany({
      where: { id: { in: user.categoryIds } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    });

    return (
      <section className="mx-auto max-w-5xl space-y-5 pb-10">
        <CaseHeader title="New assistance case" description="Choose the beneficiary’s assigned category to begin." backHref="/officer/assistance" />
        <section className="overflow-hidden rounded-2xl border border-[#D7E6EF] bg-white shadow-sm">
          <h2 className="flex items-center gap-2 border-b border-[#D7E6EF] bg-[#EFF6FE] px-5 py-4 font-bold text-[#102A4C]"><FolderTree className="size-5 text-[#0B4599]" aria-hidden="true" />Assigned categories</h2>
          {categories.length > 0 ? (
            <ul className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
              {categories.map((category, index) => (
                <li key={category.id}>
                  <Link
                    href={`/officer/assistance/new?categoryId=${encodeURIComponent(category.id)}`}
                    className="group flex h-full min-h-20 items-center gap-3 rounded-xl border border-[#D7E6EF] bg-[#F8FBFE] p-3 text-sm font-bold text-[#102A4C] hover:border-[#86B4DB] hover:bg-[#EFF6FE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599]"
                  >
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br text-white shadow-sm ${officerCategoryColor(index).header}`}><FolderOpen className="size-5" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1 wrap-anywhere">{category.name}</span>
                    <ArrowUpRight className="size-4 shrink-0 text-[#1763AB] motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-6 text-sm text-[#405B80]">No categories assigned.</p>
          )}
        </section>
      </section>
    );
  }

  if (typeof categoryId !== "string" || !user.categoryIds.includes(categoryId)) notFound();

  const beneficiaries = await db.beneficiary.findMany({
    where: { id: beneficiaryId, categoryId, status: "ACTIVE" },
    select: { id: true, firstName: true, middleName: true, lastName: true, suffix: true, beneficiaryNumber: true, category: { select: { name: true } } },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
  if (beneficiaryId !== undefined && beneficiaries.length === 0) notFound();

  const backHref = `/officer/assistance?categoryId=${encodeURIComponent(categoryId)}`;

  if (!beneficiaries.length) {
    return (
      <section className="mx-auto max-w-5xl space-y-5">
        <CaseHeader title="New assistance case" description="This category has no registered beneficiaries." backHref={backHref} changeCategory />
        <div className="rounded-2xl border border-[#D7E6EF] bg-white p-6 text-center shadow-sm">
          <Users className="mx-auto mb-3 size-6 text-[#1763AB]" aria-hidden="true" />
          <Link href="/officer/assistance/new" className="text-sm font-bold text-[#0B4599] underline underline-offset-4">Choose another category</Link>
        </div>
      </section>
    );
  }

  return (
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
      backHref={backHref}
      today={new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Manila" }).format(new Date())}
    />
  );
}
