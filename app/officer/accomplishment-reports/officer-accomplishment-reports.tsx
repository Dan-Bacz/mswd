"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, CheckCircle2, FileText, HeartHandshake, Printer, Users, WalletCards } from "lucide-react";
import styles from "./officer-accomplishment-reports.module.css";

type BeneficiaryRow = { beneficiaryNumber: string; fullName: string; registrationDate: string; barangay: string; categoryName: string };
type AssistanceRow = { referenceNumber: string; type: string; otherType: string; visitDate: string; providedAt: string; financialAmount: number | null; beneficiaryName: string; categoryName: string };

const dateFormatter = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeZone: "Asia/Manila" });
const assistanceLabels: Record<string, string> = {
  FINANCIAL_ASSISTANCE: "Financial assistance",
  MEDICAL_ASSISTANCE: "Medical assistance",
  FOOD_ASSISTANCE: "Food assistance",
  BURIAL_FUNERAL_ASSISTANCE: "Burial / funeral assistance",
  TRANSPORTATION_ASSISTANCE: "Transportation assistance",
  EDUCATIONAL_ASSISTANCE: "Educational assistance",
  PSYCHOSOCIAL_SUPPORT: "Psychosocial support",
  REFERRAL_LINKAGE: "Referral / linkage",
  OTHER: "Other assistance",
};
const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

function printReport() {
  window.print();
}

export function OfficerAccomplishmentReports({ officerName, generatedAt, beneficiaries, assistance }: { officerName: string; generatedAt: string; beneficiaries: BeneficiaryRow[]; assistance: AssistanceRow[] }) {
  const totalAmount = assistance.reduce((sum, record) => sum + (record.financialAmount ?? 0), 0);

  return (
    <main className={`${styles.page} officer-accomplishment-report space-y-5`}>
      <div className="print:hidden"><Link href="/officer/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#405B80] hover:text-[#0B4599]"><ArrowLeft className="size-4" aria-hidden="true" />Back to dashboard</Link></div>
      <section className={`${styles.hero} print:shadow-none`}>
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B9D8FF]">Officer performance record</p>
            <h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-4xl">Accomplishment Reports</h1>
            <p className="mt-2 text-sm text-[#DCEBFF]">Records completed by {officerName}</p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button type="button" onClick={printReport} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-[#123B70] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#EAF3FF]"><Printer className="size-4" aria-hidden="true" />Print report</button>
          </div>
        </div>
        <p className="relative z-10 mt-5 text-xs text-[#B9D8FF]">Generated {generatedAt} · Individual accomplishments only</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3 print:grid-cols-3">
        <SummaryCard icon={<Users />} label="Beneficiaries added" value={beneficiaries.length} tone="blue" />
        <SummaryCard icon={<CheckCircle2 />} label="Completed assistance" value={assistance.length} tone="green" />
        <SummaryCard icon={<WalletCards />} label="Assistance amount" value={peso.format(totalAmount)} tone="gold" />
      </section>

      <section className={`${styles.reportPanel} print:break-before-auto`}>
        <ReportHeading icon={<Users />} title="Beneficiaries added by this officer" description="Only beneficiary records created by the signed-in officer." onPrint={printReport} />
        {beneficiaries.length ? <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr><th>Beneficiary no.</th><th>Name</th><th>Category</th><th>Barangay</th><th>Date added</th></tr></thead><tbody>{beneficiaries.map((row) => <tr key={row.beneficiaryNumber}><td className="font-semibold">{row.beneficiaryNumber}</td><td>{row.fullName}</td><td>{row.categoryName}</td><td>{row.barangay || "—"}</td><td>{dateFormatter.format(new Date(row.registrationDate))}</td></tr>)}</tbody></table></div> : <EmptyState text="No beneficiary records have been added by this officer yet." />}
      </section>

      <section className={`${styles.reportPanel} print:break-before-auto`}>
        <ReportHeading icon={<HeartHandshake />} title="Completed assistance handled by this officer" description="Only assistance records completed and released by the signed-in officer." onPrint={printReport} />
        {assistance.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr><th>Reference no.</th><th>Beneficiary</th><th>Assistance</th><th>Category</th><th>Completed</th><th className="text-right">Amount</th></tr></thead><tbody>{assistance.map((row) => <tr key={row.referenceNumber}><td className="font-semibold">{row.referenceNumber}</td><td>{row.beneficiaryName}</td><td>{assistanceLabels[row.type] ?? (row.otherType || row.type)}</td><td>{row.categoryName}</td><td>{dateFormatter.format(new Date(row.providedAt || row.visitDate))}</td><td className="text-right tabular-nums">{row.financialAmount === null ? "—" : peso.format(row.financialAmount)}</td></tr>)}</tbody></table></div> : <EmptyState text="No completed assistance records have been recorded by this officer yet." />}
      </section>
    </main>
  );
}

function SummaryCard({ icon, label, value, tone }: { icon: ReactNode; label: string; value: number | string; tone: "blue" | "green" | "gold" }) {
  return <article className={`${styles.summaryCard} ${styles[tone]}`}><span className={styles.summaryIcon}>{icon}</span><div><p>{label}</p><strong>{typeof value === "number" ? value.toLocaleString("en-PH") : value}</strong></div></article>;
}

function ReportHeading({ icon, title, description, onPrint }: { icon: ReactNode; title: string; description: string; onPrint: () => void }) {
  return <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2EAF4] pb-4"><div className="flex items-start gap-3"><span className={styles.sectionIcon}>{icon}</span><div><h2 className="text-lg font-extrabold text-[#102A4C]">{title}</h2><p className="mt-1 text-xs text-[#6B7F99]">{description}</p></div></div><button type="button" onClick={onPrint} className="print:hidden inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#BFD2EA] px-3 text-xs font-bold text-[#0B4599] transition hover:bg-[#EEF6FF]"><FileText className="size-3.5" aria-hidden="true" />Print list</button></header>;
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-[#C8D8EA] bg-[#F8FBFF] px-4 py-8 text-center text-sm text-[#6B7F99]">{text}</div>;
}
