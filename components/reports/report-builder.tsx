"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import * as XLSX from "xlsx";
import { ArrowUpRight, BarChart3, CalendarRange, ChevronDown, ClipboardList, FolderTree, MapPin, Printer, SlidersHorizontal, Sparkles, UsersRound, WalletCards } from "lucide-react";
import { MunicipalDocumentHeader } from "@/components/ui/municipal-document-header";
import {
  ASSISTANCE_OUTCOME_LABELS,
  ASSISTANCE_TYPE_LABELS,
  formatPeso,
} from "@/lib/assistance";
import type { ReportDateRange } from "@/lib/reporting";
import styles from "./report-builder.module.css";

type BeneficiaryReportRow = {
  beneficiaryNumber: string;
  fullName: string;
  registrationDate: string;
  categoryName: string;
  barangay: string;
  status: string;
};

type AssistanceReportRow = {
  referenceNumber: string;
  type: keyof typeof ASSISTANCE_TYPE_LABELS;
  otherType: string;
  visitDate: string;
  outcome: keyof typeof ASSISTANCE_OUTCOME_LABELS;
  purpose: string;
  requestedDescription: string;
  providedDescription: string;
  medicineCount: number | null;
  medicineQuantity: number | null;
  itemQuantity: number | null;
  providerName: string;
  doctorName: string;
  financialAmount: number | null;
  financialType: string;
  transactionDetails: string;
  providedAt: string;
  notProvidedReason: string;
  referralDetails: string;
  followUpReason: string;
  followUpNotes: string;
  internalRemarks: string;
  staffId: string;
  staffName: string;
  beneficiaryNumber: string;
  beneficiaryName: string;
  categoryName: string;
};

type Period = "day" | "week" | "month" | "year";
type ReportMode = "programs" | "assistance" | "staff";
type CategorySort = "recent" | "category-asc" | "category-desc";
const periodOptions: Period[] = ["day", "week", "month", "year"];
type SummaryRow = { key: string; label: string; count: number };
type AssistanceSummaryRow = SummaryRow & {
  type: keyof typeof ASSISTANCE_TYPE_LABELS;
  typeLabel: string;
};

const periodLabels: Record<Period, string> = {
  day: "Day",
  week: "Week",
  month: "Month",
  year: "Year",
};

const officerControl = "h-10 w-full min-w-0 rounded-xl border border-[#C6DBEF] bg-white px-3 text-sm text-[#102A4C] focus-visible:outline-2 focus-visible:outline-[#1763AB]";
const officerControlLabel = "grid min-w-0 gap-1.5 text-xs font-semibold text-[#365575]";

function sortReportRows<T extends { categoryName: string }>(rows: T[], sort: CategorySort) {
  if (sort === "recent") return rows;
  return rows.sort((left, right) => sort === "category-asc"
    ? left.categoryName.localeCompare(right.categoryName)
    : right.categoryName.localeCompare(left.categoryName));
}

function getPeriodKey(dateValue: string, period: Period) {
  const date = new Date(`${dateValue.slice(0, 10)}T00:00:00.000Z`);
  if (period === "day") return dateValue.slice(0, 10);
  if (period === "year") return dateValue.slice(0, 4);
  if (period === "month") return dateValue.slice(0, 7);
  const monday = new Date(date);
  const weekday = (monday.getUTCDay() + 6) % 7;
  monday.setUTCDate(monday.getUTCDate() - weekday);
  return monday.toISOString().slice(0, 10);
}

function formatPeriod(key: string, period: Period) {
  if (period === "year") return key;
  if (period === "month") {
    const date = new Date(`${key}-01T00:00:00.000Z`);
    return new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
  }
  const date = new Date(`${key}T00:00:00.000Z`);
  const label = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  return period === "week" ? `Week of ${label}` : label;
}

function groupBeneficiaries(rows: BeneficiaryReportRow[], period: Period): SummaryRow[] {
  const groups = new Map<string, number>();
  for (const row of rows) {
    const key = getPeriodKey(row.registrationDate, period);
    groups.set(key, (groups.get(key) ?? 0) + 1);
  }
  return [...groups]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, count]) => ({ key, label: formatPeriod(key, period), count }));
}

function groupAssistance(rows: AssistanceReportRow[], period: Period): AssistanceSummaryRow[] {
  const groups = new Map<string, AssistanceSummaryRow>();
  for (const row of rows) {
    const key = getPeriodKey(row.visitDate, period);
    const typeLabel = row.type === "OTHER" && row.otherType
      ? `Other: ${row.otherType}`
      : ASSISTANCE_TYPE_LABELS[row.type];
    const groupKey = `${key}|${typeLabel}`;
    const group = groups.get(groupKey);
    if (group) {
      group.count += 1;
    } else {
      groups.set(groupKey, {
        key,
        label: formatPeriod(key, period),
        count: 1,
        type: row.type,
        typeLabel,
      });
    }
  }
  return [...groups.values()].sort(
    (left, right) =>
      left.key.localeCompare(right.key) ||
      left.typeLabel.localeCompare(right.typeLabel),
  );
}

function csvCell(value: string | number) {
  let normalized = String(value);
  if (/^[\t\r ]*[=+\-@]/.test(normalized)) normalized = `'${normalized}`;
  return `"${normalized.replaceAll('"', '""')}"`;
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadExcel(filename: string, sheets: { name: string; rows: (string | number)[][] }[]) {
  const workbook = XLSX.utils.book_new();
  for (const sheet of sheets) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(sheet.rows), sheet.name);
  }
  XLSX.writeFile(workbook, filename);
}

function displayDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function isPeriod(value: string): value is Period {
  return value === "day" || value === "week" || value === "month" || value === "year";
}

function assistanceDetail(row: AssistanceReportRow) {
  const details = [
    row.purpose ? `Purpose: ${row.purpose}` : "",
    row.financialAmount === null ? "" : `Amount: ₱${row.financialAmount.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`,
    row.financialType ? `Financial type: ${row.financialType}` : "",
    row.medicineCount === null && row.medicineQuantity === null ? "" : `Medicine quantity: ${row.medicineQuantity ?? row.medicineCount}`,
    row.itemQuantity === null ? "" : `Items / goods quantity: ${row.itemQuantity}`,
    row.providerName ? `Provider: ${row.providerName}` : "",
    row.doctorName ? `Doctor: ${row.doctorName}` : "",
    row.providedAt ? `Date provided: ${row.providedAt}` : "",
    row.providedDescription ? `Provided: ${row.providedDescription}` : "",
    row.requestedDescription ? `Requested: ${row.requestedDescription}` : "",
    row.transactionDetails ? `Transaction: ${row.transactionDetails}` : "",
    row.referralDetails ? `Referral: ${row.referralDetails}` : "",
    row.notProvidedReason ? `Not provided: ${row.notProvidedReason}` : "",
    row.followUpReason ? `Follow-up reason: ${row.followUpReason}` : "",
    row.followUpNotes ? `Follow-up notes: ${row.followUpNotes}` : "",
    row.internalRemarks ? `Remarks: ${row.internalRemarks}` : "",
  ].filter(Boolean);
  return details.join(" · ") || "No additional details recorded";
}

