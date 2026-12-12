import Link from "next/link";
import type { CSSProperties } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { DashboardLiveRefresh } from "@/components/admin/dashboard-live-refresh";
import { AdminDashboardMetricCard } from "@/components/admin/admin-dashboard-metric-card";
import styles from "./admin-dashboard-analytics.module.css";

export type DashboardMetric = {
  label: string;
  value: number;
  hint: string;
  icon: "beneficiaries" | "assistance" | "provided" | "officers" | "pending" | "programs";
  href: string;
};

type TrendPoint = { label: string; beneficiaries: number; assistance: number };
type BarDatum = { label: string; value: number; color: string };
export type AnalyticsPeriod = "day" | "week" | "month";

const number = new Intl.NumberFormat("en-PH");
const compactNumber = new Intl.NumberFormat("en-PH", { notation: "compact", maximumFractionDigits: 1 });
const series = [
  { key: "beneficiaries", label: "Beneficiary registrations", color: "#2563EB" },
  { key: "assistance", label: "Assistance records", color: "#0F9D8A" },
] as const;

function MonthlyChart({ trend, period }: { trend: TrendPoint[]; period: AnalyticsPeriod }) {
  const maximum = Math.max(4, ...trend.flatMap((month) => [month.beneficiaries, month.assistance]));
  const hasRecords = trend.some((item) => item.beneficiaries > 0 || item.assistance > 0);
  const chartWidth = 720;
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

      <div className="mt-4 flex min-h-56 items-center overflow-hidden rounded-xl border border-[#E8EDF4] bg-[#FBFCFE] px-2 py-3 sm:px-4">
        {hasRecords ? (
          <div className="h-52 min-w-0 w-full">
            <svg viewBox={`0 0 ${chartWidth} 205`} className="h-full w-full" role="img" aria-label={`${period} registrations and assistance trend`}>
              {yTicks.map((tick, index) => {
                const y = chartTop + index * (chartRange / 2);
                return <g key={`${tick}-${index}`}><line x1="0" x2={chartWidth} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray="3 5" /><text x="4" y={y - 5} fill="#64748B" fontSize="11">{compactNumber.format(tick)}</text></g>;
              })}
              {trend.length > 1 && <polygon points={`0,${chartBottom} ${points("beneficiaries")} ${chartWidth},${chartBottom}`} fill="#2563EB" opacity="0.08" />}
              {trend.length > 1 && <polyline points={points("beneficiaries")} fill="none" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
              {trend.length > 1 && <polyline points={points("assistance")} fill="none" stroke="#0F9D8A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
              {trend.map((item, index) => <g key={item.label}>
                <circle cx={pointX(index)} cy={pointY(item.beneficiaries)} r="4" fill="#2563EB" stroke="white" strokeWidth="2" />
                <circle cx={pointX(index)} cy={pointY(item.assistance)} r="4" fill="#0F9D8A" stroke="white" strokeWidth="2" />
                <text x={pointX(index)} y="190" textAnchor="middle" fill="#64748B" fontSize="11">{item.label}</text>
              </g>)}
            </svg>
          </div>
        ) : (
          <p className="w-full py-8 text-center text-sm text-[#64748B]">No registration or assistance records in this period.</p>
        )}
      </div>
      <details className="mt-4 border-t border-[#DCE7F5] pt-3 text-sm text-[#405B80]">
        <summary className="w-fit cursor-pointer font-semibold text-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]">View {period} counts</summary>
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

function AssistanceTypeSummary({ data, period }: { data: BarDatum[]; period: string }) {
  const maximum = Math.max(1, ...data.map(({ value }) => value));
  return (
    <figure className={styles.panel}>
      <figcaption>
        <h3 className="text-base font-bold text-[#0F172A]">Assistance type summary</h3>
        <p className="mt-1 text-xs text-[#64748B]">{period}</p>
      </figcaption>
      {data.length ? (
        <ul className="mt-5 space-y-3.5">
          {data.map(({ label, value, color }, index) => (
            <li key={label}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                <span className="min-w-0 truncate text-[#475569]">{label}</span>
                <span className="shrink-0 font-semibold tabular-nums text-[#0F172A]">{number.format(value)}</span>
              </div>
              <div className={styles.track} aria-hidden="true">
                <span
                  className={styles.horizontalBar}
                  style={{
                    "--size": `${value / maximum * 100}%`,
                    "--bar-color": color,
                    "--delay": `${index * 45}ms`,
                  } as CSSProperties}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 rounded-xl border border-dashed border-[#CBD5E1] px-4 py-6 text-sm text-[#64748B]">No assistance records in this period.</p>
      )}
    </figure>
  );
}

function AssistanceBars({ title, period, data }: { title: string; period: string; data: BarDatum[] }) {
  const maximum = Math.max(1, ...data.map(({ value }) => value));
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <figure className={styles.panel}>
      <figcaption>
        <h3 className="text-base font-bold text-[#0F172A]">{title}</h3>
        <p className="mt-1 text-xs text-[#64748B]">{period}</p>
      </figcaption>
      {total ? (
        <ul className="mt-5 space-y-3.5">
          {data.map(({ label, value, color }, index) => (
            <li key={label}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                <span className="min-w-0 text-[#475569]">{label}</span>
                <span className="shrink-0 font-semibold tabular-nums text-[#0F172A]">{number.format(value)}</span>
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
        <p className="mt-5 rounded-xl border border-dashed border-[#CBD5E1] px-4 py-6 text-sm text-[#64748B]">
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
  const previousDate = period === "day" ? previousDayDate : period === "week" ? previousWeekDate : previousMonthDate;
  const currentDate = period === "day" ? currentDayDate : period === "week" ? currentWeekDate : currentMonthDate;
  const isCurrentPeriod = period === "day" ? isCurrentDay : period === "week" ? isCurrentWeek : isCurrentMonth;

  return (
    <section className="space-y-4" aria-labelledby="admin-analytics">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="admin-analytics" className="text-lg font-bold text-[#0F172A]">Admin analytics</h2>
          <p className="mt-0.5 text-xs text-[#64748B]">A clear view of registrations, service delivery, and team activity.</p>
        </div>
        <DashboardLiveRefresh />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((metric, index) => <AdminDashboardMetricCard key={metric.label} metric={metric} index={index} />)}
      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
            <CalendarDays className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#64748B]">Selected period</p>
            <p className="truncate text-xs font-medium text-[#334155]">{periodLabel}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <nav aria-label="Analytics period" className="inline-flex rounded-lg bg-[#F1F5F9] p-1">
            {[{ id: "day", label: "By Day" }, { id: "week", label: "By Week" }, { id: "month", label: "By Month" }].map((option) => (
              <Link
                key={option.id}
                href={`/admin/dashboard?period=${option.id}`}
                aria-current={period === option.id ? "page" : undefined}
                className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-[#64748B] transition hover:text-[#0F172A] aria-[current=page]:bg-white aria-[current=page]:text-[#2563EB] aria-[current=page]:shadow-sm sm:px-3"
              >
                {option.label}
              </Link>
            ))}
          </nav>
          <div role="group" aria-label="Period navigation" className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-1">
            <Link
              href={`/admin/dashboard?period=${period}&date=${previousDate}`}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] sm:px-2.5"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              <span>Previous Period</span>
            </Link>
            <Link
              href={`/admin/dashboard?period=${period}&date=${currentDate}`}
              aria-current={isCurrentPeriod ? "page" : undefined}
              className="inline-flex items-center gap-1 rounded-md bg-[#EFF6FF] px-2 py-1.5 text-xs font-semibold text-[#2563EB] transition hover:bg-[#DBEAFE] aria-[current=page]:opacity-60 sm:px-2.5"
            >
              <span>Current Period</span>
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
      <div className="grid items-stretch gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,0.9fr)]">
        <MonthlyChart trend={trend} period={period} />
        <AssistanceTypeSummary period={periodLabel} data={assistanceTypes} />
        <AssistanceBars title="Transaction summary" period={periodLabel} data={assistanceOutcomes} />
      </div>
    </section>
  );
}
