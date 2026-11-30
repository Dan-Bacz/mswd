import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  FileText,
  HandHeart,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/permissions";
import { BeneficiaryDistributionChart } from "@/components/admin/dashboard-charts";
import { AdminDashboardAnalytics, type DashboardMetric, type DashboardTrendPoint, type DashboardTypeSlice } from "@/components/admin/admin-dashboard-analytics";
import { ASSISTANCE_TYPE_LABELS } from "@/lib/assistance";
import { conciseDescription, isPwdCategory } from "@/lib/utils";

const chartPalette = ["#0645AD", "#E31837", "#FFD21F", "#58A5E8", "#8B9CB4", "#168653", "#0B68C5", "#C9A93F", "#7C3AED", "#0891B2"];

function categoryAppearance(name: string, index: number): { icon: LucideIcon; color: string } {
  const normalized = name.toLowerCase();

  if (normalized.includes("senior") || normalized.includes("citizen")) {
    return { icon: UserPlus, color: "#D9A900" };
  }
  if (normalized.includes("pwd") || normalized.includes("disab")) {
    return { icon: HandHeart, color: "#E31837" };
  }
  if (normalized.includes("child") || normalized.includes("youth") || normalized.includes("juvenile")) {
    return { icon: Users, color: "#0645AD" };
  }
  if (normalized.includes("solo parent") || normalized.includes("parent")) {
    return { icon: Users, color: "#168653" };
  }
  if (normalized.includes("indigenous") || normalized.includes("4ps")) {
    return { icon: HandHeart, color: "#58A5E8" };
  }

  return {
    icon: [ClipboardCheck, ShieldCheck, FileText, HandHeart][index % 4],
    color: chartPalette[index % chartPalette.length],
  };
}

function isHiddenDashboardCategory(name: string) {
  return isPwdCategory(name);
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(value);
}

type DashboardPeriod = "all" | "week" | "month";

