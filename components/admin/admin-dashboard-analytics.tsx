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
  beneficiaries: "border-[#C8DCF5] bg-white text-[#0F2748]",
  assistance: "border-[#C8DCF5] bg-white text-[#0F2748]",
  provided: "border-[#C8DCF5] bg-white text-[#0F2748]",
  officers: "border-[#C8DCF5] bg-white text-[#0F2748]",
  pending: "border-[#C8DCF5] bg-white text-[#0F2748]",
  programs: "border-[#C8DCF5] bg-white text-[#0F2748]",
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
      <Link href={metric.href} className={`${styles.metricCard} relative block h-full overflow-hidden rounded-2xl border p-5 shadow-[0_12px_28px_-22px_rgba(15,52,102,0.8)] transition hover:-translate-y-1 hover:border-[#8EB6E8] hover:shadow-[0_20px_34px_-22px_rgba(15,52,102,0.65)] ${tone}`}>
        <div className="absolute -right-8 -top-10 size-28 rounded-full bg-[#EAF3FF]" aria-hidden="true" />
        <span className="relative flex items-start justify-between gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F1FF] text-[#245AA4] shadow-sm [&>svg]:h-5 [&>svg]:w-5"><Icon aria-hidden="true" /></span>
          <span className="rounded-full border border-[#D9E4F2] bg-[#F8FBFF] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#5E7693]">Live</span>
        </span>
        <span className="relative mt-5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#58708D]">{metric.label}</span>
        <span className="relative mt-1 block wrap-anywhere text-3xl font-black tracking-tight text-[#0F2748]">{number.format(metric.value)}</span>
        <span className="relative mt-1 block max-w-[18rem] text-xs font-medium text-[#6B7F99]">{metric.hint}</span>
        <ArrowUpRight className="absolute bottom-5 right-5 size-4 text-[#6282A8]" aria-hidden="true" />
      </Link>
    </div>
  );
}

function MonthlyChart({ trend, period }: { trend: TrendPoint[]; period: AnalyticsPeriod }) {
  const maximum = Math.max(4, ...trend.flatMap((month) => [month.beneficiaries, month.assistance]));
  const chartWidth = 720;
  const chartHeight = 190;
  const chartTop = 14;
  const chartBottom = 158;
  const chartRange = chartBottom - chartTop;
  const pointX = (index: number) => trend.length <= 1 ? chartWidth / 2 : index / (trend.length - 1) * chartWidth;
  const pointY = (value: number) => chartBottom - value / maximum * chartRange;
  const points = (key: keyof Omit<TrendPoint, "label">) => trend.map((item, index) => `${pointX(index)},${pointY(item[key])}`).join(" ");
  const yTicks = [maximum, Math.round(maximum / 2), 0];

  return (
    <figure className={styles.panel}>
      <figcaption className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#0F2748]">Registrations and assistance</h3>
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

      <div className="mt-5 overflow-hidden rounded-xl border border-[#E0EAF6] bg-[#FBFDFF] px-2 pt-3 sm:px-4">
        <div className="h-56 min-w-0">
          <svg viewBox={`0 0 ${chartWidth} 205`} className="h-full w-full" role="img" aria-label={`${period} registrations and assistance trend`}>
            {yTicks.map((tick, index) => {
              const y = chartTop + index * (chartRange / 2);
              return <g key={tick}><line x1="0" x2={chartWidth} y1={y} y2={y} stroke="#DCE7F5" strokeDasharray="3 5" /><text x="4" y={y - 5} fill="#7184A0" fontSize="11">{compactNumber.format(tick)}</text></g>;
            })}
            <polygon points={`0,${chartBottom} ${points("beneficiaries")} ${chartWidth},${chartBottom}`} fill="#2F80ED" opacity="0.1" />
            <polyline points={points("beneficiaries")} fill="none" stroke="#1672E8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={points("assistance")} fill="none" stroke="#42B8A3" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            {trend.map((item, index) => <g key={item.label}>
              <circle cx={pointX(index)} cy={pointY(item.beneficiaries)} r="5" fill="#1672E8" stroke="white" strokeWidth="3" />
              <circle cx={pointX(index)} cy={pointY(item.assistance)} r="5" fill="#42B8A3" stroke="white" strokeWidth="3" />
              <text x={pointX(index)} y="190" textAnchor="middle" fill="#526B89" fontSize="11">{item.label}</text>
            </g>)}
          </svg>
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

function AssistanceDonut({ data, period }: { data: BarDatum[]; period: string }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let cursor = 0;
  const segments = data.map((item) => {
    const start = total ? cursor / total * 100 : 0;
    cursor += item.value;
    return `${item.color} ${start}% ${total ? cursor / total * 100 : 0}%`;
  });

  return (
    <figure className={styles.panel}>
      <figcaption>
        <h3 className="text-lg font-bold text-[#0F2748]">Assistance type summary</h3>
        <p className="mt-1 text-sm text-[#6B7F99]">{period}</p>
      </figcaption>
      {data.length ? <>
        <div className="mt-5 grid items-center gap-5 min-[520px]:grid-cols-[minmax(150px,0.9fr)_minmax(0,1.1fr)]">
          <div className="mx-auto grid size-36 place-items-center rounded-full" style={{ background: `conic-gradient(${segments.join(", ")})` }} role="img" aria-label={`${total} assistance records by type`}>
            <div className="grid size-20 place-items-center rounded-full bg-white text-center shadow-inner"><span className="text-2xl font-black text-[#0F2748]">{number.format(total)}</span><span className="text-[9px] font-bold uppercase tracking-wider text-[#6B7F99]">Records</span></div>
          </div>
          <ul className="space-y-3">
            {data.map((item) => <li key={item.label} className="flex items-center justify-between gap-3 text-xs"><span className="flex min-w-0 items-center gap-2 text-[#405B80]"><span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} /> <span className="truncate">{item.label}</span></span><span className="font-bold tabular-nums text-[#0F2748]">{number.format(item.value)}</span></li>)}
          </ul>
        </div>
      </> : <p className="mt-5 rounded-xl border border-dashed border-[#C9D9EB] px-4 py-6 text-sm text-[#6B7F99]">No assistance records in this period.</p>}
    </figure>
  );
}

function AssistanceBars({ title, period, data }: { title: string; period: string; data: BarDatum[] }) {
  const maximum = Math.max(1, ...data.map(({ value }) => value));

  return (
    <figure className={styles.panel}>
      <figcaption>
        <h3 className="text-lg font-bold text-[#0F2748]">{title}</h3>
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
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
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
      <div className="grid items-start gap-5 lg:grid-cols-[1.2fr_0.9fr_0.9fr]">
        <MonthlyChart trend={trend} period={period} />
        <AssistanceDonut period={periodLabel} data={assistanceTypes} />
        <AssistanceBars title="Transaction summary" period={periodLabel} data={assistanceOutcomes} />
      </div>
    </section>
  );
}
