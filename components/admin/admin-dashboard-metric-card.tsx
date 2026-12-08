"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { ArrowUpRight, ClipboardCheck, Clock, HandHeart, Layers3, ShieldCheck, Users } from "lucide-react";
import type { DashboardMetric } from "./admin-dashboard-analytics";
import styles from "./admin-dashboard-analytics.module.css";

const icons = {
  beneficiaries: Users,
  assistance: ClipboardCheck,
  provided: HandHeart,
  officers: ShieldCheck,
  pending: Clock,
  programs: Layers3,
};

const themes = {
  beneficiaries: {
    card: "border-[#60A5FA] bg-[linear-gradient(135deg,#F0F9FF_0%,#BAE6FD_100%)] shadow-[0_18px_30px_-22px_rgba(0,82,204,0.72)]",
    icon: "bg-[linear-gradient(135deg,#38BDF8,#0052CC)] text-white shadow-[0_8px_16px_-8px_rgba(0,82,204,0.9)]",
    wave: "bg-[#38BDF8]/25",
  },
  assistance: {
    card: "border-[#A78BFA] bg-[linear-gradient(135deg,#FAF5FF_0%,#DDD6FE_100%)] shadow-[0_18px_30px_-22px_rgba(109,40,217,0.68)]",
    icon: "bg-[linear-gradient(135deg,#C084FC,#6D28D9)] text-white shadow-[0_8px_16px_-8px_rgba(109,40,217,0.9)]",
    wave: "bg-[#8B5CF6]/25",
  },
  provided: {
    card: "border-[#34D399] bg-[linear-gradient(135deg,#F0FDF4_0%,#A7F3D0_100%)] shadow-[0_18px_30px_-22px_rgba(5,150,105,0.68)]",
    icon: "bg-[linear-gradient(135deg,#4ADE80,#059669)] text-white shadow-[0_8px_16px_-8px_rgba(5,150,105,0.9)]",
    wave: "bg-[#10B981]/25",
  },
  officers: {
    card: "border-[#FBBF24] bg-[linear-gradient(135deg,#FFFBEB_0%,#FDE68A_100%)] shadow-[0_18px_30px_-22px_rgba(217,119,6,0.68)]",
    icon: "bg-[linear-gradient(135deg,#FACC15,#D97706)] text-white shadow-[0_8px_16px_-8px_rgba(217,119,6,0.9)]",
    wave: "bg-[#F59E0B]/25",
  },
  pending: {
    card: "border-[#F472B6] bg-[linear-gradient(135deg,#FFF1F2_0%,#FBCFE8_100%)] shadow-[0_18px_30px_-22px_rgba(190,24,93,0.68)]",
    icon: "bg-[linear-gradient(135deg,#FB7185,#BE185D)] text-white shadow-[0_8px_16px_-8px_rgba(190,24,93,0.9)]",
    wave: "bg-[#EC4899]/25",
  },
  programs: {
    card: "border-[#38BDF8] bg-[linear-gradient(135deg,#EFF6FF_0%,#BFDBFE_100%)] shadow-[0_18px_30px_-22px_rgba(37,99,235,0.72)]",
    icon: "bg-[linear-gradient(135deg,#22D3EE,#2563EB)] text-white shadow-[0_8px_16px_-8px_rgba(37,99,235,0.9)]",
    wave: "bg-[#0EA5E9]/25",
  },
} as const;

const number = new Intl.NumberFormat("en-PH");

function AnimatedValue({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let frame = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || value === 0) {
      setDisplayValue(value);
      return;
    }

    const startedAt = performance.now();
    const duration = 950;
    const animate = (now: number) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(value * eased));
      if (progress < 1) frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);

  return <>{number.format(displayValue)}</>;
}

export function AdminDashboardMetricCard({ metric, index }: { metric: DashboardMetric; index: number }) {
  const Icon = icons[metric.icon];
  const theme = themes[metric.icon];

  return (
    <div className={styles.metricEntrance} style={{ "--delay": `${index * 80}ms` } as CSSProperties}>
      <Link href={metric.href} className={`${styles.metricCard} ${theme.card}`}>
        <span className={`${styles.metricWave} ${theme.wave}`} aria-hidden="true" />
        <span className="relative z-10 flex h-full items-start gap-3">
          <span className={`${styles.metricIcon} ${theme.icon}`}><Icon className="size-5" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className="flex items-start justify-between gap-2">
              <span className="block text-[11px] font-extrabold uppercase leading-tight tracking-[0.04em] text-[#122B60]">{metric.label}</span>
              <span className="shrink-0 rounded-full border border-white/70 bg-white/60 px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#1D4F91]">Live</span>
            </span>
            <span className="mt-1 block text-3xl font-black leading-none tracking-tight text-[#0B1535]"><AnimatedValue value={metric.value} /></span>
            <span className="mt-1 block max-w-[15rem] text-xs font-semibold leading-snug text-[#38557C]">{metric.hint}</span>
          </span>
        </span>
        <ArrowUpRight className={`${styles.metricArrow} size-4 text-[#0754B8]`} aria-hidden="true" />
      </Link>
    </div>
  );
}
