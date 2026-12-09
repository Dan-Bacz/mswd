"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, CalendarDays, ClipboardList, FileText, IdCard, MapPin, Pencil, Printer, Save, ShieldCheck, UserCircle2 } from "lucide-react";
import { updateBeneficiaryAction, updateBeneficiaryIntakeAction, type BeneficiaryActionState } from "@/app/actions/mswd";
import { archiveBeneficiaryDocumentAction, requestBeneficiaryDocumentRecoveryAction, restoreBeneficiaryDocumentAction } from "@/app/actions/beneficiary-documents";
import { saveBeneficiaryRequirementsAction, updateBeneficiaryApprovalAction } from "@/app/actions/beneficiary-approval";
import { MAHAYAG_BARANGAYS } from "@/lib/locations";
import { VawcIntakeProfile } from "@/components/beneficiaries/vawc-intake-profile";
import { GeneralIntakeOfficialFields } from "@/components/beneficiaries/general-intake-page-form";
import { SoloParentOfficialFields } from "@/components/beneficiaries/solo-parent-official-fields";
import { VawcOfficialForm } from "@/components/beneficiaries/vawc-intake-page-form";

const initialState: BeneficiaryActionState = { ok: true, message: "" };
const inputClass = "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-[#0B4599] focus:ring-4 focus:ring-blue-100";

function fullName(beneficiary: { firstName: string; middleName: string | null; lastName: string; suffix: string | null }) {
  return [beneficiary.firstName, beneficiary.middleName, beneficiary.lastName, beneficiary.suffix].filter(Boolean).join(" ");
}

function printDocument(url: string) {
  const printWindow = window.open(url, "_blank", "noopener,noreferrer");
  if (!printWindow) return;
  printWindow.addEventListener("load", () => printWindow.print(), { once: true });
}

type BeneficiaryProfileData = {
  id: string; beneficiaryNumber: string; firstName: string; middleName: string | null; lastName: string; suffix: string | null; sex: string; dateOfBirth: string | null; age: number | null; civilStatus: string | null; contactNumber: string | null; email: string | null; address: string; barangay: string | null; municipality: string | null; province: string | null; categoryId: string; categoryName: string; assignedOfficerName: string | null; status: string; remarks: string | null; reviewNote?: string | null; missingRequirements?: string[]; assistanceCount: number; hasPhoto: boolean; generalIntakeData: Record<string, unknown> | null; soloParentData: Record<string, unknown> | null;
};

type ProfileDocument = {
  id: string;
  fileType: string | null;
  originalName: string;
  uploadedAt: string;
  deletedAt: string | null;
  recoveryRequests: { id: string; status: string; reason: string | null; createdAt: string; requestedByName: string }[];
};

const documentDate = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeZone: "Asia/Manila" });

