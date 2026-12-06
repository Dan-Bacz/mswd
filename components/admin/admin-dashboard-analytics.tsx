import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowUpRight, ClipboardCheck, Clock, HandHeart, Layers3, ShieldCheck, Users } from "lucide-react";
import { DashboardLiveRefresh } from "@/components/admin/dashboard-live-refresh";
import styles from "./admin-dashboard-analytics.module.css";

const metricIcons = {
  beneficiaries: Users,
  assistance: ClipboardCheck,
  provided: HandHeart,
  officers: ShieldCheck,
  pending: Clock,
  programs: Layers3,
};

const metricTones = {
  beneficiaries: "border-[#5F9BEA] bg-gradient-to-br from-[#B9D7FF] via-[#A8C8F1] to-[#8FB8EE] text-blue-950",
  assistance: "border-[#5F9BEA] bg-gradient-to-br from-[#B9D7FF] via-[#A8C8F1] to-[#8FB8EE] text-blue-950",
  provided: "border-[#5F9BEA] bg-gradient-to-br from-[#B9D7FF] via-[#A8C8F1] to-[#8FB8EE] text-blue-950",
  officers: "border-[#5F9BEA] bg-gradient-to-br from-[#B9D7FF] via-[#A8C8F1] to-[#8FB8EE] text-blue-950",
  pending: "border-[#5F9BEA] bg-gradient-to-br from-[#B9D7FF] via-[#A8C8F1] to-[#8FB8EE] text-blue-950",
  programs: "border-[#5F9BEA] bg-gradient-to-br from-[#B9D7FF] via-[#A8C8F1] to-[#8FB8EE] text-blue-950",
} as const;

export type DashboardMetric = {
  label: string;
  value: number;
  hint: string;
  icon: keyof typeof metricIcons;
  href: string;
};

type TrendPoint = { label: string; beneficiaries: number; assistance: number };
type BarDatum = { label: string; value: number; color: string };
export type AnalyticsPeriod = "day" | "week" | "month";

const number = new Intl.NumberFormat("en-PH");
const compactNumber = new Intl.NumberFormat("en-PH", { notation: "compact", maximumFractionDigits: 1 });
const series = [
  { key: "beneficiaries", label: "Beneficiary registrations", color: "#4f86f7" },
  { key: "assistance", label: "Assistance records", color: "#2dcdb0" },
] as const;

function MetricCard({ metric, index }: { metric: DashboardMetric; index: number }) {
  const Icon = metricIcons[metric.icon];
  const tone = metricTones[metric.icon];

  return (
    <div
      className={styles.metricEntrance}
      style={{ "--delay": `${index * 55}ms` } as CSSProperties}
    >
      <Link href={metric.href} className={`${styles.metricCard} dashboard-3d-card dashboard-shine relative block h-full overflow-hidden rounded-[1.5rem] border p-5 shadow-[0_22px_42px_-32px_rgba(9,44,92,0.7)] transition hover:-translate-y-1 hover:shadow-[0_28px_52px_-30px_rgba(9,44,92,0.55)] ${tone}`}>
        <div className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-current opacity-[0.1] blur-xl" aria-hidden="true" />
        <span className="relative flex items-start justify-between gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 shadow-sm [&>svg]:h-5 [&>svg]:w-5"><Icon aria-hidden="true" /></span>
          <span className="rounded-full bg-white/70 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] opacity-70">Live</span>
        </span>
        <span className="relative mt-5 block text-xs font-bold uppercase tracking-wide text-blue-900/75">{metric.label}</span>
        <span className="relative mt-1 block wrap-anywhere text-3xl font-black tracking-tight text-[#0B1A3E]">{number.format(metric.value)}</span>
        <span className="relative mt-1 block text-xs font-medium text-blue-900/70">{metric.hint}</span>
        <ArrowUpRight className="absolute bottom-5 right-5 size-4 text-current opacity-50" aria-hidden="true" />
      </Link>
    </div>
  );
}

