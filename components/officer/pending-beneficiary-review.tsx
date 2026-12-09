"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowLeft, FileText, Pencil, Save } from "lucide-react";
import { updateBeneficiaryIntakeAction, type BeneficiaryActionState } from "@/app/actions/mswd";
import { AllIntakeFields } from "@/components/beneficiaries/beneficiary-registration-wizard";

const initialState: BeneficiaryActionState = { ok: true, message: "" };
type DocumentItem = { id: string; originalName: string; fileType: string | null; reviewStatus: string; reviewNote: string | null };
type ReviewBeneficiary = { id: string; beneficiaryNumber: string; firstName: string; middleName: string; lastName: string; categoryId: string; categoryName: string; generalIntakeData: Record<string, unknown> | null; documents: DocumentItem[] };

function setSavedValues(form: HTMLFormElement, data: Record<string, unknown>) {
  for (const [name, raw] of Object.entries(data)) {
    const values = Array.isArray(raw) ? raw.map(String) : [String(raw ?? "")];
    const targetName = name === "familyComposition" ? "intakeFamilyMember" : name;
    const fields = Array.from(form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(`[name="${targetName}"]`));
    if (!fields.length) continue;
    if (fields.every((field) => field instanceof HTMLInputElement && field.type === "checkbox")) {
      fields.forEach((field) => { if (field instanceof HTMLInputElement) field.checked = values.includes(field.value); });
    } else if (targetName === "intakeFamilyMember") {
      fields.forEach((field, index) => { field.value = values[index] ?? ""; });
    } else {
      fields[0].value = values[0] ?? "";
    }
  }
}

export function OfficerPendingBeneficiaryReview({ beneficiary, backHref }: { beneficiary: ReviewBeneficiary; backHref: string }) {
  const [state, formAction, pending] = useActionState(updateBeneficiaryIntakeAction, initialState);
  const [editing, setEditing] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const identity = { firstName: beneficiary.firstName, middleName: beneficiary.middleName, lastName: beneficiary.lastName };
  useEffect(() => { if (editing && formRef.current && beneficiary.generalIntakeData) setSavedValues(formRef.current, { ...beneficiary.generalIntakeData, ...identity }); }, [editing, beneficiary.generalIntakeData]);
  return <div className="mx-auto max-w-6xl space-y-5 pb-10"><Link href={backHref} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#D4E3F0] bg-white px-4 text-sm font-semibold text-[#0B4599]"><ArrowLeft className="size-4" />Back to pending beneficiaries</Link><header className="rounded-[26px] bg-linear-to-br from-[#071A35] via-[#123E67] to-[#19716D] p-6 text-white shadow-lg"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#CAF0E8]">Pending beneficiary details</p><h1 className="mt-2 text-3xl font-bold">{[beneficiary.firstName, beneficiary.middleName, beneficiary.lastName].filter(Boolean).join(" ")}</h1><p className="mt-2 text-sm text-blue-100">{beneficiary.beneficiaryNumber} · {beneficiary.categoryName}</p></header><section className="rounded-2xl border border-[#D4E3F0] bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#EAF3FF] text-[#0B4599]"><FileText className="size-5" /></span><div><h2 className="font-bold text-[#102748]">Submitted intake details</h2><p className="text-xs text-[#6480A9]">Review the information and update any corrections or missing details.</p></div></div>{!editing && <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-2 rounded-lg bg-[#0B4599] px-4 py-2.5 text-sm font-semibold text-white"><Pencil className="size-4" />Edit intake form</button>}</div>{editing ? <form ref={formRef} action={formAction} className="mt-5 space-y-5"><input type="hidden" name="beneficiaryId" value={beneficiary.id} /><AllIntakeFields category={{ id: beneficiary.categoryId, name: beneficiary.categoryName }} /><div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4EDF5] pt-5"><button type="button" onClick={() => setEditing(false)} className="rounded-lg border border-[#D4E3F0] px-4 py-2.5 text-sm font-semibold text-[#405B80]">Cancel</button><button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-[#0B4599] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><Save className="size-4" />{pending ? "Sending follow-up..." : "Save and notify admin"}</button></div>{state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm text-emerald-700" : "text-sm text-rose-700"}>{state.message}</p>}</form> : <p className="mt-5 rounded-lg bg-[#F5F9FE] p-4 text-sm text-[#405B80]">The submitted intake form is saved. Select “Edit intake form” to follow up on missing requirements and notify the administrator.</p>}</section><section className="rounded-2xl border border-[#D4E3F0] bg-white shadow-sm"><header className="border-b border-[#E4EDF5] px-5 py-4"><h2 className="font-bold text-[#102748]">Submitted supporting documents</h2></header><div className="divide-y divide-[#E4EDF5]">{beneficiary.documents.length ? beneficiary.documents.map((document) => <div key={document.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="text-sm font-bold text-[#102748]">{document.originalName}</p><p className="text-xs text-[#6480A9]">{document.fileType ?? "Supporting document"} · {document.reviewStatus}</p>{document.reviewNote && <p className="mt-1 text-xs text-rose-700">{document.reviewNote}</p>}</div><Link href={`/api/beneficiaries/${encodeURIComponent(beneficiary.id)}/documents/${encodeURIComponent(document.id)}`} target="_blank" className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700">View document</Link></div>) : <p className="px-5 py-6 text-sm text-[#6480A9]">No supporting documents submitted.</p>}</div></section></div>;
}
