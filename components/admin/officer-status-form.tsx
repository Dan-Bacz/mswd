"use client";

import { useActionState } from "react";
import { UserX } from "lucide-react";
import { deleteOfficerAction } from "@/app/actions/auth";

const initialState = { ok: true, message: "" };

export function OfficerStatusForm({ officerId, officerName, isActive }: { officerId: string; officerName: string; isActive: boolean }) {
  const [state, formAction, pending] = useActionState(deleteOfficerAction, initialState);

  if (!isActive) {
    return <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5"><p className="flex items-center gap-2 text-sm font-semibold text-slate-700"><UserX className="size-4" aria-hidden="true" />This account is inactive and cannot sign in.</p></section>;
  }

  return <section className="rounded-2xl border border-amber-200 bg-linear-to-br from-amber-50 to-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700">Account access</p><h2 className="mt-1 text-lg font-bold text-amber-950">Deactivate officer account</h2><p className="mt-1 max-w-2xl text-sm text-amber-900">Deactivation prevents {officerName} from signing in and revokes category access. Officer records and history will be preserved.</p></div>
      <form action={formAction} onSubmit={(event) => { if (!window.confirm(`Deactivate ${officerName}'s account?`)) event.preventDefault(); }}>
        <input type="hidden" name="officerId" value={officerId} />
        <button type="submit" disabled={pending} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-800 disabled:opacity-60"><UserX className="size-4" aria-hidden="true" />{pending ? "Deactivating..." : "Deactivate account"}</button>
      </form>
    </div>
    {state.message && <p role={state.ok ? "status" : "alert"} className={`mt-3 text-sm ${state.ok ? "text-emerald-700" : "text-rose-700"}`}>{state.message}</p>}
  </section>;
}
