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
const monthYearLabel = new Intl.DateTimeFormat("en-PH", { month: "long", year: "numeric", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });
const weekdayDateLabel = new Intl.DateTimeFormat("en-PH", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const manilaHour = new Intl.DateTimeFormat("en-PH", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Manila" });
const outcomeColors = {
  PROVIDED: "#2dcdb0",
  REFERRED: "#609af3",
  FOLLOW_UP: "#f2ba57",
  NOT_PROVIDED: "#ed829d",
};

function calendarDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

function officeHour(date: Date) {
  return Number(manilaHour.format(date));
}

function hourRangeLabel(startHour: number) {
  const endHour = startHour + 1;
  const formatHour = (hour: number) => {
    const suffix = hour >= 12 ? "PM" : "AM";
    const display = hour % 12 || 12;
    return `${display} ${suffix}`;
  };
  return `${formatHour(startHour)}–${formatHour(endHour)}`;
}

function localMidnight(date: Date) {
  return new Date(`${calendarDay(date)}T00:00:00+08:00`);
}

function startOfWeek(date: Date) {
  const day = date.getUTCDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + mondayOffset));
}

function parseSelectedDate(value: string | undefined, period: AnalyticsPeriod, fallback: Date) {
  const match = period === "month" ? /^(\d{4})-(\d{2})$/.exec(value ?? "") : /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return fallback;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = period === "month" ? 1 : Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return fallback;
  return date;
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string | string[]; date?: string | string[] }>;
}) {
  const user = await requireAdmin();
  const { period: requestedPeriod, date: requestedDate } = await searchParams;
  const periodValue = Array.isArray(requestedPeriod) ? requestedPeriod[0] : requestedPeriod;
  const period: AnalyticsPeriod = periodValue === "day" || periodValue === "week" || periodValue === "month" ? periodValue : "month";
  const dateValue = Array.isArray(requestedDate) ? requestedDate[0] : requestedDate;
  const now = new Date();
  const today = new Date(`${manilaDate.format(now)}T00:00:00Z`);

  const categories = (await db.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  })).filter(({ name }) => !isPwdCategory(name));
  const categoryScope = { in: categories.map(({ id }) => id) };
  const selectedDateValue = parseSelectedDate(dateValue, period, today);
  const selectedDate = period === "month"
    ? `${selectedDateValue.getUTCFullYear()}-${String(selectedDateValue.getUTCMonth() + 1).padStart(2, "0")}`
    : calendarDay(selectedDateValue);
  const weekStart = startOfWeek(selectedDateValue);
  const currentWeekStart = startOfWeek(today);
  const previousWeekStart = new Date(Date.UTC(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate() - 7));
  const currentWeekDate = calendarDay(currentWeekStart);
  const previousWeekDate = calendarDay(previousWeekStart);
  const isCurrentWeek = weekStart.getTime() === currentWeekStart.getTime();
  const previousDayDate = calendarDay(new Date(Date.UTC(selectedDateValue.getUTCFullYear(), selectedDateValue.getUTCMonth(), selectedDateValue.getUTCDate() - 1)));
  const currentDayDate = calendarDay(today);
  const previousMonthStart = new Date(Date.UTC(selectedDateValue.getUTCFullYear(), selectedDateValue.getUTCMonth() - 1, 1));
  const previousMonthDate = `${previousMonthStart.getUTCFullYear()}-${String(previousMonthStart.getUTCMonth() + 1).padStart(2, "0")}`;
  const currentMonthDate = `${today.getUTCFullYear()}-${String(today.getUTCMonth() + 1).padStart(2, "0")}`;
  const isCurrentDay = calendarDay(selectedDateValue) === currentDayDate;
  const isCurrentMonth = selectedDate === currentMonthDate;
  const selectedWeekEnd = new Date(Date.UTC(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate() + 4));
  const selectedWeekLabel = `${weekdayDateLabel.format(weekStart)} – ${weekdayDateLabel.format(selectedWeekEnd)}`;
  const trendStart = period === "day"
    ? selectedDateValue
    : period === "week"
      ? weekStart
      : new Date(Date.UTC(selectedDateValue.getUTCFullYear(), selectedDateValue.getUTCMonth(), 1));
  const trendEnd = period === "day"
    ? new Date(Date.UTC(selectedDateValue.getUTCFullYear(), selectedDateValue.getUTCMonth(), selectedDateValue.getUTCDate() + 1))
    : period === "week"
      ? new Date(Date.UTC(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate() + 5))
      : new Date(Date.UTC(selectedDateValue.getUTCFullYear(), selectedDateValue.getUTCMonth() + 1, 1));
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
        where: period === "day"
          ? { beneficiary: { categoryId: categoryScope }, createdAt: { gte: localMidnight(trendStart), lt: localMidnight(trendEnd) } }
          : { beneficiary: { categoryId: categoryScope }, visitDate: visitRange },
        select: { visitDate: true, createdAt: true },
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
  const periodName = period === "day" ? "today" : period === "week" ? "this Monday–Friday week" : "the selected month";

  const registrationDates = trendRegistrations.map(({ registrationDate }) => manilaDate.format(registrationDate).slice(0, 10));
  const visitDates = trendVisits.map(({ visitDate, createdAt }) => ({ date: calendarDay(visitDate), hour: officeHour(createdAt) }));
  const bucketCount = period === "week" ? 5 : 1;
  const trend = period === "day"
    ? Array.from({ length: 10 }, (_, index) => {
      const hour = index + 7;
      return {
        label: hourRangeLabel(hour),
        beneficiaries: trendRegistrations.filter(({ registrationDate }) => officeHour(registrationDate) === hour).length,
        assistance: visitDates.filter(({ hour: visitHour }) => visitHour === hour).length,
      };
    })
    : Array.from({ length: bucketCount }, (_, index) => {
    const date = period === "week"
      ? new Date(Date.UTC(trendStart.getUTCFullYear(), trendStart.getUTCMonth(), trendStart.getUTCDate() + index))
      : new Date(Date.UTC(trendStart.getUTCFullYear(), trendStart.getUTCMonth() + index, 1));
    const key = period === "week" ? calendarDay(date) : calendarDay(date).slice(0, 7);
    const matches = (value: string) => period === "week" ? value === key : value.slice(0, 7) === key;
    return {
      label: period === "week" ? weekdayDateLabel.format(date) : monthYearLabel.format(date),
      beneficiaries: registrationDates.filter(matches).length,
      assistance: visitDates.filter(({ date: visitDate }) => matches(visitDate)).length,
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
        previousDayDate={previousDayDate}
        currentDayDate={currentDayDate}
        isCurrentDay={isCurrentDay}
        previousMonthDate={previousMonthDate}
        currentMonthDate={currentMonthDate}
        isCurrentMonth={isCurrentMonth}
        previousWeekDate={previousWeekDate}
        currentWeekDate={currentWeekDate}
        isCurrentWeek={isCurrentWeek}
        periodLabel={`${period === "day" ? "Today" : period === "week" ? selectedWeekLabel : monthYearLabel.format(selectedDateValue)} · ${assistanceRecords.toLocaleString("en-PH")} assistance records`}
      />

      <DashboardActivity events={events} />
    </div>
  );
}