export function BeneficiaryProfile({
  beneficiary,
  canEdit: canEditProfile,
  backHref,
  officerDocuments,
  intakeHref,
  intakeMode = false,
  adminMode = false,
}: {
  beneficiary: BeneficiaryProfileData;
  canEdit: boolean;
  backHref: string;
  officerDocuments?: ProfileDocument[];
  intakeHref?: string;
  intakeMode?: boolean;
  adminMode?: boolean;
}) {
  const [state, formAction, pending] = useActionState(intakeMode ? updateBeneficiaryIntakeAction : updateBeneficiaryAction, initialState);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (intakeMode && state.ok && state.saved) window.location.replace(backHref);
  }, [backHref, intakeMode, state.ok, state.saved]);

  const canEdit = canEditProfile && (intakeMode || editing);
  const name = fullName(beneficiary);
  const dateOfBirth = beneficiary.dateOfBirth ? beneficiary.dateOfBirth.slice(0, 10) : "";
  const categoryFormData = beneficiary.soloParentData ?? beneficiary.generalIntakeData;
  const categoryName = beneficiary.categoryName.toLowerCase();
  const isVawc = categoryName.includes("vawc") || (categoryName.includes("special protection") && !categoryName.includes("children in need of special protection"));
  const officerProfile = officerDocuments !== undefined && !intakeMode;
  const missingRegistrationItems = officerDocuments ? [
    !officerDocuments.some((document) => document.fileType === "PROFILE_IMAGE" && !document.deletedAt) ? "Profile photo" : null,
    !officerDocuments.some((document) => document.fileType === "VALID_ID_FRONT" && !document.deletedAt) ? "Valid ID (front)" : null,
    !officerDocuments.some((document) => document.fileType === "VALID_ID_BACK" && !document.deletedAt) ? "Valid ID (back)" : null,
    !categoryFormData ? "Official intake form" : null,
  ].filter((item): item is string => Boolean(item)) : [];
  if (intakeMode && categoryFormData) {
    return (
      <div className="mx-auto max-w-[960px] space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-bold text-[#102748]">Beneficiary intake form</h1>
          <div className="flex flex-wrap gap-2">
            <Link href={backHref} className="inline-flex min-h-10 items-center rounded-lg border border-[#D4E3F0] bg-white px-4 text-sm font-semibold text-[#0B4599] hover:bg-[#ECF5FF]">Back to profile</Link>
            {(officerDocuments !== undefined || !canEdit) && <button type="button" onClick={() => window.print()} className="print:hidden inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0B4599] px-4 text-sm font-semibold text-white hover:bg-[#073783]"><Printer className="size-4" aria-hidden="true" />Print intake form</button>}
            {canEdit && <button form="beneficiary-intake-editor" type="submit" disabled={pending} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0B4599] px-4 text-sm font-semibold text-white hover:bg-[#073783] disabled:opacity-60">
              <Save className="size-4" aria-hidden="true" />{pending ? "Saving..." : "Save changes"}
            </button>}
          </div>
        </header>
        {!state.ok && state.message && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <p>{state.message}</p>
          {state.fieldErrors && <ul className="mt-2 list-inside list-disc">{Object.entries(state.fieldErrors).map(([key, message]) => <li key={key}>{formLabel(key)} Â· {message}</li>)}</ul>}
        </div>}
        <form id="beneficiary-intake-editor" action={canEdit ? formAction : undefined} onSubmit={(event) => saveIntakeInputDefaults(event.currentTarget)}>
          <input type="hidden" name="beneficiaryId" value={beneficiary.id} />
          <SavedOfficialIntakeForm data={categoryFormData} category={{ id: beneficiary.categoryId, name: beneficiary.categoryName }} soloParent={Boolean(beneficiary.soloParentData)} vawc={isVawc} disabled={!canEdit} />
          {canEdit && <button type="submit" disabled={pending} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0B4599] px-4 text-sm font-semibold text-white hover:bg-[#073783] disabled:opacity-60">
            <Save className="size-4" aria-hidden="true" />{pending ? "Saving..." : "Save changes"}
          </button>}
        </form>
      </div>
    );
  }
  return <div className="mx-auto max-w-6xl space-y-6 pb-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link href={backHref} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#D4E3F0] bg-white px-3 text-sm font-semibold text-[#0B4599] hover:bg-[#ECF5FF]">
        <ArrowLeft className="size-4" aria-hidden="true" />Back to beneficiaries
      </Link>
      {canEditProfile && (
        <button type="button" onClick={() => setEditing((current) => !current)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#BBDDD5] bg-[#E8F8F2] px-4 text-sm font-semibold text-[#125B4D] hover:bg-[#D5F0E7]">
          <Pencil className="size-4" aria-hidden="true" />{editing ? "Cancel edit" : "Edit beneficiary"}
        </button>
      )}
    </div>
    <header className="relative overflow-hidden rounded-[26px] bg-linear-to-br from-[#071A35] via-[#123E67] to-[#19716D] text-white shadow-lg"><div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(30,111,190,0.38),transparent_45%)]" /><div className="relative flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7"><div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white/20 bg-white/10 shadow-inner">{beneficiary.hasPhoto ? <Image src={`/api/beneficiaries/${beneficiary.id}/photo`} alt={`${name} profile photo`} fill unoptimized className="object-cover" /> : <UserCircle2 className="h-16 w-16 text-blue-100/60" />}</div><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-[#CAF0E8]">Beneficiary profile</p><h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{name}</h1><div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-blue-100"><span className="rounded-md bg-white/10 px-2.5 py-1 font-semibold">Client ID: {beneficiary.beneficiaryNumber}</span><span className="text-blue-200">{beneficiary.categoryName}</span></div></div><div className="self-start rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-emerald-100"><ShieldCheck className="mr-1 inline h-4 w-4" />{beneficiary.status}</div></div><div className="relative grid border-t border-white/10 bg-black/10 sm:grid-cols-3"><HeaderMeta icon={<MapPin />} label="Registered location" value={[beneficiary.barangay, beneficiary.municipality].filter(Boolean).join(", ") || "Not recorded"} /><HeaderMeta icon={<CalendarDays />} label="Date of birth" value={dateOfBirth || "Not recorded"} /><HeaderMeta icon={<ClipboardList />} label="Assigned officer" value={beneficiary.assignedOfficerName ?? "Unassigned"} /></div></header>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Info label="Age" value={beneficiary.age === null ? "Not recorded" : String(beneficiary.age)} /><Info label="Civil status" value={beneficiary.civilStatus ?? "Not recorded"} /><Info label="Assistance records" value={String(beneficiary.assistanceCount)} /><Info label="Province" value={beneficiary.province ?? "Not recorded"} /></div>
    {beneficiary.status === "PENDING_APPROVAL" && officerProfile && <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-amber-800">Pending administrator review</p><h2 className="mt-1 text-lg font-bold text-amber-950">Registration is not approved yet</h2><p className="mt-1 text-sm text-amber-900">The administrator will review the details and documents below before approval.</p>{(beneficiary.missingRequirements?.length ?? 0) > 0 ? <p className="mt-3 text-sm font-semibold text-amber-950">Requirements requested: {beneficiary.missingRequirements?.join(", ")}</p> : missingRegistrationItems.length ? <p className="mt-3 text-sm font-semibold text-amber-950">Still needed: {missingRegistrationItems.join(", ")}</p> : <p className="mt-3 text-sm font-semibold text-emerald-800">All listed registration details and documents are present.</p>}</section>}
    {adminMode && beneficiary.status === "PENDING_APPROVAL" && <section className="rounded-2xl border border-[#D9E5F5] bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-[#0B4599]">Administrator review</p><h2 className="mt-1 text-lg font-bold text-[#0B1A3E]">Missing requirements</h2><p className="mt-1 text-sm text-[#6480A9]">List each missing document or detail on a new line. Saving this review keeps the beneficiary pending and notifies the officer.</p><form action={saveBeneficiaryRequirementsAction} className="mt-4 space-y-4"><input type="hidden" name="beneficiaryId" value={beneficiary.id} /><textarea name="missingRequirements" rows={4} defaultValue={beneficiary.missingRequirements?.join("\n")} placeholder="Example: Back of valid ID\nProof of residency" className="w-full rounded-lg border border-[#D9E5F5] px-3 py-2 text-sm outline-none focus:border-[#0B4599]" /><textarea name="reviewNote" rows={3} defaultValue={beneficiary.reviewNote ?? ""} placeholder="Review note for the officer" className="w-full rounded-lg border border-[#D9E5F5] px-3 py-2 text-sm outline-none focus:border-[#0B4599]" /><div className="flex flex-wrap gap-3"><button type="submit" className="rounded-lg bg-[#0B4599] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#073783]">Save requirements and keep pending</button></div></form><form action={updateBeneficiaryApprovalAction} className="mt-3"><input type="hidden" name="beneficiaryId" value={beneficiary.id} /><input type="hidden" name="decision" value="ACTIVE" /><button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Approve beneficiary</button></form></section>}
    {officerProfile && (
      <BeneficiaryDocuments
        beneficiaryId={beneficiary.id}
        documents={officerDocuments}
        intakeHref={categoryFormData ? intakeHref : undefined}
        intakeLabel={isVawc ? "VAWC intake form" : beneficiary.soloParentData ? "Solo Parent application" : "General intake form"}
        adminMode={adminMode}
      />
    )}
    {!officerProfile && !canEdit && isVawc && beneficiary.generalIntakeData && <VawcIntakeProfile data={beneficiary.generalIntakeData} />}
    {canEdit ? <form action={formAction} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-7"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#A88724]">Authorized editing</p><h2 className="mt-1 text-xl font-bold text-[#102A4C]">Beneficiary information</h2><p className="mt-1 text-sm text-slate-500">Update the official profile and saved category responses.</p></div><div className="space-y-6 p-5 sm:p-7"><input type="hidden" name="beneficiaryId" value={beneficiary.id} /><input type="hidden" name="categoryId" value={beneficiary.categoryId} />{!officerProfile && categoryFormData && <SavedFormDataEditor data={categoryFormData} />}<section><SectionTitle title="Personal identity" /><div className="grid gap-4 sm:grid-cols-2"><Field name="firstName" label="First name" required defaultValue={beneficiary.firstName} /><Field name="middleName" label="Middle name" defaultValue={beneficiary.middleName ?? ""} /><Field name="lastName" label="Last name" required defaultValue={beneficiary.lastName} /><Field name="suffix" label="Suffix" defaultValue={beneficiary.suffix ?? ""} /><SelectField name="sex" label="Sex" defaultValue={beneficiary.sex} options={[["MALE", "Male"], ["FEMALE", "Female"], ["OTHER", "Other"]]} /><Field name="dateOfBirth" label="Date of birth" type="date" defaultValue={dateOfBirth} /><SelectField name="civilStatus" label="Civil status" defaultValue={beneficiary.civilStatus ?? ""} options={[["", "Select"], ["SINGLE", "Single"], ["MARRIED", "Married"], ["WIDOWED", "Widowed"], ["SEPARATED", "Separated"], ["DIVORCED", "Divorced"], ["OTHERS", "Others"]]} /></div></section><section><SectionTitle title="Contact and residence" /><div className="grid gap-4 sm:grid-cols-2"><Field name="contactNumber" label="Contact number" defaultValue={beneficiary.contactNumber ?? ""} /><Field name="email" label="Email" type="email" defaultValue={beneficiary.email ?? ""} /><Field name="address" label="Complete address" required className="sm:col-span-2" defaultValue={beneficiary.address} /><SelectField name="barangay" label="Barangay" required defaultValue={beneficiary.barangay ?? ""} options={[["", "Select barangay"], ...MAHAYAG_BARANGAYS.map((barangay) => [barangay, barangay] as [string, string])]} /><Field name="province" label="Province" defaultValue={beneficiary.province ?? ""} /></div></section><section><SectionTitle title="Records and profile photo" /><div className="grid gap-4 sm:grid-cols-2"><FileField name="profileImage" label="Replace profile photo" /><label className="text-sm font-medium text-slate-700 sm:col-span-2">Remarks<textarea name="remarks" defaultValue={beneficiary.remarks ?? ""} className="mt-1.5 min-h-24 w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-[#0B4599] focus:ring-4 focus:ring-blue-100" /></label></div></section><div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5"><p className="flex items-center gap-2 text-xs text-slate-500"><ShieldCheck className="h-4 w-4 text-emerald-600" />Authorized staff only</p><div className="flex items-center gap-4"><span role={state.ok ? "status" : "alert"} className={state.message ? (state.ok ? "text-sm text-emerald-700" : "text-sm text-rose-700") : "hidden"}>{state.message}</span><button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-[#0B4599] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#073783] disabled:opacity-60"><Save className="h-4 w-4" />{pending ? "Saving..." : "Save changes"}</button></div></div></div></form> : !officerProfile && !isVawc && categoryFormData && <SavedFormDataReadOnly data={categoryFormData} soloParent={Boolean(beneficiary.soloParentData)} category={{ id: beneficiary.categoryId, name: beneficiary.categoryName }} />}
  </div>;
}

function BeneficiaryDocuments({ beneficiaryId, documents, intakeHref, intakeLabel, adminMode }: {
  beneficiaryId: string;
  documents: ProfileDocument[];
  intakeHref?: string;
  intakeLabel: string;
  adminMode: boolean;
}) {
  const linkClass = "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#C9DFF0] bg-white px-3 text-xs font-bold text-[#0B4599] hover:bg-[#EAF5FF] focus-visible:outline-2 focus-visible:outline-[#0B4599]";
  return (
    <section aria-labelledby="beneficiary-documents" className="overflow-hidden rounded-[24px] border border-[#D4E3F0] bg-white shadow-sm">
      <header className="flex items-center gap-3 border-b border-[#D4E3F0] bg-linear-to-r from-[#F0F7FE] to-[#EFFAF6] px-5 py-4">
        <span className="grid size-10 place-items-center rounded-xl bg-[#DDF4EB] text-[#116454]"><FileText className="size-5" aria-hidden="true" /></span>
        <h2 id="beneficiary-documents" className="font-bold text-[#102748]">Documents</h2>
      </header>
      {intakeHref || documents.length ? (
        <ul className="divide-y divide-[#E4EDF5]">
          {intakeHref && (
            <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#102748]">{intakeLabel}</p>
                <p className="mt-0.5 text-xs text-[#4D6482]">Saved intake responses</p>
              </div>
              <Link href={intakeHref} className={linkClass}>
                View intake form <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </li>
          )}
          {documents.map((document) => {
            const label = document.fileType === "VALID_ID_FRONT" ? "Valid ID · Front" : document.fileType === "VALID_ID_BACK" ? "Valid ID · Back" : "Profile photo";
            const pendingRequest = document.recoveryRequests.find((request) => request.status === "PENDING");
            const archived = Boolean(document.deletedAt);
            const documentUrl = `/api/beneficiaries/${encodeURIComponent(beneficiaryId)}/documents/${encodeURIComponent(document.id)}`;
            return (
              <li key={document.id} className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${archived ? "bg-[#FFF9ED]" : ""}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${archived ? "bg-[#FBE8B5] text-[#966B18]" : "bg-[#DDF4EB] text-[#18796B]"}`}>
                    <IdCard className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#102748]">{label}</p>
                      {archived && <span className="rounded-full bg-[#FBE8B5] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#805E17]">Archived</span>}
                    </div>
                    <p className="mt-0.5 wrap-break-word text-xs text-[#4D6482]">{document.originalName} · <time dateTime={document.uploadedAt}>{documentDate.format(new Date(document.uploadedAt))}</time></p>
                    {pendingRequest && <p className="mt-1 text-xs font-semibold text-[#9A6817]">Recovery requested by {pendingRequest.requestedByName}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={documentUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    View document <ArrowUpRight className="size-3.5" aria-hidden="true" /><span className="sr-only"> ({label}, opens in a new tab)</span>
                  </Link>
                  <button type="button" onClick={() => printDocument(documentUrl)} className={linkClass}>
                    Print <Printer className="size-3.5" aria-hidden="true" />
                  </button>
                  {!archived ? (
                    <form action={archiveBeneficiaryDocumentAction}>
                      <input type="hidden" name="documentId" value={document.id} />
                      <input type="hidden" name="beneficiaryId" value={beneficiaryId} />
                      <button type="submit" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100">
                        Archive
                      </button>
                    </form>
                  ) : adminMode ? (
                    <form action={restoreBeneficiaryDocumentAction}>
                      <input type="hidden" name="documentId" value={document.id} />
                      <input type="hidden" name="beneficiaryId" value={beneficiaryId} />
                      <input type="hidden" name="requestId" value={pendingRequest?.id ?? ""} />
                      <button type="submit" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#0B7A68] px-3 text-xs font-bold text-white hover:bg-[#096653]">
                        Restore
                      </button>
                    </form>
                  ) : pendingRequest ? (
                    <span className="inline-flex min-h-9 items-center rounded-lg border border-[#E7C978] bg-[#FFF7D9] px-3 text-xs font-bold text-[#8A6518]">Awaiting admin</span>
                  ) : (
                    <form action={requestBeneficiaryDocumentRecoveryAction}>
                      <input type="hidden" name="documentId" value={document.id} />
                      <input type="hidden" name="beneficiaryId" value={beneficiaryId} />
                      <button type="submit" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#B17A1B] px-3 text-xs font-bold text-white hover:bg-[#966615]">
                        Request recovery
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-5 py-6 text-sm text-[#4D6482]">No documents available.</p>
      )}
    </section>
  );
}

function HeaderMeta({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) { return <div className="flex items-center gap-3 border-white/10 px-5 py-3 text-blue-100 first:border-l-0 sm:border-l"><span className="text-blue-300 [&>svg]:h-4 [&>svg]:w-4">{icon}</span><span className="min-w-0"><span className="block text-[10px] uppercase tracking-wide text-blue-300">{label}</span><span className="block truncate text-sm font-medium text-white">{value}</span></span></div>; }
function SectionTitle({ title }: { title: string }) { return <div className="mb-4 flex items-center gap-3 border-b border-slate-200 pb-3"><span className="h-5 w-1 rounded-full bg-[#C9A93F]" /><h3 className="text-sm font-bold uppercase tracking-wide text-[#173B70]">{title}</h3></div>; }
function Field({ name, label, defaultValue, type = "text", required = false, className = "" }: { name: string; label: string; defaultValue?: string; type?: string; required?: boolean; className?: string }) { return <label className={`text-sm font-medium text-slate-700 ${className}`}>{label}{required && <span className="ml-1 text-rose-600">*</span>}<input name={name} type={type} required={required} defaultValue={defaultValue} className={`${inputClass} mt-1.5`} /></label>; }
function SelectField({ name, label, defaultValue, options, required = false }: { name: string; label: string; defaultValue: string; options: [string, string][]; required?: boolean }) { return <label className="text-sm font-medium text-slate-700">{label}{required && <span className="ml-1 text-rose-600">*</span>}<select name={name} required={required} defaultValue={defaultValue} className={`${inputClass} mt-1.5`}>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>; }
function FileField({ name, label }: { name: string; label: string }) { return <label className="text-sm font-medium text-slate-700 sm:col-span-2">{label}<input name={name} type="file" accept="image/jpeg,image/png,image/webp" className={`${inputClass} mt-1.5 h-auto py-2 text-xs`} /><span className="mt-1 block text-xs font-normal text-slate-500">JPEG, PNG, or WebP. Maximum 1 MB.</span></label>; }
function Info({ label, value }: { label: string; value: string }) { return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p><p className="mt-2 text-lg font-bold text-[#173B70]">{value}</p></div>; }
function displayFormValue(value: unknown) { if (Array.isArray(value)) return value.map(String).join(", "); if (value === null || value === undefined) return ""; if (typeof value === "object") return JSON.stringify(value); return String(value); }
function formLabel(key: string) { return key.replace(/^vawc/, "").replace(/([A-Z])/g, " $1").replace(/^./, (character) => character.toUpperCase()); }
function formEntries(data: Record<string, unknown>) { return Object.entries(data).filter(([key]) => !["firstName", "middleName", "lastName", "sex", "dateOfBirth", "address", "age", "barangay", "civilStatus", "contactNumber", "remarks"].includes(key)); }
function SavedFormDataEditor({ data }: { data: Record<string, unknown> }) {
  const entries = formEntries(data);
  if (!entries.length) return null;
  return (
    <section className="rounded-xl border border-[#C9DDF5] bg-[#F5F9FF] p-4 sm:p-5">
      <h3 className="font-bold text-[#173B70]">Saved intake responses</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {entries.map(([key, value]) => {
          const list = Array.isArray(value) && value.every((entry) => typeof entry === "string" && !/[\r\n]/.test(entry));
          const structured = typeof value !== "string" && !list;
          const prefix = list ? "formList_" : structured ? "formJson_" : "formField_";
          const text = list ? value.join("\n") : structured ? JSON.stringify(value, null, 2) : displayFormValue(value);
          return (
            <label key={key} className="text-sm font-medium text-slate-700">
              {formLabel(key)}
              <textarea
                name={`${prefix}${key}`}
                defaultValue={text}
                rows={list || structured || text.length > 100 ? 3 : 1}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#0B4599] focus:ring-4 focus:ring-blue-100"
              />
              {list && <span className="text-xs text-slate-600">One entry per line.</span>}
              {structured && <span className="text-xs text-slate-600">Keep the JSON format when editing.</span>}
            </label>
          );
        })}
      </div>
    </section>
  );
}
function SavedFormDataReadOnly({ data, soloParent, category }: {
  data: Record<string, unknown>;
  soloParent: boolean;
  category: { id: string; name: string };
}) {
  return (
    <section className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-100 p-3 sm:p-5">
      <div className="mx-auto mb-3 max-w-[920px] border-b border-slate-300 pb-3"><p className="text-xs font-semibold uppercase tracking-wide text-[#0B4599]">Read-only official registration form</p><p className="mt-1 text-sm text-slate-600">Submitted values are shown in the original form layout.</p></div>
      <SavedOfficialIntakeForm data={data} category={category} soloParent={soloParent} />
    </section>
  );
}

const soloFamilyColumns: Record<string, string> = {
  familyMemberName: "name",
  familyMemberRelationship: "relationship",
  familyMemberAge: "age",
  familyMemberCivilStatus: "civilStatus",
  familyMemberEducation: "educationalAttainment",
  familyMemberOccupationIncome: "occupationMonthlyIncome",
};
const vawcProfileFields: Record<string, string> = {
  vawcVictimFirstName: "firstName",
  vawcVictimMiddleName: "middleName",
  vawcVictimLastName: "lastName",
  vawcVictimBirthdate: "dateOfBirth",
};

function saveIntakeInputDefaults(form: HTMLFormElement) {
  for (const control of form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("fieldset [name]")) {
    if (control instanceof HTMLSelectElement) {
      const selectedIndex = control.selectedIndex;
      for (const [index, option] of Array.from(control.options).entries()) option.defaultSelected = index === selectedIndex;
      control.selectedIndex = selectedIndex;
    } else if (control instanceof HTMLInputElement && (control.type === "checkbox" || control.type === "radio")) {
      control.defaultChecked = control.checked;
    } else {
      control.defaultValue = control.value;
    }
  }
}

export function SavedOfficialIntakeForm({ data, category, soloParent, vawc = false, disabled = true }: {
  data: Record<string, unknown>;
  category: { id: string; name: string };
  soloParent: boolean;
  vawc?: boolean;
  disabled?: boolean;
}) {
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    const root = fieldsetRef.current;
    if (!root) return;
    const occurrences = new Map<string, number>();
    for (const control of root.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("[name]")) {
      if (control instanceof HTMLInputElement && (control.type === "hidden" || control.type === "file")) continue;
      const field = control.name;
      let values = data[field];
      if (vawc && vawcProfileFields[field]) values = data[vawcProfileFields[field]] ?? values;
      if (vawc && field === "sex" && values === "OTHER") values = "INTERSEX";
      if (field === "intakeFamilyMember") values = data.familyComposition;
      if (field === "soloParentMaritalStatus") values = data.maritalStatus;
      if (field === "soloParentIdNumber") values = data.idNumber;
      if (soloParent && soloFamilyColumns[field] && Array.isArray(data.familyComposition)) {
        values = data.familyComposition.map((member: unknown) => member && typeof member === "object" ? (member as Record<string, unknown>)[soloFamilyColumns[field]] : undefined);
      }
      if (field === "vawcConflictDetailsOther" && values === undefined) {
        const choices = ["Insurgency", "Violent extremism", "Political violence", "Tribal violence", "Rido"];
        const saved = Array.isArray(data.vawcConflictDetails) ? data.vawcConflictDetails : [data.vawcConflictDetails];
        values = saved.find((entry) => typeof entry === "string" && !choices.includes(entry));
      }
      if (control instanceof HTMLInputElement && (control.type === "checkbox" || control.type === "radio")) {
        control.checked = Array.isArray(values)
          ? values.map(String).includes(control.value)
          : displayFormValue(values) === control.value;
        continue;
      }
      if (Array.isArray(values)) {
        const index = occurrences.get(control.name) ?? 0;
        occurrences.set(control.name, index + 1);
        control.value = displayFormValue(values[index]);
      } else {
        control.value = displayFormValue(values);
      }
    }
  }, [data, soloParent, vawc]);

  return (
    <fieldset ref={fieldsetRef} disabled={disabled} className="mx-auto min-w-0 w-full max-w-[920px] bg-white disabled:opacity-100">
      {vawc ? <VawcOfficialForm category={category} /> : soloParent
        ? <SoloParentOfficialFields category={category} officers={[]} officerMode fieldErrors={{}} />
        : <GeneralIntakeOfficialFields category={category} officers={[]} officerMode fieldErrors={{}} />}
    </fieldset>
  );
}

