"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
  value: number | string;
  hint: string;
  icon: keyof typeof metricIcons;
  tone: "blue" | "violet" | "green" | "gold" | "rose";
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

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const duration = 1000;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{display.toLocaleString()}</>;
}

function TiltCard({
  metric,
  index,
}: {
  metric: DashboardMetric;
  index: number;
}) {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const Icon = metricIcons[metric.icon];
  const numeric = typeof metric.value === "number";

  function handlePointerMove(event: React.PointerEvent<HTMLAnchorElement>) {
    const card = cardRef.current;
    if (!card || event.pointerType === "touch") return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `perspective(1000px) rotateY(${(x * 12).toFixed(2)}deg) rotateX(${(-y * 12).toFixed(2)}deg) translateY(-4px)`;
  }

  function handlePointerLeave() {
    const card = cardRef.current;
    if (card) card.style.transform = "";
  }

  return (
    <Link
      ref={cardRef}
      href={metric.href}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`dashboard-3d-card dashboard-3d-${metric.tone} dashboard-tilt dashboard-shine group relative overflow-hidden rounded-2xl border p-5 transition-shadow hover:shadow-[0_30px_50px_-28px_rgba(7,28,58,0.6)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B68C5]/20`}
      aria-label={`Open ${metric.label}`}
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <span className="dashboard-orb absolute -right-8 -top-10 h-28 w-28 rounded-full opacity-60" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">{metric.label}</p>
          <p className="mt-3 truncate text-3xl font-black tracking-tight text-[#0B1C3A]">
            {numeric ? <AnimatedNumber value={metric.value as number} /> : metric.value}
          </p>
          <p className="mt-2 text-xs text-slate-500">{metric.hint}</p>
        </div>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-[#0B4599] shadow-[0_8px_18px_-10px_rgba(7,55,131,0.8)] transition duration-300 group-hover:scale-110 group-hover:rotate-6">
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <span className="absolute bottom-4 right-4 flex h-7 w-7 items-center justify-center rounded-full bg-white/60 text-[#0B4599] opacity-0 transition duration-300 group-hover:opacity-100">
        <ArrowUpRight className="h-3.5 w-3.5" />
      </span>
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
}: {
  metrics: DashboardMetric[];
  trend: DashboardTrendPoint[];
  assistanceTypes: DashboardTypeSlice[];
}) {
  return (
    <section className="space-y-5" aria-label="System analytics">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((metric, index) => (
          <TiltCard key={metric.label} metric={metric} index={index} />
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <article className="dashboard-panel rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_20px_45px_-30px_rgba(9,44,92,0.45)] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">Growth trend</p>
              <h2 className="mt-1 text-lg font-bold text-[#0B1C3A]">Registrations &amp; assistance — last 6 months</h2>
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

        <article className="dashboard-panel rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_20px_45px_-30px_rgba(9,44,92,0.45)] sm:p-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">Service mix</p>
            <h2 className="mt-1 text-lg font-bold text-[#0B1C3A]">Assistance by type</h2>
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
