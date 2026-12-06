"use client";

import { useActionState } from "react";
import { Save, ShieldCheck } from "lucide-react";
import { updateOfficerAccountAction } from "@/app/actions/auth";

const initialState = { ok: true, message: "" };
const inputClass = "h-11 w-full rounded-xl border border-[#CBD9E8] bg-white px-3 text-sm text-[#17324F] outline-none transition placeholder:text-slate-400 focus:border-[#0B4599] focus:ring-4 focus:ring-[#DDEBFA]";

export function OfficerAccountSettingsForm({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState(updateOfficerAccountAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-[#365575] sm:col-span-2">Email address<input name="email" type="email" required autoComplete="email" defaultValue={email} className={`${inputClass} mt-1.5`} /></label>
        <label className="text-sm font-medium text-[#365575] sm:col-span-2">Current password<input name="currentPassword" type="password" required autoComplete="current-password" className={`${inputClass} mt-1.5`} placeholder="Enter your current password" /></label>
        <label className="text-sm font-medium text-[#365575]">New password <span className="font-normal text-[#8AA0BA]">(optional)</span><input name="newPassword" type="password" autoComplete="new-password" minLength={8} className={`${inputClass} mt-1.5`} placeholder="At least 8 characters" /></label>
        <label className="text-sm font-medium text-[#365575]">Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" className={`${inputClass} mt-1.5`} placeholder="Repeat new password" /></label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE8F5] pt-4">
        <p className="flex items-start gap-2 text-xs leading-5 text-[#6480A9]"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#116454]" aria-hidden="true" />Your current password is required to protect account changes.</p>
        <div className="flex flex-wrap items-center gap-3">
          {state.message && <p role={state.ok ? "status" : "alert"} className={`text-sm font-medium ${state.ok ? "text-emerald-800" : "text-rose-800"}`}>{state.message}</p>}
          <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0B4599] px-5 text-sm font-bold text-white shadow-[0_8px_18px_-10px_rgba(11,69,153,0.9)] transition hover:bg-[#073783] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599] disabled:opacity-60"><Save className="size-4" aria-hidden="true" />{pending ? "Saving…" : "Save account settings"}</button>
        </div>
      </div>
    </form>
  );
}