function MonthlyChart({ trend, period }: { trend: TrendPoint[]; period: AnalyticsPeriod }) {
  const maximum = Math.max(4, ...trend.flatMap((month) => [month.beneficiaries, month.assistance]));
  const magnitude = 10 ** Math.floor(Math.log10(maximum));
  const axisStep = maximum <= 10 ? 1 : magnitude;
  const ceiling = Math.ceil(maximum / (axisStep * 2)) * axisStep * 2;

  return (
    <figure className={styles.panel}>
      <figcaption className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#0B1A3E]">Registrations and assistance</h3>
          <p className="mt-1 text-sm text-[#6480A9]">{period === "day" ? "Hourly registrations and assistance" : period === "week" ? "Monday–Friday only" : "Selected month only"}</p>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[#405B80]">
          {series.map(({ key, label, color }) => (
            <li key={key} className="flex items-center gap-2">
              <span className="size-2.5 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </figcaption>

      <div className={styles.monthlyChart}>
        <div className={styles.axis} aria-hidden="true">
          {[ceiling, ceiling / 2, 0].map((tick) => <span key={tick}>{compactNumber.format(tick)}</span>)}
        </div>
        <div className={styles.plot}>
          <ol className={styles.months} style={{ "--bucket-count": trend.length } as CSSProperties} aria-label={`${period} record counts`}>
            {trend.map((month, monthIndex) => (
              <li key={month.label} className={styles.month}>
                <div className={styles.columns}>
                  {series.map(({ key, label, color }, seriesIndex) => {
                    const count = month[key];
                    const fullCount = `${label}: ${number.format(count)}`;
                    return (
                      <div
                        key={key}
                        className={styles.columnSlot}
                        style={{
                          "--size": `${count / ceiling * 100}%`,
                          "--bar-color": color,
                          "--delay": `${monthIndex * 65 + seriesIndex * 90}ms`,
                        } as CSSProperties}
                        title={fullCount}
                      >
                        <span className="sr-only">{fullCount}</span>
                        <span className={styles.columnValue} aria-hidden="true">{compactNumber.format(count)}</span>
                        {count > 0 && <span className={styles.column} aria-hidden="true" />}
                      </div>
                    );
                  })}
                </div>
                <span className={styles.monthLabel}>{month.label}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <details className="mt-4 border-t border-[#DCE7F5] pt-3 text-sm text-[#405B80]">
        <summary className="w-fit cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599]">View {period} counts</summary>
        <table className="mt-3 w-full text-left text-xs tabular-nums sm:text-sm">
          <thead>
            <tr>
              <th scope="col" className="pb-2 pr-2">{period === "day" ? "Hour" : period === "week" ? "Date" : "Month"}</th>
              <th scope="col" className="pb-2 text-right">Registrations</th>
              <th scope="col" className="pb-2 pl-2 text-right">Assistance</th>
            </tr>
          </thead>
          <tbody>
            {trend.map((month) => (
              <tr key={month.label} className="border-t border-[#E8EEF6]">
                <th scope="row" className="py-2 pr-2 font-medium">{month.label}</th>
                <td className="text-right">{number.format(month.beneficiaries)}</td>
                <td className="pl-2 text-right">{number.format(month.assistance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

function AssistanceBars({ title, period, data }: { title: string; period: string; data: BarDatum[] }) {
  const maximum = Math.max(1, ...data.map(({ value }) => value));

  return (
    <figure className={styles.panel}>
      <figcaption>
        <h3 className="text-lg font-bold text-[#0B1A3E]">{title}</h3>
        <p className="mt-1 text-sm text-[#6480A9]">{period}</p>
      </figcaption>
      {data.length ? (
        <ul className="mt-5 space-y-4">
          {data.map(({ label, value, color }, index) => (
            <li key={label}>
              <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
                <span className="text-[#405B80]">{label}</span>
                <span className="shrink-0 font-bold tabular-nums text-[#0B1A3E]">{number.format(value)}</span>
              </div>
              <div className={styles.track} aria-hidden="true">
                {value > 0 && (
                  <span
                    className={styles.horizontalBar}
                    style={{
                      "--size": `${value / maximum * 100}%`,
                      "--bar-color": color,
                      "--delay": `${index * 45}ms`,
                    } as CSSProperties}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 rounded-xl border border-dashed border-[#C9D9EB] px-4 py-6 text-sm text-[#6480A9]">
          No assistance records in this period.
        </p>
      )}
    </figure>
  );
}

export function AdminDashboardAnalytics({
  metrics,
  trend,
  assistanceTypes,
  assistanceOutcomes,
  period,
  previousDayDate,
  currentDayDate,
  isCurrentDay,
  previousMonthDate,
  currentMonthDate,
  isCurrentMonth,
  previousWeekDate,
  currentWeekDate,
  isCurrentWeek,
  periodLabel,
}: {
  metrics: DashboardMetric[];
  trend: TrendPoint[];
  assistanceTypes: BarDatum[];
  assistanceOutcomes: BarDatum[];
  period: AnalyticsPeriod;
  previousDayDate: string;
  currentDayDate: string;
  isCurrentDay: boolean;
  previousMonthDate: string;
  currentMonthDate: string;
  isCurrentMonth: boolean;
  previousWeekDate: string;
  currentWeekDate: string;
  isCurrentWeek: boolean;
  periodLabel: string;
}) {
  return (
    <section className="space-y-5" aria-labelledby="admin-analytics">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="admin-analytics" className="text-xl font-bold text-[#0B1A3E]">Admin analytics</h2><DashboardLiveRefresh /></div>
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-3">
        {metrics.map((metric, index) => <MetricCard key={metric.label} metric={metric} index={index} />)}
      </div>
      <nav aria-label="Analytics period" className="flex flex-wrap gap-2">
        {[{ id: "day", label: "By day" }, { id: "week", label: "By week" }, { id: "month", label: "By month" }]
          .filter((option) => !((period === "day" || period === "week") && option.id === "month"))
          .map((option) => (
          <Link key={option.id} href={`/admin/dashboard?period=${option.id}`} aria-current={period === option.id ? "page" : undefined} className="rounded-lg border border-[#B8C9DF] px-4 py-2 text-sm font-semibold text-[#0B4599] hover:bg-[#EEF6FF] aria-[current=page]:border-[#0B4599] aria-[current=page]:bg-[#0B4599] aria-[current=page]:text-white">
            {option.label}
          </Link>
        ))}
      </nav>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DCE7F5] bg-[#F7FAFE] p-3">
        {period === "month" ? (
          <div className="flex flex-wrap items-center gap-2" aria-label="Month navigation">
            <Link href={`/admin/dashboard?period=month&date=${previousMonthDate}`} className="inline-flex h-10 items-center rounded-lg border border-[#B8C9DF] bg-white px-4 text-sm font-semibold text-[#0B4599] transition hover:border-[#0B4599] hover:bg-[#EEF6FF]">Previous month</Link>
            <Link href={`/admin/dashboard?period=month&date=${currentMonthDate}`} aria-current={isCurrentMonth ? "page" : undefined} className="inline-flex h-10 items-center rounded-lg border border-[#0B4599] bg-[#0B4599] px-4 text-sm font-semibold text-white transition hover:bg-[#172B4D] aria-[current=page]:opacity-60">Current month</Link>
          </div>
        ) : period === "week" ? (
          <div className="flex flex-wrap items-center gap-2" aria-label="Week navigation">
            <Link href={`/admin/dashboard?period=week&date=${previousWeekDate}`} className="inline-flex h-10 items-center rounded-lg border border-[#B8C9DF] bg-white px-4 text-sm font-semibold text-[#0B4599] transition hover:border-[#0B4599] hover:bg-[#EEF6FF]">
              Previous week
            </Link>
            <Link href={`/admin/dashboard?period=week&date=${currentWeekDate}`} aria-current={isCurrentWeek ? "page" : undefined} className="inline-flex h-10 items-center rounded-lg border border-[#0B4599] bg-[#0B4599] px-4 text-sm font-semibold text-white transition hover:bg-[#172B4D] aria-[current=page]:opacity-60">
              Current week
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2" aria-label="Day navigation">
            <Link href={`/admin/dashboard?period=day&date=${previousDayDate}`} className="inline-flex h-10 items-center rounded-lg border border-[#B8C9DF] bg-white px-4 text-sm font-semibold text-[#0B4599] transition hover:border-[#0B4599] hover:bg-[#EEF6FF]">Previous day</Link>
            <Link href={`/admin/dashboard?period=day&date=${currentDayDate}`} aria-current={isCurrentDay ? "page" : undefined} className="inline-flex h-10 items-center rounded-lg border border-[#0B4599] bg-[#0B4599] px-4 text-sm font-semibold text-white transition hover:bg-[#172B4D] aria-[current=page]:opacity-60">Current day</Link>
          </div>
        )}
      </div>
      <MonthlyChart trend={trend} period={period} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <AssistanceBars title="Assistance by type" period={periodLabel} data={assistanceTypes} />
        <AssistanceBars title="Assistance outcomes" period={periodLabel} data={assistanceOutcomes} />
      </div>
    </section>
  );
}
