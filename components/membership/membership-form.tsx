"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowRight, Check, FileText, FolderTree, Printer, Search, ShieldCheck } from "lucide-react";
import { officerCategoryColor } from "@/lib/officer-category-colors";

type Member = {
  id: string;
  beneficiaryNumber: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
  sex: string;
  age: number | null;
  address: string;
  barangay: string | null;
  municipality: string | null;
  province: string | null;
  categoryId: string;
  categoryName: string;
  assignedOfficerName: string | null;
};

export function MembershipForm({
  beneficiaries,
  officerMode,
  categories = [],
}: {
  beneficiaries: Member[];
  officerMode: boolean;
  categories?: { id: string; name: string }[];
}) {
  const first = beneficiaries[0];
  const [selectedId, setSelectedId] = useState(officerMode ? "" : first?.id ?? "");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(officerMode ? "" : "ALL");
  const name = (member: Member | undefined) =>
    member
      ? [member.firstName, member.middleName, member.lastName, member.suffix]
          .filter(Boolean)
          .join(" ")
      : "";
  const normalizedSearch = search.trim().toLowerCase();
  const searchWords = normalizedSearch.split(/[,\s]+/).filter(Boolean);
  const categoryOptions = categories.length
    ? categories
    : [...new Map(beneficiaries.map((beneficiary) => [beneficiary.categoryId, { id: beneficiary.categoryId, name: beneficiary.categoryName }])).values()];
  const filteredBeneficiaries = beneficiaries.filter((beneficiary) => {
    if (officerMode) {
      const fullName = name(beneficiary).toLowerCase();
      return beneficiary.categoryId === categoryFilter && searchWords.length > 0 && searchWords.every((word) => fullName.includes(word));
    }
    const matchesCategory = categoryFilter === "ALL" || beneficiary.categoryId === categoryFilter;
    const matchesSearch = [name(beneficiary), beneficiary.beneficiaryNumber, beneficiary.categoryName]
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearch);
    return matchesCategory && matchesSearch;
  });
  const activeSelectedId = officerMode
    ? selectedId
    : filteredBeneficiaries.some((beneficiary) => beneficiary.id === selectedId)
      ? selectedId
      : filteredBeneficiaries[0]?.id ?? "";
  const selected = beneficiaries.find((beneficiary) => beneficiary.id === activeSelectedId);
  const selectedColor = officerCategoryColor(categoryOptions.findIndex((category) => category.id === categoryFilter));
  return (
    <main className="mx-auto max-w-6xl space-y-6 pb-10 print:max-w-none print:space-y-0 print:pb-0">
      <div className={`flex flex-wrap items-start justify-between gap-4 print:hidden ${officerMode ? "rounded-[28px] bg-linear-to-br from-[#071A35] via-[#123E67] to-[#19716D] px-6 py-7 text-white shadow-lg sm:px-8" : ""}`}>
        <div>
          {!officerMode && <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A88724]">
            MSWD records
          </p>}
          <h1 className={`mt-1 text-3xl font-bold tracking-tight ${officerMode ? "text-white" : "text-[#102A4C]"}`}>
            Membership Form
          </h1>
          <p className={`mt-2 text-sm ${officerMode ? "text-[#CFEBF5]" : "text-slate-600"}`}>
            {officerMode ? "Find a registered beneficiary to prepare their certificate." : "Generate a formal proof of membership for a registered beneficiary and category."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          disabled={officerMode && !selected}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-sm disabled:opacity-45 ${officerMode ? "bg-[#D7F8EA] text-[#103B3A] hover:bg-white" : "bg-[#0B4599] text-white hover:bg-[#073783]"}`}
        >
          <Printer className="h-4 w-4" />
          Print form
        </button>
      </div>
      <section className={`rounded-2xl border border-slate-200 p-5 shadow-sm print:hidden ${officerMode ? "bg-linear-to-br from-white to-[#F0FAF7]" : "bg-white"}`}>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <label className="block text-sm font-semibold text-slate-700">
            <span className="flex items-center gap-2">
              {officerMode ? <FolderTree className="size-4 text-[#0B4599]" aria-hidden="true" /> : <Search className="size-4 text-[#0B4599]" aria-hidden="true" />}
              {officerMode ? "Assigned category" : "Category"}
            </span>
            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.currentTarget.value);
                if (officerMode) {
                  setSelectedId("");
                  setSearch("");
                }
              }}
              className="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#0B4599] focus:ring-4 focus:ring-blue-100"
            >
              {officerMode ? <option value="" disabled>Choose a category</option> : <option value="ALL">All categories</option>}
              {categoryOptions.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            <span className="flex items-center gap-2"><Search className="h-4 w-4 text-[#0B4599]" />Search beneficiaries</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              disabled={officerMode && !categoryFilter}
              placeholder={officerMode ? "First name, last name, or full name" : "Search by name or beneficiary ID"}
              className="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#0B4599] focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50"
            />
          </label>
        </div>
        {officerMode ? (
          <div className="mt-4 border-t border-[#DCE7F0] pt-4">
            <p className="text-sm font-medium text-[#405B80]" role="status">
              {!categoryOptions.length ? "No categories assigned." : !categoryFilter ? "Choose a category to search its beneficiaries." : !searchWords.length ? "Enter a first or last name to find a beneficiary." : filteredBeneficiaries.length ? `${filteredBeneficiaries.length} matching ${filteredBeneficiaries.length === 1 ? "beneficiary" : "beneficiaries"}` : "No beneficiaries match that name in this category."}
            </p>
            {filteredBeneficiaries.length > 0 && (
              <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto p-1" aria-label="Matching beneficiaries">
                {filteredBeneficiaries.map((beneficiary) => {
                  const isSelected = beneficiary.id === activeSelectedId;
                  return (
                    <li key={beneficiary.id}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedId(beneficiary.id)}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left hover:border-[#66AFA3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#19716D] ${isSelected ? "border-[#66AFA3] bg-[#E9F8F2]" : "border-[#DCE7F0] bg-white"}`}
                      >
                        <span className={`size-3 shrink-0 rounded-full bg-linear-to-br ${selectedColor.header}`} aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block wrap-break-word text-sm font-bold text-[#102A4C]">{name(beneficiary)}</span>
                          <span className="block text-xs text-[#405B80]">{beneficiary.beneficiaryNumber}{beneficiary.barangay ? ` · ${beneficiary.barangay}` : ""}</span>
                        </span>
                        {isSelected ? <Check className="size-4 shrink-0 text-[#116454]" aria-hidden="true" /> : <ArrowRight className="size-4 shrink-0 text-[#0B4599]" aria-hidden="true" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {selected && <p className="mt-3 text-sm text-[#116454]" role="status">Certificate prepared for <strong>{name(selected)}</strong>.</p>}
          </div>
        ) : <>
        <label className="mt-4 block text-sm font-semibold text-slate-700">
          Select beneficiary
          <select
            id="membership-beneficiary"
            value={activeSelectedId}
            onChange={(event) => setSelectedId(event.currentTarget.value)}
            className="mt-2 h-12 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-[#0B4599] focus:ring-4 focus:ring-blue-100"
          >
            <option value="" disabled>
              Select a beneficiary
            </option>
            {filteredBeneficiaries.map((beneficiary) => (
              <option key={beneficiary.id} value={beneficiary.id}>
                {name(beneficiary)} — {beneficiary.beneficiaryNumber} —{" "}
                {beneficiary.categoryName}
              </option>
            ))}
          </select>
        </label>
        {!filteredBeneficiaries.length && <p className="mt-3 text-sm text-amber-700">No beneficiaries match your search.</p>}
        <p className="mt-3 text-xs text-slate-500">
          Only registered beneficiaries are available for certification.
        </p>
        </>}
      </section>
      {officerMode && !selected ? (
        <div className="rounded-2xl border border-dashed border-[#C5D9E8] bg-white px-5 py-8 text-center text-sm text-[#405B80] print:hidden">
          <FileText className="mx-auto mb-2 size-6 text-[#19716D]" aria-hidden="true" />
          Select a matching beneficiary to preview their membership certificate.
        </div>
      ) : <Certificate
        beneficiaries={beneficiaries}
        selectedId={activeSelectedId}
        name={name}
      />}
    </main>
  );
}

