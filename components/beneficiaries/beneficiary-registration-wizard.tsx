"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, LoaderCircle, Save } from "lucide-react";
import { createBeneficiaryAction, type BeneficiaryActionState } from "@/app/actions/mswd";
import { BeneficiaryIdFields } from "@/components/beneficiaries/beneficiary-id-fields";
import type { RegistryCategory, RegistryOfficer } from "@/components/admin/beneficiary-registry";
import { MAHAYAG_BARANGAYS } from "@/lib/locations";

const initialState: BeneficiaryActionState = { ok: true, message: "" };
const input = "mt-1.5 h-10 w-full rounded-lg border border-[#D9E5F5] bg-white px-3 text-sm text-[#172B4D] outline-none focus:border-[#0B4599] focus:ring-4 focus:ring-blue-100";
const area = `${input} h-auto py-2`;
const requiredFieldNames = new Set(["firstName", "lastName", "dateOfBirth", "sex", "address", "barangay"]);

function Field({ name, label, type = "text", required = false }: { name: string; label: string; type?: string; required?: boolean }) {
  const isRequired = required || requiredFieldNames.has(name);
  return <label className="text-sm font-medium text-[#405B80]">{label}{isRequired && " *"}<input name={name} type={type} required={isRequired} className={input} /></label>;
}
function Area({ name, label, rows = 3, required = false }: { name: string; label: string; rows?: number; required?: boolean }) {
  const isRequired = required || requiredFieldNames.has(name);
  return <label className="text-sm font-medium text-[#405B80]">{label}{isRequired && " *"}<textarea name={name} rows={rows} required={isRequired} className={area} /></label>;
}
function Select({ name, label, options, required = false }: { name: string; label: string; options: readonly (readonly [string, string])[]; required?: boolean }) {
  const isRequired = required || requiredFieldNames.has(name);
  return <label className="text-sm font-medium text-[#405B80]">{label}{isRequired && " *"}<select name={name} required={isRequired} defaultValue="" className={input}><option value="">Select</option>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>;
}
function Checks({ name, title, options }: { name: string; title: string; options: readonly string[] }) {
  return <fieldset><legend className="text-sm font-semibold text-[#405B80]">{title}</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">{options.map((option) => <label key={option} className="flex items-center gap-2 text-sm text-[#405B80]"><input type="checkbox" name={name} value={option} className="size-4 accent-[#0B4599]" />{option}</label>)}</div></fieldset>;
}

export function AllIntakeFields({ category, officers = [] }: { category: RegistryCategory; officers?: RegistryOfficer[] }) {
  const sex = [["MALE", "Male"], ["FEMALE", "Female"], ["OTHER", "Other"]] as const;
  const civil = [["SINGLE", "Single"], ["MARRIED", "Married"], ["WIDOWED", "Widowed"], ["SEPARATED", "Separated"], ["DIVORCED", "Divorced"], ["OTHERS", "Others"]] as const;
  return <div className="space-y-5">
    <input type="hidden" name="categoryId" value={category.id} />
    <section className="rounded-xl border border-[#D9E5F5] bg-white p-5"><h2 className="text-lg font-bold text-[#0B1A3E]">Client identity</h2><p className="mt-1 text-xs text-[#6480A9]">All intake fields are optional. Submit what is available and administrators can complete missing details during review.</p><div className="mt-4 grid gap-4 sm:grid-cols-3"><Field name="lastName" label="Last name" /><Field name="firstName" label="First name" /><Field name="middleName" label="Middle name" /><Field name="dateOfBirth" label="Date of birth" type="date" /><Field name="age" label="Age" type="number" /><Select name="sex" label="Sex" options={sex} /><Select name="civilStatus" label="Civil status" options={civil} /><Field name="suffix" label="Suffix" /><Field name="nationality" label="Nationality" /></div></section>
    <section className="rounded-xl border border-[#D9E5F5] bg-white p-5"><h2 className="text-lg font-bold text-[#0B1A3E]">Contact and residence</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><Area name="address" label="Present address" rows={3} /><div className="grid gap-4"><Select name="barangay" label="Barangay" options={MAHAYAG_BARANGAYS.map((item) => [item, item] as [string, string])} /><Field name="placeOfBirth" label="Place of birth" /><Field name="mobileNumber" label="Mobile number" type="tel" /><Field name="contactNumber" label="Contact number" type="tel" /><Field name="email" label="Email" type="email" /></div></div></section>
    <section className="rounded-xl border border-[#D9E5F5] bg-white p-5"><h2 className="text-lg font-bold text-[#0B1A3E]">Background and admission</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field name="pcn" label="PCN" /><Field name="clientStatus" label="Client status" /><Field name="relationshipToBeneficiary" label="Relationship to beneficiary" /><Field name="highestEducationalAttainment" label="Highest educational attainment" /><Field name="occupation" label="Skills / occupation" /><Field name="monthlyIncome" label="Estimated monthly income" type="number" /><Field name="religion" label="Religion" /><Field name="philhealthNumber" label="PhilHealth number" /><Field name="modeOfAdmission" label="Mode of admission" /><Field name="referringParty" label="Referring party" /><Field name="contactPerson" label="Contact of referring party" /><Area name="remarks" label="Remarks" rows={2} /></div></section>
    <section className="rounded-xl border border-[#D9E5F5] bg-white p-5"><h2 className="text-lg font-bold text-[#0B1A3E]">Family composition</h2><p className="mt-1 text-xs text-[#6480A9]">Add up to six family members. Complete the cells that apply.</p><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] text-xs"><thead><tr>{["Last name", "First name", "Middle name", "Sex", "Birthday", "Civil status", "Relationship", "Occupation", "Income"].map((heading) => <th key={heading} className="border border-[#D9E5F5] bg-[#F4F8FD] p-2 text-left">{heading}</th>)}</tr></thead><tbody>{Array.from({ length: 6 }, (_, row) => <tr key={row}>{Array.from({ length: 9 }, (_, column) => <td key={column} className="border border-[#D9E5F5] p-1"><input name="intakeFamilyMember" aria-label={`${row + 1} ${column + 1}`} className="h-8 w-full min-w-20 rounded border border-slate-200 px-2 text-xs" /></td>)}</tr>)}</tbody></table></div></section>
    <section className="rounded-xl border border-[#D9E5F5] bg-white p-5"><h2 className="text-lg font-bold text-[#0B1A3E]">Assessment and assistance</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><Area name="assessmentProblemPresented" label="Problem presented" rows={5} /><Area name="socialWorkersAssessment" label="Social worker&apos;s assessment" rows={5} /><Area name="clientSubCategory" label="Client sub-category" rows={2} /><Checks name="clientCategory" title="Client category" options={["Children in Need of Special Protection", "Youth in Need of Special Protection", "Person with Disability", "Senior Citizen", "Family Head and other Needy Adult"]} /></div><div className="mt-5 grid gap-5 border-t border-[#E8EDF4] pt-5 sm:grid-cols-2"><Checks name="financialAssistanceType" title="Financial assistance type" options={["Medical", "Burial", "Transportation", "Educational", "Food Subsidy", "Others"]} /><Checks name="materialAssistanceType" title="Material assistance type" options={["Food Pack", "Used Clothing", "Hot Meal", "Assistive Device", "Others"]} /><Field name="financialAssistanceTypeOther" label="Other financial assistance" /><Area name="financialAssistanceValue" label="Financial assistance value" rows={2} /><Field name="financialAssistanceAmount" label="Amount of financial assistance" type="number" /><Field name="modeOfFinancialAssistance" label="Mode of financial assistance" /><Field name="sourceOfAssistance" label="Source of assistance" /><Field name="materialAssistanceSpecify" label="Other material assistance" /><Area name="materialAssistanceSource" label="Source of material assistance" rows={2} /></div></section>
    <section className="rounded-xl border border-[#D9E5F5] bg-white p-5"><h2 className="text-lg font-bold text-[#0B1A3E]">Interview and declaration</h2><div className="mt-4 grid gap-4 sm:grid-cols-3"><Field name="clientSignatureName" label="Client signature / name" /><Field name="interviewedBy" label="Interviewed by" /><Field name="intakeDate" label="Intake date" type="date" /><Field name="intakeMonth" label="Intake month" /><Field name="intakeDay" label="Intake day" /><Field name="intakeYear" label="Intake year" /></div></section>
  </div>;
}

export function BeneficiaryRegistrationWizard({ category, backHref, officers = [] }: { category: RegistryCategory; backHref: string; officers?: RegistryOfficer[] }) {
  const [state, formAction, pending] = useActionState(createBeneficiaryAction, initialState);
  const [step, setStep] = useState(1);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.saved) window.location.assign(backHref); }, [backHref, state.saved]);
  useEffect(() => {
    if (formRef.current) {
      formRef.current.noValidate = true;
      let marker = formRef.current.elements.namedItem("wizardCompleted") as HTMLInputElement | null;
      if (!marker) {
        marker = document.createElement("input");
        marker.type = "hidden";
        marker.name = "wizardCompleted";
        formRef.current.appendChild(marker);
      }
      marker.value = step === 2 ? "yes" : "no";
    }
  }, [step]);
  function nextStep() {
    if (formRef.current && !formRef.current.reportValidity()) return;
    const marker = formRef.current?.elements.namedItem("wizardCompleted") as HTMLInputElement | null;
    if (marker) marker.value = "yes";
    setStep(2);
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (step !== 2) {
      event.preventDefault();
      event.stopPropagation();
      setStep(2);
    }
  }
  return <div className="mx-auto max-w-6xl space-y-5"><Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-[#405B80]"><ArrowLeft className="h-4 w-4" />Back to beneficiaries</Link><header className="rounded-2xl border border-[#D9E5F5] bg-white p-6 shadow-sm"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0B4599]">Beneficiary registry</p><h1 className="mt-2 text-3xl font-bold text-[#12335F]">Add {category.name} beneficiary</h1><p className="mt-2 text-sm text-[#6484A5]">Complete all intake details in this dedicated form. Step 2 is only for documents.</p></header><div className="rounded-2xl border border-[#D9E5F5] bg-white p-4 shadow-sm sm:p-6"><div className="mb-5 grid grid-cols-2 gap-3">{["All intake fields", "Supporting documents"].map((label, index) => <div key={label}><div className={`mb-2 h-1 rounded-full ${step >= index + 1 ? "bg-[#0645AD]" : "bg-[#E8EDF4]"}`} /><p className="text-xs font-semibold text-[#0645AD]">0{index + 1} {label}</p></div>)}</div><form ref={formRef} action={formAction} encType="multipart/form-data" noValidate onSubmit={handleSubmit}>{!state.ok && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{state.message}</div>}<div data-intake-step="1" hidden={step !== 1}><AllIntakeFields category={category} /></div><section hidden={step !== 2} className="mx-auto max-w-[920px] rounded-xl border border-[#D9E5F5] bg-[#F8FBFF] p-5 sm:p-7"><h2 className="text-lg font-bold text-[#0B1A3E]">Supporting documents</h2><p className="mt-1 text-sm text-[#7184A0]">Upload available documents. Missing items remain visible to administrators for review.</p><div className="mt-4"><label className="text-sm font-medium text-[#172B4D]">Profile photo<input name="profileImageUpload" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1.5 h-11 w-full rounded-lg border border-[#DCE3EE] bg-white px-3 py-2 text-xs" /></label></div><BeneficiaryIdFields fieldErrors={state.fieldErrors} /></section><footer className="mt-6 flex justify-between gap-3 border-t border-[#E8EDF4] pt-5"><Link href={backHref} className="inline-flex h-11 items-center rounded-lg border border-[#DCE3EE] px-5 text-sm font-semibold text-[#405B80]">Cancel</Link><div className="flex gap-3">{step === 2 && <button type="button" onClick={() => setStep(1)} className="inline-flex h-11 items-center rounded-lg border border-[#DCE3EE] px-5 text-sm font-semibold text-[#405B80]">Back</button>}{step === 1 ? <button type="button" onClick={nextStep} className="inline-flex h-11 items-center rounded-lg bg-[#0B1A3E] px-5 text-sm font-semibold text-white">Next</button> : <button type="submit" disabled={pending} className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0B1A3E] px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{pending ? "Submitting..." : "Submit for approval"}</button>}</div></footer></form></div></div>;
}
