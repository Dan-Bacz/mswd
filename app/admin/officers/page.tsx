import Link from "next/link";
import { ArrowUpRight, UserRound } from "lucide-react";
import { ProgramCard } from "@/components/dashboard/program-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { officerCategoryColor } from "@/lib/officer-category-colors";
import { db } from "@/lib/db";
import { CreateOfficerDialog } from "@/components/admin/create-officer-dialog";
import { isPwdCategory } from "@/lib/utils";

export const dynamic = "force-dynamic";

const officerStatuses = {
  ACTIVE: { label: "Active", tone: "green" },
  PENDING_APPROVAL: { label: "Pending approval", tone: "amber" },
  INACTIVE: { label: "Inactive", tone: "slate" },
} as const;

export default async function OfficersPage() {
  const officers = await db.user.findMany({
    where: { role: { name: "OFFICER" } },
    include: { userCategories: { include: { category: true } } },
    orderBy: { createdAt: "desc" },
  });

  const allCategories = await db.category.findMany({ orderBy: { name: "asc" } });
  const categories = allCategories.filter((category) => !isPwdCategory(category.name));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-linear-to-br from-[#071C3A] via-[#103B70] to-[#1763AB] px-6 py-8 text-white shadow-lg sm:px-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Officer management</h1>
          <p className="mt-2 text-sm text-blue-100">Assign authorized categories to officers.</p>
        </div>
        <CreateOfficerDialog categories={categories} />
      </header>
      <section aria-labelledby="officer-accounts">
        <h2 id="officer-accounts" className="mb-4 text-lg font-bold text-[#0B1A3E]">Officer accounts</h2>
        {officers.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {officers.map((officer, index) => {
              const assignments = officer.userCategories.filter(({ category }) => !isPwdCategory(category.name));
              return (
                <ProgramCard key={officer.id} title={officer.name} description={officer.position} color={officerCategoryColor(index).header} icon={<UserRound className="size-5" aria-hidden="true" />}>
                  <div className="flex flex-1 flex-col gap-4 px-5 py-4">
                    <dl className="grid grid-cols-2 gap-2 text-xs text-[#405B80]">
                      <div className="rounded-xl bg-[#F1F6FC] p-3">
                        <dt>Employee ID</dt>
                        <dd className="mt-1 wrap-break-word text-sm font-semibold text-[#071C3A]">{officer.employeeId ?? "?"}</dd>
                      </div>
                      <div className="rounded-xl bg-[#F1F6FC] p-3">
                        <dt>Status</dt>
                        <dd className="mt-1"><StatusBadge {...officerStatuses[officer.status]} /></dd>
                      </div>
                      <div className="col-span-2 rounded-xl bg-[#F1F6FC] p-3">
                        <dt>Email</dt>
                        <dd className="mt-1 wrap-break-word text-sm font-semibold text-[#071C3A]">{officer.email}</dd>
                      </div>
                    </dl>
                    <div className="rounded-xl border border-[#DCE7F5] p-3">
                      <h4 className="text-sm font-semibold text-[#071C3A]">Authorized categories</h4>
                      {assignments.length ? (
                        <ul className="mt-2 flex flex-wrap gap-2 text-xs text-[#405B80]">
                          {assignments.map(({ category }) => (
                            <li key={category.id} className="max-w-full wrap-break-word rounded-lg bg-[#F1F6FC] px-2 py-1">{category.name}</li>
                          ))}
                        </ul>
                      ) : <p className="mt-2 text-xs text-[#405B80]">None</p>}
                    </div>
                    <div className="mt-auto border-t border-[#DCE7F5] pt-3">
                      <Link href={`/admin/officers/${encodeURIComponent(officer.id)}`} aria-label={`Manage officer ${officer.name}`} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#073783] px-3 text-sm font-semibold text-white hover:bg-[#0B4599] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073783]">
                        Manage officer
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </ProgramCard>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#B8C9DF] bg-white p-8 text-center">
            <UserRound className="mx-auto size-8 text-[#0B4599]" aria-hidden="true" />
            <p className="mt-3 font-bold text-[#071C3A]">No officer accounts yet.</p>
          </div>
        )}
      </section>
    </div>
  );
}
