"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Prisma } from "@prisma/client";
import {
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FileText,
  HandHeart,
  History,
  LoaderCircle,
  Pencil,
  Plus,
  Printer,
  Search,
  Users,
  X,
} from "lucide-react";
import { saveAssistanceAction, type AssistanceActionState } from "@/app/actions/assistance";
import { DashboardLiveRefresh } from "@/components/admin/dashboard-live-refresh";
import { ASSISTANCE_CASE_STEPS, assistanceDocuments, validIdRequirement } from "@/lib/assistance-workflow";
import { MunicipalDocumentHeader } from "@/components/ui/municipal-document-header";
import styles from "./assistance-management.module.css";
import {
  ASSISTANCE_OUTCOME_LABELS,
  ASSISTANCE_OUTCOME_VALUES,
  ASSISTANCE_TYPE_LABELS,
  ASSISTANCE_TYPE_OPTIONS,
  formatPeso,
  type AssistanceType,
} from "@/lib/assistance";

type BeneficiaryOption = Prisma.BeneficiaryGetPayload<{
  include: { category: true };
}>;

type AssistanceRecord = Omit<Prisma.BeneficiaryAssistanceGetPayload<{
  include: {
    beneficiary: { include: { category: true } };
    providedBy: { select: { name: true } };
  };
}>, "financialAmount"> & {
  financialAmount: Prisma.Decimal | string | null;
  caseDocuments?: { id: string; documentKey: string; originalName: string }[];
};

type Outcome = (typeof ASSISTANCE_OUTCOME_VALUES)[number];

const initialState: AssistanceActionState = {
  ok: false,
  message: "",
  resetKey: 0,
};

const inputClass =
  "w-full rounded-lg border border-[#DCE3EE] bg-white px-3 py-2.5 text-sm text-[#172B4D] outline-none transition placeholder:text-slate-400 focus:border-[#C9A93F] focus:ring-4 focus:ring-[#C9A93F]/15";

function dateInputValue(date?: Date | null) {
  return date ? date.toISOString().slice(0, 10) : "";
}

function todayInputValue() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatDate(date?: Date | null) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function fullName(beneficiary: BeneficiaryOption | AssistanceRecord["beneficiary"]) {
  return [beneficiary.firstName, beneficiary.middleName, beneficiary.lastName, beneficiary.suffix]
    .filter(Boolean)
    .join(" ");
}

function assistanceTypeLabel(record: AssistanceRecord) {
  return record.type === "OTHER"
    ? `Other: ${record.otherType ?? "Unspecified"}`
    : ASSISTANCE_TYPE_LABELS[record.type];
}

function caseStatusLabel(record: AssistanceRecord) {
  if (record.workflowStep === null) return ASSISTANCE_OUTCOME_LABELS[record.outcome];
  return record.workflowStep === 4 ? "Completed" : "Pending";
}

function outcomeClass(outcome: Outcome) {
  switch (outcome) {
    case "PROVIDED":
      return "bg-emerald-50 text-emerald-800";
    case "REFERRED":
      return "bg-sky-50 text-sky-800";
    case "FOLLOW_UP":
      return "bg-amber-50 text-amber-800";
    case "NOT_PROVIDED":
      return "bg-rose-50 text-rose-800";
  }
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs font-medium text-rose-700">{message}</p> : null;
}