export function ReportBuilder({
  dateRange,
  beneficiaries,
  assistance,
  assistanceTypes,
  staffOptions,
  officerName,
  generatedAt,
  categoryOptions,
  initialFilters,
  officerMode = false,
}: {
  dateRange: ReportDateRange;
  beneficiaries: BeneficiaryReportRow[];
  assistance: AssistanceReportRow[];
  assistanceTypes: (keyof typeof ASSISTANCE_TYPE_LABELS)[];
  staffOptions: { id: string; name: string }[];
  officerName?: string;
  generatedAt: string;
  categoryOptions?: string[];
  initialFilters?: { [key: string]: string | string[] | undefined };
  officerMode?: boolean;
}) {
  const [period, setPeriod] = useState<Period>(typeof initialFilters?.group === "string" && isPeriod(initialFilters.group) ? initialFilters.group : "month");
  const [reportMode, setReportMode] = useState<ReportMode>(officerMode
    ? initialFilters?.report === "programs" ? "programs" : "assistance"
    : initialFilters?.report === "assistance" ? "assistance" : "programs");
  const [assistanceType, setAssistanceType] = useState<string>(assistanceTypes.find((type) => type === initialFilters?.type) ?? "ALL");
  const [selectedAssistanceRow, setSelectedAssistanceRow] = useState<AssistanceReportRow | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(categoryOptions?.find((category) => category === initialFilters?.category) ?? "ALL");
  const [categorySort, setCategorySort] = useState<CategorySort>(initialFilters?.sort === "category-asc" || initialFilters?.sort === "category-desc" ? initialFilters.sort : "recent");
  const [staffFilter, setStaffFilter] = useState("ALL");
  const reportCategories = useMemo(() => {
    const names = categoryOptions ?? [...new Set([...beneficiaries.map((row) => row.categoryName), ...assistance.map((row) => row.categoryName)])];
    return [...new Set(names)].sort((left, right) => left.localeCompare(right));
  }, [assistance, beneficiaries, categoryOptions]);
  const reportStaff = useMemo(() => [...new Map([...staffOptions, ...assistance.map((row) => ({ id: row.staffId, name: row.staffName }))].map((staff) => [staff.id, staff])).values()].sort((left, right) => left.name.localeCompare(right.name)), [assistance, staffOptions]);
  const filteredBeneficiaries = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return sortReportRows(beneficiaries.filter((row) => {
      const matchesCategory = categoryFilter === "ALL" || row.categoryName === categoryFilter;
      const matchesSearch = !normalized || [row.fullName, row.beneficiaryNumber, row.categoryName, row.barangay].join(" ").toLowerCase().includes(normalized);
      return matchesCategory && matchesSearch;
    }), categorySort);
  }, [beneficiaries, categoryFilter, categorySort, search]);
  const filteredAssistance = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return sortReportRows(assistance.filter((row) => {
      const matchesType = assistanceType === "ALL" || row.type === assistanceType;
      const matchesCategory = categoryFilter === "ALL" || row.categoryName === categoryFilter;
      const matchesStaff = staffFilter === "ALL" || row.staffId === staffFilter || row.staffName === staffFilter;
      const searchable = [row.beneficiaryName, row.beneficiaryNumber, row.categoryName, row.staffName, row.referenceNumber, row.otherType, row.providerName, row.doctorName, row.providedDescription].join(" ").toLowerCase();
      return matchesType && matchesCategory && matchesStaff && (!normalized || searchable.includes(normalized));
    }), categorySort);
  }, [assistance, assistanceType, categoryFilter, categorySort, search, staffFilter]);
  const reportBeneficiaries = useMemo(() => {
    if (reportMode !== "staff") return filteredBeneficiaries;
    const handledBeneficiaryNumbers = new Set(filteredAssistance.map((row) => row.beneficiaryNumber));
    return filteredBeneficiaries.filter((row) => handledBeneficiaryNumbers.has(row.beneficiaryNumber));
  }, [filteredAssistance, filteredBeneficiaries, reportMode]);
  const membershipSummary = useMemo(
    () => groupBeneficiaries(reportBeneficiaries, period),
    [period, reportBeneficiaries],
  );
  const assistanceSummary = useMemo(
    () => groupAssistance(filteredAssistance, period),
    [filteredAssistance, period],
  );
  const selectedAssistanceTotal = filteredAssistance.reduce((total, row) => total + ((!officerMode || row.outcome === "PROVIDED") ? row.financialAmount ?? 0 : 0), 0);
  const providedCount = filteredAssistance.filter((row) => row.outcome === "PROVIDED").length;
  const uniqueBeneficiaryCount = new Set(filteredAssistance.filter((row) => !officerMode || row.outcome === "PROVIDED").map((row) => row.beneficiaryNumber)).size;
  const selectedTypeLabel = assistanceType === "ALL" ? "All assistance types" : ASSISTANCE_TYPE_LABELS[assistanceType as keyof typeof ASSISTANCE_TYPE_LABELS];
  const medicineQuantityTotal = filteredAssistance.reduce((total, row) => total + (row.medicineQuantity ?? row.medicineCount ?? 0), 0);
  const itemQuantityTotal = filteredAssistance.reduce((total, row) => total + (row.itemQuantity ?? 0), 0);
  const assistanceBreakdown = useMemo(() => {
    const groups = new Map<string, { transactions: number; quantity: number }>();
    for (const row of filteredAssistance) {
      const description = row.providedDescription || row.requestedDescription || row.otherType || "Description not recorded";
      const group = groups.get(description) ?? { transactions: 0, quantity: 0 };
      group.transactions += 1;
      group.quantity += row.type === "MEDICAL_ASSISTANCE"
        ? row.medicineQuantity ?? row.medicineCount ?? 0
        : row.itemQuantity ?? 0;
      groups.set(description, group);
    }
    return [...groups.entries()].sort((left, right) => right[1].transactions - left[1].transactions);
  }, [filteredAssistance]);
  const qualifier = officerName ? ` - ${officerName}` : "";
  const categoryActivity = useMemo(() => {
    const rows = reportMode === "programs" ? reportBeneficiaries : filteredAssistance;
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(row.categoryName, (counts.get(row.categoryName) ?? 0) + 1);
    return sortReportRows(
      [...counts].map(([categoryName, count]) => ({ categoryName, count })).sort((left, right) => right.count - left.count || left.categoryName.localeCompare(right.categoryName)),
      categorySort,
    );
  }, [categorySort, filteredAssistance, reportBeneficiaries, reportMode]);
  const filenameRange = `${dateRange.startDate}_to_${dateRange.endDate}`;
  const assistanceDetails = filteredAssistance.map((row) => [
    row.referenceNumber,
    row.visitDate,
    row.providedAt,
    ASSISTANCE_TYPE_LABELS[row.type],
    row.otherType,
    row.beneficiaryNumber,
    row.beneficiaryName,
    row.categoryName,
    row.staffName,
    ASSISTANCE_OUTCOME_LABELS[row.outcome],
    row.purpose,
    row.requestedDescription,
    row.providedDescription,
    row.financialAmount ?? "",
    row.financialType,
    row.medicineCount ?? "",
    row.medicineQuantity ?? "",
    row.itemQuantity ?? "",
    row.providerName,
    row.doctorName,
    row.transactionDetails,
    row.notProvidedReason,
    row.referralDetails,
    row.followUpReason,
    row.followUpNotes,
    row.internalRemarks,
  ]);
  const assistanceDetailHeaders = ["Reference", "Visit date", "Date provided", "Assistance type", "Other type", "Beneficiary ID", "Beneficiary", "Category", "Assigned staff", "Outcome", "Purpose", "Requested details", "Provided details", "Financial amount", "Financial type", "Medicine count", "Medicine quantity", "Items / goods quantity", "Provider", "Doctor", "Transaction details", "Not provided reason", "Referral details", "Follow-up reason", "Follow-up notes", "Internal remarks"];

  function exportBeneficiaries() {
    downloadCsv(`beneficiary-memberships-${filenameRange}.csv`, [
      [`Membership summary by ${periodLabels[period]}`],
      [periodLabels[period], "New beneficiaries"],
      ...membershipSummary.map((row) => [row.label, row.count]),
      [],
      ["Beneficiary membership details"],
      ["Beneficiary ID", "Full name", "Membership date", "Category", "Barangay", "Status"],
      ...reportBeneficiaries.map((row) => [
        row.beneficiaryNumber,
        row.fullName,
        row.registrationDate,
        row.categoryName,
        row.barangay,
        row.status,
      ]),
    ]);
  }

  function exportAssistance() {
    downloadCsv(`assistance-report-${filenameRange}.csv`, [
      [`Assistance summary by ${periodLabels[period]}`],
      ["Selected assistance type", selectedTypeLabel],
      ["Reporting period", `${dateRange.startDate} to ${dateRange.endDate}`],
      ["Unique beneficiaries assisted", uniqueBeneficiaryCount],
      ["Total assistance transactions", filteredAssistance.length],
      ["Financial assistance distributed", selectedAssistanceTotal],
      ["Medicine quantity distributed", medicineQuantityTotal],
      ["Items / goods quantity distributed", itemQuantityTotal],
      [],
      ["Description breakdown", "Transactions", "Medicine quantity"],
      ...assistanceBreakdown.map(([description, totals]) => [description, totals.transactions, totals.quantity]),
      [],
      [periodLabels[period], "Assistance type", "Applications / records"],
      ...assistanceSummary.map((row) => [row.label, row.typeLabel, row.count]),
      [],
      ["Assistance record details"],
      assistanceDetailHeaders,
      ...assistanceDetails,
    ]);
  }

  function exportAssistanceExcel() {
    downloadExcel(`assistance-report-${filenameRange}.xlsx`, [
      {
        name: "Summary",
        rows: [
          ["Assistance report summary"],
          ["Assistance type", selectedTypeLabel],
          ["Reporting period", `${dateRange.startDate} to ${dateRange.endDate}`],
          ["Unique beneficiaries assisted", uniqueBeneficiaryCount],
          ["Total assistance transactions", filteredAssistance.length],
          ["Financial assistance distributed", selectedAssistanceTotal],
          ["Medicine quantity distributed", medicineQuantityTotal],
          ["Items / goods quantity distributed", itemQuantityTotal],
          [],
          [periodLabels[period], "Assistance type", "Transactions"],
          ...assistanceSummary.map((row) => [row.label, row.typeLabel, row.count]),
        ],
      },
      {
        name: "Description Breakdown",
        rows: [["Description", "Transactions", "Medicine quantity"], ...assistanceBreakdown.map(([description, totals]) => [description, totals.transactions, totals.quantity])],
      },
      {
        name: "Assistance Records",
        rows: [assistanceDetailHeaders, ...assistanceDetails],
      },
    ]);
  }

  return (
    <div className="space-y-7">
      <header className="relative isolate overflow-hidden rounded-[2rem] border border-[#1b4d88] bg-[linear-gradient(135deg,#061a38_0%,#0b4599_58%,#0b68c5_100%)] px-6 py-7 text-white shadow-[0_28px_70px_-28px_rgba(7,28,58,0.65)] sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-[#ffd21f]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-36 left-1/3 h-72 w-72 rounded-full bg-cyan-300/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            {!officerMode && <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[#ffd21f]"><Sparkles className="h-3.5 w-3.5" /> MSWD intelligence center</p>}
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{officerMode ? "Reports & analytics" : "Admin reports"}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100">{officerMode ? "Review beneficiary registrations and assistance records in your assigned categories." : "Create clear, printable reports for beneficiary registrations and assistance delivery."}</p>
          </div>
        </div>
        {officerMode ? (
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/20 pt-4 text-xs font-medium text-blue-100">
            <span className="inline-flex items-center gap-2"><CalendarRange className="size-4" aria-hidden="true" />{displayDate(dateRange.startDate)} to {displayDate(dateRange.endDate)}</span>
            <span className="inline-flex items-center gap-2"><FolderTree className="size-4" aria-hidden="true" />{categoryFilter === "ALL" ? "All assigned categories" : categoryFilter}</span>
          </div>
        ) : <div className="relative mt-7 grid gap-3 border-t border-white/20 pt-5 text-xs text-blue-100 sm:grid-cols-3"><span className="inline-flex items-center gap-2"><CalendarRange className="h-4 w-4 text-[#FFD21F]" /> {dateRange.startDate} – {dateRange.endDate}</span><span className="inline-flex items-center gap-2"><ClipboardList className="h-4 w-4 text-[#FFD21F]" /> {reportMode === "programs" ? "Beneficiary report" : selectedTypeLabel}</span><span className="inline-flex items-center gap-2 sm:justify-end"><ArrowUpRight className="h-4 w-4 text-[#FFD21F]" /> Live database report</span></div>}
      </header>

      <div className="print:hidden">
        <div className="mb-3 flex items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">Report library</p><h2 className="mt-1 text-xl font-bold text-[#0B1A3E]">Choose what you want to review</h2></div><span className="hidden text-xs font-medium text-slate-500 sm:block">Select one report to focus the page</span></div>
      <nav className="grid gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_16px_40px_-30px_rgba(9,44,92,0.7)] sm:grid-cols-2" aria-label="Report sections">
        {([
          ["programs", officerMode ? "Beneficiary registrations" : "Beneficiary Report", "Beneficiary registrations by category or program"],
          ["assistance", officerMode ? "Assistance records" : "Assistance Report", "Assistance transactions and outcomes"],
        ] as const)
          .map(([value, label, description]) => (
          <button key={value} type="button" onClick={() => setReportMode(value)} className={`rounded-xl px-4 py-3 text-left transition focus:outline-none focus:ring-4 focus:ring-blue-100 ${reportMode === value ? "bg-[#0b4599] text-white shadow-md" : "text-[#0b1a3e] hover:bg-blue-50"}`} aria-pressed={reportMode === value}>
            <span className="block text-sm font-bold">{label}</span>
            {!officerMode && <span className={`mt-1 block text-xs ${reportMode === value ? "text-blue-100" : "text-slate-500"}`}>{description}</span>}
          </button>
        ))}
      </nav>
      </div>

      {officerMode ? (
        <form method="get" className="overflow-hidden rounded-2xl border border-[#D7E6F4] bg-white shadow-sm print:hidden">
          <input type="hidden" name="report" value={reportMode} />
          <input type="hidden" name="category" value={categoryFilter} />
          <input type="hidden" name="sort" value={categorySort} />
          <input type="hidden" name="type" value={assistanceType} />
          <input type="hidden" name="group" value={period} />
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7E6F4] bg-[#F1F7FE] px-4 py-3 sm:px-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#102A4C]"><SlidersHorizontal className="size-4 text-[#0B4599]" aria-hidden="true" />Report filters</h2>
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#365575]">{(reportMode === "programs" ? reportBeneficiaries.length : filteredAssistance.length).toLocaleString()} matching records</span>
          </div>
          <div className="grid items-end gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(12rem,1.3fr)_minmax(9rem,1fr)_minmax(9rem,1fr)_auto]">
            <label className={officerControlLabel}>Category
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.currentTarget.value)} className={officerControl}>
                <option value="ALL">All assigned categories</option>
                {reportCategories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <label className={officerControlLabel}>Start date
              <input className={officerControl} type="date" name="startDate" defaultValue={dateRange.startDate} />
            </label>
            <label className={officerControlLabel}>End date
              <input className={officerControl} type="date" name="endDate" defaultValue={dateRange.endDate} />
            </label>
            <button type="submit" className="h-10 rounded-xl bg-[#0B4599] px-4 text-sm font-bold text-white hover:bg-[#073783] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599]">Apply dates</button>
          </div>
          <details className="group border-t border-[#D7E6F4]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-[#174C71] hover:bg-[#F1F7FE] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0B4599] sm:px-5 [&::-webkit-details-marker]:hidden">
              <span>More filters and sorting</span><ChevronDown className="size-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="grid gap-3 bg-[#F8FBFE] px-4 pb-4 sm:grid-cols-2 sm:px-5 xl:grid-cols-4">
              <label className={officerControlLabel}>Search
                <input type="search" value={search} onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Beneficiary name or ID" className={officerControl} />
              </label>
              <label className={officerControlLabel}>Sort records
                <select value={categorySort} onChange={(event) => setCategorySort(event.currentTarget.value as CategorySort)} className={officerControl}>
                  <option value="recent">Most recent</option><option value="category-asc">Category A–Z</option><option value="category-desc">Category Z–A</option>
                </select>
              </label>
              <label className={officerControlLabel}>Group totals by
                <select value={period} onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (isPeriod(value)) setPeriod(value);
                }} className={officerControl}>
                  {periodOptions.map((value) => <option key={value} value={value}>{periodLabels[value]}</option>)}
                </select>
              </label>
              {reportMode === "assistance" && (
                <label className={officerControlLabel}>Assistance type
                  <select value={assistanceType} onChange={(event) => setAssistanceType(event.currentTarget.value)} className={officerControl}>
                    <option value="ALL">All assistance types</option>
                    {assistanceTypes.map((value) => <option key={value} value={value}>{ASSISTANCE_TYPE_LABELS[value]}</option>)}
                  </select>
                </label>
              )}
            </div>
          </details>
        </form>
      ) : (
        <>
        <form method="get" className="print:hidden flex flex-wrap items-end gap-4 rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-[0_20px_50px_-35px_rgba(9,44,92,0.7)]">
          <input type="hidden" name="report" value={reportMode} />
          <input type="hidden" name="category" value={categoryFilter} />
          <input type="hidden" name="sort" value={categorySort} />
          <input type="hidden" name="type" value={assistanceType} />
          <input type="hidden" name="group" value={period} />
          <div className="w-full border-b border-slate-100 pb-3"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0b4599]">Report controls</p><p className="mt-1 text-sm text-slate-500">Choose a reporting window and the time grouping used in the summaries.</p></div>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">From</span>
            <input className="h-11 rounded-xl border border-slate-300 bg-slate-50 px-3 outline-none transition focus:border-[#0b68c5] focus:bg-white focus:ring-4 focus:ring-blue-100" type="date" name="startDate" defaultValue={dateRange.startDate} />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">To</span>
            <input className="h-11 rounded-xl border border-slate-300 bg-slate-50 px-3 outline-none transition focus:border-[#0b68c5] focus:bg-white focus:ring-4 focus:ring-blue-100" type="date" name="endDate" defaultValue={dateRange.endDate} />
          </label>
          <button type="submit" className="h-11 rounded-xl bg-[#0b4599] px-5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#083875]">
            Apply dates
          </button>
          <label className="ml-auto grid gap-1 text-sm font-medium text-slate-700">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Group by</span>
            <select
              className="h-11 rounded-xl border border-slate-300 bg-slate-50 px-3 outline-none focus:border-[#0b68c5] focus:ring-4 focus:ring-blue-100"
              value={period}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (isPeriod(value)) setPeriod(value);
              }}
            >
              {periodOptions.map((value) => (
                <option key={value} value={value}>{periodLabels[value]}</option>
              ))}
            </select>
          </label>
        </form>

        <section className="print:hidden rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-[0_20px_50px_-35px_rgba(9,44,92,0.7)]" aria-label="Report filters">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0b4599]">Explore the data</p><h2 className="mt-1 text-lg font-bold text-[#0b1a3e]">{reportMode === "programs" ? "Filter programs and services" : reportMode === "staff" ? "Filter staff activity" : "Filter assistance records"}</h2></div><span className="rounded-full bg-[#eef6ff] px-3 py-1.5 text-xs font-bold text-[#0b4599]">{reportMode === "programs" ? filteredBeneficiaries.length : filteredAssistance.length} matching records</span></div>
            <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(240px,1.5fr)_minmax(170px,0.7fr)_minmax(170px,0.7fr)_minmax(170px,0.7fr)]">
            <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Search reports<input value={search} onChange={(event) => setSearch(event.currentTarget.value)} placeholder={reportMode === "programs" ? "Beneficiary, ID, category, barangay..." : "Beneficiary, staff, reference, provider..."} className="h-11 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-medium normal-case tracking-normal outline-none focus:border-[#0B68C5] focus:bg-white focus:ring-4 focus:ring-blue-100" /></label>
            <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Category<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.currentTarget.value)} className="h-11 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium normal-case tracking-normal outline-none focus:border-[#0B68C5] focus:bg-white focus:ring-4 focus:ring-blue-100"><option value="ALL">All categories</option>{reportCategories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
              {!officerMode && <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Staff<select value={staffFilter} onChange={(event) => setStaffFilter(event.currentTarget.value)} className="h-11 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium normal-case tracking-normal outline-none focus:border-[#0B68C5] focus:bg-white focus:ring-4 focus:ring-blue-100"><option value="ALL">All staff</option>{reportStaff.map((staff) => <option key={staff.id} value={staff.id}>{staff.name}</option>)}</select></label>}
              <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Sort by category<select value={categorySort} onChange={(event) => setCategorySort(event.currentTarget.value as CategorySort)} className="h-11 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium normal-case tracking-normal outline-none focus:border-[#0B68C5] focus:bg-white focus:ring-4 focus:ring-blue-100"><option value="recent">Most recent</option><option value="category-asc">Category A–Z</option><option value="category-desc">Category Z–A</option></select></label>
              {reportMode === "assistance" && <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Assistance type<select value={assistanceType} onChange={(event) => setAssistanceType(event.currentTarget.value)} className="h-11 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium normal-case tracking-normal outline-none focus:border-[#0B68C5] focus:bg-white focus:ring-4 focus:ring-blue-100"><option value="ALL">All assistance types</option>{assistanceTypes.map((value) => <option key={value} value={value}>{ASSISTANCE_TYPE_LABELS[value]}</option>)}</select></label>}
            {officerMode && reportMode === "assistance" && <div className="ml-auto flex flex-wrap gap-2 text-sm"><span className="rounded-lg bg-blue-50 px-3 py-2 font-semibold text-blue-800">{filteredAssistance.length} transactions</span><span className="rounded-lg bg-emerald-50 px-3 py-2 font-semibold text-emerald-800">₱{selectedAssistanceTotal.toLocaleString("en-PH", { minimumFractionDigits: 2 })} total amount</span></div>}
          </div>
        </section>
        </>
      )}

      <div className={officerMode ? "flex items-end justify-between gap-3" : "hidden"}><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">At a glance</p><h2 className="mt-1 text-xl font-bold text-[#0B1A3E]">{reportMode === "programs" ? "Beneficiary report snapshot" : "Assistance report snapshot"}</h2></div><span className="rounded-full bg-[#EAF3FF] px-3 py-1.5 text-xs font-bold text-[#0B4599]">{reportMode === "programs" ? reportBeneficiaries.length : filteredAssistance.length} records</span></div>
      <section className={officerMode ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-4" : "hidden"} aria-label="Report summary">
        {reportMode === "programs" ? (
          <>
            <ReportKpi icon={<ClipboardList />} label="New registrations" value={reportBeneficiaries.length.toLocaleString()} note="Within the reporting period" tone="blue" officerMode />
            <ReportKpi icon={<UsersRound />} label="Active registrations" value={reportBeneficiaries.filter((row) => row.status === "ACTIVE").length.toLocaleString()} note="Currently active" tone="violet" officerMode />
            <ReportKpi icon={<FolderTree />} label="Categories represented" value={categoryActivity.length.toLocaleString()} note="With new registrations" tone="gold" officerMode />
            <ReportKpi icon={<MapPin />} label="Barangays represented" value={new Set(reportBeneficiaries.map((row) => row.barangay).filter(Boolean)).size.toLocaleString()} note="With new registrations" tone="green" officerMode />
          </>
        ) : (
          <>
            <ReportKpi icon={<ClipboardList />} label="Assistance records" value={filteredAssistance.length.toLocaleString()} note={selectedTypeLabel} tone="blue" officerMode={officerMode} />
            <ReportKpi icon={<UsersRound />} label="Beneficiaries served" value={uniqueBeneficiaryCount.toLocaleString()} note={officerMode ? "Received assistance" : "Unique clients in view"} tone="violet" officerMode={officerMode} />
            <ReportKpi icon={<WalletCards />} label={officerMode ? "Amount released" : "Financial assistance"} value={formatPeso(selectedAssistanceTotal)} note={officerMode ? "Provided assistance only" : "Recorded monetary amount"} tone="gold" officerMode={officerMode} />
            <ReportKpi icon={<ArrowUpRight />} label="Assistance provided" value={providedCount.toLocaleString()} note="Records marked as provided" tone="green" officerMode={officerMode} />
          </>
        )}
      </section>

      {officerMode && <CategoryActivity rows={categoryActivity} registrations={reportMode === "programs"} />}

      {officerMode && reportMode === "assistance" && <ReportDisclosure enabled title="Medicine, goods, and services breakdown"><section className="bg-white px-4 pb-4 sm:px-5" aria-label="Assistance type summary">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-base font-bold text-[#0B1A3E]">{selectedTypeLabel} summary</h2><p className="mt-1 text-xs text-slate-500">Reporting period: {dateRange.startDate} to {dateRange.endDate}</p></div>
            <div className="text-sm font-semibold text-[#173B70]">{(assistanceType === "MEDICAL_ASSISTANCE" || assistanceType === "ALL") && <p>Medicine quantity recorded: {medicineQuantityTotal.toLocaleString()}</p>}{(assistanceType !== "MEDICAL_ASSISTANCE") && <p>Items / goods quantity recorded: {itemQuantityTotal.toLocaleString()}</p>}</div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[440px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500"><tr><th className="py-2 pr-4">Medicine / item / service description</th><th className="py-2 pr-4 text-right">Transactions</th><th className="py-2 text-right">Quantity</th></tr></thead>
            <tbody>{assistanceBreakdown.length ? assistanceBreakdown.map(([description, totals]) => <tr key={description} className="border-b border-slate-100 last:border-0"><td className="py-2 pr-4">{description}</td><td className="py-2 pr-4 text-right">{totals.transactions}</td><td className="py-2 text-right">{totals.quantity || "—"}</td></tr>) : <tr><td className="py-4 text-center text-slate-500" colSpan={3}>No assistance records for this selection.</td></tr>}</tbody>
          </table>
        </div>
      </section></ReportDisclosure>}

      <div className={officerMode ? "space-y-6 print:hidden" : "report-print-document space-y-10 print:space-y-4"}>
        {!officerMode && <div className="hidden print:block">
          <MunicipalDocumentHeader />
          <div className="mt-5 border-b border-slate-300 pb-3 text-center print:mt-2 print:pb-2">
            <h1 className="text-xl font-bold uppercase tracking-wide">{reportMode === "programs" ? "Beneficiary Report" : "Assistance Report"}{qualifier}</h1>
            <p className="mt-1 text-sm">Reporting period: {dateRange.startDate} to {dateRange.endDate}</p>
            {reportMode === "assistance" ? <p className="text-sm">Assistance type: {selectedTypeLabel} · {uniqueBeneficiaryCount} unique beneficiaries · {filteredAssistance.length} transactions · ₱{selectedAssistanceTotal.toLocaleString("en-PH", { minimumFractionDigits: 2 })} recorded financial assistance</p> : <p className="text-sm">{reportBeneficiaries.length} beneficiary registrations · {categoryActivity.length} categories represented</p>}
            <p className="text-sm">Generated: {generatedAt}</p>
          </div>
        </div>}

        {reportMode === "programs" && <section aria-labelledby="membership-report-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="membership-report-heading" className="text-xl font-bold text-slate-900">Beneficiary membership report</h2>
              <p className="text-sm text-slate-600">{reportBeneficiaries.length.toLocaleString()} beneficiaries in the selected category and date range</p>
            </div>
            <div className="flex flex-wrap gap-2 print:hidden">
              <button type="button" onClick={exportBeneficiaries} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Export beneficiary CSV
              </button>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-[#0B4599] px-3 py-2 text-sm font-bold text-white hover:bg-[#073783] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599]">
                <Printer className="size-4" aria-hidden="true" />Print beneficiaries report
              </button>
            </div>
          </div>
          <ReportDisclosure enabled={officerMode} title={`Registration totals by ${periodLabels[period].toLowerCase()}`}>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className={`${styles.assistanceTable} w-full table-fixed text-left text-sm`}>
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr><th className="whitespace-nowrap px-4 py-3">{periodLabels[period]}</th><th className="whitespace-nowrap px-4 py-3 text-right">New beneficiaries</th></tr>
              </thead>
              <tbody>
                {membershipSummary.length ? membershipSummary.map((row) => (
                  <tr key={row.key} className="border-t border-slate-100">
                    <td className="whitespace-nowrap px-4 py-3">{row.label}</td><td className="whitespace-nowrap px-4 py-3 text-right font-semibold">{row.count}</td>
                  </tr>
                )) : <EmptyRow columns={2} />}
              </tbody>
            </table>
          </div>
          </ReportDisclosure>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className={`${styles.assistanceTable} w-full table-fixed text-left text-sm`}>
              <colgroup>
                <col className="w-[17%]" /><col className="w-[24%]" /><col className="w-[16%]" />
                <col className="w-[18%]" /><col className="w-[15%]" /><col className="w-[10%]" />
              </colgroup>
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">Member ID</th><th className="min-w-56 px-4 py-3">Name</th>
                  <th className="whitespace-nowrap px-4 py-3">Membership date</th><th className="min-w-48 px-4 py-3">Category</th>
                  <th className="min-w-40 px-4 py-3">Barangay</th><th className="whitespace-nowrap px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {reportBeneficiaries.length ? reportBeneficiaries.map((row) => (
                  <tr key={row.beneficiaryNumber} className="border-t border-slate-100 align-top odd:bg-slate-50/40">
                    <td className="whitespace-nowrap px-4 py-3">{row.beneficiaryNumber}</td><td className="min-w-56 px-4 py-3 font-medium break-words">{row.fullName}</td>
                    <td className="whitespace-nowrap px-4 py-3">{displayDate(row.registrationDate)}</td><td className="min-w-48 px-4 py-3 break-words">{row.categoryName}</td>
                    <td className="min-w-40 px-4 py-3 break-words">{row.barangay || "—"}</td><td className="whitespace-nowrap px-4 py-3">{row.status}</td>
                  </tr>
                )) : <EmptyRow columns={6} />}
              </tbody>
            </table>
          </div>
        </section>}

        {reportMode === "assistance" && <section aria-labelledby="assistance-report-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="assistance-report-heading" className="text-xl font-bold text-slate-900">Assistance activity report</h2>
              <p className="text-sm text-slate-600">{filteredAssistance.length.toLocaleString()} assistance records in selected date range</p>
            </div>
            <div className="print:hidden flex flex-wrap gap-2">
              <button type="button" onClick={exportAssistance} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Export assistance CSV
              </button>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-[#0B4599] px-3 py-2 text-sm font-bold text-white hover:bg-[#073783] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599]">
                <Printer className="size-4" aria-hidden="true" />
                Print assistance report
              </button>
              <button type="button" onClick={exportAssistanceExcel} className="rounded-lg border border-emerald-700 bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
                Export assistance Excel
              </button>
            </div>
          </div>
          <ReportDisclosure enabled={officerMode} title={`Assistance totals by ${periodLabels[period].toLowerCase()}`}>
          <div className="print:hidden overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full table-fixed text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">{periodLabels[period]}</th><th className="min-w-56 px-4 py-3">Assistance type</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Applications / records</th>
                </tr>
              </thead>
              <tbody>
                {assistanceSummary.length ? assistanceSummary.map((row) => (
                  <tr key={`${row.key}-${row.typeLabel}`} className="border-t border-slate-100">
                    <td className="whitespace-nowrap px-4 py-3">{row.label}</td><td className="min-w-56 px-4 py-3 break-words">{row.typeLabel}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">{row.count}</td>
                  </tr>
                )) : <EmptyRow columns={3} />}
              </tbody>
            </table>
          </div>
          </ReportDisclosure>
          {officerMode ? <OfficerAssistanceTable rows={filteredAssistance} /> :
          <div className="print:hidden overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className={`${styles.assistanceTable} w-full table-fixed text-left text-sm`}>
              <colgroup>
                <col className="w-[14%]" /><col className="w-[13%]" /><col className="w-[29%]" />
                <col className="w-[22%]" /><col className="w-[12%]" /><col className="w-[10%]" />
              </colgroup>
              <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">Reference</th><th className="whitespace-nowrap px-4 py-3">Date</th>
                  <th className="px-3 py-3 sm:px-4">Beneficiary / category</th><th className="px-3 py-3 sm:px-4">Assistance type</th>
                  <th className="px-3 py-3 sm:px-4">Outcome</th><th className="print:hidden px-3 py-3 text-right sm:px-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssistance.length ? filteredAssistance.map((row) => (
                  <tr key={row.referenceNumber} className="border-t border-slate-100 align-top odd:bg-slate-50/40">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">{row.referenceNumber}</td><td className="whitespace-nowrap px-4 py-3">{displayDate(row.providedAt || row.visitDate)}</td>
                    <td className="min-w-64 px-4 py-3 break-words"><span className="font-semibold">{row.beneficiaryName}</span><span className="block text-xs text-slate-500">{row.beneficiaryNumber} · {row.categoryName}</span></td>
                    <td className="min-w-52 px-4 py-3 break-words">{row.type === "OTHER" && row.otherType ? row.otherType : ASSISTANCE_TYPE_LABELS[row.type]}</td>
                    <td className="min-w-36 px-4 py-3 break-words">{ASSISTANCE_OUTCOME_LABELS[row.outcome]}</td>
                    <td className="print:hidden whitespace-nowrap px-4 py-3 text-right"><button type="button" onClick={() => setSelectedAssistanceRow(row)} className="inline-flex items-center rounded-lg border border-[#BBDDD5] bg-[#E8F8F2] px-3 py-2 text-xs font-bold text-[#125B4D] transition hover:bg-[#D5F0E7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599]">View details</button></td>
                  </tr>
                )) : <EmptyRow columns={6} />}
              </tbody>
            </table>
          </div>}
          {!officerMode && <div className="hidden print:block">
            <table className="w-full table-fixed text-left text-[7pt] leading-tight">
              <colgroup><col className="w-[12%]" /><col className="w-[18%]" /><col className="w-[34%]" /><col className="w-[20%]" /><col className="w-[16%]" /></colgroup>
              <thead>
                <tr>
                  <th>Visit / reference</th>
                  <th>Beneficiary / category</th>
                  <th>Assistance and request details</th>
                  <th>Outcome and follow-up</th>
                  <th>Financial and processing details</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssistance.length ? filteredAssistance.map((row) => (
                  <tr key={`print-${row.referenceNumber}`}>
                    <td><strong>{displayDate(row.visitDate)}</strong><br />{row.referenceNumber}<br />Provided: {row.providedAt ? displayDate(row.providedAt) : "Not recorded"}</td>
                    <td><strong>{row.beneficiaryName}</strong><br />{row.beneficiaryNumber}<br />{row.categoryName}<br />Staff: {row.staffName || "Not assigned"}</td>
                    <td><strong>{row.type === "OTHER" && row.otherType ? row.otherType : ASSISTANCE_TYPE_LABELS[row.type]}</strong><br />Purpose: {row.purpose || "Not recorded"}<br />Requested: {row.requestedDescription || "Not recorded"}<br />Provided: {row.providedDescription || "Not recorded"}<br />Provider: {row.providerName || "Not recorded"}<br />Doctor: {row.doctorName || "Not recorded"}</td>
                    <td><strong>{ASSISTANCE_OUTCOME_LABELS[row.outcome]}</strong><br />Reason: {row.notProvidedReason || "—"}<br />Referral: {row.referralDetails || "—"}<br />Follow-up: {[row.followUpReason, row.followUpNotes].filter(Boolean).join(" — ") || "—"}</td>
                    <td>Amount: {row.financialAmount === null ? "Not recorded" : `₱${row.financialAmount.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`}<br />Type: {row.financialType || "—"}<br />Transaction: {row.transactionDetails || "—"}<br />Remarks: {row.internalRemarks || "—"}</td>
                  </tr>
                )) : <EmptyRow columns={5} />}
              </tbody>
            </table>
          </div>}
        </section>}
      </div>
      {selectedAssistanceRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#071329]/65 p-4" role="dialog" aria-modal="true" aria-labelledby="assistance-detail-title">
          <section className="max-h-[min(90dvh,52rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/80 bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">Assistance record</p>
                <h2 id="assistance-detail-title" className="mt-1 text-xl font-bold text-[#0B1A3E]">{selectedAssistanceRow.beneficiaryName}</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedAssistanceRow.referenceNumber} · {selectedAssistanceRow.categoryName}</p>
              </div>
              <button type="button" onClick={() => setSelectedAssistanceRow(null)} aria-label="Close assistance details" className="rounded-lg px-3 py-2 text-2xl leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-700">×</button>
            </div>
            <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailItem label="Assistance type" value={selectedAssistanceRow.type === "OTHER" && selectedAssistanceRow.otherType ? selectedAssistanceRow.otherType : ASSISTANCE_TYPE_LABELS[selectedAssistanceRow.type]} />
              <DetailItem label="Outcome" value={ASSISTANCE_OUTCOME_LABELS[selectedAssistanceRow.outcome]} />
              <DetailItem label="Visit date" value={displayDate(selectedAssistanceRow.visitDate)} />
              <DetailItem label="Date provided" value={selectedAssistanceRow.providedAt ? displayDate(selectedAssistanceRow.providedAt) : "Not recorded"} />
              <DetailItem label="Beneficiary ID" value={selectedAssistanceRow.beneficiaryNumber} />
              <DetailItem label="Assigned staff" value={selectedAssistanceRow.staffName || "Not assigned"} />
              <DetailItem label="Financial amount" value={selectedAssistanceRow.financialAmount === null ? "Not recorded" : `₱${selectedAssistanceRow.financialAmount.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`} />
              <DetailItem label="Financial type" value={selectedAssistanceRow.financialType || "Not recorded"} />
              <DetailItem label="Provider" value={selectedAssistanceRow.providerName || "Not recorded"} />
              <DetailItem label="Doctor" value={selectedAssistanceRow.doctorName || "Not recorded"} />
              <DetailItem label="Purpose" value={selectedAssistanceRow.purpose || "Not recorded"} wide />
              <DetailItem label="Requested details" value={selectedAssistanceRow.requestedDescription || "Not recorded"} wide />
              <DetailItem label="Provided details" value={selectedAssistanceRow.providedDescription || "Not recorded"} wide />
              <DetailItem label="Transaction details" value={selectedAssistanceRow.transactionDetails || "Not recorded"} wide />
              <DetailItem label="Referral details" value={selectedAssistanceRow.referralDetails || "Not recorded"} wide />
              <DetailItem label="Follow-up" value={[selectedAssistanceRow.followUpReason, selectedAssistanceRow.followUpNotes].filter(Boolean).join(" — ") || "Not recorded"} wide />
              <DetailItem label="Internal remarks" value={selectedAssistanceRow.internalRemarks || "Not recorded"} wide />
              {selectedAssistanceRow.outcome !== "PROVIDED" && <DetailItem label="Not provided reason" value={selectedAssistanceRow.notProvidedReason || "Not recorded"} wide />}
            </dl>
            <div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
              <button type="button" onClick={() => window.print()} className="mr-2 inline-flex items-center gap-2 rounded-lg border border-[#D8E5F1] px-4 py-2.5 text-sm font-semibold text-[#123762] hover:bg-[#F0F6FC]"><Printer className="size-4" aria-hidden="true" />Print proof</button>
              <button type="button" onClick={() => setSelectedAssistanceRow(null)} className="rounded-lg bg-[#0B4599] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#073783]">Close details</button>
            </div>
          </section>
        </div>
      )}
      {selectedAssistanceRow && <ReportAssistanceProof row={selectedAssistanceRow} />}
      {officerMode && (
        <article className="officer-report-print hidden">
          <MunicipalDocumentHeader />
          <header className="mt-4 border-b border-slate-300 pb-3 text-center">
            <h1 className="text-lg font-bold uppercase tracking-wide">{reportMode === "programs" ? "Beneficiary Registrations Report" : "Assistance Records Report"}</h1>
            <p className="mt-1 text-sm">{displayDate(dateRange.startDate)} to {displayDate(dateRange.endDate)}</p>
            <p className="text-xs">{categoryFilter === "ALL" ? "All assigned categories" : categoryFilter}{reportMode === "assistance" && ` · ${selectedTypeLabel}`}</p>
          </header>
          <div className="my-3 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs">
            <span><strong>Records</strong> {(reportMode === "programs" ? reportBeneficiaries.length : filteredAssistance.length).toLocaleString()}</span>
            {reportMode === "assistance" && <span><strong>Amount released</strong> {formatPeso(selectedAssistanceTotal)}</span>}
            {officerName && <span><strong>Prepared by</strong> {officerName}</span>}
            <span><strong>Generated</strong> {generatedAt}</span>
            {search.trim() && <span><strong>Search</strong> {search.trim()}</span>}
          </div>
          {reportMode === "programs" ? (
            <table className="w-full table-fixed border-collapse text-left">
              <thead>
                <tr>
                  <th scope="col" className="w-[32%]">Beneficiary / ID</th>
                  <th scope="col" className="w-[22%]">Category</th>
                  <th scope="col" className="w-[17%]">Registration date</th>
                  <th scope="col" className="w-[17%]">Barangay</th>
                  <th scope="col" className="w-[12%]">Status</th>
                </tr>
              </thead>
              <tbody>
                {reportBeneficiaries.map((row) => (
                  <tr key={row.beneficiaryNumber}>
                    <td><strong>{row.fullName}</strong><br />{row.beneficiaryNumber}</td>
                    <td>{row.categoryName}</td>
                    <td>{displayDate(row.registrationDate)}</td>
                    <td>{row.barangay || "—"}</td>
                    <td>{row.status}</td>
                  </tr>
                ))}
                {!reportBeneficiaries.length && <EmptyRow columns={5} />}
              </tbody>
            </table>
          ) : <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr><th className="w-[21%]">Visit / Reference</th><th className="w-[27%]">Beneficiary / Category</th><th className="w-[28%]">Assistance / Details</th><th className="w-[13%]">Outcome</th><th className="w-[11%]">Released amount</th></tr>
            </thead>
            <tbody>
              {filteredAssistance.map((row) => (
                <tr key={row.referenceNumber}>
                  <td>{displayDate(row.visitDate)}<br />{row.referenceNumber}</td>
                  <td><strong>{row.beneficiaryName}</strong><br />{row.beneficiaryNumber}<br />{row.categoryName}</td>
                  <td><strong>{row.type === "OTHER" && row.otherType ? row.otherType : ASSISTANCE_TYPE_LABELS[row.type]}</strong><br />{row.providedDescription || row.requestedDescription || row.purpose}</td>
                  <td>{ASSISTANCE_OUTCOME_LABELS[row.outcome]}{row.providedAt && <><br />{displayDate(row.providedAt)}</>}</td>
                  <td>{row.outcome === "PROVIDED" && row.financialAmount !== null ? formatPeso(row.financialAmount) : "—"}</td>
                </tr>
              ))}
              {!filteredAssistance.length && <EmptyRow columns={5} />}
            </tbody>
          </table>}
        </article>
      )}
    </div>
  );
}