function Certificate({
  beneficiaries,
  selectedId,
  name,
}: {
  beneficiaries: Member[];
  selectedId: string;
  name: (member: Member | undefined) => string;
}) {
  return (
    <div className="membership-certificate mx-auto max-w-[850px] border border-slate-300 bg-white p-0 text-[#111827] shadow-sm print:max-w-none print:border print:shadow-none">
      <div className="bg-white p-6 sm:p-10 print:p-[8mm]">
        <header className="pb-4 text-center print:pb-0">
          <div className="relative mx-auto min-h-[96px] max-w-[720px] print:min-h-0">
            <div className="flex items-center justify-start gap-1 sm:absolute sm:left-0 sm:top-1 sm:gap-2 print:static print:mb-2 print:justify-center print:gap-3">
              <Image
                src="/images/municipal-seal.png"
                alt="Municipality of Mahayag seal"
                width={78}
                height={78}
                className="h-[62px] w-[62px] object-contain sm:h-[78px] sm:w-[78px] print:size-[14mm]"
              />
              <Image
                src="/images/bagong pilipinas.png"
                alt="Bagong Pilipinas logo"
                width={78}
                height={78}
                className="h-[62px] w-[62px] object-contain sm:h-[78px] sm:w-[78px] print:size-[14mm]"
              />
            </div>
            <div className="mx-auto max-w-[520px] pt-3 leading-[1.15] sm:pt-0 print:pt-0">
              <p className="text-[11px] font-medium sm:text-sm">Republic of the Philippines</p>
              <p className="text-[11px] font-medium sm:text-sm">Region IX-Zamboanga Peninsula</p>
              <p className="text-[11px] font-medium sm:text-sm">Province of Zamboanga del Sur</p>
              <p className="text-[12px] font-bold sm:text-base">Municipality of Mahayag</p>
              <p className="mt-1 text-[10px] italic text-[#0645AD] underline sm:text-xs">bagaslaoft@gmail.com</p>
            </div>
          </div>
          <div className="mx-auto mt-4 max-w-[720px] border-t border-[#111827] pt-2 print:mt-2">
            <p className="text-xs font-black uppercase tracking-[0.08em] sm:text-base">Municipal Social Welfare and Development Office</p>
          </div>
          <div className="mt-7 print:mt-4">
            <h2 className="text-xl font-black uppercase tracking-[0.1em] text-[#111827] sm:text-2xl">
              Certificate of Membership
            </h2>
            <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Official proof of beneficiary registration
            </p>
          </div>
        </header>
        <div className="mt-10 text-center print:mt-5">
          <p className="text-sm leading-7 print:leading-5">This is to certify that</p>
          <div
            className="mt-5 wrap-anywhere pb-2 text-2xl font-bold uppercase tracking-wide print:mt-2 print:pb-1 print:text-xl"
            data-membership-name
          >
            {name(beneficiaries.find((member) => member.id === selectedId))}
          </div>
          <p className="mt-2 text-xs uppercase tracking-wide text-slate-500">
            Name of beneficiary
          </p>
          <p className="mx-auto mt-7 max-w-2xl text-sm leading-7 print:mt-3 print:leading-5">
            is a registered beneficiary of the Municipal Social Welfare and
            Development Office under the following program or service category:
          </p>
          <div
            className="mt-5 wrap-anywhere border border-slate-300 bg-white px-5 py-4 text-xl font-bold text-[#111827] print:mt-3 print:px-3 print:py-2 print:text-base"
            data-membership-category
          >
            {beneficiaries.find((member) => member.id === selectedId)
              ?.categoryName ?? ""}
          </div>
        </div>
        <div className="mt-8 grid gap-4 text-sm sm:grid-cols-2 print:mt-4 print:grid-cols-2 print:gap-x-5 print:gap-y-2">
          <Detail
            label="Client ID"
            value={
              beneficiaries.find((member) => member.id === selectedId)
                ?.beneficiaryNumber ?? ""
            }
          />
          <Detail
            label="Age"
            value={String(
              beneficiaries.find((member) => member.id === selectedId)?.age ??
                "Not recorded",
            )}
          />
          <Detail
            label="Address"
            value={[
              beneficiaries.find((member) => member.id === selectedId)?.address,
              beneficiaries.find((member) => member.id === selectedId)?.barangay,
            ]
              .filter(Boolean)
              .join(", ")}
          />
          <Detail
            label="Date issued"
            value={new Date().toLocaleDateString("en-PH", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          />
        </div>
        <p className="mt-9 text-center text-sm leading-7 print:mt-4 print:leading-5">
          This certification is issued upon the request of the beneficiary for
          whatever lawful purpose it may serve. This document is valid only when
          signed and sealed by the authorized MSWD officer.
        </p>
        <div className="mt-16 grid gap-12 text-center sm:grid-cols-2 print:mt-10 print:grid-cols-2 print:gap-6">
          <div className="border-t border-[#0B1C3A] pt-2 text-xs font-semibold uppercase">
            Prepared / issued by
            <br />
            <span className="font-normal">MSWD Authorized Officer</span>
          </div>
          <div className="border-t border-[#0B1C3A] pt-2 text-xs font-semibold uppercase">
            Municipal Social Welfare and Development Officer
          </div>
        </div>
        <div className="mt-10 flex items-center justify-between border-t border-dashed border-slate-300 pt-4 text-[10px] text-slate-500 print:mt-5 print:pt-2">
          <span>Document reference: MSWD-MEMBERSHIP</span>
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" />
            Official record
          </span>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-slate-200 pb-2">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1 wrap-anywhere font-medium">{value || "Not recorded"}</p>
    </div>
  );
}
