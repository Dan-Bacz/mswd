import { AdminDashboardAnalytics, type AnalyticsPeriod, type DashboardMetric } from "@/components/admin/admin-dashboard-analytics";
import { DashboardActivity } from "@/components/dashboard/dashboard-activity";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { categoryColors } from "@/components/dashboard/pie-chart";
import { ASSISTANCE_OUTCOME_LABELS, ASSISTANCE_OUTCOME_VALUES, ASSISTANCE_TYPE_LABELS } from "@/lib/assistance";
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
const dayLabel = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });
const outcomeColors = {
  PROVIDED: "#2dcdb0",
  REFERRED: "#609af3",
  FOLLOW_UP: "#f2ba57",
  NOT_PROVIDED: "#ed829d",
};

function calendarDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

function localMidnight(date: Date) {
  return new Date(`${calendarDay(date)}T00:00:00+08:00`);
}

function startOfWeek(date: Date) {
  const day = date.getUTCDay();
  const daysSinceMonday = day === 0 ? 6 : day - 1;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - daysSinceMonday));
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string | string[] }>;
}) {
  const user = await requireAdmin();
  const { period: requestedPeriod } = await searchParams;
  const periodValue = Array.isArray(requestedPeriod) ? requestedPeriod[0] : requestedPeriod;
  const period: AnalyticsPeriod = periodValue === "day" || periodValue === "week" || periodValue === "month" ? periodValue : "month";
  const now = new Date();
  const today = new Date(`${manilaDate.format(now)}T00:00:00Z`);
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  const monthStart = (offset: number) => new Date(Date.UTC(year, month + offset, 1));

  const categories = (await db.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  })).filter(({ name }) => !isPwdCategory(name));
  const categoryScope = { in: categories.map(({ id }) => id) };
  const weekStart = startOfWeek(today);
  const trendStart = period === "day"
    ? new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 13))
    : period === "week"
      ? new Date(Date.UTC(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate() - 49))
      : monthStart(-5);
  const trendEnd = period === "day"
    ? new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1))
    : period === "week"
      ? new Date(Date.UTC(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate() + 7))
      : monthStart(1);
  const registrationRange = { gte: localMidnight(trendStart), lt: localMidnight(trendEnd) };
  const visitRange = { gte: trendStart, lt: trendEnd };

  const [beneficiaries, serviceGroups, officerGroups, auditLog, trendRegistrations, trendVisits] =
    await Promise.all([
      db.beneficiary.count({
        where: { categoryId: categoryScope },
      }),
      db.beneficiaryAssistance.groupBy({
        by: ["type", "outcome"],
        where: { beneficiary: { categoryId: categoryScope }, visitDate: visitRange },
        _count: { _all: true },
      }),
      db.user.groupBy({
        by: ["status"],
        where: { role: { name: "OFFICER" } },
        _count: { _all: true },
      }),
      db.auditLog.findMany({
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 8,
        select: { id: true, action: true, module: true, createdAt: true, user: { select: { name: true } } },
      }),
      db.beneficiary.findMany({
        where: { categoryId: categoryScope, registrationDate: registrationRange },
        select: { registrationDate: true },
      }),
      db.beneficiaryAssistance.findMany({
        where: { beneficiary: { categoryId: categoryScope }, visitDate: visitRange },
        select: { visitDate: true },
      }),
    ]);

  const assistanceRecords = serviceGroups.reduce((total, group) => total + group._count._all, 0);
  const outcomes = ASSISTANCE_OUTCOME_VALUES.map((outcome) => ({
    outcome,
    label: ASSISTANCE_OUTCOME_LABELS[outcome],
    color: outcomeColors[outcome],
    value: serviceGroups.reduce((total, group) => total + (group.outcome === outcome ? group._count._all : 0), 0),
  }));
  const assistanceProvided = outcomes.find(({ outcome }) => outcome === "PROVIDED")?.value ?? 0;
  const activeOfficers = officerGroups.find(({ status }) => status === "ACTIVE")?._count._all ?? 0;
  const pendingApprovals = officerGroups.find(({ status }) => status === "PENDING_APPROVAL")?._count._all ?? 0;
  const periodName = period === "day" ? "last 14 days" : period === "week" ? "last 8 weeks" : "last 6 months";

  const registrationDates = trendRegistrations.map(({ registrationDate }) => manilaDate.format(registrationDate).slice(0, 10));
  const visitDates = trendVisits.map(({ visitDate }) => calendarDay(visitDate));
  const bucketCount = period === "day" ? 14 : period === "week" ? 8 : 6;
  const trend = Array.from({ length: bucketCount }, (_, index) => {
    const date = period === "day"
      ? new Date(Date.UTC(trendStart.getUTCFullYear(), trendStart.getUTCMonth(), trendStart.getUTCDate() + index))
      : period === "week"
        ? new Date(Date.UTC(trendStart.getUTCFullYear(), trendStart.getUTCMonth(), trendStart.getUTCDate() + index * 7))
        : monthStart(index - 5);
    const key = period === "day"
      ? calendarDay(date)
      : period === "week"
        ? `${calendarDay(date)}:${calendarDay(new Date(date.getTime() + 6 * 86400000))}`
        : calendarDay(date).slice(0, 7);
    const matches = (value: string) => period === "day"
      ? value === key
      : period === "week"
        ? value >= calendarDay(date) && value <= calendarDay(new Date(date.getTime() + 6 * 86400000))
        : value.slice(0, 7) === key;
    return {
      label: period === "day" ? dayLabel.format(date) : period === "week" ? `Week of ${dayLabel.format(date)}` : monthLabel.format(date),
      beneficiaries: registrationDates.filter(matches).length,
      assistance: visitDates.filter(matches).length,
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
    { label: "Beneficiary registrations", value: beneficiaries, hint: "All-time registrations", icon: "beneficiaries", href: "/admin/beneficiaries" },
    { label: "Assistance records", value: assistanceRecords, hint: `Service transactions in the ${periodName}`, icon: "assistance", href: "/admin/assistance" },
    { label: "Assistance provided", value: assistanceProvided, hint: `Successful outcomes in the ${periodName}`, icon: "provided", href: "/admin/assistance" },
    { label: "Active officers", value: activeOfficers, hint: "Staff with system access", icon: "officers", href: "/admin/officers" },
    { label: "Pending approvals", value: pendingApprovals, hint: "Officer accounts awaiting review", icon: "pending", href: "/admin/officers" },
    { label: "Programs & services", value: categories.length, hint: "Configured MSWD categories", icon: "programs", href: "/admin/categories" },
  ];

  return (
    <div className="space-y-6">
      <DashboardHeader title="Administrator dashboard" name={user.name} initialTime={now.toISOString()} href="/admin/categories" action="Manage categories" />

      <AdminDashboardAnalytics
        metrics={metrics}
        trend={trend}
        assistanceTypes={assistanceTypes}
        assistanceOutcomes={outcomes}
        period={period}
        periodLabel={`${period === "day" ? "Last 14 days" : period === "week" ? "Last 8 weeks" : "Last 6 months"} · ${assistanceRecords.toLocaleString("en-PH")} assistance records`}
      />

      <DashboardActivity events={events} />
    </div>
  );
}
