import Link from "next/link";
import { Check, ChevronDown, FolderTree, SlidersHorizontal } from "lucide-react";
import { CategoryAnalyticsCard } from "@/components/dashboard/category-analytics-card";
import { categoryAnalyticsSelect, categorySortOptions, getCategoryAnalytics, sortCategoryAnalytics } from "@/lib/category-analytics";
import { db } from "@/lib/db";
import { CreateCategoryDialog } from "@/components/admin/create-category-dialog";
import { isPwdCategory } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string | string[] }>;
}) {
  const { sort } = await searchParams;
  const currentSort = categorySortOptions.find((option) => option.id === sort) ?? categorySortOptions[0];
  const allCategories = await db.category.findMany({
    orderBy: { name: "asc" },
    select: categoryAnalyticsSelect,
  });
  const categoryCards = await getCategoryAnalytics(allCategories.filter((category) => !isPwdCategory(category.name)));

  const categories = sortCategoryAnalytics(categoryCards, currentSort.id);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-linear-to-br from-[#071C3A] via-[#103B70] to-[#1763AB] px-6 py-8 text-white shadow-lg sm:px-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Programs &amp; Services</h1>
        <CreateCategoryDialog />
      </header>
      <section aria-labelledby="category-analytics">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="category-analytics" className="text-lg font-bold text-[#0B1A3E]">Category analytics</h2>
          {categories.length > 0 && (
            <details key={currentSort.id} className="group relative w-full sm:w-auto">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl bg-linear-to-br from-[#0A3265] to-[#1763AB] px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599] [&::-webkit-details-marker]:hidden">
                <SlidersHorizontal className="size-4 shrink-0" aria-hidden="true" />
                <span className="flex-1">Sort by {currentSort.label}</span>
                <ChevronDown className="size-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <nav aria-label="Sort categories" className="absolute right-0 z-20 mt-2 w-full rounded-xl border border-[#DCE7F5] bg-white p-2 shadow-xl sm:w-64">
                {categorySortOptions.map((option) => (
                  <Link
                    key={option.id}
                    href={option.id === "name" ? "/admin/categories" : `/admin/categories?sort=${option.id}`}
                    aria-current={option.id === currentSort.id ? "page" : undefined}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm text-[#071C3A] hover:bg-[#EEF6FF] focus-visible:outline-2 focus-visible:outline-[#0B4599] aria-[current=page]:bg-[#EDF5FE] aria-[current=page]:font-semibold"
                  >
                    {option.label}
                    {option.id === currentSort.id && <Check className="size-4 shrink-0 text-[#0B4599]" aria-hidden="true" />}
                  </Link>
                ))}
              </nav>
            </details>
          )}
        </div>
        {categories.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categories.map((category) => (
              <CategoryAnalyticsCard
                key={category.id}
                category={category}
                basePath="/admin"
                manageHref={`/admin/categories/${encodeURIComponent(category.id)}`}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#B8C9DF] bg-white p-8 text-center">
            <FolderTree className="mx-auto size-8 text-[#0B4599]" aria-hidden="true" />
            <p className="mt-3 font-bold text-[#071C3A]">No categories configured yet.</p>
          </div>
        )}
      </section>
    </div>
  );
}
