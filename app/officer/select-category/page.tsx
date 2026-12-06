import Link from "next/link";
import { ArrowUpRight, Check, ChevronDown, FolderTree, HandHeart, SlidersHorizontal, Users } from "lucide-react";
import { categoryAnalyticsSelect, categorySortOptions, getCategoryAnalytics, sortCategoryAnalytics } from "@/lib/category-analytics";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";
import { officerCategoryColor } from "@/lib/officer-category-colors";

export const dynamic = "force-dynamic";

export default async function OfficerSelectCategoryPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string | string[]; categoryId?: string | string[] }>;
}) {
  const user = await requireRole("OFFICER");
  const params = await searchParams;
  const currentSort = categorySortOptions.find((option) => option.id === params.sort) ?? categorySortOptions[0];
  const categories = await db.category.findMany({
    where: { id: { in: user.categoryIds } },
    orderBy: { name: "asc" },
    select: categoryAnalyticsSelect,
  });
  const categoryCards = await getCategoryAnalytics(categories);
  const totalBeneficiaries = categoryCards.reduce((total, category) => total + category._count.beneficiaries, 0);
  const totalAssistance = categoryCards.reduce((total, category) => total + category.assistanceTotal, 0);

  const selectedCategory = categoryCards.find((category) => category.id === params.categoryId);
  const visibleCategories = selectedCategory ? [selectedCategory] : sortCategoryAnalytics(categoryCards, currentSort.id);

  function categoryPageHref(sortId: string, categoryId?: string) {
    const query = new URLSearchParams();
    if (sortId !== "name") query.set("sort", sortId);
    if (categoryId) query.set("categoryId", categoryId);
    return query.size ? `/officer/select-category?${query}` : "/officer/select-category";
  }

  return (
    <div className="space-y-6 pb-8">
      <header className="relative isolate overflow-hidden rounded-[28px] border border-[#173F6B] bg-linear-to-br from-[#071C3A] via-[#103B70] to-[#1763AB] px-6 py-8 text-white shadow-[0_22px_45px_-25px_rgba(7,28,58,0.75)] sm:px-8 sm:py-9">
        <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 -z-10 size-72 rounded-full border-[34px] border-white/10" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/3 -z-10 h-20 w-64 rounded-full bg-[#FFD21F]/10 blur-3xl" />
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFD86B]">Officer workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">My assigned categories</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#D8EBFF]">Choose a program category to quickly manage its beneficiaries and assistance records.</p>
        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-blue-100">
          <span className="rounded-full border border-emerald-200/25 bg-emerald-300/15 px-3 py-1.5 font-semibold text-emerald-100"><span className="mr-1.5 inline-block size-1.5 rounded-full bg-emerald-300" />{categoryCards.length} active {categoryCards.length === 1 ? "category" : "categories"}</span>
          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5">Mahayag MSWD service directory</span>
        </div>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#C9D9EA] bg-linear-to-br from-[#EEF6FF] to-white p-4 shadow-[0_14px_30px_-25px_rgba(11,69,153,0.7)]"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#6480A9]"><FolderTree className="size-4 text-[#0B4599]" aria-hidden="true" />Assigned programs</div><p className="mt-2 text-2xl font-bold tabular-nums text-[#102A4C]">{categoryCards.length.toLocaleString("en-PH")}</p><p className="mt-1 text-xs text-[#6480A9]">Categories available to you</p></div>
        <div className="rounded-2xl border border-[#BFE2D6] bg-linear-to-br from-[#EAF8F3] to-white p-4 shadow-[0_14px_30px_-25px_rgba(17,100,84,0.55)]"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#568576]"><Users className="size-4 text-[#116454]" aria-hidden="true" />Beneficiaries</div><p className="mt-2 text-2xl font-bold tabular-nums text-[#104F45]">{totalBeneficiaries.toLocaleString("en-PH")}</p><p className="mt-1 text-xs text-[#568576]">Across assigned categories</p></div>
        <div className="rounded-2xl border border-[#EADFB8] bg-linear-to-br from-[#FFF9E8] to-white p-4 shadow-[0_14px_30px_-25px_rgba(154,107,0,0.45)]"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#9A6B00]"><HandHeart className="size-4" aria-hidden="true" />Assistance records</div><p className="mt-2 text-2xl font-bold tabular-nums text-[#795400]">{totalAssistance.toLocaleString("en-PH")}</p><p className="mt-1 text-xs text-[#9A6B00]">Available service history</p></div>
      </div>
      <section aria-label="Assigned categories">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">Program directory</p><h2 className="mt-1 text-xl font-bold text-[#0B1A3E]">Assigned category directory</h2><p className="mt-1 text-sm text-[#6480A9]">Open beneficiary and assistance records for each category assigned to you.</p></div>
          {categoryCards.length > 0 && (
            <details key={`${currentSort.id}-${selectedCategory?.id ?? ""}`} className="group relative w-full sm:w-auto">
              <summary className={`flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl bg-linear-to-br px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599] [&::-webkit-details-marker]:hidden ${selectedCategory?.colors.header ?? officerCategoryColor(0).header}`}>
                <SlidersHorizontal className="size-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{selectedCategory?.name ?? "All categories"} · {currentSort.label}</span>
                <ChevronDown className="size-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <nav aria-label="Sort and filter categories" className="absolute right-0 z-20 mt-2 max-h-96 w-full overflow-y-auto rounded-xl border border-[#DCE7F5] bg-white p-2 shadow-xl sm:w-72">
                <p className="px-2 py-1 text-xs font-semibold text-[#405B80]">Sort by</p>
                {categorySortOptions.map((option) => (
                  <Link key={option.id} href={categoryPageHref(option.id, selectedCategory?.id)} aria-current={option.id === currentSort.id ? "page" : undefined} className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm text-[#071C3A] hover:bg-[#EEF6FF] aria-[current=page]:bg-[#EDF5FE] aria-[current=page]:font-semibold">
                    {option.label}
                    {option.id === currentSort.id && <Check className="size-4 shrink-0 text-[#0B4599]" aria-hidden="true" />}
                  </Link>
                ))}
                <p className="mt-2 border-t border-[#DCE7F5] px-2 pb-1 pt-2 text-xs font-semibold text-[#405B80]">Show category</p>
                <Link href={categoryPageHref(currentSort.id)} aria-current={!selectedCategory ? "page" : undefined} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-[#071C3A] hover:bg-[#EEF6FF] aria-[current=page]:bg-[#EDF5FE] aria-[current=page]:font-semibold">
                  <FolderTree className="size-4 shrink-0 text-[#0B4599]" aria-hidden="true" />
                  <span className="flex-1">All categories</span>
                  {!selectedCategory && <Check className="size-4 shrink-0 text-[#0B4599]" aria-hidden="true" />}
                </Link>
                {categoryCards.map((category) => (
                  <Link key={category.id} href={categoryPageHref(currentSort.id, category.id)} aria-current={selectedCategory?.id === category.id ? "page" : undefined} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-[#071C3A] hover:bg-[#EEF6FF] aria-[current=page]:bg-[#EDF5FE] aria-[current=page]:font-semibold">
                    <span className={`size-3 shrink-0 rounded-full bg-linear-to-br ${category.colors.header}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1 wrap-break-word">{category.name}</span>
                    {selectedCategory?.id === category.id && <Check className="size-4 shrink-0 text-[#0B4599]" aria-hidden="true" />}
                  </Link>
                ))}
              </nav>
            </details>
          )}
        </div>

        {categories.length ? (
          <div className="overflow-hidden rounded-[28px] border border-[#CFE0F1] bg-white shadow-[0_20px_45px_-32px_rgba(11,69,153,0.7)]">
            <div className="h-1.5 bg-linear-to-r from-[#0B4599] via-[#19716D] to-[#FFD21F]" aria-hidden="true" />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <caption className="sr-only">Categories assigned to this officer</caption>
                <thead className="bg-[#F5F9FE] text-[10px] uppercase tracking-[0.14em] text-[#6480A9]">
                  <tr>
                    <th scope="col" className="px-5 py-4 font-bold sm:px-6">Assigned category</th>
                    <th scope="col" className="px-4 py-4 font-bold">Beneficiaries</th>
                    <th scope="col" className="px-4 py-4 font-bold">Assistance records</th>
                    <th scope="col" className="px-5 py-4 text-right font-bold sm:px-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EDF6]">
                  {visibleCategories.map((category) => (
                    <tr key={category.id} className="group transition hover:bg-[#F9FCFF]">
                      <td className="px-5 py-5 sm:px-6">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className={`grid size-11 shrink-0 place-items-center rounded-2xl bg-linear-to-br text-white shadow-sm ${category.colors.header}`} aria-hidden="true"><FolderTree className="size-5" /></span>
                          <div className="min-w-0">
                            <p className="wrap-break-word font-bold text-[#102A4C]">{category.name}</p>
                            <p className="mt-1 max-w-md wrap-break-word text-xs leading-5 text-[#6480A9]">{category.description || "Assigned MSWD program category"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-5"><span className="inline-flex items-center gap-2 rounded-xl bg-[#EEF6FF] px-3 py-2 font-bold tabular-nums text-[#0B4599]"><Users className="size-4" aria-hidden="true" />{category._count.beneficiaries.toLocaleString()}</span></td>
                      <td className="px-4 py-5"><span className="inline-flex items-center gap-2 rounded-xl bg-[#EAF8F3] px-3 py-2 font-bold tabular-nums text-[#116454]"><HandHeart className="size-4" aria-hidden="true" />{category.assistanceTotal.toLocaleString()}</span></td>
                      <td className="px-5 py-5 sm:px-6">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Link href={`/officer/beneficiaries?categoryId=${encodeURIComponent(category.id)}`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#0B4599] px-3.5 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#073783] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599]" aria-label={`View beneficiaries in ${category.name}`}><Users className="size-4" aria-hidden="true" />Beneficiaries</Link>
                          <Link href={`/officer/assistance?categoryId=${encodeURIComponent(category.id)}`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#A8D8CB] bg-[#F0FBF7] px-3.5 text-xs font-bold text-[#116454] transition hover:-translate-y-0.5 hover:bg-[#DDF4EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#19716D]" aria-label={`View assistance in ${category.name}`}>Assistance<ArrowUpRight className="size-4" aria-hidden="true" /></Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#B8C9DF] bg-white p-8 text-center">
            <FolderTree className="mx-auto h-8 w-8 text-[#0B4599]" />
            <h3 className="mt-3 font-bold text-[#071C3A]">No categories assigned yet</h3>
            <p className="mt-1 text-sm text-[#6480A9]">Please contact the MSWD administrator to assign a program category to your account.</p>
          </div>
        )}
      </section>
    </div>
  );
}