function getDashboardRange(period: DashboardPeriod, now = new Date()) {
  if (period === "all") return undefined;
  const manilaDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now).replaceAll("/", "-");
  const calendarDate = new Date(`${manilaDate}T00:00:00.000Z`);
  const startCalendar = new Date(calendarDate);

  if (period === "week") {
    const day = startCalendar.getUTCDay();
    startCalendar.setUTCDate(startCalendar.getUTCDate() - (day === 0 ? 6 : day - 1));
  } else {
    startCalendar.setUTCDate(1);
  }

  const endCalendar = new Date(startCalendar);
  if (period === "week") endCalendar.setUTCDate(endCalendar.getUTCDate() + 7);
  else endCalendar.setUTCMonth(endCalendar.getUTCMonth() + 1);

  const dateOnly = (value: Date) => value.toISOString().slice(0, 10);
  return {
    gte: new Date(`${dateOnly(startCalendar)}T00:00:00+08:00`),
    lt: new Date(`${dateOnly(endCalendar)}T00:00:00+08:00`),
  };
}

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ period?: string }> | { period?: string };
}) {
  const user = await requireAdmin();
  const params = await Promise.resolve(searchParams ?? {});
  const period: DashboardPeriod = params.period === "week" || params.period === "month" ? params.period : "all";
  const dateRange = getDashboardRange(period);

  const trendStart = new Date();
  trendStart.setDate(1);
  trendStart.setHours(0, 0, 0, 0);
  trendStart.setMonth(trendStart.getMonth() - 5);

  const allCategories = await db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, description: true } });
  const excludedCategoryIds = allCategories
    .filter((category) => isHiddenDashboardCategory(category.name))
    .map((category) => category.id);
  const excludedFilter = excludedCategoryIds.length ? { notIn: excludedCategoryIds } : undefined;

  const [
    recentActivity,
    systemSettings,
    beneficiaries,
    assistanceRecords,
    assistanceProvided,
    activeOfficers,
    pendingApprovals,
    trendBeneficiaries,
    trendAssistance,
    assistanceTypeGroups,
  ] = await Promise.all([
    db.auditLog.findMany({
      where: dateRange ? { createdAt: dateRange } : undefined,
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    db.systemSetting.findMany({ select: { key: true, value: true } }),
    db.beneficiary.count({
      where: { ...(dateRange ? { registrationDate: dateRange } : {}), ...(excludedCategoryIds.length ? { categoryId: { notIn: excludedCategoryIds } } : {}) },
    }),
    db.beneficiaryAssistance.count({
      where: { ...(dateRange ? { visitDate: dateRange } : {}), beneficiary: { categoryId: excludedFilter ?? undefined } },
    }),
    db.beneficiaryAssistance.count({
      where: { outcome: "PROVIDED", ...(dateRange ? { visitDate: dateRange } : {}), beneficiary: { categoryId: excludedFilter ?? undefined } },
    }),
    db.user.count({ where: { role: { name: "OFFICER" }, status: "ACTIVE" } }),
    db.user.count({ where: { role: { name: "OFFICER" }, status: "PENDING_APPROVAL" } }),
    db.beneficiary.findMany({
      where: { registrationDate: { gte: trendStart }, ...(excludedCategoryIds.length ? { categoryId: { notIn: excludedCategoryIds } } : {}) },
      select: { registrationDate: true },
    }),
    db.beneficiaryAssistance.findMany({
      where: { visitDate: { gte: trendStart }, beneficiary: { categoryId: excludedFilter ?? undefined } },
      select: { visitDate: true },
    }),
    db.beneficiaryAssistance.groupBy({
      by: ["type"],
      where: { ...(dateRange ? { visitDate: dateRange } : {}), beneficiary: { categoryId: excludedFilter ?? undefined } },
      _count: { id: true },
    }),
  ]);

  const categories = allCategories.filter((category) => !isHiddenDashboardCategory(category.name));
  const categoryStats = await Promise.all(
    categories.map(async (category, index) => ({
      id: category.id,
      name: category.name,
      description: category.description,
      color: categoryAppearance(category.name, index).color,
      icon: categoryAppearance(category.name, index).icon,
      beneficiaries: await db.beneficiary.count({
        where: { categoryId: category.id, ...(dateRange ? { registrationDate: dateRange } : {}) },
      }),
      assistance: await db.beneficiaryAssistance.count({
        where: { beneficiary: { categoryId: category.id }, ...(dateRange ? { visitDate: dateRange } : {}) },
      }),
    })),
  );

  const municipality =
    systemSettings.find((setting) =>
      ["municipality", "municipality_name", "municipal_name", "local_government_unit"].includes(setting.key.toLowerCase()),
    )?.value ?? "Municipal Government";
  const now = new Date();
  const manilaHour = Number(
    new Intl.DateTimeFormat("en-PH", { hour: "numeric", hour12: false, timeZone: "Asia/Manila" }).format(now),
  );
  const greeting = manilaHour < 12 ? "Good morning" : manilaHour < 18 ? "Good afternoon" : "Good evening";
  const currentDate = new Intl.DateTimeFormat("en-PH", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(now);

  const periodLabel = period === "week" ? "This week" : period === "month" ? "This month" : "All time";

  const monthBuckets = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(trendStart);
    date.setMonth(trendStart.getMonth() + index);
    return {
      key: date.toISOString().slice(0, 7),
      label: date.toLocaleDateString("en-PH", { month: "short", timeZone: "UTC" }),
    };
  });
  const trend: DashboardTrendPoint[] = monthBuckets.map(({ key, label }) => ({
    label,
    beneficiaries: trendBeneficiaries.filter((item) => item.registrationDate.toISOString().slice(0, 7) === key).length,
    assistance: trendAssistance.filter((item) => item.visitDate.toISOString().slice(0, 7) === key).length,
  }));

  const assistanceTypes: DashboardTypeSlice[] = assistanceTypeGroups
    .map((group, index) => ({
      label: ASSISTANCE_TYPE_LABELS[group.type] ?? group.type.replaceAll("_", " "),
      value: group._count.id,
      color: chartPalette[index % chartPalette.length],
    }))
    .sort((left, right) => right.value - left.value);

  const metrics: DashboardMetric[] = [
    { label: "Total beneficiaries", value: beneficiaries, hint: `${periodLabel} registered records`, icon: "beneficiaries", tone: "blue", href: "/admin/beneficiaries" },
    { label: "Assistance records", value: assistanceRecords, hint: `${periodLabel} service transactions`, icon: "assistance", tone: "violet", href: "/admin/assistance" },
    { label: "Assistance provided", value: assistanceProvided, hint: "Successful outcomes recorded", icon: "provided", tone: "green", href: "/admin/assistance" },
    { label: "Active officers", value: activeOfficers, hint: "Staff with system access", icon: "officers", tone: "gold", href: "/admin/officers" },
    { label: "Pending approvals", value: pendingApprovals, hint: "Officer accounts awaiting review", icon: "pending", tone: "rose", href: "/admin/officers" },
    { label: "Programs & services", value: categories.length, hint: "Active MSWD categories", icon: "programs", tone: "blue", href: "/admin/categories" },
  ];

  const categoryChartData = categoryStats.map((category) => ({
    name: category.name,
    beneficiaries: category.beneficiaries,
    color: category.color,
  }));

  const quickActions = [
    { label: "Register beneficiary", description: "Add a new beneficiary record", href: "/admin/beneficiaries", icon: Users },
    { label: "Open reports", description: "Generate and print reports", href: "/admin/reports", icon: FileText },
    { label: "Manage officers", description: "Accounts, roles & approvals", href: "/admin/officers", icon: ShieldCheck },
    { label: "Programs & services", description: "Categories and assignments", href: "/admin/categories", icon: ClipboardCheck },
  ];

  return (
    <div className="space-y-7">
      <h1 className="sr-only">Administrator dashboard</h1>

      <div className="relative overflow-hidden rounded-[28px] border border-[#1b4d88] bg-[linear-gradient(135deg,#061a38_0%,#0b4599_58%,#0b68c5_100%)] px-6 py-7 text-white shadow-[0_28px_70px_-28px_rgba(7,28,58,0.65)] sm:px-8 sm:py-9">
        <span className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#ffd21f]/20 blur-3xl" />
        <span className="pointer-events-none absolute bottom-[-70px] left-1/3 h-52 w-52 rounded-full bg-cyan-300/10 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/60 bg-white p-1.5 shadow-lg">
              <Image src="/images/new mswd.png" width={400} height={400} alt="MSWD logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[#ffd21f]">
                <Sparkles className="h-4 w-4" /> MSWD command center
              </div>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">{greeting}, {user.name.split(" ")[0]}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-blue-100">
                Full oversight of {municipality} — programs, beneficiaries, assistance, and staff operations.
              </p>
            </div>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100"><CalendarDays className="h-3.5 w-3.5 text-[#ffd21f]" /> Today</p>
              <p className="mt-1 text-sm font-semibold text-white">{currentDate}</p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-white backdrop-blur">{beneficiaries.toLocaleString()} beneficiaries</span>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-white backdrop-blur">{assistanceRecords.toLocaleString()} assistance</span>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-white backdrop-blur">{activeOfficers} officers</span>
              {pendingApprovals > 0 && (
                <Link href="/admin/officers" className="rounded-full border border-[#ffd21f]/50 bg-[#ffd21f]/20 px-3 py-1.5 text-[#ffe9a8] backdrop-blur transition hover:bg-[#ffd21f]/30">
                  {pendingApprovals} pending approval{pendingApprovals === 1 ? "" : "s"}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      <AdminDashboardAnalytics metrics={metrics} trend={trend} assistanceTypes={assistanceTypes} />

      <section className="dashboard-panel rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_20px_45px_-30px_rgba(9,44,92,0.45)] sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">Programs &amp; services</p>
            <h2 className="mt-1 text-lg font-bold text-[#0B1C3A]">Category overview</h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <form method="get" className="flex items-center gap-2">
              <label htmlFor="dashboard-period" className="text-xs font-semibold text-[#405B80]">Show</label>
              <select id="dashboard-period" name="period" defaultValue={period} className="h-9 rounded-lg border border-[#DCE3EE] bg-white px-2 text-xs font-semibold text-[#405B80] focus:border-[#0645AD] focus:outline-none">
                <option value="all">All time</option>
                <option value="week">This week</option>
                <option value="month">This month</option>
              </select>
              <button type="submit" className="h-9 rounded-lg bg-[#0645AD] px-3 text-xs font-semibold text-white transition hover:bg-[#073783]">Apply</button>
            </form>
            <Link href="/admin/categories" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0645AD] transition hover:gap-2">Manage programs <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
        </div>
        {categoryStats.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categoryStats.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.id}
                  href={`/admin/beneficiaries?categoryId=${encodeURIComponent(category.id)}`}
                  className="group relative flex min-h-40 flex-col overflow-hidden rounded-2xl border border-[#DCE7F5] bg-white p-5 shadow-[0_18px_45px_-28px_rgba(7,28,58,0.65)] transition duration-200 hover:-translate-y-1 hover:border-[#0B68C5] hover:shadow-[0_24px_48px_-26px_rgba(7,28,58,0.55)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C9A93F]/35"
                >
                  <span className="absolute right-0 top-0 h-24 w-24 rounded-full opacity-10 blur-2xl transition group-hover:opacity-20" style={{ backgroundColor: category.color }} />
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: `${category.color}1A`, color: category.color }}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <ChevronRight className="h-5 w-5 text-[#8CA2BF] transition group-hover:translate-x-1 group-hover:text-[#A88724]" />
                  </div>
                  <div className="mt-4">
                    <h3 className="text-base font-bold text-[#071C3A]">{category.name}</h3>
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#6480A9]">
                      {conciseDescription(category.description, "View beneficiaries enrolled in this program.")}
                    </p>
                  </div>
                  <div className="mt-auto flex items-center gap-4 pt-4 text-xs font-semibold text-[#405B80]">
                    <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" style={{ color: category.color }} />{category.beneficiaries.toLocaleString()} beneficiaries</span>
                    <span className="inline-flex items-center gap-1.5"><HandHeart className="h-3.5 w-3.5" style={{ color: category.color }} />{category.assistance.toLocaleString()} assistance</span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-[#B8C9DF] p-6 text-center text-sm text-[#6480A9]">
            No programs are configured yet. Add a category to get started.
          </p>
        )}
      </section>

      <div className="grid gap-5 xl:grid-cols-5">
        <section className="dashboard-panel rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_20px_45px_-30px_rgba(9,44,92,0.45)] sm:p-6 xl:col-span-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">Distribution</p>
          <h2 className="mt-1 text-lg font-bold text-[#0B1C3A]">Beneficiaries by program</h2>
          <p className="mt-1 text-xs text-[#6480A9]">{periodLabel.toLowerCase()} registrations across categories</p>
          <div className="mt-4">
            <BeneficiaryDistributionChart categories={categoryChartData} />
          </div>
        </section>

        <section className="dashboard-panel rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_20px_45px_-30px_rgba(9,44,92,0.45)] sm:p-6 xl:col-span-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">Activity feed</p>
              <h2 className="mt-1 text-lg font-bold text-[#0B1C3A]">Recent system activity</h2>
            </div>
            <Link href="/admin/notifications" className="text-xs font-semibold text-[#0645AD] transition hover:underline">View all</Link>
          </div>
          {recentActivity.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {recentActivity.map((activity) => (
                <li key={activity.id} className="flex gap-3 rounded-xl border border-[#EEF2F8] bg-[#FAFBFD] px-4 py-3 transition hover:border-[#DCE7F5] hover:bg-white">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0645AD]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#173B70]">{activity.action}</p>
                    <p className="mt-0.5 text-[11px] text-[#6480A9]">
                      {activity.module} · {activity.user?.name ?? "System"} · {formatDate(activity.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-[#D9E5F5] p-6 text-center text-xs text-[#6480A9]">
              No recent activities have been recorded.
            </p>
          )}
        </section>
      </div>

      <section aria-label="Quick actions">
        <div className="mb-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">Shortcuts</p>
          <h2 className="mt-1 text-lg font-bold text-[#0B1C3A]">Quick actions</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map(({ label, description, href, icon: Icon }) => (
            <Link
              key={label}
              href={href}
              className="dashboard-shine group flex items-center gap-4 rounded-2xl border border-[#DCE7F5] bg-white p-5 shadow-[0_18px_45px_-28px_rgba(7,28,58,0.6)] transition duration-200 hover:-translate-y-1 hover:border-[#0B68C5] hover:shadow-[0_24px_48px_-26px_rgba(7,28,58,0.55)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C9A93F]/35"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#071C3A] text-[#F2D36B] shadow-lg transition group-hover:scale-105">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-[#071C3A]">{label}</span>
                <span className="mt-0.5 block truncate text-xs text-[#6480A9]">{description}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#8CA2BF] transition group-hover:translate-x-1 group-hover:text-[#A88724]" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
