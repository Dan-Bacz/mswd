"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { ArrowLeft, LoaderCircle, Save } from "lucide-react";
import { createBeneficiaryAction, type BeneficiaryActionState } from "@/app/actions/mswd";
import { GeneralIntakeOfficialFields } from "@/components/beneficiaries/general-intake-page-form";
import { BeneficiaryIdFields } from "@/components/beneficiaries/beneficiary-id-fields";
import type { RegistryCategory } from "@/components/admin/beneficiary-registry";

const initialState: BeneficiaryActionState = { ok: true, message: "" };

export function BeneficiaryRegistrationWizard({ category, backHref }: { category: RegistryCategory; backHref: string }) {
  const [state, formAction, pending] = useActionState(createBeneficiaryAction, initialState);
  const [step, setStep] = useState(1);
  const formRef = useRef<HTMLFormElement>(null);

  function nextStep() {
    const fields = formRef.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      '[data-intake-step="1"] input, [data-intake-step="1"] select, [data-intake-step="1"] textarea',
    );
    const invalid = Array.from(fields ?? []).find((field) => !field.checkValidity());
    if (invalid) { invalid.reportValidity(); invalid.focus(); return; }
    setStep(2);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-[#405B80]"><ArrowLeft className="h-4 w-4" />Back to beneficiaries</Link>
      <header className="rounded-2xl border border-[#D9E5F5] bg-white p-6 shadow-sm"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0B4599]">Beneficiary registry</p><h1 className="mt-2 text-3xl font-bold text-[#12335F]">Add {category.name} beneficiary</h1><p className="mt-2 text-sm text-[#6480A9]">Complete every intake field in Step 1. Step 2 is only for supporting documents.</p></header>
      <div className="rounded-2xl border border-[#D9E5F5] bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 grid grid-cols-2 gap-3">{["All intake fields", "Supporting documents"].map((label, index) => <div key={label}><div className={`mb-2 h-1 rounded-full ${step >= index + 1 ? "bg-[#0645AD]" : "bg-[#E8EDF4]"}`} /><p className="text-xs font-semibold text-[#0645AD]">0{index + 1} {label}</p></div>)}</div>
        <form ref={formRef} action={formAction} encType="multipart/form-data">
          {!state.ok && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{state.message}</div>}
          <div data-intake-step="1" hidden={step !== 1}><GeneralIntakeOfficialFields category={category} officers={[]} officerMode fieldErrors={state.fieldErrors} showDefaultDate /></div>
          <section hidden={step !== 2} className="mx-auto max-w-[920px] rounded-xl border border-[#D9E5F5] bg-[#F8FBFF] p-5 sm:p-7"><h2 className="text-lg font-bold text-[#0B1A3E]">Supporting documents</h2><p className="mt-1 text-sm text-[#7184A0]">Upload available documents. Missing items remain visible to administrators for review.</p><div className="mt-4"><label className="text-sm font-medium text-[#172B4D]">Profile photo<input name="profileImageUpload" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1.5 h-11 w-full rounded-lg border border-[#DCE3EE] bg-white px-3 py-2 text-xs" /></label></div><BeneficiaryIdFields fieldErrors={state.fieldErrors} /></section>
          <footer className="mt-6 flex justify-between gap-3 border-t border-[#E8EDF4] pt-5"><Link href={backHref} className="inline-flex h-11 items-center rounded-lg border border-[#DCE3EE] px-5 text-sm font-semibold text-[#405B80]">Cancel</Link><div className="flex gap-3">{step === 2 && <button type="button" onClick={() => setStep(1)} className="inline-flex h-11 items-center rounded-lg border border-[#DCE3EE] px-5 text-sm font-semibold text-[#405B80]">Back</button>}{step === 1 ? <button type="button" onClick={nextStep} className="inline-flex h-11 items-center rounded-lg bg-[#0B1A3E] px-5 text-sm font-semibold text-white">Next</button> : <button type="submit" disabled={pending} className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0B1A3E] px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{pending ? "Submitting..." : "Submit for approval"}</button>}</div></footer>
        </form>
      </div>
    </div>
  );
}
