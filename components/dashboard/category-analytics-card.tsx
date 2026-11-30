import Link from "next/link";
import { ArrowUpRight, BarChart3, FolderTree, Users } from "lucide-react";
import { ASSISTANCE_OUTCOME_LABELS, ASSISTANCE_OUTCOME_VALUES } from "@/lib/assistance";
import type { CategoryAnalytics } from "@/lib/category-analytics";
import { ProgramCard } from "./program-card";

const outcomeColors = {
  PROVIDED: "bg-emerald-500",
  REFERRED: "bg-sky-500",
  FOLLOW_UP: "bg-amber-500",
  NOT_PROVIDED: "bg-rose-500",
};

export function CategoryAnalyticsCard({ category, basePath, manageHref }: {
  category: CategoryAnalytics;
  basePath: "/admin" | "/officer";
  manageHref?: string;
}) {
  const { colors } = category;
  const beneficiaryCount = category._count.beneficiaries;
  const coverage = beneficiaryCount
    ? Math.round((category.beneficiariesReached / beneficiaryCount) * 100)
    : 0;
  const peakMonth = Math.max(1, ...category.activity.map((month) => month.count));
  return (
    <ProgramCard title={category.name} description={category.description} color={colors.header} icon={<FolderTree className="size-5" aria-hidden="true" />}>
      <div className="flex flex-1 flex-col gap-4 px-5 py-4">
        <dl className="grid grid-cols-2 gap-2 text-xs text-[#405B80]">
          <div className="rounded-xl bg-[#F1F6FC] p-3">
            <dt>Total beneficiaries</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-[#071C3A]">{beneficiaryCount.toLocaleString()}</dd>
          </div>
          <div className="rounded-xl bg-[#F1F6FC] p-3">
            <dt>Assistance records</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-[#071C3A]">{category.assistanceTotal.toLocaleString()}</dd>
          </div>
        </dl>
        <div className="rounded-xl border border-[#DCE7F5] p-3">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="text-sm font-semibold text-[#071C3A]">Beneficiary reach</h4>
            <span className="text-sm font-bold tabular-nums text-[#071C3A]">{coverage}%</span>
          </div>
          <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full ${colors.bar}`} style={{ width: `${coverage}%` }} />
          </div>
          <p className="mt-2 text-xs text-[#405B80]">
            {category.beneficiariesReached.toLocaleString()} of {beneficiaryCount.toLocaleString()} received assistance
          </p>
        </div>
        <figure>
          <figcaption className="flex items-center gap-2 text-sm font-semibold text-[#071C3A]">
            <BarChart3 className="size-4 text-[#0B4599]" aria-hidden="true" />
            Monthly assistance records
          </figcaption>
          <ol className="mt-3 grid grid-cols-6 gap-2">
            {category.activity.map((month) => (
              <li key={month.key} className="min-w-0 text-center text-xs tabular-nums text-[#405B80]">
                <div className="flex h-12 items-end justify-center rounded-md bg-[#F1F6FC]" aria-hidden="true">
                  <div className={`w-2/3 rounded-t-sm ${colors.bar}`} style={{ height: `${(month.count / peakMonth) * 100}%` }} />
                </div>
                <span className="mt-1 block">{month.label}</span>
                <span className="block break-all font-semibold text-[#071C3A]">{month.count.toLocaleString()}</span>
              </li>
            ))}
          </ol>
        </figure>
        <div>
          <h4 className="text-sm font-semibold text-[#071C3A]">Assistance outcomes</h4>
          <dl className="mt-2 space-y-1.5 text-xs text-[#405B80]">
            {ASSISTANCE_OUTCOME_VALUES.map((outcome) => (
              <div key={outcome} className="flex justify-between gap-3">
                <dt className="flex items-center gap-2">
                  <span className={`size-2 shrink-0 rounded-full ${outcomeColors[outcome]}`} aria-hidden="true" />
                  {ASSISTANCE_OUTCOME_LABELS[outcome]}
                </dt>
                <dd className="font-semibold tabular-nums">{(category.outcomeCounts.get(outcome) ?? 0).toLocaleString()}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="mt-auto flex flex-wrap gap-2 border-t border-[#DCE7F5] pt-3">
          {manageHref && (
            <Link href={manageHref} aria-label={`View category details for ${category.name}`} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#B8C9DF] px-3 text-sm font-semibold text-[#0B4599] hover:bg-[#EEF6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073783]">
              View category
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          )}
          <Link
            href={`${basePath}/beneficiaries?categoryId=${encodeURIComponent(category.id)}`}
            aria-label={`Beneficiaries for ${category.name}`}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#073783] px-3 text-sm font-semibold text-white hover:bg-[#0B4599] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073783]"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Beneficiaries
          </Link>
          <Link
            href={`${basePath}/assistance?categoryId=${encodeURIComponent(category.id)}`}
            aria-label={`Assistance for ${category.name}`}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-[#B8C9DF] px-3 text-sm font-semibold text-[#0B4599] hover:bg-[#EEF6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073783]"
          >
            Assistance
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </ProgramCard>
  );
}
