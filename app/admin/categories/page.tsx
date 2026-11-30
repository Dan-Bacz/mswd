import { FolderTree } from "lucide-react";
import { CategoryAnalyticsCard } from "@/components/dashboard/category-analytics-card";
import { categoryAnalyticsSelect, getCategoryAnalytics } from "@/lib/category-analytics";
import { db } from "@/lib/db";
import { CreateCategoryDialog } from "@/components/admin/create-category-dialog";
import { isPwdCategory } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const allCategories = await db.category.findMany({
    orderBy: { name: "asc" },
    select: categoryAnalyticsSelect,
  });
  const categories = await getCategoryAnalytics(allCategories.filter((category) => !isPwdCategory(category.name)));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-linear-to-br from-[#071C3A] via-[#103B70] to-[#1763AB] px-6 py-8 text-white shadow-lg sm:px-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Programs &amp; Services</h1>
        <CreateCategoryDialog />
      </header>
      <section aria-labelledby="category-analytics">
        <h2 id="category-analytics" className="mb-4 text-lg font-bold text-[#0B1A3E]">Category analytics</h2>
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
