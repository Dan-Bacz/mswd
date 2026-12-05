import Link from "next/link";
import { FolderTree, Search } from "lucide-react";
import { categoryAnalyticsSelect, categoryNameOrder, getCategoryAnalytics } from "@/lib/category-analytics";
import { db } from "@/lib/db";
import { CreateCategoryDialog } from "@/components/admin/create-category-dialog";
import { isPwdCategory } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const allCategories = await db.category.findMany({
    orderBy: categoryNameOrder,
    select: categoryAnalyticsSelect,
  });
  const categoryCards = await getCategoryAnalytics(allCategories.filter((category) => !isPwdCategory(category.name)));

  const categories = categoryCards.filter((category) =>
    query ? `${category.name} ${category.description ?? ""}`.toLowerCase().includes(query.toLowerCase()) : true,
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-linear-to-br from-[#071C3A] via-[#103B70] to-[#1763AB] px-6 py-8 text-white shadow-lg sm:px-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Programs &amp; Services</h1>
        <CreateCategoryDialog />
      </header>
      <section aria-label="Categories" className="overflow-hidden rounded-[28px] border border-[#D9E5F2] bg-white shadow-[0_18px_45px_-35px_rgba(7,28,58,0.8)]">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6EDF5] bg-linear-to-r from-[#F8FBFF] to-white p-5 sm:p-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#1763AB]">Program directory</p>
            <h2 className="mt-1 text-xl font-bold text-[#0B1A3E]">Programs and services</h2>
            <p className="mt-1 text-sm text-[#6480A9]">Search a category and open its beneficiary or assistance records.</p>
          </div>
          <form method="get" className="flex w-full max-w-md items-center gap-2">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Search categories</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#7A9ABA]" aria-hidden="true" />
              <input name="q" defaultValue={query} placeholder="Search categories..." className="h-11 w-full rounded-xl border border-[#D7E6F4] bg-white pl-9 pr-3 text-sm text-[#102A4C] outline-none focus:border-[#1763AB] focus:ring-4 focus:ring-blue-100" />
            </label>
            <button type="submit" className="h-11 rounded-xl bg-[#0B4599] px-4 text-sm font-bold text-white hover:bg-[#073783]">Search</button>
          </form>
        </div>
        {categories.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-[#F4F8FC] text-[10px] uppercase tracking-[0.12em] text-[#6480A9]"><tr><th className="px-5 py-3 font-bold">Program / category</th><th className="px-4 py-3 font-bold">Description</th><th className="px-4 py-3 text-center font-bold">Beneficiaries</th><th className="px-4 py-3 text-center font-bold">Assistance records</th><th className="px-5 py-3 text-right font-bold">Action</th></tr></thead>
              <tbody className="divide-y divide-[#E6EDF5]">{categories.map((category) => <tr key={category.id} className="group align-middle transition hover:bg-[#F8FBFF]"><td className="px-5 py-4"><div className="flex items-center gap-3"><span className={`size-3 shrink-0 rounded-full bg-linear-to-br ${category.colors.header}`} aria-hidden="true" /><span className="font-bold text-[#102A4C]">{category.name}</span></div></td><td className="max-w-[360px] px-4 py-4 text-[#6480A9]"><span className="line-clamp-2">{category.description?.trim() || "No description added"}</span></td><td className="px-4 py-4 text-center font-bold tabular-nums text-[#102A4C]">{category._count.beneficiaries.toLocaleString("en-PH")}</td><td className="px-4 py-4 text-center font-bold tabular-nums text-[#102A4C]">{category.assistanceTotal.toLocaleString("en-PH")}</td><td className="px-5 py-4 text-right"><Link href={`/admin/categories/${encodeURIComponent(category.id)}`} className="inline-flex min-h-10 items-center rounded-lg bg-[#0B4599] px-3 py-2 text-xs font-bold text-white hover:bg-[#073783]">View category</Link></td></tr>)}</tbody>
            </table>
          </div>
        ) : (
          <div className="border-t border-dashed border-[#B8C9DF] bg-white p-10 text-center">
            <FolderTree className="mx-auto size-8 text-[#0B4599]" aria-hidden="true" />
            <p className="mt-3 font-bold text-[#071C3A]">No categories configured yet.</p>
          </div>
        )}
      </section>
    </div>
  );
}
