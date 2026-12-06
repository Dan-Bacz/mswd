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

  const selectedCategory = categoryCards.find((category) => category.id === params.categoryId);
  const visibleCategories = selectedCategory ? [selectedCategory] : sortCategoryAnalytics(categoryCards, currentSort.id);

  function categoryPageHref(sortId: string, categoryId?: string) {
    const query = new URLSearchParams();
    if (sortId !== "name") query.set("sort", sortId);
    if (categoryId) query.set("categoryId", categoryId);
    return query.size ? `/officer/select-category?${query}` : "/officer/select-category";
  }

  return (
    <div className="space-y-6">
      <header className="rounded-[28px] bg-linear-to-br from-[#071C3A] via-[#103B70] to-[#1763AB] px-6 py-8 text-white shadow-lg sm:px-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My assigned categories</h1>
      </header>
      <section aria-label="Assigned categories">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div><h2 className="text-lg font-bold text-[#0B1A3E]">Assigned category directory</h2><p className="mt-1 text-sm text-[#6480A9]">Open beneficiary and assistance records for each category assigned to you.</p></div>
          </div>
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
                          <span className={`size-11 shrink-0 rounded-2xl bg-linear-to-br shadow-sm ${category.colors.header}`} aria-hidden="true" />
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
