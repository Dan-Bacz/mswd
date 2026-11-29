import Link from "next/link";
import { FolderTree, Sparkles, Users, WalletCards } from "lucide-react";
import { ASSISTANCE_OUTCOME_LABELS, ASSISTANCE_OUTCOME_VALUES } from "@/lib/assistance";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

export default async function OfficerDashboardPage() {
  const user = await requireRole("OFFICER");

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
      const outcomes = await db.beneficiaryAssistance.groupBy({
        by: ["outcome"],
        where: { beneficiary: { categoryId: category.id } },
        _count: { _all: true },
      });
      return {
        ...category,
        assistanceTotal: outcomes.reduce((total, row) => total + row._count._all, 0),
        outcomeCounts: new Map(outcomes.map((row) => [row.outcome, row._count._all])),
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
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[#ffd21f]">
              <Sparkles className="h-4 w-4" /> Officer workspace
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">My Dashboard</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-blue-100">
              Welcome back, {user.name}. Open one of your assigned program categories to manage beneficiaries, record assistance, and print reports.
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
            {categoryCards.map((category) => (
              <article
                key={category.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#DCE7F5] bg-white p-5 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#071C3A] text-[#F2D36B] shadow-lg">
                    <FolderTree className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-[#071C3A]">{category.name}</h3>
                    {category.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-[#6480A9]">{category.description}</p>
                    )}
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-2 rounded-xl bg-[#F4F7FB] p-3 text-sm text-[#405B80]">
                  <div>
                    <dt>Beneficiaries</dt>
                    <dd className="text-xl font-bold text-[#071C3A]">{category._count.beneficiaries.toLocaleString()}</dd>
                  </div>
                  <div>
                    <dt>Assistance records</dt>
                    <dd className="text-xl font-bold text-[#071C3A]">{category.assistanceTotal.toLocaleString()}</dd>
                  </div>
                </dl>
                <div>
                  <h4 className="text-sm font-semibold text-[#071C3A]">Assistance outcomes</h4>
                  <dl className="mt-2 space-y-1.5 text-xs text-[#405B80]">
                    {ASSISTANCE_OUTCOME_VALUES.map((outcome) => (
                      <div key={outcome} className="flex justify-between gap-3">
                        <dt>{ASSISTANCE_OUTCOME_LABELS[outcome]}</dt>
                        <dd className="font-semibold tabular-nums">{(category.outcomeCounts.get(outcome) ?? 0).toLocaleString()}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className="mt-auto flex flex-wrap gap-2 border-t border-[#DCE7F5] pt-4">
                  <Link
                    href={`/officer/beneficiaries?categoryId=${encodeURIComponent(category.id)}`}
                    aria-label={`Beneficiaries for ${category.name}`}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0B4599] px-3 text-sm font-semibold text-white hover:bg-[#073783]"
                  >
                    <Users className="h-4 w-4" aria-hidden="true" />
                    Beneficiaries
                  </Link>
                  <Link
                    href={`/officer/assistance?categoryId=${encodeURIComponent(category.id)}`}
                    aria-label={`Assistance for ${category.name}`}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#B8C9DF] px-3 text-sm font-semibold text-[#0B4599] hover:bg-[#EEF6FF]"
                  >
                    <WalletCards className="h-4 w-4" aria-hidden="true" />
                    Assistance
                  </Link>
                </div>
              </article>
            ))}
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
