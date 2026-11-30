import Link from "next/link";
import { AdminDashboardAnalytics, type DashboardMetric } from "@/components/admin/admin-dashboard-analytics";
import { AssistanceChart } from "@/components/dashboard/assistance-chart";
import { DashboardActivity } from "@/components/dashboard/dashboard-activity";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { categoryColors, PieChart } from "@/components/dashboard/pie-chart";
import { ASSISTANCE_OUTCOME_LABELS, ASSISTANCE_TYPE_LABELS } from "@/lib/assistance";
import { requireAdmin } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { isPwdCategory } from "@/lib/utils";

export const dynamic = "force-dynamic";

const manilaDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const monthLabel = new Intl.DateTimeFormat("en-PH", { month: "short", timeZone: "UTC" });
const periods = { all: "All time", week: "This week", month: "This month" };

function calendarDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

function localMidnight(date: Date) {
  return new Date(`${calendarDay(date)}T00:00:00+08:00`);
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const user = await requireAdmin();
  const { period: requestedPeriod } = await searchParams;
  const period = requestedPeriod === "week" || requestedPeriod === "month" ? requestedPeriod : "all";
  const periodLabel = periods[period];
  const now = new Date();
  const today = new Date(`${manilaDate.format(now)}T00:00:00Z`);
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  const monthStart = (offset: number) => new Date(Date.UTC(year, month + offset, 1));
  const weekStart = new Date(today);
  weekStart.setUTCDate(today.getUTCDate() - (today.getUTCDay() + 6) % 7);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekStart.getUTCDate() + 7);
  const start = period === "week" ? weekStart : monthStart(0);
  const end = period === "week" ? weekEnd : monthStart(1);
  const timestampRange = period === "all" ? undefined : { gte: localMidnight(start), lt: localMidnight(end) };
  // Assistance visit dates are PostgreSQL DATE values represented as UTC midnight.
  const visitRange = period === "all" ? undefined : { gte: start, lt: end };

  const categories = (await db.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  })).filter(({ name }) => !isPwdCategory(name));
  const categoryScope = { in: categories.map(({ id }) => id) };
  const assistanceScope = { beneficiary: { categoryId: categoryScope }, visitDate: visitRange };
  const trendStart = monthStart(-5);
  const trendEnd = monthStart(1);

  const [registrationGroups, categoryAssistance, serviceGroups, officerGroups, auditLog, trendRegistrations, trendVisits] =
    await Promise.all([
      db.beneficiary.groupBy({
        by: ["categoryId"],
        where: { categoryId: categoryScope, registrationDate: timestampRange },
        _count: { _all: true },
      }),
      Promise.all(categories.map(({ id }) => db.beneficiaryAssistance.count({
        where: { beneficiary: { categoryId: id }, visitDate: visitRange },
      }))),
      db.beneficiaryAssistance.groupBy({
        by: ["type", "outcome"],
        where: assistanceScope,
        _count: { _all: true },
      }),
      db.user.groupBy({
        by: ["status"],
        where: { role: { name: "OFFICER" } },
        _count: { _all: true },
      }),
      db.auditLog.findMany({
        where: { createdAt: timestampRange },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 8,
        select: { id: true, action: true, module: true, createdAt: true, user: { select: { name: true } } },
      }),
      db.beneficiary.findMany({
        where: { categoryId: categoryScope, registrationDate: { gte: localMidnight(trendStart), lt: localMidnight(trendEnd) } },
        select: { registrationDate: true },
      }),
      db.beneficiaryAssistance.findMany({
        where: { beneficiary: { categoryId: categoryScope }, visitDate: { gte: trendStart, lt: trendEnd } },
        select: { visitDate: true },
      }),
    ]);

  const registrationsByCategory = new Map(registrationGroups.map(({ categoryId, _count }) => [categoryId, _count._all]));
  const beneficiaryData = categories.map((category) => ({ ...category, count: registrationsByCategory.get(category.id) ?? 0 }));
  const assistanceData = categories.map((category, index) => ({ ...category, count: categoryAssistance[index] }));
  const beneficiaries = registrationGroups.reduce((total, group) => total + group._count._all, 0);
  const assistanceRecords = serviceGroups.reduce((total, group) => total + group._count._all, 0);
  const outcomes = Object.entries(ASSISTANCE_OUTCOME_LABELS).map(([outcome, label]) => ({
    outcome,
    label,
    count: serviceGroups.reduce((total, group) => total + (group.outcome === outcome ? group._count._all : 0), 0),
  }));
  const assistanceProvided = outcomes.find(({ outcome }) => outcome === "PROVIDED")?.count ?? 0;
  const activeOfficers = officerGroups.find(({ status }) => status === "ACTIVE")?._count._all ?? 0;
  const pendingApprovals = officerGroups.find(({ status }) => status === "PENDING_APPROVAL")?._count._all ?? 0;

  const registrationMonths = trendRegistrations.map(({ registrationDate }) => manilaDate.format(registrationDate).slice(0, 7));
  const visitMonths = trendVisits.map(({ visitDate }) => calendarDay(visitDate).slice(0, 7));
  const trend = Array.from({ length: 6 }, (_, index) => {
    const date = monthStart(index - 5);
    const key = calendarDay(date).slice(0, 7);
    return {
      label: monthLabel.format(date),
      beneficiaries: registrationMonths.filter((month) => month === key).length,
      assistance: visitMonths.filter((month) => month === key).length,
    };
  });
  const assistanceTypes = Object.entries(ASSISTANCE_TYPE_LABELS)
    .map(([type, label], index) => ({
      label,
      color: categoryColors[index % categoryColors.length],
      value: serviceGroups.reduce((total, group) => total + (group.type === type ? group._count._all : 0), 0),
    }))
    .filter(({ value }) => value > 0)
    .sort((left, right) => right.value - left.value);

  const events = auditLog.map((entry) => ({
    key: entry.id,
    kind: "audit" as const,
    title: entry.action,
    detail: `${entry.module} ? ${entry.user?.name ?? "System"}`,
    date: entry.createdAt,
  }));

  const metrics: DashboardMetric[] = [
    { label: "Beneficiary registrations", value: beneficiaries, hint: `${periodLabel} registered records`, icon: "beneficiaries", href: "/admin/beneficiaries" },
    { label: "Assistance records", value: assistanceRecords, hint: `${periodLabel} service transactions`, icon: "assistance", href: "/admin/assistance" },
    { label: "Assistance provided", value: assistanceProvided, hint: "Successful outcomes recorded", icon: "provided", href: "/admin/assistance" },
    { label: "Active officers", value: activeOfficers, hint: "Staff with system access", icon: "officers", href: "/admin/officers" },
    { label: "Pending approvals", value: pendingApprovals, hint: "Officer accounts awaiting review", icon: "pending", href: "/admin/officers" },
    { label: "Programs & services", value: categories.length, hint: "Configured MSWD categories", icon: "programs", href: "/admin/categories" },
  ];

  return (
    <div className="space-y-6">
      <DashboardHeader title="Administrator dashboard" name={user.name} initialTime={now.toISOString()} href="/admin/categories" action="Manage categories" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <form method="get" className="flex flex-wrap items-center gap-2">
          <label htmlFor="dashboard-period" className="text-sm font-semibold text-[#0B1A3E]">Reporting period</label>
          <select id="dashboard-period" name="period" defaultValue={period} className="min-h-10 rounded-xl border border-[#D3E4F1] bg-white px-3 text-sm text-[#0B1A3E]">
            {Object.entries(periods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button type="submit" className="min-h-10 rounded-xl bg-[#123E67] px-4 text-sm font-semibold text-white hover:bg-[#0A2340]">Apply</button>
        </form>
        <Link href="/admin/reports" className="inline-flex min-h-10 items-center rounded-xl border border-[#D3E4F1] bg-white px-4 text-sm font-semibold text-[#123E67] hover:bg-[#F0F7FE]">Open reports</Link>
      </div>

      <section aria-label="Category overview" className="grid items-start gap-5 xl:grid-cols-2">
        <PieChart title="Beneficiaries by category" totalLabel="beneficiaries" categories={beneficiaryData} emptyMessage="No categories configured." />
        <AssistanceChart categories={assistanceData} href="/admin/assistance" emptyMessage="No categories configured." />
      </section>

      <DashboardActivity events={events} />

      <AdminDashboardAnalytics metrics={metrics} trend={trend} assistanceTypes={assistanceTypes} periodLabel={periodLabel} />

      <section aria-labelledby="assistance-outcomes" className="overflow-hidden rounded-[28px] border border-[#DCE7F5] bg-white shadow-sm">
        <header className="border-b border-[#E6EDF6] bg-linear-to-r from-[#F2F7FC] to-[#F0FAF7] px-5 py-4 sm:px-6">
          <h2 id="assistance-outcomes" className="text-lg font-bold text-[#0B1A3E]">Assistance outcomes</h2>
          <p className="mt-1 text-sm text-[#4D6482]">{periodLabel} ? {assistanceRecords.toLocaleString("en-PH")} records</p>
        </header>
        <dl className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-4 sm:p-6">
          {outcomes.map(({ outcome, label, count }) => (
            <div key={outcome} className="rounded-xl bg-[#F0F7FE] px-4 py-3">
              <dt className="text-sm font-semibold text-[#36567B]">{label}</dt>
              <dd className="mt-1 text-2xl font-bold tabular-nums text-[#0B1A3E]">{count.toLocaleString("en-PH")}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
