import Link from "next/link";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, FolderTree, HandHeart, ShieldCheck, Users } from "lucide-react";
import { AssignCategoryOfficersDialog } from "@/components/admin/assign-category-officers-dialog";
import { CategoryRecordTabs } from "@/components/admin/category-record-tabs";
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

      <CategoryRecordTabs
        categoryId={category.id}
        beneficiaries={beneficiaries.map((beneficiary) => ({
          id: beneficiary.id,
          beneficiaryNumber: beneficiary.beneficiaryNumber,
          name: [beneficiary.firstName, beneficiary.middleName, beneficiary.lastName, beneficiary.suffix].filter(Boolean).join(" "),
          barangay: beneficiary.barangay,
          status: beneficiary.status,
        }))}
        assistanceRecords={assistanceRecords.map((record) => ({
          id: record.id,
          referenceNumber: record.referenceNumber,
          beneficiaryId: record.beneficiary.id,
          beneficiaryName: `${record.beneficiary.firstName} ${record.beneficiary.lastName}`,
          beneficiaryNumber: record.beneficiary.beneficiaryNumber,
          type: record.type === "OTHER" ? record.otherType || "Other" : record.type.replaceAll("_", " "),
          visitDate: new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeZone: "Asia/Manila" }).format(record.visitDate),
          outcome: record.outcome.replaceAll("_", " "),
          providerName: record.providedBy.name,
        }))}
      />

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
