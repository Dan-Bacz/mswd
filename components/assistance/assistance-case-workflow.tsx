"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Camera, Check, CheckCircle2, ChevronDown, ClipboardList, FileCheck, FileText, FolderOpen, IdCard, Printer, Upload, WalletCards } from "lucide-react";
import {
  completeAssistanceStep,
  completeAdminAssistanceStep,
  releaseAssistanceCase,
  releaseAdminAssistanceCase,
  startAssistanceCase,
  startAdminAssistanceCase,
  uploadAssistanceDocument,
  uploadAdminAssistanceDocument,
  type CaseActionState,
} from "@/app/actions/assistance-workflow";
import { ASSISTANCE_TYPE_LABELS, ASSISTANCE_TYPE_OPTIONS, type AssistanceType } from "@/lib/assistance";
import { ASSISTANCE_CASE_STEPS, assistanceDocuments, MAX_ASSISTANCE_DOCUMENT_BYTES, validIdRequirement } from "@/lib/assistance-workflow";

const initialState: CaseActionState = { message: "" };
const inputClass = "mt-1.5 w-full rounded-xl border border-[#CADDE8] bg-[#F8FBFE] px-3 py-2.5 text-sm text-[#102A4C] outline-none focus:border-[#1763AB] focus:bg-white focus:ring-2 focus:ring-blue-100";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0B4599] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#073783] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599] disabled:opacity-50";
const secondary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#C8DBE8] bg-white px-3 py-2 text-sm font-semibold text-[#174C71] hover:bg-[#EDF7FB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174C71]";
const panel = "overflow-hidden rounded-2xl border border-[#D7E6EF] bg-white shadow-[0_16px_34px_-28px_#173a61]";
const panelBody = "space-y-4 p-4 sm:p-6";
const panelFooter = "flex flex-wrap items-center justify-end gap-2 border-t border-[#D7E6EF] bg-[#F4F8FC] px-4 py-3 sm:px-6";

function StepHeading({ title, description, icon: Icon }: { title: string; description?: string; icon: typeof ClipboardList }) {
  return (
    <header className="flex items-start gap-3 border-b border-[#D7E6EF] bg-linear-to-r from-[#EFF6FE] to-white px-4 py-4 sm:px-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#DCEBFC] text-[#0B4599]"><Icon className="size-5" aria-hidden="true" /></span>
      <div>
        <h2 className="font-bold text-[#102A4C] sm:text-lg">{title}</h2>
        {description && <p className="mt-1 text-sm text-[#45627B]">{description}</p>}
      </div>
    </header>
  );
}