function DetailItem({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words rounded-lg bg-slate-50 px-3 py-2 text-sm leading-5 text-slate-700">{value}</dd>
    </div>
  );
}

function ReportAssistanceProof({ row }: { row: AssistanceReportRow }) {
  const provided = row.outcome === "PROVIDED";
  const assistanceLabel = row.type === "OTHER" && row.otherType ? row.otherType : ASSISTANCE_TYPE_LABELS[row.type];
  const beneficiaryName = row.beneficiaryName || "Not recorded";

  return (
    <article className="assistance-print-document" aria-label="Printable beneficiary assistance proof">
      <header className="border-b-2 border-slate-800 pb-4 text-center">
        <MunicipalDocumentHeader />
        <h2 className="mt-5 text-xl font-bold uppercase tracking-wide print:mt-3">
          {provided ? "Acknowledgment of Assistance Provided" : "Beneficiary Assistance Visit Record"}
        </h2>
        <p className="mt-2 text-xs uppercase tracking-widest">Reference No. {row.referenceNumber}</p>
      </header>
      <section className="mt-6 grid grid-cols-2 gap-x-8 gap-y-4 text-sm">
        <ReportPrintDetail label="Beneficiary full name" value={beneficiaryName} />
        <ReportPrintDetail label="Beneficiary ID" value={row.beneficiaryNumber} />
        <ReportPrintDetail label="Beneficiary category" value={row.categoryName} />
        <ReportPrintDetail label="Assistance type" value={assistanceLabel} />
        <ReportPrintDetail label="Date of visit" value={displayDate(row.visitDate)} />
        <ReportPrintDetail label="Outcome" value={ASSISTANCE_OUTCOME_LABELS[row.outcome]} />
        <ReportPrintDetail label="Purpose or reason" value={row.purpose || "Not recorded"} />
        {provided && <ReportPrintDetail label="Assistance or service delivered" value={row.providedDescription || "Not recorded"} />}
        {provided && row.itemQuantity !== null && <ReportPrintDetail label="Items or goods quantity" value={String(row.itemQuantity)} />}
        {provided && row.medicineQuantity !== null && <ReportPrintDetail label="Medicine quantity" value={String(row.medicineQuantity)} />}
        {provided && <ReportPrintDetail label="Date assistance was provided" value={row.providedAt ? displayDate(row.providedAt) : "Not recorded"} />}
        {provided && row.financialType && <ReportPrintDetail label="Release method" value={row.financialType} />}
        {provided && row.financialAmount !== null && <ReportPrintDetail label="Amount released" value={formatPeso(row.financialAmount)} />}
        {provided && row.transactionDetails && <ReportPrintDetail label="Transaction reference" value={row.transactionDetails} />}
        {row.notProvidedReason && <ReportPrintDetail label="Reason assistance was not provided" value={row.notProvidedReason} />}
        {row.referralDetails && <ReportPrintDetail label="Referral details" value={row.referralDetails} />}
        {row.followUpReason && <ReportPrintDetail label="Follow-up reason" value={row.followUpReason} />}
        {row.followUpNotes && <ReportPrintDetail label="Follow-up details" value={row.followUpNotes} />}
        <ReportPrintDetail label="Recording officer" value={row.staffName || "Not assigned"} />
        {row.internalRemarks && <ReportPrintDetail label="Remarks" value={row.internalRemarks} />}
      </section>
      <p className="mt-8 border-t border-slate-300 pt-4 text-xs leading-relaxed text-slate-700">
        {provided
          ? "This document records assistance or a service delivered by the Municipal Social Welfare and Development Office."
          : "This document records the beneficiary's office visit and its outcome. It does not certify that assistance was delivered."}
      </p>
      <footer className="mt-20 grid grid-cols-2 gap-12 text-center text-xs">
        <div className="border-t border-slate-700 pt-2"><p className="font-semibold">{row.staffName || "Not assigned"}</p><p className="mt-1">Recording Officer</p></div>
        <div className="border-t border-slate-700 pt-2"><p className="font-semibold">{beneficiaryName}</p><p className="mt-1">Beneficiary / Authorized Representative</p></div>
      </footer>
    </article>
  );
}

