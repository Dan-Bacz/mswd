"use client";

import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock3, HandHeart, Users } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { AssignCategoryOfficersDialog } from "@/components/admin/assign-category-officers-dialog";

type BeneficiaryRecord = {
  id: string;
  beneficiaryNumber: string;
  name: string;
  barangay: string | null;
  status: string;
};

type AssistanceRecord = {
  id: string;
  referenceNumber: string;
  beneficiaryId: string;
  beneficiaryName: string;
  beneficiaryNumber: string;
  type: string;
  visitDate: string;
  outcome: string;
  providerName: string;
};

type OfficerRecord = { id: string; name: string; email: string; employeeId: string | null; position: string | null; assigned: boolean };

export function CategoryRecordTabs({
  categoryId,
  beneficiaries,
  assistanceRecords,
  officers,
  categoryName,
  headerColor,
}: {
  categoryId: string;
  beneficiaries: BeneficiaryRecord[];
  assistanceRecords: AssistanceRecord[];
  officers: OfficerRecord[];
  categoryName: string;
  headerColor: string;
}) {
  const [active, setActive] = useState<"beneficiaries" | "assistance" | "officers">("beneficiaries");
  const assignedOfficers = officers.filter((officer) => officer.assigned);
  const categoryVars = { "--category-border": "color-mix(in srgb, var(--category-ink) 20%, white)", "--category-tint": "color-mix(in srgb, var(--category-ink) 8%, white)" } as CSSProperties;

  return (
    <section className="space-y-4" style={categoryVars}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--category-ink)]">Category records</p>
          <p className="mt-1 text-sm text-[#6480A9]">Choose a list to view only the records you need.</p>
        </div>
        <div role="tablist" aria-label="Category records" className="flex w-full rounded-2xl border border-[var(--category-border)] bg-white p-1.5 shadow-sm sm:w-[460px]">
          <button type="button" role="tab" aria-selected={active === "beneficiaries"} onClick={() => setActive("beneficiaries")} className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition ${active === "beneficiaries" ? "bg-[var(--category-ink)] text-white shadow-sm" : "text-[#405B80] hover:bg-[var(--category-tint)]"}`}><Users className="size-4" aria-hidden="true" />Beneficiaries <span className="rounded-full bg-white/20 px-1.5 text-xs">{beneficiaries.length}</span></button>
          <button type="button" role="tab" aria-selected={active === "assistance"} onClick={() => setActive("assistance")} className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition ${active === "assistance" ? "bg-[var(--category-ink)] text-white shadow-sm" : "text-[#405B80] hover:bg-[var(--category-tint)]"}`}><HandHeart className="size-4" aria-hidden="true" />Assistance <span className="rounded-full bg-white/20 px-1.5 text-xs">{assistanceRecords.length}</span></button>
          <button type="button" role="tab" aria-selected={active === "officers"} onClick={() => setActive("officers")} className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition ${active === "officers" ? "bg-[var(--category-ink)] text-white shadow-sm" : "text-[#405B80] hover:bg-[var(--category-tint)]"}`}><Users className="size-4" aria-hidden="true" />Assigned officers <span className="rounded-full bg-white/20 px-1.5 text-xs">{assignedOfficers.length}</span></button>
        </div>
      </div>

      {active === "beneficiaries" ? <div className="grid gap-4 sm:grid-cols-2">
        <RecordMetric label="Total beneficiaries" value={beneficiaries.length} icon={<Users className="size-5" />} tone="blue" />
        <RecordMetric label="Assigned officers" value={assignedOfficers.length} icon={<Users className="size-5" />} tone="violet" />
      </div> : active === "assistance" ? <div className="grid gap-4 sm:grid-cols-3">
        <RecordMetric label="Total assistance" value={assistanceRecords.length} icon={<HandHeart className="size-5" />} tone="blue" />
        <RecordMetric label="Completed assistance" value={assistanceRecords.filter((record) => record.outcome === "PROVIDED").length} icon={<CheckCircle2 className="size-5" />} tone="green" />
        <RecordMetric label="For follow-up" value={assistanceRecords.filter((record) => record.outcome === "FOLLOW UP").length} icon={<Clock3 className="size-5" />} tone="amber" />
      </div> : null}

      {active === "beneficiaries" ? <section aria-labelledby="category-beneficiaries" className="overflow-hidden rounded-[28px] border border-[var(--category-border)] bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--category-border)] bg-[var(--category-tint)] p-5 sm:px-6"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--category-ink)]">Records</p><h2 id="category-beneficiaries" className="mt-1 text-xl font-bold text-[#0B1A3E]">Beneficiaries</h2></div><span className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-bold text-[var(--category-ink)]">{beneficiaries.length.toLocaleString("en-PH")} records</span></header>
        {beneficiaries.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#F8FBFF] text-[10px] uppercase tracking-[0.12em] text-[#6480A9]"><tr><th className="px-5 py-3 font-bold">Beneficiary</th><th className="px-4 py-3 font-bold">Beneficiary no.</th><th className="px-4 py-3 font-bold">Barangay</th><th className="px-4 py-3 font-bold">Status</th><th className="px-5 py-3 text-right font-bold">Action</th></tr></thead><tbody className="divide-y divide-[#E6EDF5]">{beneficiaries.map((beneficiary) => <tr key={beneficiary.id} className="hover:bg-[#F8FBFF]"><td className="px-5 py-4 font-bold text-[#102A4C]">{beneficiary.name}</td><td className="px-4 py-4 font-semibold text-[#405B80]">{beneficiary.beneficiaryNumber}</td><td className="px-4 py-4 text-[#405B80]">{beneficiary.barangay || "Not recorded"}</td><td className="px-4 py-4"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">{beneficiary.status}</span></td><td className="px-5 py-4 text-right"><Link href={`/admin/beneficiaries/${encodeURIComponent(beneficiary.id)}`} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--category-border)] px-3 text-xs font-bold text-[var(--category-ink)] hover:bg-[var(--category-tint)]">View <ArrowUpRight className="size-3.5" aria-hidden="true" /></Link></td></tr>)}</tbody></table></div> : <p className="px-6 py-8 text-sm text-[#405B80]">No beneficiaries are registered in this category yet.</p>}
      </section> : active === "assistance" ? <section aria-labelledby="category-assistance" className="overflow-hidden rounded-[28px] border border-[var(--category-border)] bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--category-border)] bg-[var(--category-tint)] p-5 sm:px-6"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--category-ink)]">Service history</p><h2 id="category-assistance" className="mt-1 text-xl font-bold text-[#0B1A3E]">Assistance records</h2></div><span className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-bold text-[var(--category-ink)]">{assistanceRecords.length.toLocaleString("en-PH")} records</span></header>
        {assistanceRecords.length ? <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-[#F8FBFF] text-[10px] uppercase tracking-[0.12em] text-[#6480A9]"><tr><th className="px-5 py-3 font-bold">Reference</th><th className="px-4 py-3 font-bold">Beneficiary</th><th className="px-4 py-3 font-bold">Assistance type</th><th className="px-4 py-3 font-bold">Visit date</th><th className="px-4 py-3 font-bold">Outcome</th><th className="px-4 py-3 font-bold">Recorded by</th><th className="px-5 py-3 text-right font-bold">Action</th></tr></thead><tbody className="divide-y divide-[#E6EDF5]">{assistanceRecords.map((record) => <tr key={record.id} className="hover:bg-[#F8FBFF]"><td className="px-5 py-4 font-semibold text-[#102A4C]">{record.referenceNumber}</td><td className="px-4 py-4"><Link href={`/admin/beneficiaries/${encodeURIComponent(record.beneficiaryId)}`} className="font-bold text-[var(--category-ink)] hover:underline">{record.beneficiaryName}</Link><p className="mt-0.5 text-xs text-[#6480A9]">{record.beneficiaryNumber}</p></td><td className="px-4 py-4 text-[#405B80]">{record.type}</td><td className="px-4 py-4 text-[#405B80]">{record.visitDate}</td><td className="px-4 py-4"><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{record.outcome}</span></td><td className="px-4 py-4 text-[#405B80]">{record.providerName}</td><td className="px-5 py-4 text-right"><Link href={`/admin/assistance?categoryId=${encodeURIComponent(categoryId)}&reference=${encodeURIComponent(record.referenceNumber)}`} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--category-border)] px-3 text-xs font-bold text-[var(--category-ink)] hover:bg-[var(--category-tint)]">View <ArrowUpRight className="size-3.5" aria-hidden="true" /></Link></td></tr>)}</tbody></table></div> : <p className="px-6 py-8 text-sm text-[#405B80]">No assistance records are available for this category yet.</p>}
      </section> : <section aria-labelledby="category-officers" className="overflow-hidden rounded-[28px] border border-[var(--category-border)] bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--category-border)] bg-[var(--category-tint)] p-5 sm:px-6"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--category-ink)]">Access management</p><h2 id="category-officers" className="mt-1 text-xl font-bold text-[#0B1A3E]">Assigned officers</h2><p className="mt-1 text-sm text-[#6480A9]">Officers authorized to manage this category.</p></div><AssignCategoryOfficersDialog categoryId={categoryId} categoryName={categoryName} headerColor={headerColor} officers={officers} /></header>
        {assignedOfficers.length ? <ul className="divide-y divide-[var(--category-border)]">{assignedOfficers.map((officer) => <li key={officer.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6"><div className="flex min-w-0 flex-1 items-center gap-3"><span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--category-tint)] text-sm font-bold text-[var(--category-ink)]">{officer.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span><div className="min-w-0"><p className="wrap-break-word text-sm font-bold text-[#0B1A3E]">{officer.name}</p><p className="mt-0.5 wrap-break-word text-xs text-[#405B80]">{officer.position || officer.email}</p></div></div><Link href={`/admin/officers/${encodeURIComponent(officer.id)}`} aria-label={`View officer ${officer.name}`} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[var(--category-border)] px-3 text-sm font-semibold text-[var(--category-ink)] hover:bg-[var(--category-tint)]">View officer <ArrowUpRight className="size-4" aria-hidden="true" /></Link></li>)}</ul> : <p className="px-6 py-8 text-sm text-[#405B80]">No officers are assigned to this category yet.</p>}
      </section>}
    </section>
  );
}

function RecordMetric({ label, value, icon, tone }: { label: string; value: number; icon: ReactNode; tone: "blue" | "green" | "amber" | "violet" }) {
  const styles = {
    blue: { card: "border-blue-100 bg-linear-to-br from-blue-50 to-white", icon: "bg-blue-600 text-white", value: "text-blue-950", label: "text-blue-700" },
    green: { card: "border-emerald-100 bg-linear-to-br from-emerald-50 to-white", icon: "bg-emerald-600 text-white", value: "text-emerald-950", label: "text-emerald-700" },
    amber: { card: "border-amber-100 bg-linear-to-br from-amber-50 to-white", icon: "bg-amber-500 text-white", value: "text-amber-950", label: "text-amber-700" },
    violet: { card: "border-violet-100 bg-linear-to-br from-violet-50 to-white", icon: "bg-violet-600 text-white", value: "text-violet-950", label: "text-violet-700" },
  }[tone];

  return <div className={`relative overflow-hidden rounded-3xl border p-5 shadow-[0_18px_35px_-25px_rgba(7,28,58,0.45)] ${styles.card}`}><span className="pointer-events-none absolute -right-8 -top-10 size-28 rounded-full bg-white/60" /><div className="relative flex items-center gap-4"><span className={`grid size-12 shrink-0 place-items-center rounded-2xl shadow-sm ${styles.icon}`}>{icon}</span><div><p className={`text-[11px] font-bold uppercase tracking-[0.16em] ${styles.label}`}>{label}</p><p className={`mt-1 text-3xl font-black tabular-nums ${styles.value}`}>{value.toLocaleString("en-PH")}</p></div></div></div>;
}
