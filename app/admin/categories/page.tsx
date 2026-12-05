import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, FolderTree, HandHeart, Search, Users } from "lucide-react";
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
  const totalBeneficiaries = categoryCards.reduce((total, category) => total + category._count.beneficiaries, 0);
  const totalAssistance = categoryCards.reduce((total, category) => total + category.assistanceTotal, 0);

  return (
    <div className="space-y-6">
      <header className="relative isolate overflow-hidden rounded-[30px] bg-linear-to-br from-[#061A38] via-[#0B3D73] to-[#1670B8] px-6 py-8 text-white shadow-[0_24px_55px_-30px_rgba(7,28,58,0.8)] sm:px-8 sm:py-9">
        <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-24 -z-10 size-72 rounded-full border-[30px] border-white/10" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 -z-10 size-64 rounded-full bg-cyan-300/10 blur-3xl" />
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/15 shadow-lg"><FolderTree className="size-7 text-[#BFE0FF]" aria-hidden="true" /></span>
            <div><p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#BFE0FF]">Administration</p><h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Programs &amp; Services</h1><p className="mt-2 max-w-xl text-sm leading-relaxed text-blue-100">Manage program categories and quickly open their beneficiary, assistance, and officer records.</p></div>
          </div>
          <CreateCategoryDialog />
        </div>
      </header>
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Available categories" value={categoryCards.length} icon={<FolderTree className="size-5" />} tone="blue" />
        <SummaryCard label="Total beneficiaries" value={totalBeneficiaries} icon={<Users className="size-5" />} tone="violet" />
        <SummaryCard label="Assistance records" value={totalAssistance} icon={<HandHeart className="size-5" />} tone="green" />
      </div>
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
            <button type="submit" className="h-11 rounded-xl bg-[#0B4599] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#073783]">Search</button>
          </form>
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-[#E6EDF5] px-5 py-3 text-xs text-[#6480A9] sm:px-6"><span>Showing <strong className="text-[#102A4C]">{categories.length}</strong> of {categoryCards.length} categories</span>{query && <Link href="/admin/categories" className="font-bold text-[#0B4599] hover:underline">Clear search</Link>}</div>
        {categories.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-[#F4F8FC] text-[10px] uppercase tracking-[0.12em] text-[#6480A9]"><tr><th className="w-14 px-5 py-3 font-bold">#</th><th className="px-4 py-3 font-bold">Program / category</th><th className="px-4 py-3 font-bold">Description</th><th className="px-4 py-3 text-center font-bold">Beneficiaries</th><th className="px-4 py-3 text-center font-bold">Assistance</th><th className="px-5 py-3 text-right font-bold">Action</th></tr></thead>
              <tbody className="divide-y divide-[#E6EDF5]">{categories.map((category, index) => <tr key={category.id} className="group align-middle transition hover:bg-[#F8FBFF]"><td className="px-5 py-4 text-xs font-bold tabular-nums text-[#9AAEC4]">{String(index + 1).padStart(2, "0")}</td><td className="px-4 py-4"><div className="flex items-center gap-3"><span className={`size-3 shrink-0 rounded-full bg-linear-to-br shadow-sm ${category.colors.header}`} aria-hidden="true" /><span className="font-bold text-[#102A4C]">{category.name}</span></div></td><td className="max-w-[360px] px-4 py-4 text-[#6480A9]"><span className="line-clamp-2">{category.description?.trim() || "No description added"}</span></td><td className="px-4 py-4 text-center"><span className="inline-flex min-w-12 justify-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold tabular-nums text-blue-800">{category._count.beneficiaries.toLocaleString("en-PH")}</span></td><td className="px-4 py-4 text-center"><span className="inline-flex min-w-12 justify-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold tabular-nums text-emerald-800">{category.assistanceTotal.toLocaleString("en-PH")}</span></td><td className="px-5 py-4 text-right"><Link href={`/admin/categories/${encodeURIComponent(category.id)}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#0B4599] px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#073783]"><span>View category</span><ArrowUpRight className="size-3.5" aria-hidden="true" /></Link></td></tr>)}</tbody>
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

function SummaryCard({ label, value, icon, tone }: { label: string; value: number; icon: ReactNode; tone: "blue" | "violet" | "green" }) {
  const styles = {
    blue: { card: "border-blue-100 bg-linear-to-br from-blue-50 to-white", icon: "bg-blue-600 text-white", label: "text-blue-700", value: "text-blue-950" },
    violet: { card: "border-violet-100 bg-linear-to-br from-violet-50 to-white", icon: "bg-violet-600 text-white", label: "text-violet-700", value: "text-violet-950" },
    green: { card: "border-emerald-100 bg-linear-to-br from-emerald-50 to-white", icon: "bg-emerald-600 text-white", label: "text-emerald-700", value: "text-emerald-950" },
  }[tone];

  return <div className={`relative overflow-hidden rounded-3xl border p-5 shadow-[0_16px_32px_-25px_rgba(7,28,58,0.5)] ${styles.card}`}><span className="pointer-events-none absolute -right-8 -top-10 size-28 rounded-full bg-white/60" /><div className="relative flex items-center gap-4"><span className={`grid size-11 shrink-0 place-items-center rounded-2xl shadow-sm ${styles.icon}`}>{icon}</span><div><p className={`text-[10px] font-bold uppercase tracking-[0.16em] ${styles.label}`}>{label}</p><p className={`mt-1 text-2xl font-black tabular-nums ${styles.value}`}>{value.toLocaleString("en-PH")}</p></div></div></div>;
}