function StatusMessage({ state }: { state: CaseActionState }) {
  if (!state.message) return null;
  return <p role={state.ok ? "status" : "alert"} className={`rounded-lg px-3 py-2 text-sm ${state.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>{state.message}</p>;
}

function CaseSteps({ completed }: { completed: number }) {
  return (
    <ol aria-label="Assistance workflow progress" className="grid grid-cols-2 gap-2 rounded-2xl border border-[#D7E6EF] bg-[#EAF1F8] p-2 md:grid-cols-4">
      {ASSISTANCE_CASE_STEPS.map((label, index) => {
        const done = index < completed;
        const active = index === completed;
        return (
          <li key={label} aria-current={active ? "step" : undefined} className={`flex min-w-0 items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold sm:gap-3 sm:p-3 sm:text-sm ${active ? "border-[#0B4599] bg-[#0B4599] text-white shadow-sm" : done ? "border-[#B9DCD4] bg-[#F0FAF6] text-[#174F45]" : "border-[#D7E6EF] bg-white text-[#395571]"}`}>
            <span className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs ${done ? "bg-[#126253] text-white" : active ? "bg-white/20 text-white" : "bg-[#E7F0F7] text-[#123E67]"}`}>
              {done ? <Check className="size-4" aria-hidden="true" /> : index + 1}
            </span>
            <span>{label}{done && <span className="sr-only"> completed</span>}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function CaseHeader({ title, description, backHref, status, changeCategory = false, adminMode = false }: { title: string; description: string; backHref: string; status?: string; changeCategory?: boolean; adminMode?: boolean }) {
  return (
    <header className="relative isolate overflow-hidden rounded-[26px] bg-linear-to-br from-[#081F40] via-[#123F72] to-[#216BA3] px-5 py-6 text-white shadow-[0_18px_34px_-22px_#102d4d] sm:px-7">
      <span aria-hidden="true" className="pointer-events-none absolute -top-24 -right-12 -z-10 size-64 rounded-full border-[30px] border-white/10" />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-[#D8EBFF] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"><ArrowLeft className="size-4" aria-hidden="true" />Assistance registry</Link>
        {changeCategory && <Link href={`${adminMode ? "/admin" : "/officer"}/assistance/new`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#D8EBFF] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"><FolderOpen className="size-4" aria-hidden="true" />Change category</Link>}
      </div>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1 wrap-anywhere text-sm text-[#D8EBFF]">{description}</p>
        </div>
        {status && <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${status === "Completed" ? "bg-[#D8F3E7] text-[#174F45]" : "bg-[#FFEFCC] text-[#713F0E]"}`}>{status}</span>}
      </div>
    </header>
  );
}

export function StartAssistanceCase({ categoryId, categoryName, caseId, beneficiaries, initialBeneficiaryId, today, backHref, adminMode = false }: {
  categoryId: string;
  categoryName: string;
  caseId: string;
  beneficiaries: { id: string; name: string; number: string }[];
  initialBeneficiaryId?: string;
  today: string;
  backHref: string;
  adminMode?: boolean;
}) {
  const [state, action, pending] = useActionState((adminMode ? startAdminAssistanceCase : startAssistanceCase).bind(null, categoryId), initialState);
  const [type, setType] = useState("");
  const [beneficiary, setBeneficiary] = useState(initialBeneficiaryId ?? "");
  const [visitDate, setVisitDate] = useState(today);
  const [purpose, setPurpose] = useState("");
  const [description, setDescription] = useState("");
  const [otherType, setOtherType] = useState("");
  return (
    <main className="mx-auto max-w-5xl space-y-5 pb-10">
      <CaseHeader title="New assistance case" description={categoryName} backHref={backHref} changeCategory={!initialBeneficiaryId} adminMode={adminMode} />
      <CaseSteps completed={0} />
      <form action={action} className={panel}>
        <input name="caseId" type="hidden" value={caseId} />
        <StepHeading title="Assistance form" description="Record the beneficiary’s request and the reason for the visit." icon={ClipboardList} />
        <div className={panelBody}>
          <StatusMessage state={state} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-[#294761]">Beneficiary
              <select name="beneficiaryId" className={inputClass} required value={beneficiary} onChange={(event) => setBeneficiary(event.currentTarget.value)}>
                <option value="">Choose a beneficiary</option>
                {beneficiaries.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {entry.number}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-[#294761]">Visit date
              <input type="date" name="visitDate" className={inputClass} required value={visitDate} max={today} onChange={(event) => setVisitDate(event.currentTarget.value)} />
            </label>
            <label className="text-sm font-semibold text-[#294761]">Assistance type
              <select name="type" className={inputClass} required value={type} onChange={(event) => setType(event.currentTarget.value)}>
                <option value="">Choose an assistance type</option>
                {ASSISTANCE_TYPE_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            {type === "OTHER" && <label className="text-sm font-semibold text-[#294761]">Name of assistance
              <input name="otherType" className={inputClass} required maxLength={160} value={otherType} onChange={(event) => setOtherType(event.currentTarget.value)} />
            </label>}
            <label className="text-sm font-semibold text-[#294761]">Purpose of visit
              <input name="purpose" className={inputClass} required maxLength={300} value={purpose} onChange={(event) => setPurpose(event.currentTarget.value)} />
            </label>
            <label className="text-sm font-semibold text-[#294761] sm:col-span-2">Assistance requested and circumstances
              <textarea name="requestedDescription" className={inputClass} required rows={4} maxLength={3000} value={description} onChange={(event) => setDescription(event.currentTarget.value)} />
            </label>
          </div>
        </div>
        <div className={panelFooter}>
          <button type="submit" disabled={pending} className={primary}>{pending ? "Saving…" : "Mark form done"}<ArrowRight className="size-4" aria-hidden="true" /></button>
        </div>
      </form>
    </main>
  );
}

type CaseDocument = { id: string; documentKey: string; originalName: string };
type CaseRequirement = ReturnType<typeof assistanceDocuments>[number];

function DocumentUpload({ caseId, requirement, document, adminMode = false }: { caseId: string; requirement: CaseRequirement; document?: CaseDocument; adminMode?: boolean }) {
  const [state, action, pending] = useActionState((adminMode ? uploadAdminAssistanceDocument : uploadAssistanceDocument).bind(null, caseId, requirement.key), initialState);
  const [camera, setCamera] = useState(false);
  return (
    <form action={action} className="space-y-3 rounded-xl border border-[#D7E6EF] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#EAF2FC] text-[#0B4599]"><FileText className="size-4" aria-hidden="true" /></span>
          <div className="min-w-0">
            <label htmlFor={requirement.key} className="text-sm font-bold text-[#102A4C]">{requirement.label}</label>
            <p className="mt-0.5 text-xs leading-relaxed text-[#45627B]">{requirement.detail}</p>
          </div>
        </div>
        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${document ? "bg-emerald-100 text-emerald-800" : requirement.required ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700"}`}>
          {document ? "Saved" : requirement.required ? "Required" : "When applicable"}
        </span>
      </div>
      {document && <div className="rounded-lg bg-[#EDF8F3] px-3 py-2"><DocumentLink caseId={caseId} document={document} /></div>}
      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#F1F6FC] p-2">
        <input id={requirement.key} key={String(camera)} name="document" type="file" required accept={camera ? "image/jpeg,image/png,image/webp" : "application/pdf,image/jpeg,image/png,image/webp"} capture={camera ? "environment" : undefined} className="min-w-0 flex-[1_1_14rem] rounded-lg border border-[#CADDE8] bg-white p-2 text-xs text-[#294761] file:mr-2 file:rounded-md file:border-0 file:bg-[#E2EDFB] file:px-2 file:py-1 file:font-semibold file:text-[#0B4599] focus-visible:outline-2 focus-visible:outline-[#0B4599]"
          onChange={(event) => {
            const input = event.currentTarget;
            input.setCustomValidity((input.files?.[0]?.size ?? 0) > MAX_ASSISTANCE_DOCUMENT_BYTES ? "Choose a file up to 3 MB." : "");
          }}
        />
        <button type="button" className={secondary} onClick={() => setCamera((current) => !current)} disabled={pending}>
          {camera ? <Upload className="size-4" aria-hidden="true" /> : <Camera className="size-4" aria-hidden="true" />}{camera ? "Use file picker" : "Use camera"}
        </button>
        <button type="submit" disabled={pending} className={secondary}>{pending ? "Saving…" : document ? "Replace file" : "Save file"}</button>
      </div>
      <StatusMessage state={state} />
    </form>
  );
}

function DocumentLink({ caseId, document }: { caseId: string; document: CaseDocument }) {
  return <Link href={`/api/assistance/${encodeURIComponent(caseId)}/documents/${encodeURIComponent(document.id)}`} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full wrap-anywhere text-sm font-semibold text-[#0B5383] underline underline-offset-2">{document.originalName}<span className="sr-only"> (opens in a new tab or downloads)</span></Link>;
}

function DocumentStep({ id, step, type, documents, requiredDocumentKeys, backHref, adminMode = false }: {
  id: string;
  step: 1 | 2;
  type: AssistanceType;
  documents: CaseDocument[];
  requiredDocumentKeys: string[];
  backHref: string;
  adminMode?: boolean;
}) {
  const [state, action, pending] = useActionState((adminMode ? completeAdminAssistanceStep : completeAssistanceStep).bind(null, id, step), initialState);
  const [required, setRequired] = useState(requiredDocumentKeys);
  const options = step === 1 ? assistanceDocuments(type) : [validIdRequirement];
  const saved = new Map(documents.map((entry) => [entry.documentKey, entry]));
  const requiredOptions = options.filter((item) => item.required || required.includes(item.key));
  const savedCount = requiredOptions.filter((item) => saved.has(item.key)).length;
  return (
    <section className={panel}>
      <StepHeading title={ASSISTANCE_CASE_STEPS[step]} description="Upload or capture each file, then save it to the case." icon={step === 1 ? FileCheck : IdCard} />
      <div className={`bg-[#F7FAFE] ${panelBody}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D7E6EF] bg-white px-3 py-2.5">
          <p className="text-xs text-[#45627B]">PDF, JPEG, PNG, or WebP · Up to 3 MB per file</p>
          {requiredOptions.length > 0 && <p className="rounded-full bg-[#E3EEFC] px-2.5 py-1 text-xs font-bold text-[#174C71]">{savedCount} of {requiredOptions.length} required saved</p>}
        </div>
        {step === 1 && <p className="text-xs text-[#45627B]">Review any additional requirements for this case before marking the step done. <a className="font-semibold underline" href="https://aics.dswd.gov.ph/wp-content/uploads/2023/08/AICS-Citizens-Charter-Onsite.pdf" target="_blank" rel="noopener noreferrer">DSWD AICS document guide</a></p>}
        {step === 1 && <p className="text-xs font-medium text-[#294761]">Mark any additional documents required for this case. The case stays pending until those files are saved.</p>}
        {options.map((requirement) => (
          <div key={requirement.key} className="space-y-2">
            <DocumentUpload caseId={id} requirement={{ ...requirement, required: requirement.required || required.includes(requirement.key) }} document={saved.get(requirement.key)} adminMode={adminMode} />
            {step === 1 && !requirement.required && (
              <label className="flex items-center gap-2 px-2 text-xs font-semibold text-[#294761]">
                <input form="assistance-document-review" type="checkbox" name="requiredDocument" value={requirement.key} checked={required.includes(requirement.key)} onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  setRequired((current) => checked ? [...current, requirement.key] : current.filter((key) => key !== requirement.key));
                }} className="accent-teal-700" />
                Require {requirement.label.toLowerCase()} for this case
              </label>
            )}
          </div>
        ))}
      </div>
      <form id="assistance-document-review" action={action} className="space-y-3 border-t border-[#D7E6EF] bg-white p-4 sm:p-6">
        <StatusMessage state={state} />
        <label className="flex items-start gap-2 rounded-xl border border-[#D7E6EF] bg-[#F4F8FC] p-3 text-sm font-medium text-[#294761]">
          <input type="checkbox" name="reviewed" value="yes" required className="mt-1 accent-teal-700" />
          {step === 1 ? "I reviewed the documents and all requirements applicable to this case are complete." : "I reviewed the valid ID and confirmed whose ID it is."}
        </label>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button type="submit" name="intent" value="complete" className={`order-2 ${primary}`} disabled={pending}>{pending ? "Saving…" : "Mark step done"}<ArrowRight className="size-4" aria-hidden="true" /></button>
          {step === 1
            ? <button type="submit" name="intent" value="save" formNoValidate className={secondary} disabled={pending}>Save checklist and continue later</button>
            : <Link href={backHref} className={secondary}>Continue later</Link>}
        </div>
      </form>
    </section>
  );
}

function ReleaseStep({ id, type, today, visitDate, backHref, adminMode = false }: { id: string; type: AssistanceType; today: string; visitDate: string; backHref: string; adminMode?: boolean }) {
  const [state, action, pending] = useActionState((adminMode ? releaseAdminAssistanceCase : releaseAssistanceCase).bind(null, id), initialState);
  const cashRequired = type === "FINANCIAL_ASSISTANCE";
  const [method, setMethod] = useState(cashRequired ? "cash" : "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [description, setDescription] = useState("");
  const [transaction, setTransaction] = useState("");
  return (
    <form action={action} className={panel}>
      <StepHeading title="Record assistance release" description="Enter the amount or service delivered to prepare the receipt." icon={WalletCards} />
      <div className={panelBody}>
        <StatusMessage state={state} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-[#294761]">Release method
            <select name="method" className={inputClass} required value={method} onChange={(event) => setMethod(event.currentTarget.value)}>
              {!cashRequired && <option value="">Choose a method</option>}
              <option value="cash">Cash assistance</option>
              {!cashRequired && <option value="service">Goods or service</option>}
            </select>
          </label>
          <label className="text-sm font-semibold text-[#294761]">Date released
            <input type="date" name="providedAt" className={inputClass} required min={visitDate} max={today} value={date} onChange={(event) => setDate(event.currentTarget.value)} />
          </label>
          {method === "cash" && <label className="text-sm font-semibold text-[#294761]">Amount released (₱)
            <input type="number" name="amount" className={inputClass} required min="0.01" step="0.01" max="9999999999.99" value={amount} onChange={(event) => setAmount(event.currentTarget.value)} />
          </label>}
          <label className="text-sm font-semibold text-[#294761]">Transaction or voucher reference (optional)
            <input name="transactionDetails" className={inputClass} maxLength={300} value={transaction} onChange={(event) => setTransaction(event.currentTarget.value)} />
          </label>
          <label className="text-sm font-semibold text-[#294761] sm:col-span-2">Assistance delivered
            <textarea name="description" className={inputClass} required rows={4} maxLength={3000} value={description} onChange={(event) => setDescription(event.currentTarget.value)} />
          </label>
        </div>
        <label className="flex items-start gap-2 rounded-xl border border-[#D7E6EF] bg-[#F4F8FC] p-3 text-sm font-medium text-[#294761]"><input type="checkbox" name="released" value="yes" required className="mt-1 accent-teal-700" />I confirm that the assistance has been released to the beneficiary or authorized representative.</label>
      </div>
      <div className={panelFooter}>
        <Link href={backHref} className={secondary}>Continue later</Link>
        <button type="submit" className={primary} disabled={pending}>{pending ? "Saving…" : "Complete case and create receipt"}</button>
      </div>
    </form>
  );
}

export function AssistanceCaseProgress({ caseId, step, type, reference, beneficiaryName, purpose, description, documents, requiredDocumentKeys, backHref, today, visitDate, receipt, adminMode = false }: {
  caseId: string;
  step: number;
  type: AssistanceType;
  reference: string;
  beneficiaryName: string;
  purpose: string;
  description: string;
  documents: CaseDocument[];
  requiredDocumentKeys: string[];
  backHref: string;
  today: string;
  visitDate: string;
  receipt?: ReactNode;
  adminMode?: boolean;
}) {
  return (
    <main className="mx-auto max-w-5xl space-y-5 pb-10">
      <CaseHeader title={ASSISTANCE_TYPE_LABELS[type]} description={`${reference} · ${beneficiaryName}`} backHref={backHref} status={step === 4 ? "Completed" : "Pending"} />
      <CaseSteps completed={step} />
      <div className={`grid items-start gap-4 ${step < 4 ? "lg:grid-cols-[minmax(0,1fr)_16rem]" : ""}`}>
        <div className="min-w-0">
          {(step === 1 || step === 2) && <DocumentStep key={step} id={caseId} step={step} type={type} documents={documents} requiredDocumentKeys={requiredDocumentKeys} backHref={backHref} adminMode={adminMode} />}
          {step === 3 && <ReleaseStep id={caseId} type={type} today={today} visitDate={visitDate} backHref={backHref} adminMode={adminMode} />}
          {step === 4 && (
            <section className="space-y-4">
              <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C7E3DC] bg-[#EDF9F4] px-4 py-4 text-[#124F49] sm:px-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#D5F0E6]"><CheckCircle2 className="size-5" aria-hidden="true" /></span>
                  <div>
                    <h2 className="font-bold">Assistance released</h2>
                    <p className="text-xs text-[#326458]">Receipt ready to print</p>
                  </div>
                </div>
                <button type="button" className={primary} onClick={() => window.print()}><Printer className="size-4" aria-hidden="true" />Print receipt</button>
              </header>
              {receipt}
            </section>
          )}
        </div>
        <details className={`group min-w-0 text-sm text-[#294761] ${panel}`}>
          <summary className="flex cursor-pointer list-none items-center gap-2 bg-[#EFF6FE] px-4 py-3 font-bold text-[#102A4C] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0B4599] [&::-webkit-details-marker]:hidden">
            <ClipboardList className="size-4 shrink-0 text-[#0B4599]" aria-hidden="true" />
            <span className="flex-1">Saved form and files</span>
            <ChevronDown className="size-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="border-t border-[#D7E6EF] p-4">
            <p className="wrap-anywhere font-semibold">{purpose}</p>
            <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{description}</p>
            {documents.length > 0 && <ul className="mt-3 divide-y divide-[#D7E6EF] border-t border-[#D7E6EF]">{documents.map((document) => {
              const label = [...assistanceDocuments(type), validIdRequirement].find((item) => item.key === document.documentKey)?.label;
              return <li key={document.id} className="py-2"><p className="text-xs font-semibold">{label}</p><DocumentLink caseId={caseId} document={document} /></li>;
            })}</ul>}
          </div>
        </details>
      </div>
    </main>
  );
}
