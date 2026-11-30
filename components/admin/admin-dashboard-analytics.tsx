"use client";

import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  BarChart3,
  ClipboardCheck,
  Clock,
  HandHeart,
  Layers3,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

export type DashboardMetric = {
  label: string;
  value: number;
  hint: string;
  icon: keyof typeof metricIcons;
  href: string;
};

export type DashboardTrendPoint = {
  label: string;
  beneficiaries: number;
  assistance: number;
};

export type DashboardTypeSlice = {
  label: string;
  value: number;
  color: string;
};

const metricIcons = {
  beneficiaries: Users,
  assistance: ClipboardCheck,
  provided: HandHeart,
  officers: ShieldCheck,
  pending: Clock,
  programs: Layers3,
  reports: BarChart3,
} satisfies Record<string, LucideIcon>;

function MetricCard({ metric }: { metric: DashboardMetric }) {
  const Icon = metricIcons[metric.icon];

  return (
    <Link
      href={metric.href}
      className="group flex items-start gap-3 rounded-[28px] border border-[#D3E4F1] bg-linear-to-b from-[#F0F7FE] to-white p-5 shadow-sm hover:border-[#93B8D6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#104982]"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#DAF2EA] text-[#156658]">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#36567B]">{metric.label}</p>
        <p className="mt-1 text-3xl font-extrabold tabular-nums text-[#0B1A3E]">{metric.value.toLocaleString("en-PH")}</p>
        <p className="mt-1 text-xs text-[#4D6482]">{metric.hint}</p>
      </div>
      <ArrowUpRight className="size-4 text-[#3C766D]" aria-hidden="true" />
    </Link>
  );
}

const chartTooltipStyle = {
  borderRadius: 14,
  border: "1px solid #DCE7F5",
  boxShadow: "0 18px 35px rgba(9,44,92,.14)",
  fontSize: 12,
};

export function AdminDashboardAnalytics({
  metrics,
  trend,
  assistanceTypes,
  periodLabel,
}: {
  metrics: DashboardMetric[];
  trend: DashboardTrendPoint[];
  assistanceTypes: DashboardTypeSlice[];
  periodLabel: string;
}) {
  return (
    <section className="space-y-5" aria-labelledby="admin-analytics">
      <h2 id="admin-analytics" className="text-xl font-bold text-[#0B1A3E]">Admin analytics</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} metric={metric} />
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <article className="min-w-0 rounded-[28px] border border-[#DCE7F5] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[#0B1A3E]">Registrations and assistance</h3>
              <p className="mt-1 text-xs text-[#4D6482]">Last six months</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#0B68C5]" /> Beneficiaries</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#C9A93F]" /> Assistance</span>
            </div>
          </div>
          <div className="mt-5 h-[280px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="adminTrendBeneficiaries" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0B68C5" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#0B68C5" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="adminTrendAssistance" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C9A93F" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#C9A93F" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#E6EDF7" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6480A9" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#6480A9" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Area type="monotone" dataKey="beneficiaries" name="Beneficiaries" stroke="#0B68C5" strokeWidth={2.5} fill="url(#adminTrendBeneficiaries)" animationDuration={900} />
                <Area type="monotone" dataKey="assistance" name="Assistance" stroke="#C9A93F" strokeWidth={2.5} fill="url(#adminTrendAssistance)" animationDuration={900} animationBegin={150} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="min-w-0 rounded-[28px] border border-[#DCE7F5] bg-white p-5 shadow-sm sm:p-6">
          <div>
            <h3 className="text-lg font-bold text-[#0B1A3E]">Assistance by type</h3>
            <p className="mt-1 text-xs text-[#4D6482]">{periodLabel}</p>
          </div>
          <div className="mt-5 h-[280px] min-w-0">
            {assistanceTypes.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={assistanceTypes} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid horizontal={false} stroke="#E6EDF7" />
                  <XAxis type="number" allowDecimals={false} hide />
                  <YAxis type="category" dataKey="label" width={118} tick={{ fontSize: 10, fill: "#405B80" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: "#F5F8FC" }} />
                  <Bar dataKey="value" name="Records" radius={[0, 8, 8, 0]} barSize={18} animationDuration={900}>
                    {assistanceTypes.map((entry) => (
                      <Cell key={entry.label} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
                No assistance records in this period.
              </div>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
