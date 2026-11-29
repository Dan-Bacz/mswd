import Link from "next/link";
import { ArrowUpRight, BarChart3, FolderTree, Users, WalletCards } from "lucide-react";
import { ASSISTANCE_OUTCOME_LABELS, ASSISTANCE_OUTCOME_VALUES } from "@/lib/assistance";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

const categoryColors = [
  { header: "from-[#0A3265] to-[#1763AB]", bar: "bg-blue-600" },
  { header: "from-[#064840] to-[#087F75]", bar: "bg-teal-600" },
  { header: "from-[#37235D] to-[#6D3E9D]", bar: "bg-violet-600" },
  { header: "from-[#76341C] to-[#A8480D]", bar: "bg-orange-600" },
];

const outcomeColors = {
  PROVIDED: "bg-emerald-500",
  REFERRED: "bg-sky-500",
  FOLLOW_UP: "bg-amber-500",
  NOT_PROVIDED: "bg-rose-500",
};

const officeDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "numeric",
});
const monthLabel = new Intl.DateTimeFormat("en-PH", { month: "short", timeZone: "UTC" });

export default async function OfficerDashboardPage() {
  const user = await requireRole("OFFICER");
  const dateParts = officeDate.formatToParts(new Date());
  const year = Number(dateParts.find((part) => part.type === "year")?.value);
  const month = Number(dateParts.find((part) => part.type === "month")?.value) - 1;
  const months = Array.from({ length: 6 }, (_, index) => new Date(Date.UTC(year, month - 5 + index, 1)));
  const nextMonth = new Date(Date.UTC(year, month + 1, 1));

  const categories = await db.category.findMany({
    where: { id: { in: user.categoryIds } },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      _count: { select: { beneficiaries: true } },
    },
  });

  const categoryCards = await Promise.all(
    categories.map(async (category) => {
      const beneficiary = { categoryId: category.id };
      const [outcomes, visits, beneficiariesReached] = await Promise.all([
        db.beneficiaryAssistance.groupBy({
          by: ["outcome"],
          where: { beneficiary },
          _count: { _all: true },
        }),
        db.beneficiaryAssistance.groupBy({
          by: ["visitDate"],
          where: { beneficiary, visitDate: { gte: months[0], lt: nextMonth } },
          _count: { _all: true },
        }),
        db.beneficiary.count({
          where: { ...beneficiary, assistanceRecords: { some: { outcome: "PROVIDED" } } },
        }),
      ]);
      const monthlyCounts = new Map<string, number>();
      for (const visit of visits) {
        const key = visit.visitDate.toISOString().slice(0, 7);
        monthlyCounts.set(key, (monthlyCounts.get(key) ?? 0) + visit._count._all);
      }
      return {
        ...category,
        beneficiariesReached,
        assistanceTotal: outcomes.reduce((total, row) => total + row._count._all, 0),
        outcomeCounts: new Map(outcomes.map((row) => [row.outcome, row._count._all])),
        activity: months.map((date) => ({
          key: date.toISOString().slice(0, 7),
          label: monthLabel.format(date),
          count: monthlyCounts.get(date.toISOString().slice(0, 7)) ?? 0,
        })),
      };
    }),
  );

  const totals = categoryCards.reduce(
    (acc, category) => ({
      beneficiaries: acc.beneficiaries + category._count.beneficiaries,
      assistance: acc.assistance + category.assistanceTotal,
    }),
    { beneficiaries: 0, assistance: 0 },
  );

  return (
    <div className="space-y-7">
      <div className="relative overflow-hidden rounded-[28px] border border-[#1b4d88] bg-[linear-gradient(135deg,#061a38_0%,#0b4599_58%,#0b68c5_100%)] px-6 py-7 text-white shadow-[0_28px_70px_-28px_rgba(7,28,58,0.65)] sm:px-8 sm:py-9">
        <span className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#ffd21f]/20 blur-3xl" />
        <span className="pointer-events-none absolute bottom-[-70px] left-1/3 h-52 w-52 rounded-full bg-cyan-300/10 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">My Dashboard</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-blue-100">
              Welcome back, {user.name}.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100"><Users className="h-3.5 w-3.5 text-[#ffd21f]" /> Beneficiaries</p>
              <p className="mt-1 text-xl font-black text-white">{totals.beneficiaries.toLocaleString()}</p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100"><WalletCards className="h-3.5 w-3.5 text-[#ffd21f]" /> Assistance</p>
              <p className="mt-1 text-xl font-black text-white">{totals.assistance.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      <section aria-label="Assigned categories">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0B1A3E]">Assigned categories</h2>
          </div>
          <span className="rounded-full bg-[#eef6ff] px-3 py-1.5 text-xs font-bold text-[#0b4599]">
            {categories.length} {categories.length === 1 ? "category" : "categories"}
          </span>
        </div>

        {categories.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categoryCards.map((category, index) => {
              const colors = categoryColors[index % categoryColors.length];
              const beneficiaryCount = category._count.beneficiaries;
              const coverage = beneficiaryCount
                ? Math.round((category.beneficiariesReached / beneficiaryCount) * 100)
                : 0;
              const peakMonth = Math.max(1, ...category.activity.map((month) => month.count));
              return (
                <article
                  key={category.id}
                  className="flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-[#DCE7F5] bg-white shadow-[0_12px_32px_-22px_rgba(7,28,58,0.45)]"
                >
                  <div className={`relative isolate flex min-h-24 items-start gap-3 overflow-hidden bg-linear-to-br p-5 text-white ${colors.header}`}>
                    <span aria-hidden="true" className="absolute -right-10 -top-16 -z-10 size-44 rounded-full border-[24px] border-white/10" />
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15">
                      <FolderTree className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold leading-tight">{category.name}</h3>
                      {category.description && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/85">{category.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-5 p-5">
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
                            <div className="flex h-14 items-end justify-center rounded-md bg-[#F1F6FC]" aria-hidden="true">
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
                    <div className="mt-auto flex flex-wrap gap-2 border-t border-[#DCE7F5] pt-4">
                      <Link
                        href={`/officer/beneficiaries?categoryId=${encodeURIComponent(category.id)}`}
                        aria-label={`Beneficiaries for ${category.name}`}
                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#073783] px-3 text-sm font-semibold text-white hover:bg-[#0B4599] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073783]"
                      >
                        <Users className="h-4 w-4" aria-hidden="true" />
                        Beneficiaries
                      </Link>
                      <Link
                        href={`/officer/assistance?categoryId=${encodeURIComponent(category.id)}`}
                        aria-label={`Assistance for ${category.name}`}
                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-[#B8C9DF] px-3 text-sm font-semibold text-[#0B4599] hover:bg-[#EEF6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073783]"
                      >
                        Assistance
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#B8C9DF] bg-white p-8 text-center">
            <FolderTree className="mx-auto h-8 w-8 text-[#0B4599]" />
            <h3 className="mt-3 font-bold text-[#071C3A]">No categories assigned yet</h3>
            <p className="mt-1 text-sm text-[#6480A9]">Please contact the MSWD administrator to assign a program category to your account.</p>
          </div>
        )}
      </section>
    </div>
  );
}
