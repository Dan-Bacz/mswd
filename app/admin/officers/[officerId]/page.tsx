import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Eye, FileText, FolderTree, HandHeart, Mail, MapPin, Phone, Plus, UserRound, Users } from "lucide-react";
import { db } from "@/lib/db";
import { MetricCard } from "@/components/ui/metric-card";
import { ApproveOfficerForm } from "@/components/admin/approve-officer-form";
import { ResendApprovalEmailButton } from "@/components/admin/resend-approval-email-button";
import { OfficerStatusForm } from "@/components/admin/officer-status-form";
import { assignOfficerCategoriesAction } from "@/app/actions/auth";
import { isPwdCategory } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OfficerManagePage({
  params,
}: {
  params: Promise<{ officerId: string }>;
}) {
  const { officerId } = await params;
  const officer = await db.user.findUnique({
    where: { id: officerId },
    include: {
      role: true,
      verificationSession: {
        select: {
          qrName: true,
          qrBirthDate: true,
          qrSex: true,
          qrStatus: true,
          qrAuthenticityStatus: true,
          livenessStatus: true,
          faceMatchStatus: true,
          overallStatus: true,
          manualReviewReason: true,
          expiresAt: true,
        },
      },
      staffIdDocument: {
        select: { fileName: true, originalName: true, mimeType: true, size: true, uploadedAt: true, frontFileName: true, backFileName: true },
      },
      profile: { select: { contactNumber: true, address: true, barangay: true, municipality: true, province: true, photoContent: true } },
      userCategories: { include: { category: true }, orderBy: { category: { name: "asc" } } },
    },
  });

  if (!officer || officer.role.name !== "OFFICER") {
    notFound();
  }

  const [allCategories, beneficiaryCount, assistanceCount] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.beneficiary.count({ where: { assignedOfficerId: officer.id } }),
    db.beneficiaryAssistance.count({ where: { providedById: officer.id } }),
  ]);
  const categories = allCategories.filter((category) => !isPwdCategory(category.name));

  const assignedCategoryIds = new Set(officer.userCategories.map((item) => item.categoryId));

  return (
    <div className="space-y-6">
      <Link href="/admin/officers" className="inline-flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-800"><ArrowLeft className="h-4 w-4" /> Back to officers</Link>

      <header className="relative isolate overflow-hidden rounded-[28px] bg-linear-to-br from-[#071C3A] via-[#103B70] to-[#1763AB] px-5 py-6 text-white shadow-[0_20px_45px_-28px_#071C3A] sm:px-8 sm:py-8">
        <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-28 -z-10 size-80 rounded-full border-[34px] border-white/10" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-[26px] border-2 border-white/25 bg-white/15 shadow-lg sm:size-28">
            {officer.profile?.photoContent ? <Image src={`/api/admin/officers/${encodeURIComponent(officer.id)}/photo`} alt={`${officer.name} profile`} fill unoptimized className="object-cover" /> : <UserRound className="size-12 text-[#D8EBFF]" aria-hidden="true" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#BFE0FF]">Officer profile</p><span className={`rounded-full px-3 py-1 text-xs font-bold ${officer.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : officer.status === "PENDING_APPROVAL" ? "bg-amber-100 text-amber-900" : "bg-white/15 text-white"}`}>{officer.status === "PENDING_APPROVAL" ? "Pending approval" : officer.status === "ACTIVE" ? "Active" : "Inactive"}</span></div>
            <h1 className="mt-2 wrap-break-word text-3xl font-black tracking-tight sm:text-4xl">{officer.name}</h1>
            <p className="mt-1 text-sm text-[#D8EBFF]">{officer.position || "Position not recorded"} · Employee ID: {officer.employeeId || "Not recorded"}</p>
            <p className="mt-2 flex items-center gap-2 text-sm text-[#D8EBFF]"><Mail className="size-4" aria-hidden="true" />{officer.email}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href="#assigned-categories" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-bold text-[#0B4599] shadow-sm hover:bg-[#EDF7FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><Eye className="size-4" aria-hidden="true" />View assigned categories</a>
              {officer.status !== "PENDING_APPROVAL" && <a href="#category-assignment" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-3.5 py-2 text-sm font-bold text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><Plus className="size-4" aria-hidden="true" />Assign a new category</a>}
            </div>
          </div>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <MetricCard label="Assigned beneficiaries" value={String(beneficiaryCount)} hint="All categories assigned to this officer" icon={<Users className="h-5 w-5" />} />
        <MetricCard label="Assistance recorded" value={String(assistanceCount)} hint="All assistance records created by this officer" icon={<HandHeart className="h-5 w-5" />} />
      </div>

      <section className="grid gap-5 rounded-2xl border border-[#D7E6F4] bg-white p-5 shadow-[0_18px_40px_-32px_#123E67] sm:grid-cols-2 sm:p-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">Personal information</p>
          <h2 className="mt-1 text-lg font-bold text-[#102A4C]">Account identity</h2>
          <p className="mt-4 text-sm text-slate-700">
            First: <span className="font-medium">{officer.firstName || "—"}</span>
          </p>
          <p className="mt-1 text-sm text-slate-700">
            Middle: <span className="font-medium">{officer.middleName || "—"}</span>
          </p>
          <p className="mt-1 text-sm text-slate-700">
            Last: <span className="font-medium">{officer.lastName || "—"}</span>
          </p>
          <p className="mt-3 text-sm text-slate-700">
            Registered:{" "}
            <span className="font-medium">
              {new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" }).format(officer.createdAt)}
            </span>
          </p>
          <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm text-slate-700">
            <p className="flex items-start gap-2"><Phone className="mt-0.5 size-4 shrink-0 text-sky-700" aria-hidden="true" />{officer.profile?.contactNumber || "No contact number recorded"}</p>
            <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-sky-700" aria-hidden="true" />{[officer.profile?.address, officer.profile?.barangay, officer.profile?.municipality, officer.profile?.province].filter(Boolean).join(", ") || "No address recorded"}</p>
          </div>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0B4599]">Identity document</p>
          <h2 className="mt-1 text-lg font-bold text-[#102A4C]">Valid ID record</h2>
          {officer.staffIdDocument ? (
            <div className="mt-2">
              <a
                href={`/admin/officers/${officer.id}/id`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-800 transition hover:bg-sky-100"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                View uploaded ID document
              </a>
              {officer.staffIdDocument.frontFileName && <a href={`/admin/officers/${officer.id}/id?side=front`} target="_blank" rel="noreferrer" className="ml-2 inline-flex rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">View front</a>}
              {officer.staffIdDocument.backFileName && <a href={`/admin/officers/${officer.id}/id?side=back`} target="_blank" rel="noreferrer" className="ml-2 inline-flex rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">View back</a>}
              <p className="mt-2 truncate text-xs text-slate-500">{officer.staffIdDocument.originalName}</p>
              <p className="mt-1 text-xs text-slate-400">
                {(officer.staffIdDocument.size / 1024).toFixed(1)} KB • uploaded{" "}
                {new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeZone: "Asia/Manila" }).format(officer.staffIdDocument.uploadedAt)}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-amber-700">No ID document was uploaded.</p>
          )}
        </div>
      </section>

      {officer.verificationSession && (
        <section className="rounded-2xl border border-[#E7D29A] bg-linear-to-br from-[#FFF9E8] to-white p-5 shadow-sm sm:p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#A16E00]">Review center</p>
          <h2 className="mt-1 text-xl font-bold text-amber-950">Identity verification review</h2>
          <p className="mt-1 text-sm text-amber-900">Automated verification is not a substitute for National ID authenticity review or an authorized portrait comparison.</p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ReviewStatus label="QR" value={officer.verificationSession.qrStatus} />
            <ReviewStatus label="ID authenticity" value={officer.verificationSession.qrAuthenticityStatus} />
            <ReviewStatus label="Liveness" value={officer.verificationSession.livenessStatus} />
            <ReviewStatus label="Face match" value={officer.verificationSession.faceMatchStatus} />
          </dl>
          <p className="mt-4 text-sm font-semibold text-amber-950">Overall: {officer.verificationSession.overallStatus}</p>
          <dl className="mt-3 grid gap-3 sm:grid-cols-3">
            <ReviewStatus label="Decoded name" value={officer.verificationSession.qrName ?? "Not available"} />
            <ReviewStatus label="Decoded birth date" value={officer.verificationSession.qrBirthDate?.toISOString().slice(0, 10) ?? "Not available"} />
            <ReviewStatus label="Decoded sex" value={officer.verificationSession.qrSex ?? "Not available"} />
          </dl>
          {officer.verificationSession.manualReviewReason && <p className="mt-1 text-xs text-amber-900">{officer.verificationSession.manualReviewReason}</p>}
        </section>
      )}

      {officer.status === "PENDING_APPROVAL" ? (
        <ApproveOfficerForm officerId={officer.id} />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-700">
          Account status:{" "}
          <span className={`font-semibold ${officer.status === "ACTIVE" ? "text-emerald-700" : "text-slate-600"}`}>
            {officer.status === "ACTIVE" ? "Active" : "Inactive"}
          </span>
        </div>
      )}

      {officer.status === "ACTIVE" && !officer.approvalEmailSentAt && (
        <ResendApprovalEmailButton officerId={officer.id} />
      )}

      <OfficerStatusForm
        officerId={officer.id}
        officerName={officer.name}
        isActive={officer.status === "ACTIVE"}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section id="category-assignment" className="scroll-mt-6 rounded-2xl border border-[#D7E6F4] bg-white p-5 shadow-[0_18px_40px_-32px_#123E67] sm:p-6">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#E5F0FC] text-[#0B4599]"><FolderTree className="size-5" aria-hidden="true" /></span>
            <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B4599]">Access control</p><h2 className="text-xl font-bold text-[#102A4C]">Assigned categories</h2></div>
          </div>
          {officer.status === "PENDING_APPROVAL" ? (
            <p className="text-sm text-slate-600">Approve this registration before assigning categories.</p>
          ) : (
            <form action={assignOfficerCategoriesAction} className="space-y-4">
              <input type="hidden" name="officerId" value={officer.id} />
              <fieldset className="space-y-2">
                <legend className="mb-2 block text-sm font-medium text-slate-700">
                  Select the categories this officer may access
                </legend>
                {categories.map((category) => (
                  <label
                    key={category.id}
                    className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 transition hover:border-sky-300 hover:bg-sky-50"
                  >
                    <input
                      type="checkbox"
                      name="categoryIds"
                      value={category.id}
                      defaultChecked={assignedCategoryIds.has(category.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                    />
                    <span className="flex-1">
                      <span className="block text-sm font-medium text-slate-800">{category.name}</span>
                      {category.description && (
                        <span className="mt-0.5 block text-xs text-slate-500">{category.description}</span>
                      )}
                    </span>
                  </label>
                ))}
              </fieldset>
              <button
                type="submit"
                className="w-full rounded-xl bg-sky-700 px-4 py-3 font-semibold text-white hover:bg-sky-800"
              >
                Save assignments
              </button>
            </form>
          )}
        </section>

        <section id="assigned-categories" className="scroll-mt-6 overflow-hidden rounded-2xl border border-[#D7E6F4] bg-white shadow-[0_18px_40px_-32px_#123E67]">
          <div className="border-b border-[#D7E6F4] bg-[#F1F7FE] px-5 py-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B4599]">Quick access</p>
            <h2 className="mt-1 text-lg font-bold text-[#102A4C]">Category dashboards</h2>
            <p className="mt-1 text-xs text-[#6480A9]">Open the programs currently assigned to this officer.</p>
          </div>
          {officer.userCategories.length > 0 ? (
            <ul className="divide-y divide-slate-200">
              {officer.userCategories.filter((assignment) => !isPwdCategory(assignment.category.name)).map((assignment) => (
                <li key={assignment.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm font-medium text-slate-800">{assignment.category.name}</span>
                  <Link
                    href={`/admin/categories/${assignment.categoryId}`}
                    className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100"
                  >
                    Open dashboard
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-sm text-slate-500">
              No categories assigned yet. The officer cannot open any category dashboard.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function ReviewStatus({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-amber-200 bg-white/70 p-3"><dt className="text-xs text-amber-800">{label}</dt><dd className="mt-1 text-sm font-semibold text-amber-950">{value}</dd></div>;
}
