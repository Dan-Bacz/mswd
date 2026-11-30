import Link from "next/link";
import { Check, ChevronDown, FolderTree, SlidersHorizontal } from "lucide-react";
import { CategoryAnalyticsCard } from "@/components/dashboard/category-analytics-card";
import { categoryAnalyticsSelect, getCategoryAnalytics } from "@/lib/category-analytics";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";
import { officerCategoryColor } from "@/lib/officer-category-colors";

export const dynamic = "force-dynamic";

const sortOptions = [
  { id: "name", label: "Name A–Z" },
  { id: "name-desc", label: "Name Z–A" },
  { id: "beneficiaries", label: "Most beneficiaries" },
  { id: "assistance", label: "Most assistance records" },
] as const;

export default async function OfficerSelectCategoryPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string | string[]; categoryId?: string | string[] }>;
}) {
  const user = await requireRole("OFFICER");
  const params = await searchParams;
  const currentSort = sortOptions.find((option) => option.id === params.sort) ?? sortOptions[0];
  const categories = await db.category.findMany({
    where: { id: { in: user.categoryIds } },
    orderBy: { name: "asc" },
    select: categoryAnalyticsSelect,
  });
  const categoryCards = await getCategoryAnalytics(categories);

  const selectedCategory = categoryCards.find((category) => category.id === params.categoryId);
  const visibleCategories = selectedCategory ? [selectedCategory] : [...categoryCards];
  if (currentSort.id === "name-desc") visibleCategories.reverse();
  if (currentSort.id === "beneficiaries") {
    visibleCategories.sort((first, second) => second._count.beneficiaries - first._count.beneficiaries);
  }
  if (currentSort.id === "assistance") {
    visibleCategories.sort((first, second) => second.assistanceTotal - first.assistanceTotal);
  }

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
            <h2 className="text-lg font-bold text-[#0B1A3E]">Category analytics</h2>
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
                {sortOptions.map((option) => (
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
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleCategories.map((category) => (
              <CategoryAnalyticsCard key={category.id} category={category} basePath="/officer" />
            ))}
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
