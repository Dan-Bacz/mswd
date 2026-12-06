"use client";

import Image from "next/image";
import { useActionState } from "react";
import { Camera, ContactRound, MapPin, Save, UserCircle2 } from "lucide-react";
import { updateOfficerProfileAction } from "@/app/actions/auth";
import { MAHAYAG_BARANGAYS, MAHAYAG_MUNICIPALITY } from "@/lib/locations";

const initialState = { ok: true, message: "" };
const inputClass = "h-11 w-full rounded-xl border border-[#CBD9E8] bg-white px-3 text-sm text-[#17324F] outline-none transition placeholder:text-slate-400 focus:border-[#0B4599] focus:ring-4 focus:ring-[#DDEBFA]";

export function OfficerProfileForm({
  profile,
  hasPhoto,
}: {
  profile: {
    firstName: string | null;
    middleName: string | null;
    lastName: string | null;
    email: string;
    employeeId: string | null;
    contactNumber: string | null;
    address: string | null;
    barangay: string | null;
    municipality: string | null;
    province: string | null;
  };
  hasPhoto: boolean;
}) {
  const [state, formAction, pending] = useActionState(updateOfficerProfileAction, initialState);
  return (
    <form action={formAction} className="space-y-5">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
        <section aria-labelledby="profile-photo-heading" className="overflow-hidden rounded-2xl border border-[#C9D9EA] bg-white shadow-[0_16px_35px_-28px_rgba(11,69,153,0.65)]">
          <div className="border-b border-[#D7E6F4] bg-linear-to-r from-[#EEF6FF] to-[#F8FBFF] px-4 py-4 sm:px-5">
            <h2 id="profile-photo-heading" className="flex items-center gap-2 text-sm font-bold text-[#102A4C]"><Camera className="size-4 text-[#0B4599]" aria-hidden="true" />Profile photo</h2>
            <p className="mt-1 text-xs text-[#6480A9]">Your official account image</p>
          </div>
          <div className="p-4 sm:p-5">
          <div className="relative mx-auto grid aspect-square w-40 place-items-center overflow-hidden rounded-2xl border border-[#C6DBEF] bg-linear-to-br from-[#EDF6FF] to-[#DDEBFA] shadow-inner">
            {hasPhoto ? <Image src="/api/profile/photo" alt="Officer profile photo" fill unoptimized className="object-cover" /> : <UserCircle2 className="size-16 text-[#7194BC]" aria-hidden="true" />}
          </div>
          <label className="mt-4 block text-xs font-semibold text-[#405B80]">
            {hasPhoto ? "Replace photo" : "Upload photo"}
            <input name="profilePhoto" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="profile-photo-hint" className={`${inputClass} mt-2 h-auto py-2 text-xs file:mr-2 file:rounded-md file:border-0 file:bg-[#E3EFFD] file:px-2 file:py-1 file:font-semibold file:text-[#0B4599]`} />
          </label>
          <p id="profile-photo-hint" className="mt-2 text-xs leading-relaxed text-[#6480A9]">JPEG, PNG, or WebP up to 2 MB.</p>
          </div>
        </section>

        <div className="space-y-4">
          <fieldset className="min-w-0 rounded-2xl border border-[#C9D9EA] bg-white p-4 shadow-[0_16px_35px_-28px_rgba(11,69,153,0.65)] sm:p-6">
            <legend className="sr-only">Personal information</legend>
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-[#102A4C]"><ContactRound className="size-5 text-[#0B4599]" aria-hidden="true" />Personal information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-[#365575]">First name<input name="firstName" required autoComplete="given-name" defaultValue={profile.firstName ?? ""} className={`${inputClass} mt-1.5`} /></label>
              <label className="text-sm font-medium text-[#365575]">Middle name<input name="middleName" autoComplete="additional-name" defaultValue={profile.middleName ?? ""} className={`${inputClass} mt-1.5`} /></label>
              <label className="text-sm font-medium text-[#365575]">Last name<input name="lastName" required autoComplete="family-name" defaultValue={profile.lastName ?? ""} className={`${inputClass} mt-1.5`} /></label>
              <label className="text-sm font-medium text-[#365575]">Contact number<input name="contactNumber" type="tel" autoComplete="tel" defaultValue={profile.contactNumber ?? ""} className={`${inputClass} mt-1.5`} /></label>
            </div>
          </fieldset>

          <fieldset className="min-w-0 rounded-2xl border border-[#C9D9EA] bg-white p-4 shadow-[0_16px_35px_-28px_rgba(11,69,153,0.65)] sm:p-6">
            <legend className="sr-only">Address</legend>
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-[#102A4C]"><MapPin className="size-5 text-[#0B4599]" aria-hidden="true" />Address</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-[#365575] sm:col-span-2">Street address<input name="address" defaultValue={profile.address ?? ""} className={`${inputClass} mt-1.5`} /></label>
              <label className="text-sm font-medium text-[#365575]">Barangay<select name="barangay" defaultValue={profile.barangay ?? ""} className={`${inputClass} mt-1.5`}><option value="">Select barangay</option>{MAHAYAG_BARANGAYS.map((barangay) => <option key={barangay} value={barangay}>{barangay}</option>)}</select></label>
              <label className="text-sm font-medium text-[#365575]">Municipality<input name="municipality" defaultValue={profile.municipality ?? MAHAYAG_MUNICIPALITY} className={`${inputClass} mt-1.5`} /></label>
              <label className="text-sm font-medium text-[#365575]">Province<input name="province" defaultValue={profile.province ?? ""} className={`${inputClass} mt-1.5`} /></label>
            </div>
          </fieldset>

          <section aria-labelledby="profile-account-heading" className="rounded-2xl border border-[#C9D9EA] bg-linear-to-br from-[#EEF6FF] to-[#F8FBFF] p-4 shadow-[0_16px_35px_-28px_rgba(11,69,153,0.65)] sm:p-6">
            <h2 id="profile-account-heading" className="mb-1 text-sm font-bold text-[#102A4C]">Account details</h2>
            <p className="mb-4 text-xs text-[#6480A9]">These details identify your official MSWD account.</p>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="min-w-0"><dt className="text-xs font-semibold text-[#435E7C]">Email</dt><dd className="mt-1 wrap-anywhere text-[#102A4C]">{profile.email}</dd></div>
              <div><dt className="text-xs font-semibold text-[#435E7C]">Employee ID</dt><dd className="mt-1 wrap-anywhere text-[#102A4C]">{profile.employeeId || "Not assigned"}</dd></div>
            </dl>
          </section>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-[#C9D9EA] bg-white px-4 py-4 shadow-[0_16px_35px_-28px_rgba(11,69,153,0.65)] sm:px-6">
        {state.message && <p role={state.ok ? "status" : "alert"} className={`mr-auto text-sm font-medium ${state.ok ? "text-emerald-800" : "text-rose-800"}`}>{state.message}</p>}
        <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0B4599] px-5 text-sm font-bold text-white shadow-[0_8px_18px_-10px_rgba(11,69,153,0.9)] transition hover:bg-[#073783] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599] disabled:opacity-60"><Save className="size-4" aria-hidden="true" />{pending ? "Saving…" : "Save profile"}</button>
      </div>
    </form>
  );
}
