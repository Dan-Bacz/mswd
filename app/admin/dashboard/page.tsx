import { AdminDashboardAnalytics, type DashboardMetric } from "@/components/admin/admin-dashboard-analytics";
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

export default async function AdminDashboardPage() {
  const user = await requireAdmin();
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
  const trendStart = monthStart(-5);
  const trendEnd = monthStart(1);

  const [beneficiaries, serviceGroups, officerGroups, auditLog, trendRegistrations, trendVisits] =
    await Promise.all([
      db.beneficiary.count({
        where: { categoryId: categoryScope },
      }),
      db.beneficiaryAssistance.groupBy({
        by: ["type", "outcome"],
        where: { beneficiary: { categoryId: categoryScope } },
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
        where: { categoryId: categoryScope, registrationDate: { gte: localMidnight(trendStart), lt: localMidnight(trendEnd) } },
        select: { registrationDate: true },
      }),
      db.beneficiaryAssistance.findMany({
        where: { beneficiary: { categoryId: categoryScope }, visitDate: { gte: trendStart, lt: trendEnd } },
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
    { label: "Beneficiary registrations", value: beneficiaries, hint: "All-time registrations", icon: "beneficiaries", href: "/admin/beneficiaries" },
    { label: "Assistance records", value: assistanceRecords, hint: "All-time service transactions", icon: "assistance", href: "/admin/assistance" },
    { label: "Assistance provided", value: assistanceProvided, hint: "Successful outcomes recorded", icon: "provided", href: "/admin/assistance" },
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
        periodLabel={`All time ? ${assistanceRecords.toLocaleString("en-PH")} records`}
      />

      <DashboardActivity events={events} />
    </div>
  );
}