function ReportPrintDetail({ label, value }: { label: string; value: string }) {
  return <div className="break-inside-avoid"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">{value}</p></div>;
}

function ReportDisclosure({ enabled, title, children }: { enabled: boolean; title: string; children: ReactNode }) {
  if (!enabled) return children;
  return (
    <details className="group overflow-hidden rounded-xl border border-[#D7E6F4] bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-[#174C71] hover:bg-[#F1F7FE] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0B4599] [&::-webkit-details-marker]:hidden">
        {title}<ChevronDown className="size-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="border-t border-[#E1ECF6] p-3 sm:p-4">{children}</div>
    </details>
  );
}

function OfficerAssistanceTable({ rows }: { rows: AssistanceReportRow[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-[#D7E6F4] bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="bg-[#EFF6FE] text-xs text-[#365575]">
          <tr>
            {["Beneficiary", "Assistance", "Outcome", "Amount released"].map((label) => (
              <th key={label} scope="col" className="px-2.5 py-3 font-bold sm:px-4">{label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E1ECF6]">
          {rows.map((row) => (
            <tr key={row.referenceNumber} className="align-top hover:bg-[#F8FBFE]">
              <td className="wrap-anywhere px-2.5 py-3 sm:px-4">
                <p className="font-semibold text-[#102A4C]">{row.beneficiaryName}</p>
                <p className="mt-0.5 text-xs text-[#435E7C]">{row.categoryName}</p>
              </td>
              <td className="wrap-anywhere px-2.5 py-3 sm:px-4">
                <p className="font-semibold text-[#102A4C]">{row.type === "OTHER" && row.otherType ? row.otherType : ASSISTANCE_TYPE_LABELS[row.type]}</p>
                <p className="mt-0.5 text-xs text-[#435E7C]">{displayDate(row.visitDate)}</p>
                <details className="mt-1.5 text-xs text-[#435E7C]">
                  <summary className="w-fit cursor-pointer font-semibold text-[#0B4599]">Record details</summary>
                  <p className="mt-1">{row.referenceNumber} · {row.beneficiaryNumber}</p>
                  <p className="mt-1">Recorded by {row.staffName}</p>
                  {row.providedAt && <p className="mt-1">Released {displayDate(row.providedAt)}</p>}
                  <p className="mt-1 max-w-sm whitespace-pre-wrap">{assistanceDetail(row)}</p>
                </details>
              </td>
              <td className="px-2.5 py-3 sm:px-4">
                <span className={`inline-block rounded-lg px-2 py-1 text-xs font-semibold ${row.outcome === "PROVIDED" ? "bg-[#E1F4EA] text-[#175C49]" : "bg-[#EAF2FB] text-[#365575]"}`}>{ASSISTANCE_OUTCOME_LABELS[row.outcome]}</span>
              </td>
              <td className="px-2.5 py-3 text-xs font-semibold tabular-nums text-[#102A4C] sm:px-4 sm:text-sm">{row.outcome === "PROVIDED" && row.financialAmount !== null ? formatPeso(row.financialAmount) : "—"}</td>
            </tr>
          ))}
          {!rows.length && <EmptyRow columns={4} />}
        </tbody>
      </table>
    </div>
  );
}

function CategoryActivity({ rows, registrations }: { rows: { categoryName: string; count: number }[]; registrations: boolean }) {
  const max = rows.reduce((largest, row) => Math.max(largest, row.count), 1);

  return (
    <section className="rounded-[24px] border border-[#D7E6F4] bg-white p-5 shadow-[0_18px_35px_-28px_#173a61] print:hidden sm:p-6" aria-labelledby="officer-category-chart">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-[#E2EFFD] text-[#0B4599]"><BarChart3 className="size-5" aria-hidden="true" /></span>
        <h2 id="officer-category-chart" className="text-base font-bold text-[#102A4C] sm:text-lg">{registrations ? "New registrations by category" : "Assistance records by category"}</h2>
      </div>
      {rows.length ? (
        <ul className="mt-5 space-y-3">
          {rows.map(({ categoryName, count }, index) => (
            <li key={categoryName}>
              <div className="mb-1.5 flex justify-between gap-3 text-sm">
                <span className="min-w-0 wrap-anywhere font-semibold text-[#274562]">{categoryName}</span>
                <span className="font-bold tabular-nums text-[#102A4C]">{count.toLocaleString()}</span>
              </div>
              <div aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-[#EAF2FB]">
                <div key={count} className={`${styles.categoryBar} h-full rounded-full`} style={{ width: `${count / max * 100}%`, "--bar-delay": `${Math.min(index, 7) * 45}ms` } as CSSProperties} />
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-sm text-[#435E7C]">No matching records for this chart.</p>}
    </section>
  );
}

function EmptyRow({ columns }: { columns: number }) {
  return (
    <tr>
      <td className="px-4 py-5 text-center text-slate-500" colSpan={columns}>
        No records found for this date range.
      </td>
    </tr>
  );
}

function ReportKpi({ icon, label, value, note, tone, officerMode }: { icon: React.ReactNode; label: string; value: string; note: string; tone: "blue" | "violet" | "gold" | "green"; officerMode: boolean }) {
  if (officerMode) {
    return (
      <article className={`${styles.kpi} min-w-0 rounded-2xl border-b-4 border-[#08284D] bg-linear-to-br from-[#0B3562] to-[#176DAD] p-3.5 text-white sm:p-4`}>
        <span className="mb-3 grid size-8 place-items-center rounded-lg border border-white/25 bg-white/15 shadow-[0_3px_0_#08284D] [&>svg]:size-4" aria-hidden="true">{icon}</span>
        <p className="text-xs font-semibold text-[#DCEEFF]">{label}</p>
        <p className="mt-1 wrap-anywhere text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
        <p className="mt-1 text-xs text-[#DCEEFF]">{note}</p>
      </article>
    );
  }
  const tones = {
    blue: "border-blue-200 bg-gradient-to-br from-white to-blue-50 text-blue-700",
    violet: "border-violet-200 bg-gradient-to-br from-white to-violet-50 text-violet-700",
    gold: "border-amber-200 bg-gradient-to-br from-white to-amber-50 text-amber-700",
    green: "border-emerald-200 bg-gradient-to-br from-white to-emerald-50 text-emerald-700",
  };
  return <article className={`dashboard-3d-card relative overflow-hidden rounded-[1.5rem] border p-5 shadow-[0_22px_42px_-32px_rgba(9,44,92,0.7)] transition hover:-translate-y-1 hover:shadow-[0_28px_52px_-30px_rgba(9,44,92,0.55)] ${tones[tone]}`}><div className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-current opacity-[0.1] blur-xl" /><div className="relative flex items-start justify-between gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 shadow-sm [&>svg]:h-5 [&>svg]:w-5">{icon}</span><span className="rounded-full bg-white/70 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] opacity-70">Live</span></div><p className="relative mt-5 text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="relative mt-1 text-3xl font-black tracking-tight text-[#0B1A3E]">{value}</p><p className="relative mt-1 text-xs font-medium text-slate-500">{note}</p></article>;
}
