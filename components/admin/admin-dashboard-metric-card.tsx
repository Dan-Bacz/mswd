"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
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
    card: "border-[#D8E9FC] bg-[#F0F7FF]",
    icon: "bg-[#DCEBFF] text-[#2563EB]",
  },
  assistance: {
    card: "border-[#E6DDFB] bg-[#F7F3FF]",
    icon: "bg-[#EAE1FC] text-[#7C3AED]",
  },
  provided: {
    card: "border-[#D3EFDF] bg-[#F0FAF4]",
    icon: "bg-[#DDF3E5] text-[#16834A]",
  },
  officers: {
    card: "border-[#F2E6C6] bg-[#FFFBF0]",
    icon: "bg-[#FBF0D2] text-[#A36B08]",
  },
  pending: {
    card: "border-[#F5DCE5] bg-[#FFF5F7]",
    icon: "bg-[#FCE5EC] text-[#C24169]",
  },
  programs: {
    card: "border-[#D3EDF2] bg-[#F0FAFC]",
    icon: "bg-[#DDF3F6] text-[#0E849B]",
  },
} as const;

const number = new Intl.NumberFormat("en-PH");

export function AdminDashboardMetricCard({ metric, index }: { metric: DashboardMetric; index: number }) {
  const Icon = icons[metric.icon];
  const theme = themes[metric.icon];

  return (
    <div className={styles.metricEntrance} style={{ "--delay": `${index * 80}ms` } as CSSProperties}>
      <Link href={metric.href} className={`${styles.metricCard} ${theme.card}`}>
        <span className="flex items-center gap-3">
          <span className={`${styles.metricIcon} ${theme.icon}`}><Icon className="size-[18px]" aria-hidden="true" /></span>
          <span className="min-w-0 text-sm font-semibold leading-snug text-[#334155]">{metric.label}</span>
        </span>
        <span className="mt-3 flex items-end justify-between gap-3">
          <span>
            <span className="block text-[27px] font-bold leading-none tracking-tight text-[#0F172A]">{number.format(metric.value)}</span>
            <span className="mt-1.5 block text-xs leading-snug text-[#64748B]">{metric.hint}</span>
          </span>
          <ArrowUpRight className={`${styles.metricArrow} mb-0.5 size-4 shrink-0 text-[#64748B]`} aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}
