import Link from "next/link";
import { ArrowUpRight, Mail, UserRound } from "lucide-react";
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
      <section aria-labelledby="officer-accounts" className="overflow-hidden rounded-2xl border border-[#D9E5F2] bg-white shadow-[0_18px_45px_-35px_rgba(7,28,58,0.8)]">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E6EDF5] bg-linear-to-r from-[#F8FBFF] to-white px-5 py-5 sm:px-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#1763AB]">Directory</p>
            <h2 id="officer-accounts" className="mt-1 text-xl font-bold text-[#0B1A3E]">Officer accounts</h2>
            <p className="mt-1 text-sm text-[#6480A9]">Review access, contact details, and assigned program categories.</p>
          </div>
          <span className="rounded-full bg-[#EAF3FF] px-3 py-1.5 text-xs font-bold text-[#0B4599]">{officers.length} {officers.length === 1 ? "officer" : "officers"}</span>
        </div>
        {officers.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-[#F4F8FC] text-[10px] uppercase tracking-[0.12em] text-[#6480A9]">
                <tr>
                  <th scope="col" className="w-12 px-5 py-3 font-bold">#</th>
                  <th scope="col" className="min-w-56 px-4 py-3 font-bold">Officer</th>
                  <th scope="col" className="min-w-32 px-4 py-3 font-bold">Employee ID</th>
                  <th scope="col" className="min-w-36 px-4 py-3 font-bold">Status</th>
                  <th scope="col" className="min-w-64 px-4 py-3 font-bold">Email</th>
                  <th scope="col" className="min-w-72 px-4 py-3 font-bold">Authorized categories</th>
                  <th scope="col" className="w-36 px-5 py-3 text-right font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EDF5]">
                {officers.map((officer, index) => {
              const assignments = officer.userCategories.filter(({ category }) => !isPwdCategory(category.name));
              return (
                <tr key={officer.id} className="group align-top transition hover:bg-[#F8FBFF]">
                  <td className="px-5 py-4 text-xs font-bold text-[#8AA0B8]">{String(index + 1).padStart(2, "0")}</td>
                  <td className="px-4 py-4">
                    <div className="flex items-start gap-3">
                      <span className={`grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br text-white shadow-sm ${officerCategoryColor(index).header}`}><UserRound className="size-5" aria-hidden="true" /></span>
                      <div className="min-w-0">
                        <p className="wrap-break-word font-bold text-[#102A4C]">{officer.name}</p>
                        <p className="mt-1 wrap-break-word text-xs text-[#6480A9]">{officer.position || "Position not recorded"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 font-semibold text-[#405B80]">{officer.employeeId ?? "—"}</td>
                  <td className="px-4 py-4"><StatusBadge {...officerStatuses[officer.status]} /></td>
                  <td className="px-4 py-4"><span className="inline-flex max-w-64 items-start gap-2 wrap-break-word text-[#405B80]"><Mail className="mt-0.5 size-4 shrink-0 text-[#7A9ABA]" aria-hidden="true" />{officer.email}</span></td>
                  <td className="px-4 py-4">
                    {assignments.length ? <ul className="flex max-w-80 flex-wrap gap-1.5">{assignments.map(({ category }) => <li key={category.id} className="rounded-full border border-[#CFE0F0] bg-[#F3F8FD] px-2.5 py-1 text-xs font-semibold text-[#315879]">{category.name}</li>)}</ul> : <span className="text-xs text-[#8AA0B8]">No categories assigned</span>}
                  </td>
                  <td className="px-5 py-4 text-right"><Link href={`/admin/officers/${encodeURIComponent(officer.id)}`} aria-label={`Manage officer ${officer.name}`} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#073783] px-3 py-2 text-xs font-bold text-white hover:bg-[#0B4599] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073783]">Manage<ArrowUpRight className="size-4" aria-hidden="true" /></Link></td>
                </tr>
              );
                })}
              </tbody>
            </table>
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
