"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Search, UserPlus, X } from "lucide-react";
import { setCategoryOfficersAction } from "@/app/actions/auth";

type Officer = { id: string; name: string; email: string; employeeId: string | null; assigned: boolean };

export function AssignCategoryOfficersDialog({ categoryId, categoryName, headerColor, officers }: {
  categoryId: string;
  categoryName: string;
  headerColor: string;
  officers: Officer[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [baseline, setBaseline] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showResult, setShowResult] = useState(false);
  const [state, action, pending] = useActionState(setCategoryOfficersAction, { ok: false, message: "" });
  const additions = [...selected].filter((id) => !baseline.has(id));
  const removals = [...baseline].filter((id) => !selected.has(id));
  const search = query.trim().toLocaleLowerCase();
  const visible = officers.filter(({ name, email, employeeId }) =>
    [name, email, employeeId].some((value) => value?.toLocaleLowerCase().includes(search)),
  );

  useEffect(() => {
    if (state.ok) dialog.current?.close();
  }, [state]);

  function open() {
    const assigned = new Set(officers.filter((officer) => officer.assigned).map((officer) => officer.id));
    setBaseline(assigned);
    setSelected(assigned);
    setQuery("");
    setShowResult(false);
    dialog.current?.showModal();
    searchInput.current?.focus();
  }

  function toggle(id: string) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div>
      <button type="button" onClick={open} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--category-ink)] px-4 text-sm font-bold text-white shadow-sm hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--category-ink)]">
        <UserPlus className="size-4" aria-hidden="true" />
        Assign new officer
      </button>
      {!pending && state.ok && showResult && <p role="status" className="mt-2 text-sm font-medium text-emerald-800">{state.message}</p>}
      <dialog
        ref={dialog}
        aria-labelledby="assign-category-officers-title"
        onCancel={(event) => { if (pending) event.preventDefault(); }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-3xl border border-[var(--category-border)] bg-white p-0 text-[#0B1A3E] shadow-2xl backdrop:bg-[#071C3A]/65 backdrop:backdrop-blur-sm"
      >
        <form action={action} onSubmit={() => setShowResult(true)}>
          <header className={`flex items-start justify-between gap-4 bg-linear-to-br px-6 py-5 text-white ${headerColor}`}>
            <div className="min-w-0">
              <h2 id="assign-category-officers-title" className="text-xl font-bold">Assign officers</h2>
              <p className="mt-1 wrap-break-word text-sm text-white/90">{categoryName}</p>
            </div>
            <button type="button" aria-label="Close dialog" disabled={pending} onClick={() => dialog.current?.close()} className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/15 hover:bg-white/25">
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>
          <div className="space-y-3 p-5 sm:px-6">
            <label className="block text-sm font-semibold" htmlFor="category-officer-search">Search officers</label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-[#526B8B]" aria-hidden="true" />
              <input ref={searchInput} id="category-officer-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, email, or employee ID" className="h-11 w-full rounded-xl border border-[var(--category-border)] bg-[var(--category-tint)] pr-3 pl-9 text-sm focus-visible:outline-2 focus-visible:outline-[var(--category-ink)]" />
            </div>
            <fieldset disabled={pending} className="max-h-[min(38dvh,19rem)] space-y-2 overflow-y-auto p-1">
              <legend className="sr-only">Officers with category access</legend>
              {visible.map((officer) => (
                <label key={officer.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--category-border)] px-3 py-2.5 hover:bg-[var(--category-tint)] has-checked:border-[var(--category-ink)] has-checked:bg-[var(--category-tint)]">
                  <input type="checkbox" checked={selected.has(officer.id)} onChange={() => toggle(officer.id)} className="mt-1 size-4 shrink-0 accent-[var(--category-ink)]" />
                  <span className="min-w-0 flex-1">
                    <span className="block wrap-break-word text-sm font-semibold">{officer.name}</span>
                    <span className="block wrap-break-word text-xs text-[#526B8B]">{officer.email}{officer.employeeId ? ` · ${officer.employeeId}` : ""}</span>
                  </span>
                  {baseline.has(officer.id) && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">Assigned</span>}
                </label>
              ))}
              {visible.length === 0 && <p role="status" className="rounded-xl bg-[var(--category-tint)] p-4 text-sm text-[#526B8B]">{officers.length ? "No officers match your search." : "No approved officers are available."}</p>}
            </fieldset>
            {!pending && showResult && !state.ok && state.message && <p role="alert" className="text-sm font-medium text-red-700">{state.message}</p>}
          </div>
          <input type="hidden" name="categoryId" value={categoryId} />
          {additions.map((id) => <input key={id} type="hidden" name="officerIds" value={id} />)}
          {removals.map((id) => <input key={id} type="hidden" name="removeOfficerIds" value={id} />)}
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--category-border)] bg-[var(--category-tint)] px-5 py-4 sm:px-6">
            <p className="text-sm text-[#405B80]" aria-live="polite">{additions.length} to assign · {removals.length} to remove</p>
            <button type="submit" disabled={pending || additions.length + removals.length === 0} className="min-h-11 rounded-xl bg-[var(--category-ink)] px-4 text-sm font-bold text-white hover:brightness-110 disabled:opacity-55">
              {pending ? "Saving…" : "Save assignments"}
            </button>
          </footer>
        </form>
      </dialog>
    </div>
  );
}
