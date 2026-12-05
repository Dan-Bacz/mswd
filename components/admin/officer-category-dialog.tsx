"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Eye, FolderTree, Plus, Save, X } from "lucide-react";
import { assignOfficerCategoriesAction } from "@/app/actions/auth";
import { officerCategoryColor } from "@/lib/officer-category-colors";

type Category = { id: string; name: string; description: string | null };

function SaveCategoriesButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-[#0B4599] px-3 py-2 text-sm font-bold text-white hover:bg-[#073783] disabled:opacity-60"><Save className="size-4" aria-hidden="true" />{pending ? "Saving..." : "Save categories"}</button>;
}

export function OfficerCategoryDialog({ officerId, categories, assignedCategoryIds }: { officerId: string; categories: Category[]; assignedCategoryIds: string[] }) {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const assigned = categories.filter((category) => assignedCategoryIds.includes(category.id));
  const available = categories.filter((category) => !assignedCategoryIds.includes(category.id));

  return <>
    <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-bold text-[#0B4599] shadow-sm hover:bg-[#EDF7FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><Eye className="size-4" aria-hidden="true" />View assigned categories</button>
    {open && typeof document !== "undefined" && createPortal(<div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#071329]/45 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-labelledby="officer-category-dialog-title">
      <section className="max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/80 bg-[#F8FBFF] shadow-2xl">
        <header className="flex items-start justify-between gap-4 bg-linear-to-br from-[#071C3A] via-[#103B70] to-[#1763AB] px-5 py-5 text-white sm:px-7">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#BFE0FF]">Access control</p><h2 id="officer-category-dialog-title" className="mt-1 text-xl font-black">Assigned categories</h2><p className="mt-1 text-sm text-[#D8EBFF]">View current access or add another program category.</p></div>
          <button type="button" onClick={() => { setOpen(false); setAdding(false); }} aria-label="Close assigned categories" className="rounded-full p-2 text-white/80 hover:bg-white/15 hover:text-white"><X className="size-5" aria-hidden="true" /></button>
        </header>

        <div className="space-y-5 p-5 sm:p-7">
          <section className="overflow-hidden rounded-2xl border border-[#D7E6F4] bg-white">
            <div className="flex items-center gap-3 border-b border-[#D7E6F4] bg-[#F1F7FE] px-4 py-3"><span className="grid size-9 place-items-center rounded-xl bg-[#DCEBFC] text-[#0B4599]"><FolderTree className="size-4" aria-hidden="true" /></span><div><h3 className="font-bold text-[#102A4C]">Current access</h3><p className="text-xs text-[#6480A9]">{assigned.length} assigned {assigned.length === 1 ? "category" : "categories"}</p></div></div>
            {assigned.length ? <ul className="divide-y divide-[#E6EDF5]">{assigned.map((category) => { const colors = officerCategoryColor(categories.findIndex((item) => item.id === category.id)); return <li key={category.id} className="flex items-center justify-between gap-3 px-4 py-3"><div className="flex min-w-0 items-start gap-3"><span className={`mt-0.5 size-3 shrink-0 rounded-full bg-linear-to-br ${colors.header}`} aria-hidden="true" /><div className="min-w-0"><p className="wrap-break-word text-sm font-bold text-[#102A4C]">{category.name}</p>{category.description && <p className="mt-0.5 wrap-break-word text-xs text-[#6480A9]">{category.description}</p>}</div></div><Link href={`/admin/categories/${category.id}`} onClick={() => setOpen(false)} className="shrink-0 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700 hover:bg-sky-100">View category</Link></li>; })}</ul> : <p className="px-4 py-5 text-sm text-[#6480A9]">No categories assigned yet.</p>}
          </section>

          {!adding ? <button type="button" onClick={() => setAdding(true)} disabled={!available.length} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#0B4599] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#073783] disabled:cursor-not-allowed disabled:opacity-50"><Plus className="size-4" aria-hidden="true" />{available.length ? "Add new categories" : "All categories assigned"}</button> : <form action={assignOfficerCategoriesAction} className="overflow-hidden rounded-2xl border border-[#CFE0F0] bg-white">
            <input type="hidden" name="officerId" value={officerId} />
            {assigned.map((category) => <input key={category.id} type="hidden" name="categoryIds" value={category.id} />)}
            <div className="border-b border-[#D7E6F4] bg-[#F1F7FE] px-4 py-3"><h3 className="font-bold text-[#102A4C]">Add new categories</h3><p className="mt-1 text-xs text-[#6480A9]">Only categories not currently assigned to this officer are shown.</p></div>
            <div className="space-y-2 p-4">{available.map((category) => { const colors = officerCategoryColor(categories.findIndex((item) => item.id === category.id)); return <label key={category.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#D7E6F4] bg-[#F8FBFE] px-3 py-3 hover:border-[#86B4DB] hover:bg-[#EFF6FE]"><input type="checkbox" name="categoryIds" value={category.id} className="mt-1 size-4 accent-[#0B4599]" /><span className={`mt-0.5 size-3 shrink-0 rounded-full bg-linear-to-br ${colors.header}`} aria-hidden="true" /><span><span className="block text-sm font-bold text-[#102A4C]">{category.name}</span>{category.description && <span className="mt-0.5 block text-xs text-[#6480A9]">{category.description}</span>}</span></label>; })}</div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D7E6F4] bg-[#F8FBFF] px-4 py-3"><button type="button" onClick={() => setAdding(false)} className="rounded-lg border border-[#CFE0F0] bg-white px-3 py-2 text-sm font-semibold text-[#405B80] hover:bg-slate-50">Cancel</button><SaveCategoriesButton /></div>
          </form>}
        </div>
      </section>
    </div>, document.body)}
  </>;
}