export function AssistanceManagement({
  beneficiaries,
  records,
  isAdmin,
  subtitle,
  initialCategoryId,
  newRecordHref,
  categoryOptions,
  initialPendingFilter = false,
}: {
  beneficiaries: BeneficiaryOption[];
  records: AssistanceRecord[];
  isAdmin: boolean;
  subtitle: string;
  initialCategoryId?: string;
  newRecordHref?: string;
  categoryOptions?: { id: string; name: string }[];
  initialPendingFilter?: boolean;
}) {
  const [state, formAction, pending] = useActionState(saveAssistanceAction, initialState);
  const [formOpen, setFormOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState("");
  const [clientId, setClientId] = useState("");
  const [beneficiarySearch, setBeneficiarySearch] = useState("");
  const [assistanceType, setAssistanceType] = useState("");
  const [outcome, setOutcome] = useState<Outcome>("PROVIDED");
  const [tableSearch, setTableSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState(initialPendingFilter ? "PENDING_CASE" : "");
  const [categoryFilter, setCategoryFilter] = useState(initialCategoryId ?? "");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<AssistanceRecord | null>(null);
  const detailDialog = useRef<HTMLDialogElement>(null);
  const [proofRecord, setProofRecord] = useState<AssistanceRecord | null>(null);
  const detailsOpen = selectedRecord !== null;

  useEffect(() => {
    if (!detailsOpen) return;
    const previousFocus = document.activeElement;
    const dialog = detailDialog.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [detailsOpen]);
  const [notice, setNotice] = useState("");
  const processedSaveKey = useRef(0);

  const filteredRecords = useMemo(() => {
    const search = tableSearch.trim().toLocaleLowerCase();
    return records.filter((record) => {
      const name = `${record.beneficiary.firstName} ${record.beneficiary.middleName ?? ""} ${record.beneficiary.lastName} ${record.beneficiary.suffix ?? ""}`.toLocaleLowerCase();
      const searchable = `${record.referenceNumber} ${name} ${record.beneficiary.beneficiaryNumber}`.toLocaleLowerCase();
      const visitDay = dateInputValue(record.visitDate);
      return (
        (!search || searchable.includes(search)) &&
        (!typeFilter || record.type === typeFilter) &&
        (!outcomeFilter || (outcomeFilter === "PENDING_CASE"
          ? record.workflowStep !== null && record.workflowStep < 4
          : record.outcome === outcomeFilter)) &&
        (!categoryFilter || record.beneficiary.categoryId === categoryFilter) &&
        (!dateFrom || visitDay >= dateFrom) &&
        (!dateTo || visitDay <= dateTo)
      );
    });
  }, [records, tableSearch, typeFilter, outcomeFilter, categoryFilter, dateFrom, dateTo]);

  const today = todayInputValue();
  const recordsToday = records.filter((record) => dateInputValue(record.visitDate) === today).length;
  const providedCount = records.filter((record) => record.outcome === "PROVIDED").length;
  const beneficiariesAssisted = new Set(
    records.filter((record) => record.outcome === "PROVIDED").map((record) => record.beneficiaryId),
  ).size;
  const followUpCount = records.filter((record) => record.outcome === "FOLLOW_UP").length;
  const pendingCount = records.filter((record) => record.workflowStep !== null && record.workflowStep < 4).length;

  useEffect(() => {
    if (!state.ok || !state.savedId || processedSaveKey.current === state.resetKey) return;
    const savedRecord = records.find((record) => record.id === state.savedId);
    if (!savedRecord) return;
    processedSaveKey.current = state.resetKey;
    window.setTimeout(() => {
      setFormOpen(false);
      setNotice(state.message);
      if (state.printProof) {
        setProofRecord(savedRecord);
        window.setTimeout(() => window.print(), 250);
      }
    }, 0);
  }, [state, records]);

  function openEditForm(record: AssistanceRecord) {
    setEditId(record.id);
    setSelectedBeneficiaryId(record.beneficiaryId);
    setClientId(record.beneficiary.beneficiaryNumber);
    setBeneficiarySearch(fullName(record.beneficiary));
    setAssistanceType(record.type);
    setOutcome(record.outcome);
    setSelectedRecord(null);
    setFormOpen(true);
  }

  function openDetails(record: AssistanceRecord) {
    setSelectedRecord(record);
  }

  function printRecord(record: AssistanceRecord) {
    setSelectedRecord(null);
    setProofRecord(record);
    window.setTimeout(() => window.print(), 150);
  }

  function printReport() {
    window.setTimeout(() => window.print(), 100);
  }

  function exportReport() {
    const headings = [
      "Reference Number",
      "Beneficiary Name",
      "Beneficiary ID",
      "Category",
      "Assistance Type",
      "Date of Visit",
      "Outcome",
      "Purpose or Reason",
      "Assistance Details",
      "Date Provided",
      "Amount Released",
      "Recording Officer",
    ];
    const rows = filteredRecords.map((record) => [
      record.referenceNumber,
      fullName(record.beneficiary),
      record.beneficiary.beneficiaryNumber,
      record.beneficiary.category.name,
      assistanceTypeLabel(record),
      dateInputValue(record.visitDate),
      caseStatusLabel(record),
      record.purpose,
      record.providedDescription ?? "",
      dateInputValue(record.providedAt),
      record.financialAmount !== null ? formatPeso(Number(record.financialAmount)) : "",
      record.providedBy.name,
    ]);
    const escapeCell = (value: string) => {
      const safeValue = /^[=+\-@]/.test(value) ? `'${value}` : value;
      return `"${safeValue.replaceAll('"', '""')}"`;
    };
    const generatedAt = new Intl.DateTimeFormat("en-PH", { dateStyle: "long", timeStyle: "short" }).format(new Date());
    const csv = [
      ["Municipal Social Welfare and Development Office"],
      ["Municipality of Mahayag, Zamboanga del Sur"],
      ["ASSISTANCE RECORDS EXPORT"],
      [`Generated: ${generatedAt}`],
      [`Records included: ${filteredRecords.length}`],
      [""],
      headings,
      ...rows,
    ].map((row) => row.map(escapeCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `mswd-assistance-records-${dateFrom || "all"}-${dateTo || "dates"}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const editingRecord = editId ? records.find((record) => record.id === editId) : undefined;
  const assistanceDetailsLabel: Record<string, string> = {
    FOOD_ASSISTANCE: "Food assistance details",
    BURIAL_FUNERAL_ASSISTANCE: "Burial/funeral assistance details",
    TRANSPORTATION_ASSISTANCE: "Transportation assistance details",
    EDUCATIONAL_ASSISTANCE: "Educational assistance details",
    PSYCHOSOCIAL_SUPPORT: "Psychosocial support details",
    REFERRAL_LINKAGE: "Referral/linkage details",
    OTHER: "Other assistance details",
  };
  const assistanceDetailsPlaceholder: Record<string, string> = {
    FOOD_ASSISTANCE: "List the food package, quantity, or items provided.",
    BURIAL_FUNERAL_ASSISTANCE: "Record the burial/funeral support and related details.",
    TRANSPORTATION_ASSISTANCE: "Record the route, transportation support, or fare details.",
    EDUCATIONAL_ASSISTANCE: "Record the school, supplies, fees, or educational support provided.",
    PSYCHOSOCIAL_SUPPORT: "Record the intervention, session, or support provided.",
    REFERRAL_LINKAGE: "Record the agency or service referral and coordination details.",
    OTHER: "Describe the specific assistance or service provided.",
  };
  const selectedBeneficiary = beneficiaries.find((beneficiary) => beneficiary.id === selectedBeneficiaryId);
  const beneficiaryMatches = beneficiaries
    .filter((beneficiary) => {
      const query = beneficiarySearch.trim().toLocaleLowerCase();
      if (!query) return true;
      return `${fullName(beneficiary)} ${beneficiary.beneficiaryNumber} ${beneficiary.category.name}`
        .toLocaleLowerCase()
        .includes(query);
    })
    .slice(0, 8);

  const showCategory = isAdmin || categoryOptions !== undefined;
  const categories = categoryOptions ?? Array.from(
    new Map(beneficiaries.map((beneficiary) => [beneficiary.categoryId, beneficiary.category])).values(),
  ).sort((left, right) => left.name.localeCompare(right.name));

  function selectSummaryFilter(filter: "all" | "today" | "provided" | "pending" | "follow-up") {
    setTableSearch("");
    setTypeFilter("");
    setOutcomeFilter(filter === "provided" ? "PROVIDED" : filter === "pending" ? "PENDING_CASE" : filter === "follow-up" ? "FOLLOW_UP" : "");
    setCategoryFilter(initialCategoryId ?? "");
    setDateFrom(filter === "today" ? today : "");
    setDateTo(filter === "today" ? today : "");
  }

  return (
    <div className="space-y-6">
      <header className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${isAdmin ? "" : "rounded-[28px] bg-linear-to-br from-[#091F3B] via-[#133F66] to-[#16675D] px-6 py-7 text-white shadow-lg sm:px-8"}`}>
        <div>
          {isAdmin && <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#EEF4FF] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#0B1A3E]">
            <HandHeart className="h-3.5 w-3.5" aria-hidden="true" />
            Assistance management
          </p>}
          <h1 className={`text-3xl font-bold tracking-tight ${isAdmin ? "text-[#0B1A3E]" : "text-white sm:text-4xl"}`}>Beneficiary Assistance</h1>
          <p className={`mt-2 max-w-3xl text-sm ${isAdmin ? "text-[#6480A9]" : "text-[#D3EFED]"}`}>{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          {isAdmin && <DashboardLiveRefresh />}
          <Link
            href={newRecordHref ?? (isAdmin ? "/admin/assistance/new" : "/officer/assistance/new")}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#FFD21F] px-5 text-sm font-bold text-[#073783] shadow-sm transition hover:bg-[#ffe05a] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C9A93F]/30"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {isAdmin ? "Record Assistance" : "New assistance case"}
          </Link>
        </div>
      </header>

      {notice && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span><CheckCircle2 className="mr-2 inline h-4 w-4" aria-hidden="true" />{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss notice"><X className="h-4 w-4" /></button>
        </div>
      )}

      <section aria-label="Assistance summary" className={`grid gap-4 ${isAdmin ? "rounded-3xl border border-[#DCE8F5] bg-linear-to-br from-[#F8FBFF] via-[#F2F7FD] to-[#EAF2FB] p-4 shadow-[0_16px_40px_-28px_rgba(11,69,153,0.45)] sm:grid-cols-2 xl:grid-cols-5" : "grid-cols-2 xl:grid-cols-4"}`}>
        {[
          { label: isAdmin ? "Total assistance records" : "Total records", value: records.length, icon: ClipboardList, filter: "all" as const, card: "border-[#BBD6F4] bg-linear-to-br from-white via-[#F2F7FF] to-[#DCEBFF]", iconBox: "bg-[#D9E9FF] text-[#0B57B7]", accent: "bg-[#2C7BE5]", hint: "All recorded transactions" },
          isAdmin
            ? { label: "Recorded today", value: recordsToday, icon: CalendarDays, card: "border-[#F1D58A] bg-linear-to-br from-white via-[#FFF9E9] to-[#FFF0BF]", iconBox: "bg-[#FFE7A3] text-[#A66A00]", accent: "bg-[#D99B18]", hint: "Based on today’s visit date" }
            : { label: "Pending cases", value: pendingCount, icon: History, card: "border-[#F1D58A] bg-linear-to-br from-white via-[#FFF9E9] to-[#FFF0BF]", iconBox: "bg-[#FFE7A3] text-[#A66A00]", accent: "bg-[#D99B18]", hint: "Needs follow-up" },
          { label: "Assistance provided", value: providedCount, icon: BadgeCheck, card: "border-[#B8E3D1] bg-linear-to-br from-white via-[#F1FCF7] to-[#D8F4E7]", iconBox: "bg-[#C9F0DC] text-[#13814D]", accent: "bg-[#20A567]", hint: "Successfully completed" },
          { label: isAdmin ? "Beneficiaries assisted" : "People assisted", value: beneficiariesAssisted, icon: Users, card: "border-[#D7C9F5] bg-linear-to-br from-white via-[#F8F4FF] to-[#E9DFFF]", iconBox: "bg-[#E6D8FF] text-[#7045B5]", accent: "bg-[#9569D6]", hint: "Unique people served" },
          ...(isAdmin ? [{ label: "For follow-up", value: followUpCount, icon: History, card: "border-[#F3C5C5] bg-linear-to-br from-white via-[#FFF5F2] to-[#FFE0D8]", iconBox: "bg-[#FFD8CE] text-[#C45A35]", accent: "bg-[#E47752]", hint: "Requires additional action" }] : []),
        ].map(({ label, value, icon: Icon, card, iconBox, accent, hint }) => (
          <button type="button" key={label} onClick={() => selectSummaryFilter(label === "Recorded today" ? "today" : label === "Pending cases" ? "pending" : label === "For follow-up" ? "follow-up" : label === "Assistance provided" || label === "Beneficiaries assisted" || label === "People assisted" ? "provided" : "all")} className={isAdmin
            ? `group relative isolate min-w-0 overflow-hidden rounded-2xl border p-5 text-left shadow-[0_10px_24px_-20px_rgba(11,26,62,0.55)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_30px_-20px_rgba(11,26,62,0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599] ${card}`
            : `${styles.metricCard} relative isolate min-w-0 overflow-hidden rounded-2xl border-b-4 border-[#08284D] bg-linear-to-br from-[#0B3562] to-[#176DAD] px-3.5 py-3 text-left text-white transition hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599] sm:px-4`}>
            {isAdmin && <span className={`absolute inset-x-0 top-0 h-1 ${accent}`} aria-hidden="true" />}
            {isAdmin && <span className="pointer-events-none absolute -right-8 -top-10 size-28 rounded-full bg-white/45 blur-2xl" aria-hidden="true" />}
            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className={`text-xs font-bold uppercase tracking-[0.08em] ${isAdmin ? "text-[#55708E]" : "text-white/90"}`}>{label}</p>
                <p className={`mt-2 text-3xl font-black tabular-nums tracking-tight ${isAdmin ? "text-[#0B1A3E]" : "text-white"}`}>{value.toLocaleString()}</p>
                <p className={`mt-1 text-[11px] font-medium ${isAdmin ? "text-[#6C829D]" : "text-white/80"}`}>{isAdmin ? hint : "Live registry count"}</p>
              </div>
              <span className={`grid shrink-0 place-items-center rounded-2xl ${isAdmin ? `size-12 shadow-sm ${iconBox}` : `${styles.metricIcon} size-8 sm:size-10`}`}>
                <Icon className="size-5 sm:size-6" aria-hidden="true" />
              </span>
            </div>
          </button>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#E1E8F1] bg-white shadow-[0_2px_10px_rgba(11,26,62,0.04)]">
        <div className={`flex flex-col gap-3 border-b border-[#E8EDF4] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${isAdmin ? "" : "bg-linear-to-r from-[#F2F7FE] to-[#EBF8F4]"}`}>
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#0B1A3E]">
              <ClipboardList className="h-5 w-5 text-[#0645AD]" aria-hidden="true" />
              Assistance records
            </h2>
            {isAdmin && <p className="mt-1 text-xs text-[#7184A0]">Office visits and recorded outcomes, saved in the shared assistance registry.</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={printReport}
                  disabled={filteredRecords.length === 0}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#0B4599] bg-[#0B4599] px-3 text-sm font-semibold text-white hover:bg-[#073783] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" /> Print report
                </button>
                <button
                  type="button"
                  onClick={exportReport}
                  disabled={filteredRecords.length === 0}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#DCE3EE] px-3 text-sm font-semibold text-[#405B80] hover:bg-[#F4F7FB] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download className="h-4 w-4" aria-hidden="true" /> Export CSV
                </button>
              </>
            )}
            <span className="rounded-full bg-[#F1F5FA] px-3 py-1.5 text-xs font-semibold text-[#405B80]">
              {filteredRecords.length} {filteredRecords.length === 1 ? "record" : "records"}
            </span>
          </div>
        </div>

        <div className={`grid gap-3 border-b border-[#E8EDF4] bg-[#FAFBFD] p-4 sm:grid-cols-2 lg:grid-cols-3 ${!isAdmin && showCategory ? "xl:grid-cols-7" : "xl:grid-cols-6"}`}>
          <label className="relative block xl:col-span-2">
            <span className="sr-only">Search beneficiary or reference</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8293AA]" aria-hidden="true" />
            <input
              value={tableSearch}
              onChange={(event) => setTableSearch(event.currentTarget.value)}
              placeholder="Beneficiary name, ID, reference"
              className={`${inputClass} pl-9`}
            />
          </label>
          {showCategory && (
            <select aria-label="Filter by beneficiary category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.currentTarget.value)} className={inputClass}>
              <option value="">All categories</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          )}
          <select aria-label="Filter by assistance type" value={typeFilter} onChange={(event) => setTypeFilter(event.currentTarget.value)} className={inputClass}>
            <option value="">All assistance types</option>
            {ASSISTANCE_TYPE_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select aria-label="Filter by outcome" value={outcomeFilter} onChange={(event) => setOutcomeFilter(event.currentTarget.value)} className={inputClass}>
            <option value="">All outcomes</option>
            {!isAdmin && <option value="PENDING_CASE">Pending cases</option>}
            {ASSISTANCE_OUTCOME_VALUES.map((value) => <option key={value} value={value}>{ASSISTANCE_OUTCOME_LABELS[value]}</option>)}
          </select>
          <label>
            <span className="sr-only">Visit date from</span>
            <input aria-label="Visit date from" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.currentTarget.value)} className={inputClass} />
          </label>
          <label>
            <span className="sr-only">Visit date to</span>
            <input aria-label="Visit date to" type="date" value={dateTo} onChange={(event) => setDateTo(event.currentTarget.value)} className={inputClass} />
          </label>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3F6FA] text-[#8293AA]">
              <FileText className="h-7 w-7" aria-hidden="true" />
            </span>
            <h3 className="font-semibold text-[#0B1A3E]">{records.length === 0 ? "No assistance records yet" : "No matching assistance records"}</h3>
            <p className="mt-1 max-w-md text-sm text-[#7184A0]">
              {records.length === 0
                ? "Record an in-person beneficiary visit to create the first assistance transaction."
                : "Try adjusting your search or filters to find a saved assistance transaction."}
            </p>
          </div>
        ) : !isAdmin ? (
          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-[#E8EDF4] text-left">
              <thead className="bg-[#EEF5FA]">
                <tr>
                  {["Beneficiary", "Assistance", "Status", "View record"].map((label) => (
                    <th scope="col" key={label} className="px-2 py-3 text-[10px] font-bold uppercase tracking-wide text-[#405B80] sm:px-4">
                      <span className={label === "View record" ? "sr-only" : undefined}>{label}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F5]">
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-[#F5FAFC]">
                    <td className="px-2 py-3 sm:px-4">
                      <p className="wrap-anywhere text-sm font-semibold text-[#0B1A3E]">{fullName(record.beneficiary)}</p>
                      <p className="mt-0.5 wrap-anywhere text-xs text-[#536A86]">{record.beneficiary.beneficiaryNumber}</p>
                    </td>
                    <td className="wrap-anywhere px-2 py-3 text-xs font-semibold text-[#405B80] sm:px-4 sm:text-sm">
                      {assistanceTypeLabel(record)}
                      <p className="mt-0.5 text-xs font-normal text-[#536A86]">{formatDate(record.visitDate)}</p>
                    </td>
                    <td className="px-2 py-3 sm:px-4">
                      <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${outcomeClass(record.outcome)}`}>{caseStatusLabel(record)}</span>
                      {record.workflowStep !== null && record.workflowStep < 4 && (
                        <p className="mt-1 text-xs text-[#405B80]">{ASSISTANCE_CASE_STEPS[record.workflowStep]}</p>
                      )}
                    </td>
                    <td className="px-2 py-3 text-right sm:px-4">
                      <button type="button" onClick={() => openDetails(record)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#B7D9D3] bg-[#ECF8F5] px-2.5 text-xs font-bold text-[#135D51] hover:bg-[#D8F0E8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#135D51]">
                        <Eye className="hidden size-4 sm:block" aria-hidden="true" />View<span className="sr-only"> {record.referenceNumber}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[1180px] table-fixed divide-y divide-[#E8EDF4] text-left">
              <thead className="bg-[#F8FAFD]">
                <tr>
                  {[
                    "Reference",
                    "Beneficiary",
                    ...(showCategory ? ["Category"] : []),
                    "Assistance type",
                    "Visit date",
                    "Outcome",
                    "Amount",
                    "Actions",
                  ].map((label) => <th key={label} className={`whitespace-nowrap px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#7184A0] ${label === "Actions" ? "sticky right-0 z-10 w-56 bg-[#F8FAFD] shadow-[-8px_0_12px_-12px_rgba(15,23,42,0.35)]" : ""}`}>{label}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F5]">
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="group align-middle hover:bg-[#FAFBFD]">
                    <td className="w-44 whitespace-nowrap px-4 py-4 text-xs font-semibold text-[#173B70]">{record.referenceNumber}</td>
                    <td className="w-60 px-4 py-4">
                      <p className="text-sm font-semibold text-[#0B1A3E]">{fullName(record.beneficiary)}</p>
                      <p className="mt-0.5 text-xs text-[#7184A0]">{record.beneficiary.beneficiaryNumber}</p>
                    </td>
                    {showCategory && <td className="w-44 px-4 py-4 text-sm text-[#405B80]"><span className="line-clamp-2">{record.beneficiary.category.name}</span></td>}
                    <td className="w-56 px-4 py-4 text-sm text-[#405B80]"><span className="line-clamp-2">{assistanceTypeLabel(record)}</span></td>
                    <td className="w-36 whitespace-nowrap px-4 py-4 text-sm text-[#405B80]">{formatDate(record.visitDate)}</td>
                    <td className="w-44 px-4 py-4">
                      <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${outcomeClass(record.outcome)}`}>
                        {caseStatusLabel(record)}
                      </span>
                      {record.workflowStep !== null && record.workflowStep < 4 && (
                        <p className="mt-1 text-xs text-[#405B80]">{ASSISTANCE_CASE_STEPS[record.workflowStep]}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-[#173B70]">{record.financialAmount !== null ? formatPeso(Number(record.financialAmount)) : "—"}</td>
                    <td className="sticky right-0 z-[1] w-56 whitespace-nowrap bg-white px-4 py-4 shadow-[-8px_0_12px_-12px_rgba(15,23,42,0.35)] group-hover:bg-[#FAFBFD]">
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => openDetails(record)} title="View assistance" aria-label={`View assistance for ${record.referenceNumber}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#0B4599] px-3 py-2 text-xs font-bold text-white hover:bg-[#073783]"><Eye className="size-4" aria-hidden="true" />View assistance</button>
                        {record.workflowStep === null ? (
                          <button type="button" onClick={() => openEditForm(record)} title="Edit record" aria-label={`Edit ${record.referenceNumber}`} className="rounded-lg p-2 text-[#405B80] hover:bg-amber-50 hover:text-amber-700"><Pencil className="h-4 w-4" aria-hidden="true" /></button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isAdmin && !proofRecord && (
        <section className="assistance-report-print hidden" aria-label="Printable assistance report">
          <MunicipalDocumentHeader />
          <div className="mt-4 border-b border-slate-300 pb-3 text-center">
            <h1 className="text-lg font-bold uppercase tracking-wide">Assistance Records Report</h1>
            <p className="mt-1 text-xs">{filteredRecords.length.toLocaleString()} record{filteredRecords.length === 1 ? "" : "s"} included</p>
            {(dateFrom || dateTo || categoryFilter || typeFilter || outcomeFilter || tableSearch) && (
              <p className="mt-1 text-[10px] text-slate-600">Filtered results based on the selected search and filters</p>
            )}
          </div>
          <table className="mt-4 w-full table-fixed border-collapse text-left text-[8pt] leading-tight">
            <colgroup>
              <col className="w-[10%]" />
              <col className="w-[16%]" />
              <col className="w-[13%]" />
              <col className="w-[16%]" />
              <col className="w-[10%]" />
              <col className="w-[10%]" />
              <col className="w-[12%]" />
              <col className="w-[13%]" />
            </colgroup>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Beneficiary</th>
                <th>Category</th>
                <th>Assistance type</th>
                <th>Visit date</th>
                <th>Outcome</th>
                <th>Amount / details</th>
                <th>Recording officer</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((record) => (
                <tr key={`print-report-${record.id}`}>
                  <td>{record.referenceNumber}</td>
                  <td>{fullName(record.beneficiary)}<br /><span className="text-[7pt]">{record.beneficiary.beneficiaryNumber}</span></td>
                  <td>{record.beneficiary.category.name}</td>
                  <td>{assistanceTypeLabel(record)}</td>
                  <td>{formatDate(record.visitDate)}</td>
                  <td>{caseStatusLabel(record)}</td>
                  <td>{record.financialAmount !== null ? formatPeso(Number(record.financialAmount)) : "—"}{record.providedDescription ? <><br /><span className="text-[7pt]">{record.providedDescription}</span></> : null}</td>
                  <td>{record.providedBy.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-[8pt] text-slate-600">Generated by the Municipal Social Welfare and Development Office of Mahayag.</p>
        </section>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#071329]/65 p-0 backdrop-blur-[2px] sm:p-5">
          <section role="dialog" aria-modal="true" aria-labelledby="assistance-form-title" className="flex max-h-[100dvh] w-full max-w-3xl flex-col overflow-hidden bg-[#F7F9FC] shadow-2xl sm:max-h-[calc(100dvh-2.5rem)] sm:rounded-2xl">
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E4EAF3] bg-white px-5 py-4 sm:px-7">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#A88724]">In-person office transaction</p>
                <h2 id="assistance-form-title" className="mt-1 text-xl font-bold text-[#0B1A3E]">{editingRecord ? "Edit Assistance Record" : "Record Assistance"}</h2>
                <p className="mt-1 text-xs text-[#7184A0]">Select the beneficiary&apos;s existing registry record. This is not an online application.</p>
              </div>
              <button type="button" onClick={() => setFormOpen(false)} disabled={pending} aria-label="Close form" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button>
            </header>

            <form key={`${state.resetKey}-${editId ?? "new"}`} action={formAction} className="flex min-h-0 flex-1 flex-col">
              <input type="hidden" name="recordId" value={editId ?? ""} />
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
                {state.message && !state.ok && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{state.message}</div>}

                <section className="rounded-xl border border-[#E4EAF3] bg-white p-4 sm:p-5">
                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-[#0B1A3E]">1. Client identification</h3>
                    <p className="mt-1 text-xs text-[#7184A0]">Enter the Client ID before reviewing the client&apos;s personal information. Only existing clients can be selected.</p>
                  </div>
                  <input type="hidden" name="beneficiaryId" value={selectedBeneficiaryId} />
                  <label htmlFor="assistance-client-id" className="mb-1.5 block text-xs font-semibold text-[#405B80]">Client ID <span className="text-rose-600">*</span></label>
                  <input
                    id="assistance-client-id"
                    name="clientId"
                    required
                    value={clientId}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      setClientId(value);
                      const match = beneficiaries.find(
                        (beneficiary) => beneficiary.beneficiaryNumber.toLocaleLowerCase() === value.trim().toLocaleLowerCase(),
                      );
                      if (match) {
                        setSelectedBeneficiaryId(match.id);
                        setBeneficiarySearch(fullName(match));
                      } else {
                        setSelectedBeneficiaryId("");
                      }
                    }}
                    autoComplete="off"
                    placeholder="e.g., BEN-20261029-123456-ABCDE"
                    aria-invalid={Boolean(state.fieldErrors?.clientId)}
                    className={`${inputClass} font-mono`}
                  />
                  <FieldError message={state.fieldErrors?.clientId} />
                  <label htmlFor="assistance-beneficiary-search" className="mb-1.5 mt-4 block text-xs font-semibold text-[#405B80]">Search beneficiaries</label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8293AA]" aria-hidden="true" />
                    <input
                      id="assistance-beneficiary-search"
                      value={beneficiarySearch}
                      onChange={(event) => {
                        setBeneficiarySearch(event.currentTarget.value);
                        setSelectedBeneficiaryId("");
                        setClientId("");
                      }}
                      autoComplete="off"
                      placeholder="Type a beneficiary name, ID, or category"
                      aria-invalid={Boolean(state.fieldErrors?.beneficiaryId)}
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                  <FieldError message={state.fieldErrors?.beneficiaryId} />
                  {!selectedBeneficiaryId && (
                    beneficiaryMatches.length ? (
                      <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-[#E4EAF3] bg-white">
                        {beneficiaryMatches.map((beneficiary) => (
                          <button
                            type="button"
                            key={beneficiary.id}
                            onClick={() => {
                              setSelectedBeneficiaryId(beneficiary.id);
                              setClientId(beneficiary.beneficiaryNumber);
                              setBeneficiarySearch(fullName(beneficiary));
                            }}
                            className="block w-full border-b border-[#EEF1F5] px-3 py-2.5 text-left last:border-0 hover:bg-[#F4F7FB]"
                          >
                            <span className="block text-sm font-semibold text-[#0B1A3E]">{fullName(beneficiary)}</span>
                            <span className="mt-0.5 block text-xs text-[#7184A0]">{beneficiary.beneficiaryNumber} · {beneficiary.category.name}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
                        No registered beneficiary matched. The beneficiary must first have a record in the registry; this form will not create one.
                        {" "}
                        <Link href={isAdmin ? "/admin/beneficiaries" : "/officer/beneficiaries"} className="font-bold underline">Open beneficiary registry</Link>
                      </p>
                    )
                  )}
                  {selectedBeneficiary && (
                    <div className="mt-3 rounded-xl border border-[#DCE8F8] bg-[#F5F8FD] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold text-[#0B1A3E]">{fullName(selectedBeneficiary)}</p>
                          <p className="mt-1 text-xs text-[#405B80]">Beneficiary ID: {selectedBeneficiary.beneficiaryNumber}</p>
                          <p className="mt-1 text-xs text-[#405B80]">Category: {selectedBeneficiary.category.name}</p>
                          <p className="mt-1 text-xs text-[#6480A9]">
                            {[selectedBeneficiary.barangay, selectedBeneficiary.municipality].filter(Boolean).join(", ") || "Address not recorded"}
                            {selectedBeneficiary.contactNumber ? ` · ${selectedBeneficiary.contactNumber}` : ""}
                          </p>
                        </div>
                        <button type="button" onClick={() => { setSelectedBeneficiaryId(""); setBeneficiarySearch(""); }} className="rounded-lg p-2 text-[#6480A9] hover:bg-white" aria-label="Change beneficiary"><X className="h-4 w-4" /></button>
                      </div>
                    </div>
                  )}
                </section>

                <section className="rounded-xl border border-[#E4EAF3] bg-white p-4 sm:p-5">
                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-[#0B1A3E]">2. Assistance details</h3>
                    <p className="mt-1 text-xs text-[#7184A0]">Record the beneficiary&apos;s office visit and requested service.</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-[#405B80]">
                      Date of visit <span className="text-rose-600">*</span>
                      <input name="visitDate" type="date" required defaultValue={dateInputValue(editingRecord?.visitDate) || todayInputValue()} aria-invalid={Boolean(state.fieldErrors?.visitDate)} className={`${inputClass} mt-1.5`} />
                      <FieldError message={state.fieldErrors?.visitDate} />
                    </label>
                    <label className="block text-xs font-semibold text-[#405B80]">
                      Assistance type <span className="text-rose-600">*</span>
                      <select
                        name="type"
                        required
                        value={assistanceType}
                        onChange={(event) => setAssistanceType(event.currentTarget.value)}
                        aria-invalid={Boolean(state.fieldErrors?.type)}
                        className={`${inputClass} mt-1.5`}
                      >
                        <option value="" disabled>Select assistance type</option>
                        {ASSISTANCE_TYPE_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                      </select>
                      <FieldError message={state.fieldErrors?.type} />
                    </label>
                    {assistanceType === "OTHER" && (
                      <label className="block text-xs font-semibold text-[#405B80] sm:col-span-2">
                        Specify other assistance <span className="text-rose-600">*</span>
                        <input name="otherType" maxLength={100} required defaultValue={editingRecord?.otherType ?? ""} aria-invalid={Boolean(state.fieldErrors?.otherType)} className={`${inputClass} mt-1.5`} />
                        <FieldError message={state.fieldErrors?.otherType} />
                      </label>
                    )}
                    <label className="block text-xs font-semibold text-[#405B80] sm:col-span-2">
                      Purpose or reason for assistance <span className="text-rose-600">*</span>
                      <textarea name="purpose" rows={2} maxLength={1000} required defaultValue={editingRecord?.purpose ?? ""} aria-invalid={Boolean(state.fieldErrors?.purpose)} className={`${inputClass} mt-1.5 resize-y`} />
                      <FieldError message={state.fieldErrors?.purpose} />
                    </label>
                    <label className="block text-xs font-semibold text-[#405B80] sm:col-span-2">
                      Description of requested assistance <span className="text-rose-600">*</span>
                      <textarea name="requestedDescription" rows={2} maxLength={2000} required defaultValue={editingRecord?.requestedDescription ?? ""} aria-invalid={Boolean(state.fieldErrors?.requestedDescription)} className={`${inputClass} mt-1.5 resize-y`} />
                      <FieldError message={state.fieldErrors?.requestedDescription} />
                    </label>
                  </div>
                </section>

                <section className="rounded-xl border border-[#E4EAF3] bg-white p-4 sm:p-5">
                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-[#0B1A3E]">3. Assistance outcome</h3>
                    <p className="mt-1 text-xs text-[#7184A0]">Visit date and delivery date are stored separately.</p>
                  </div>
                  <label className="block text-xs font-semibold text-[#405B80]">
                    Outcome <span className="text-rose-600">*</span>
                    <select
                      name="outcome"
                      required
                      value={outcome}
                      onChange={(event) => setOutcome(event.currentTarget.value as Outcome)}
                      className={`${inputClass} mt-1.5`}
                    >
                      {ASSISTANCE_OUTCOME_VALUES.map((value) => <option key={value} value={value}>{ASSISTANCE_OUTCOME_LABELS[value]}</option>)}
                    </select>
                  </label>

                  {outcome === "PROVIDED" && (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <label className="block text-xs font-semibold text-[#405B80]">
                        Actual date assistance was provided <span className="text-rose-600">*</span>
                        <input name="providedAt" type="date" required defaultValue={dateInputValue(editingRecord?.providedAt) || todayInputValue()} aria-invalid={Boolean(state.fieldErrors?.providedAt)} className={`${inputClass} mt-1.5`} />
                        <FieldError message={state.fieldErrors?.providedAt} />
                      </label>
                      <label className="block text-xs font-semibold text-[#405B80] sm:col-span-2">
                        {assistanceType === "MEDICAL_ASSISTANCE" ? "Medical assistance details" : assistanceType === "FINANCIAL_ASSISTANCE" ? "Financial assistance details" : assistanceDetailsLabel[assistanceType] ?? `${ASSISTANCE_TYPE_LABELS[assistanceType as AssistanceType] ?? "Assistance"} details`} <span className="text-rose-600">*</span>
                        <textarea name="providedDescription" rows={2} maxLength={2000} required defaultValue={editingRecord?.providedDescription ?? ""} aria-invalid={Boolean(state.fieldErrors?.providedDescription)} className={`${inputClass} mt-1.5 resize-y`} placeholder={assistanceType === "MEDICAL_ASSISTANCE" ? "List medicines or medical service provided." : assistanceType === "FINANCIAL_ASSISTANCE" ? "Describe the financial assistance released." : assistanceDetailsPlaceholder[assistanceType] ?? "Describe the specific assistance or service provided."} />
                        <FieldError message={state.fieldErrors?.providedDescription} />
                      </label>
                      {assistanceType !== "MEDICAL_ASSISTANCE" && (
                        <label className="block text-xs font-semibold text-[#405B80]">
                          Items or goods quantity (if applicable)
                          <input name="itemQuantity" type="number" min="0" step="1" defaultValue={editingRecord?.itemQuantity ?? ""} className={`${inputClass} mt-1.5`} />
                          <FieldError message={state.fieldErrors?.itemQuantity} />
                        </label>
                      )}
                      {assistanceType === "MEDICAL_ASSISTANCE" && (
                        <>
                          <label className="block text-xs font-semibold text-[#405B80]">Number of medicines provided
                            <input name="medicineQuantity" type="number" min="0" step="1" defaultValue={editingRecord?.medicineQuantity ?? editingRecord?.medicineCount ?? ""} className={`${inputClass} mt-1.5`} />
                            <FieldError message={state.fieldErrors?.medicineQuantity} />
                          </label>
                          <label className="block text-xs font-semibold text-[#405B80]">Doctor / pharmacist
                            <input name="doctorName" defaultValue={editingRecord?.doctorName ?? editingRecord?.providerName ?? ""} className={`${inputClass} mt-1.5`} />
                            <FieldError message={state.fieldErrors?.doctorName} />
                          </label>
                        </>
                      )}
                      {assistanceType === "FINANCIAL_ASSISTANCE" && (
                        <>
                          <label className="block text-xs font-semibold text-[#405B80]">Financial amount (₱) <span className="text-rose-600">*</span>
                            <div className="relative mt-1.5"><span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-bold text-[#405B80]">₱</span><input name="financialAmount" type="number" min="0.01" step="0.01" required defaultValue={editingRecord?.financialAmount?.toString() ?? ""} className={`${inputClass} pl-8`} /></div>
                            <FieldError message={state.fieldErrors?.financialAmount} />
                          </label>
                          <label className="block text-xs font-semibold text-[#405B80]">Financial assistance type
                            <select name="financialType" required defaultValue={editingRecord?.financialType ?? ""} className={`${inputClass} mt-1.5`}><option value="">Select type</option><option value="Cash grant">Cash grant</option><option value="Medical expense">Medical expense</option><option value="Burial expense">Burial expense</option><option value="Transportation">Transportation</option><option value="Other">Other</option></select>
                            <FieldError message={state.fieldErrors?.financialType} />
                          </label>
                          <label className="block text-xs font-semibold text-[#405B80] sm:col-span-2">Transaction details
                            <input name="transactionDetails" defaultValue={editingRecord?.transactionDetails ?? ""} placeholder="Reference, receipt, or release details" className={`${inputClass} mt-1.5`} />
                          </label>
                        </>
                      )}
                    </div>
                  )}

                  {outcome === "NOT_PROVIDED" && (
                    <label className="mt-4 block text-xs font-semibold text-[#405B80]">
                      Reason assistance was not provided <span className="text-rose-600">*</span>
                      <textarea name="notProvidedReason" rows={3} maxLength={1000} required defaultValue={editingRecord?.notProvidedReason ?? ""} aria-invalid={Boolean(state.fieldErrors?.notProvidedReason)} className={`${inputClass} mt-1.5 resize-y`} />
                      <FieldError message={state.fieldErrors?.notProvidedReason} />
                    </label>
                  )}

                  {outcome === "REFERRED" && (
                    <label className="mt-4 block text-xs font-semibold text-[#405B80]">
                      Referral details <span className="text-rose-600">*</span>
                      <textarea name="referralDetails" rows={3} maxLength={1000} required defaultValue={editingRecord?.referralDetails ?? ""} aria-invalid={Boolean(state.fieldErrors?.referralDetails)} className={`${inputClass} mt-1.5 resize-y`} />
                      <FieldError message={state.fieldErrors?.referralDetails} />
                    </label>
                  )}

                  {outcome === "FOLLOW_UP" && (
                    <div className="mt-4 grid gap-4">
                      <label className="block text-xs font-semibold text-[#405B80]">
                        Reason follow-up is needed <span className="text-rose-600">*</span>
                        <textarea name="followUpReason" rows={2} maxLength={1000} required defaultValue={editingRecord?.followUpReason ?? ""} aria-invalid={Boolean(state.fieldErrors?.followUpReason)} className={`${inputClass} mt-1.5 resize-y`} />
                        <FieldError message={state.fieldErrors?.followUpReason} />
                      </label>
                      <label className="block text-xs font-semibold text-[#405B80]">
                        Follow-up details or next steps <span className="text-rose-600">*</span>
                        <textarea name="followUpNotes" rows={2} maxLength={1000} required defaultValue={editingRecord?.followUpNotes ?? ""} aria-invalid={Boolean(state.fieldErrors?.followUpNotes)} className={`${inputClass} mt-1.5 resize-y`} />
                        <FieldError message={state.fieldErrors?.followUpNotes} />
                      </label>
                    </div>
                  )}

                  <label className="mt-4 block text-xs font-semibold text-[#405B80]">
                    Internal remarks <span className="font-normal text-[#8293AA]">(optional)</span>
                    <textarea name="internalRemarks" rows={2} maxLength={2000} defaultValue={editingRecord?.internalRemarks ?? ""} className={`${inputClass} mt-1.5 resize-y`} />
                  </label>
                </section>
              </div>
              <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#DCE3EE] bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                <button type="button" onClick={() => setFormOpen(false)} disabled={pending} className="inline-flex h-11 items-center justify-center rounded-lg border border-[#DCE3EE] px-5 text-sm font-semibold text-[#405B80] hover:bg-[#F4F7FB] disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={pending} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#DCE3EE] px-5 text-sm font-semibold text-[#173B70] hover:bg-[#F4F7FB] disabled:opacity-50">
                  {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Save Record
                </button>
                <button type="submit" name="printProof" value="true" disabled={pending} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0B1A3E] px-5 text-sm font-semibold text-white hover:bg-[#172B4D] disabled:opacity-50">
                  {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
                  {pending ? "Saving record..." : "Save and Print Proof"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {selectedRecord && (
        <dialog
          ref={detailDialog}
          aria-labelledby="assistance-detail-title"
          onCancel={(event) => {
            event.preventDefault();
            setSelectedRecord(null);
          }}
          className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-3xl overflow-hidden rounded-[24px] border border-[#C7D9EA] bg-white p-0 text-[#102A4C] shadow-2xl backdrop:bg-[#06152C]/70 backdrop:backdrop-blur-[2px] sm:max-h-[90dvh]"
        >
          <div className="grid max-h-[inherit] grid-rows-[auto_minmax(0,1fr)_auto]">
            <header className="flex items-start justify-between gap-3 bg-linear-to-br from-[#08264A] to-[#155A91] px-4 py-4 text-white sm:px-6 sm:py-5">
              <div className="min-w-0">
                <h2 id="assistance-detail-title" className="text-xl font-bold tracking-tight sm:text-2xl">Assistance record details</h2>
                <p className="mt-1 wrap-anywhere text-xs font-medium text-[#D6EAFE]">Reference {selectedRecord.referenceNumber}</p>
              </div>
              <button type="button" onClick={() => setSelectedRecord(null)} aria-label="Close record details" className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/25 bg-white/10 text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><X className="size-5" aria-hidden="true" /></button>
            </header>

            <div key={selectedRecord.id} className="space-y-4 overflow-y-auto overscroll-contain bg-[#F5F8FC] p-4 sm:p-6">
              <section aria-label="Case summary" className="rounded-xl border border-[#CFDFEF] bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="wrap-anywhere text-base font-bold text-[#102A4C] sm:text-lg">{fullName(selectedRecord.beneficiary)}</p>
                    <p className="mt-1 wrap-anywhere text-sm text-[#435E7C]">{selectedRecord.beneficiary.beneficiaryNumber} · {selectedRecord.beneficiary.category.name}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${outcomeClass(selectedRecord.outcome)}`}>{caseStatusLabel(selectedRecord)}</span>
                </div>
                {selectedRecord.workflowStep !== null && selectedRecord.workflowStep < 4 && (
                  <p className="mt-3 rounded-lg bg-[#FFF4DD] px-3 py-2 text-sm font-medium text-[#74420C]"><strong>Next step</strong> · {ASSISTANCE_CASE_STEPS[selectedRecord.workflowStep]}</p>
                )}
              </section>

              <DetailSection title="Visit and request">
                <Detail label="Assistance type" value={assistanceTypeLabel(selectedRecord)} />
                <Detail label="Date of visit" value={formatDate(selectedRecord.visitDate)} />
                <Detail label="Recording officer" value={selectedRecord.providedBy.name} />
                <Detail label="Purpose of visit" value={selectedRecord.purpose} />
                <Detail label="Assistance requested" value={selectedRecord.requestedDescription} wide />
              </DetailSection>

              {(selectedRecord.outcome === "PROVIDED" || selectedRecord.financialAmount !== null || selectedRecord.financialType || selectedRecord.transactionDetails ||
                (selectedRecord.medicineQuantity ?? selectedRecord.medicineCount) !== null || selectedRecord.itemQuantity !== null || selectedRecord.doctorName || selectedRecord.providerName ||
                selectedRecord.notProvidedReason || selectedRecord.referralDetails || selectedRecord.followUpReason || selectedRecord.followUpNotes) && (
                <DetailSection title={selectedRecord.outcome === "PROVIDED" ? "Release details" : "Outcome details"}>
                  {selectedRecord.providedAt && <Detail label="Date released" value={formatDate(selectedRecord.providedAt)} />}
                  {selectedRecord.financialAmount !== null && <Detail label={selectedRecord.outcome === "PROVIDED" ? "Amount released" : "Recorded amount"} value={formatPeso(Number(selectedRecord.financialAmount))} />}
                  {selectedRecord.financialType && <Detail label="Assistance or release method" value={selectedRecord.financialType} />}
                  {selectedRecord.transactionDetails && <Detail label="Transaction reference or details" value={selectedRecord.transactionDetails} />}
                  {(selectedRecord.medicineQuantity ?? selectedRecord.medicineCount) !== null && <Detail label="Medicine quantity" value={String(selectedRecord.medicineQuantity ?? selectedRecord.medicineCount)} />}
                  {selectedRecord.itemQuantity !== null && <Detail label="Items or goods quantity" value={String(selectedRecord.itemQuantity)} />}
                  {(selectedRecord.doctorName || selectedRecord.providerName) && <Detail label="Doctor / pharmacist" value={selectedRecord.doctorName || selectedRecord.providerName || ""} />}
                  {selectedRecord.providedDescription && <Detail label="Assistance delivered" value={selectedRecord.providedDescription} wide />}
                  {selectedRecord.notProvidedReason && <Detail label="Reason assistance was not provided" value={selectedRecord.notProvidedReason} wide />}
                  {selectedRecord.referralDetails && <Detail label="Referral details" value={selectedRecord.referralDetails} wide />}
                  {selectedRecord.followUpReason && <Detail label="Follow-up reason" value={selectedRecord.followUpReason} wide />}
                  {selectedRecord.followUpNotes && <Detail label="Follow-up details" value={selectedRecord.followUpNotes} wide />}
                  {selectedRecord.outcome === "PROVIDED" && !selectedRecord.providedDescription && <Detail label="Assistance delivered" value="Delivery details were not recorded." wide />}
                </DetailSection>
              )}

              {selectedRecord.internalRemarks && (
                <DetailSection title="Staff notes">
                  <Detail label="Internal remarks" value={selectedRecord.internalRemarks} wide />
                </DetailSection>
              )}

              {selectedRecord.caseDocuments && selectedRecord.caseDocuments.length > 0 && (
                <section className="overflow-hidden rounded-xl border border-[#D8E5F1] bg-white">
                  <h3 className="border-b border-[#E2EBF4] bg-[#F0F6FC] px-4 py-2.5 text-sm font-bold text-[#123762]">Saved documents</h3>
                  <ul className="divide-y divide-[#E2EBF4]">
                    {selectedRecord.caseDocuments.map((document) => {
                      const label = [...assistanceDocuments(selectedRecord.type), validIdRequirement].find((requirement) => requirement.key === document.documentKey)?.label;
                      return (
                        <li key={document.id}>
                          <Link href={`/api/assistance/${encodeURIComponent(selectedRecord.id)}/documents/${encodeURIComponent(document.id)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-3 hover:bg-[#F0F6FC] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0B4599]">
                            <FileText className="size-4 shrink-0 text-[#0B4599]" aria-hidden="true" />
                            <span className="min-w-0 flex-1">
                              <span className="block wrap-anywhere text-sm font-semibold text-[#102A4C]">{label ?? document.originalName}</span>
                              {label && <span className="block wrap-anywhere text-xs text-[#435E7C]">{document.originalName}</span>}
                            </span>
                            <span className="shrink-0 text-xs font-bold text-[#0B4599]">Open<span className="sr-only"> (opens in a new tab or downloads)</span></span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              <details className="rounded-xl border border-[#D8E5F1] bg-white">
                <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-[#123762]">Beneficiary assistance history</summary>
                <ul className="divide-y divide-[#E2EBF4] border-t border-[#E2EBF4]">
                  {records.filter((record) => record.beneficiaryId === selectedRecord.beneficiaryId).map((record) => (
                    <li key={record.id}>
                      <button type="button" disabled={record.id === selectedRecord.id} onClick={() => setSelectedRecord(record)} className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-[#F0F6FC] disabled:bg-[#EFF5FA]">
                        <span className="min-w-0 wrap-anywhere text-xs font-semibold text-[#123762]">{record.referenceNumber} · {assistanceTypeLabel(record)}</span>
                        <span className="text-xs text-[#435E7C]">{record.id === selectedRecord.id ? "Current record" : `${formatDate(record.visitDate)} · ${caseStatusLabel(record)}`}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            </div>

            <footer className="flex flex-wrap justify-end gap-2 border-t border-[#D8E5F1] bg-white px-4 py-3 sm:px-6">
              <button type="button" onClick={() => setSelectedRecord(null)} className="mr-auto inline-flex min-h-10 items-center rounded-lg border border-[#D8E5F1] px-3 text-sm font-semibold text-[#123762] hover:bg-[#F0F6FC]">Close</button>
              {(selectedRecord.workflowStep === null || selectedRecord.workflowStep === 4) && <button type="button" onClick={() => printRecord(selectedRecord)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#D8E5F1] px-3 text-sm font-semibold text-[#123762] hover:bg-[#F0F6FC]"><Printer className="size-4" aria-hidden="true" />Print proof</button>}
              {selectedRecord.workflowStep === null && <button type="button" onClick={() => openEditForm(selectedRecord)} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0B4599] px-3 text-sm font-bold text-white hover:bg-[#073783]"><Pencil className="size-4" aria-hidden="true" />Edit record</button>}
              {selectedRecord.workflowStep !== null && (
                <Link href={`${isAdmin ? "/admin" : "/officer"}/assistance/${encodeURIComponent(selectedRecord.id)}`} className="inline-flex min-h-10 items-center rounded-lg bg-[#0B4599] px-3 text-sm font-bold text-white hover:bg-[#073783]">
                  {selectedRecord.workflowStep === 4 ? "View receipt" : "Continue case"}
                </Link>
              )}
            </footer>
          </div>
        </dialog>
      )}

      {proofRecord && <AssistanceProof record={proofRecord} />}
    </div>
  );
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#D8E5F1] bg-white">
      <h3 className="border-b border-[#E2EBF4] bg-[#F0F6FC] px-4 py-2.5 text-sm font-bold text-[#123762]">{title}</h3>
      <dl className="grid gap-4 p-4 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function Detail({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`min-w-0 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="text-xs font-semibold text-[#435E7C]">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed text-[#102A4C]">{value}</dd>
    </div>
  );
}

export function AssistanceProof({ record, preview = false }: { record: AssistanceRecord; preview?: boolean }) {
  const provided = record.outcome === "PROVIDED";

  return (
    <article className={`assistance-print-document ${preview ? "rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 print:border-0 print:p-0 print:shadow-none" : ""}`} style={preview ? { display: "block" } : undefined} aria-label="Printable beneficiary assistance proof">
      <header className="border-b-2 border-slate-800 pb-4 text-center">
        <MunicipalDocumentHeader />
        <h2 className="mt-5 text-xl font-bold uppercase tracking-wide print:mt-3">
          {provided ? "Acknowledgment of Assistance Provided" : "Beneficiary Assistance Visit Record"}
        </h2>
        <p className="mt-2 text-xs uppercase tracking-widest">Reference No. {record.referenceNumber}</p>
      </header>
      <section className="mt-6 grid grid-cols-2 gap-x-8 gap-y-4 text-sm">
        <PrintDetail label="Beneficiary full name" value={fullName(record.beneficiary)} />
        <PrintDetail label="Beneficiary ID" value={record.beneficiary.beneficiaryNumber} />
        <PrintDetail label="Beneficiary category" value={record.beneficiary.category.name} />
        <PrintDetail label="Assistance type" value={assistanceTypeLabel(record)} />
        <PrintDetail label="Date of visit" value={formatDate(record.visitDate)} />
        <PrintDetail label="Outcome" value={ASSISTANCE_OUTCOME_LABELS[record.outcome]} />
        <PrintDetail label="Purpose or reason" value={record.purpose} />
        {provided && <PrintDetail label="Assistance or service delivered" value={record.providedDescription ?? "No delivery details were recorded for this legacy entry."} />}
        {provided && record.itemQuantity !== null && <PrintDetail label="Items or goods quantity" value={String(record.itemQuantity)} />}
        {provided && <PrintDetail label="Date assistance was provided" value={formatDate(record.providedAt)} />}
        {provided && record.workflowStep === 4 && record.financialType && <PrintDetail label="Release method" value={record.financialType} />}
        {provided && record.financialAmount !== null && <PrintDetail label="Amount released" value={formatPeso(Number(record.financialAmount))} />}
        {provided && record.transactionDetails && <PrintDetail label="Transaction reference" value={record.transactionDetails} />}
        {record.notProvidedReason && <PrintDetail label="Reason assistance was not provided" value={record.notProvidedReason} />}
        {record.referralDetails && <PrintDetail label="Referral details" value={record.referralDetails} />}
        {record.followUpReason && <PrintDetail label="Follow-up reason" value={record.followUpReason} />}
        {record.followUpNotes && <PrintDetail label="Follow-up details" value={record.followUpNotes} />}
        <PrintDetail label="Recording officer" value={record.providedBy.name} />
        {record.internalRemarks && <PrintDetail label="Remarks" value={record.internalRemarks} />}
      </section>
      <p className="mt-8 border-t border-slate-300 pt-4 text-xs leading-relaxed text-slate-700">
        {provided
          ? "This document records assistance or a service delivered by the Municipal Social Welfare and Development Office."
          : "This document records the beneficiary's office visit and its outcome. It does not certify that assistance was delivered."}
      </p>
      <footer className="mt-20 grid grid-cols-2 gap-12 text-center text-xs">
        <div className="border-t border-slate-700 pt-2">
          <p className="font-semibold">{record.providedBy.name}</p>
          <p className="mt-1">Recording Officer</p>
        </div>
        <div className="border-t border-slate-700 pt-2">
          <p className="font-semibold">{fullName(record.beneficiary)}</p>
          <p className="mt-1">Beneficiary / Authorized Representative</p>
        </div>
      </footer>
    </article>
  );
}

function PrintDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="break-inside-avoid">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">{value}</p>
    </div>
  );
}
