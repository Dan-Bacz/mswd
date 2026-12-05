import Link from "next/link";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, FolderTree, HandHeart, ShieldCheck, Users } from "lucide-react";
import { AssignCategoryOfficersDialog } from "@/components/admin/assign-category-officers-dialog";
import { categoryNameOrder } from "@/lib/category-analytics";
import { officerCategoryColor } from "@/lib/officer-category-colors";
import { db } from "@/lib/db";
import { getInitials, isPwdCategory } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminCategoryDetailsPage({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}) {
  const { categoryId } = await params;
  const category = await db.category.findUnique({
    where: { id: categoryId },
    select: { id: true, name: true, description: true, _count: { select: { beneficiaries: true } } },
  });

  if (!category || isPwdCategory(category.name)) notFound();

  const [assistanceCount, officers, categories, beneficiaries, assistanceRecords] = await Promise.all([
    db.beneficiaryAssistance.count({ where: { beneficiary: { categoryId } } }),
    db.user.findMany({
      where: {
        role: { name: "OFFICER" },
        OR: [{ status: { not: "PENDING_APPROVAL" } }, { userCategories: { some: { categoryId } } }],
      },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: {
        id: true, name: true, email: true, employeeId: true, position: true, status: true,
        userCategories: { where: { categoryId }, select: { userId: true } },
      },
    }),
    db.category.findMany({ orderBy: categoryNameOrder, select: { id: true, name: true } }),
    db.beneficiary.findMany({
      where: { categoryId },
      select: { id: true, beneficiaryNumber: true, firstName: true, middleName: true, lastName: true, suffix: true, barangay: true, status: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    db.beneficiaryAssistance.findMany({
      where: { beneficiary: { categoryId } },
      select: { id: true, referenceNumber: true, type: true, otherType: true, visitDate: true, outcome: true, financialAmount: true, beneficiary: { select: { id: true, firstName: true, lastName: true, beneficiaryNumber: true } }, providedBy: { select: { name: true } } },
      orderBy: [{ visitDate: "desc" }, { createdAt: "desc" }],
    }),
  ]);
  const categoryIndex = categories.filter(({ name }) => !isPwdCategory(name)).findIndex(({ id }) => id === categoryId);
  const { header, ink } = officerCategoryColor(categoryIndex);
  const assignedOfficers = officers.filter(({ userCategories }) => userCategories.length > 0);
  const eligibleOfficers = officers.filter(({ status }) => status !== "PENDING_APPROVAL").map(
    ({ id, name, email, employeeId, userCategories }) => ({ id, name, email, employeeId, assigned: userCategories.length > 0 }),
  );
  const metrics = [
    { label: "Total beneficiaries", count: category._count.beneficiaries, Icon: Users },
    { label: "Assistance records", count: assistanceCount, Icon: HandHeart },
    { label: "Assigned officers", count: assignedOfficers.length, Icon: ShieldCheck },
  ];

  return (
    <div
      className="space-y-6 [--category-border:color-mix(in_srgb,var(--category-ink)_20%,white)] [--category-tint:color-mix(in_srgb,var(--category-ink)_8%,white)]"
      style={{ "--category-ink": ink } as CSSProperties}
    >
      <Link href="/admin/categories" className="inline-flex min-h-9 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-[var(--category-ink)] hover:bg-[var(--category-tint)] focus-visible:outline-2 focus-visible:outline-[var(--category-ink)]">
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to categories
      </Link>
      <header className={`relative isolate overflow-hidden rounded-[28px] bg-linear-to-br p-6 text-white shadow-lg sm:p-8 ${header}`}>
        <span aria-hidden="true" className="absolute -top-36 -right-16 -z-10 size-80 rounded-full border-32 border-white/10" />
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-white/25 bg-white/15"><FolderTree className="size-6" aria-hidden="true" /></span>
          <div className="min-w-0">
            <h1 className="wrap-break-word text-2xl font-bold tracking-tight sm:text-4xl">{category.name}</h1>
            <p className="mt-2 max-w-3xl whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-white/90">
              {category.description?.trim() || "No description has been added for this category."}
            </p>
          </div>
        </div>
      </header>

      <dl aria-label="Category totals" className="grid gap-4 sm:grid-cols-3">
        {metrics.map(({ label, count, Icon }) => (
          <div key={label} className={`flex items-start gap-3 rounded-3xl border border-white/20 bg-linear-to-br p-5 text-white shadow-[0_5px_0_var(--category-ink),0_15px_25px_-15px_var(--category-ink)] ${header}`}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/15 text-white/90"><Icon className="size-5" aria-hidden="true" /></span>
            <div className="min-w-0">
              <dt className="text-sm font-medium text-white/90">{label}</dt>
              <dd className="mt-1 wrap-break-word text-3xl font-extrabold tabular-nums">{count.toLocaleString("en-PH")}</dd>
            </div>
          </div>
        ))}
      </dl>

      <section aria-labelledby="category-beneficiaries" className="overflow-hidden rounded-[28px] border border-[var(--category-border)] bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--category-border)] bg-[var(--category-tint)] p-5 sm:px-6">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--category-ink)]">Records</p><h2 id="category-beneficiaries" className="mt-1 text-xl font-bold text-[#0B1A3E]">Beneficiaries</h2></div>
          <span className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-bold text-[var(--category-ink)]">{beneficiaries.length.toLocaleString("en-PH")} records</span>
        </header>
        {beneficiaries.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#F8FBFF] text-[10px] uppercase tracking-[0.12em] text-[#6480A9]"><tr><th className="px-5 py-3 font-bold">Beneficiary</th><th className="px-4 py-3 font-bold">Beneficiary no.</th><th className="px-4 py-3 font-bold">Barangay</th><th className="px-4 py-3 font-bold">Status</th><th className="px-5 py-3 text-right font-bold">Action</th></tr></thead><tbody className="divide-y divide-[#E6EDF5]">{beneficiaries.map((beneficiary) => <tr key={beneficiary.id} className="hover:bg-[#F8FBFF]"><td className="px-5 py-4 font-bold text-[#102A4C]">{[beneficiary.firstName, beneficiary.middleName, beneficiary.lastName, beneficiary.suffix].filter(Boolean).join(" ")}</td><td className="px-4 py-4 font-semibold text-[#405B80]">{beneficiary.beneficiaryNumber}</td><td className="px-4 py-4 text-[#405B80]">{beneficiary.barangay || "Not recorded"}</td><td className="px-4 py-4"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">{beneficiary.status}</span></td><td className="px-5 py-4 text-right"><Link href={`/admin/beneficiaries/${encodeURIComponent(beneficiary.id)}`} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--category-border)] px-3 text-xs font-bold text-[var(--category-ink)] hover:bg-[var(--category-tint)]">View <ArrowUpRight className="size-3.5" aria-hidden="true" /></Link></td></tr>)}</tbody></table></div> : <p className="px-6 py-8 text-sm text-[#405B80]">No beneficiaries are registered in this category yet.</p>}
      </section>

      <section aria-labelledby="category-assistance" className="overflow-hidden rounded-[28px] border border-[var(--category-border)] bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--category-border)] bg-[var(--category-tint)] p-5 sm:px-6"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--category-ink)]">Service history</p><h2 id="category-assistance" className="mt-1 text-xl font-bold text-[#0B1A3E]">Assistance records</h2></div><span className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-bold text-[var(--category-ink)]">{assistanceRecords.length.toLocaleString("en-PH")} records</span></header>
        {assistanceRecords.length ? <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-[#F8FBFF] text-[10px] uppercase tracking-[0.12em] text-[#6480A9]"><tr><th className="px-5 py-3 font-bold">Reference</th><th className="px-4 py-3 font-bold">Beneficiary</th><th className="px-4 py-3 font-bold">Assistance type</th><th className="px-4 py-3 font-bold">Visit date</th><th className="px-4 py-3 font-bold">Outcome</th><th className="px-4 py-3 font-bold">Recorded by</th><th className="px-5 py-3 text-right font-bold">Action</th></tr></thead><tbody className="divide-y divide-[#E6EDF5]">{assistanceRecords.map((record) => <tr key={record.id} className="hover:bg-[#F8FBFF]"><td className="px-5 py-4 font-semibold text-[#102A4C]">{record.referenceNumber}</td><td className="px-4 py-4"><Link href={`/admin/beneficiaries/${encodeURIComponent(record.beneficiary.id)}`} className="font-bold text-[var(--category-ink)] hover:underline">{record.beneficiary.firstName} {record.beneficiary.lastName}</Link><p className="mt-0.5 text-xs text-[#6480A9]">{record.beneficiary.beneficiaryNumber}</p></td><td className="px-4 py-4 text-[#405B80]">{record.type === "OTHER" ? record.otherType || "Other" : record.type.replaceAll("_", " ")}</td><td className="px-4 py-4 text-[#405B80]">{new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeZone: "Asia/Manila" }).format(record.visitDate)}</td><td className="px-4 py-4"><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{record.outcome.replaceAll("_", " ")}</span></td><td className="px-4 py-4 text-[#405B80]">{record.providedBy.name}</td><td className="px-5 py-4 text-right"><Link href={`/admin/assistance?categoryId=${encodeURIComponent(category.id)}&reference=${encodeURIComponent(record.referenceNumber)}`} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--category-border)] px-3 text-xs font-bold text-[var(--category-ink)] hover:bg-[var(--category-tint)]">View <ArrowUpRight className="size-3.5" aria-hidden="true" /></Link></td></tr>)}</tbody></table></div> : <p className="px-6 py-8 text-sm text-[#405B80]">No assistance records are available for this category yet.</p>}
      </section>

      <section aria-labelledby="assigned-officers" className="overflow-hidden rounded-[28px] border border-[var(--category-border)] bg-white shadow-sm">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--category-border)] bg-[var(--category-tint)] p-5 sm:px-6">
          <h2 id="assigned-officers" className="text-xl font-bold text-[#0B1A3E]">Assigned officers</h2>
          <AssignCategoryOfficersDialog categoryId={category.id} categoryName={category.name} headerColor={header} officers={eligibleOfficers} />
        </header>
        {assignedOfficers.length ? (
          <ul className="divide-y divide-[var(--category-border)]">
            {assignedOfficers.map((officer) => (
              <li key={officer.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--category-tint)] text-sm font-bold text-[var(--category-ink)]">{getInitials(officer.name)}</span>
                  <div className="min-w-0">
                    <p className="wrap-break-word text-sm font-bold text-[#0B1A3E]">{officer.name}</p>
                    <p className="mt-0.5 wrap-break-word text-xs text-[#405B80]">{officer.position || officer.email}</p>
                  </div>
                </div>
                <Link href={`/admin/officers/${encodeURIComponent(officer.id)}`} aria-label={`View officer ${officer.name}`} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[var(--category-border)] px-3 text-sm font-semibold text-[var(--category-ink)] hover:bg-[var(--category-tint)] focus-visible:outline-2 focus-visible:outline-[var(--category-ink)]">
                  View officer <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-6 py-8 text-sm text-[#405B80]">No officers are assigned to this category yet.</p>
        )}
      </section>
    </div>
  );
}
