import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, UserRound, ScrollText } from "lucide-react";
import { requireAdmin } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { SystemLogIcon, SystemSettingsPanel } from "@/components/admin/system-settings-panel";
import { OfficerProfileForm } from "@/components/officer/officer-profile-form";

export const dynamic = "force-dynamic";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" }).format(value);
}

export default async function SettingsPage() {
  const admin = await requireAdmin();
  const [settings, account, profile, logs] = await Promise.all([
    db.systemSetting.findMany({ select: { key: true, value: true } }),
    db.user.findUnique({ where: { id: admin.id }, select: { firstName: true, middleName: true, lastName: true, email: true, employeeId: true } }),
    db.userProfile.findUnique({ where: { userId: admin.id }, select: { photoContent: true, address: true, contactNumber: true, barangay: true, municipality: true, province: true } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 12, include: { user: { select: { name: true } } } }),
  ]);
  const maintenanceMode = settings.find((setting) => setting.key === "maintenance_mode")?.value === "true";

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header className="relative overflow-hidden rounded-[28px] bg-linear-to-br from-[#071A35] via-[#0B4599] to-[#19716D] p-6 text-white shadow-[0_24px_55px_-30px_rgba(7,26,53,0.8)] sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 size-64 rounded-full bg-[#FFD21F]/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7F8EA]"><ShieldCheck className="size-3.5" aria-hidden="true" /> Administration center</div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">System settings</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">Manage availability, recovery tools, administrator information, and accountability records from one organized workspace.</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm lg:min-w-52">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-200">Workspace status</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-semibold"><span className="size-2 rounded-full bg-[#8EF0C5] shadow-[0_0_0_4px_rgba(142,240,197,0.16)]" />Protected admin access</p>
          </div>
        </div>
        <nav className="relative mt-7 flex flex-wrap gap-2 border-t border-white/15 pt-5" aria-label="Settings sections">
          <a href="#system-controls" className="rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#0B4599] shadow-sm">System controls</a>
          <a href="#account-settings" className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20">Account settings</a>
          <a href="#backup-recovery" className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20">Backup &amp; recovery</a>
          <a href="#system-logs" className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20">System logs</a>
        </nav>
      </header>

      <section id="system-controls" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <SystemSettingsPanel maintenanceMode={maintenanceMode} />
        <aside id="admin-profile" className="relative overflow-hidden rounded-[24px] border border-[#CFE0F1] bg-white p-6 shadow-[0_18px_40px_-30px_rgba(11,69,153,0.8)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-linear-to-r from-[#0B4599] via-[#19716D] to-[#FFD21F]" aria-hidden="true" />
          <div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF3FF] text-[#0B4599]"><ShieldCheck className="h-5 w-5" /></span><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B4599]">Administrator access</p><h2 className="mt-1 text-lg font-bold text-[#102A4C]">System owner profile</h2></div></div>
          <div className="mt-6 flex items-center gap-3 rounded-2xl bg-[#F4F8FD] p-3"><span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white text-xl font-bold text-[#0B4599] shadow-sm">{profile?.photoContent ? <Image src="/api/profile/photo" alt="Administrator profile" fill unoptimized className="object-cover" /> : <UserRound className="h-7 w-7" />}</span><div className="min-w-0"><p className="truncate font-bold text-[#102A4C]">{admin.name}</p><p className="truncate text-xs text-[#6480A9]">{admin.email}</p></div></div>
          <div className="mt-5 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-1"><div className="rounded-xl border border-[#E4EDF6] px-3 py-2.5"><p className="font-bold uppercase tracking-wide text-[#8AA0BA]">Contact</p><p className="mt-1 font-semibold text-[#274562]">{profile?.contactNumber || "Not recorded"}</p></div><div className="rounded-xl border border-[#E4EDF6] px-3 py-2.5"><p className="font-bold uppercase tracking-wide text-[#8AA0BA]">Address</p><p className="mt-1 font-semibold text-[#274562]">{profile?.address || "Not recorded"}</p></div></div>
          <Link href="#account-settings" className="mt-5 inline-flex h-10 items-center rounded-xl bg-[#0B4599] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#073783]">Edit admin profile</Link>
        </aside>
      </section>

      {account && (
        <section id="account-settings" className="rounded-[24px] border border-[#D9E5F5] bg-white p-5 shadow-[0_18px_40px_-32px_rgba(11,69,153,0.8)] sm:p-7">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#A88724]">Account settings</p>
            <h2 className="mt-1 text-xl font-bold text-[#102A4C]">Administrator profile</h2>
            <p className="mt-1 text-sm text-slate-500">Update your name and personal information. Changes are saved to your administrator account.</p>
          </div>
          <OfficerProfileForm
            profile={{
              firstName: account.firstName,
              middleName: account.middleName,
              lastName: account.lastName,
              email: account.email,
              employeeId: account.employeeId,
              contactNumber: profile?.contactNumber ?? null,
              address: profile?.address ?? null,
              barangay: profile?.barangay ?? null,
              municipality: profile?.municipality ?? null,
              province: profile?.province ?? null,
            }}
            hasPhoto={Boolean(profile?.photoContent)}
          />
        </section>
      )}

      <section id="system-logs" className="overflow-hidden rounded-[24px] border border-[#D9E5F5] bg-white shadow-[0_18px_40px_-32px_rgba(11,69,153,0.8)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-[#F8FBFF] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3FF] text-[#0B4599]"><ScrollText className="h-5 w-5" /></span><div><h2 className="text-lg font-bold text-[#102A4C]">System logs</h2><p className="mt-1 text-xs text-slate-500">Recent administrative and system activity.</p></div></div><span className="w-fit rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#6480A9] shadow-sm">{logs.length} recent {logs.length === 1 ? "entry" : "entries"}</span></div>
        {logs.length ? <div className="divide-y divide-slate-100">{logs.map((log) => <div key={log.id} className="flex flex-col gap-3 px-5 py-4 transition hover:bg-[#FBFDFF] sm:flex-row sm:items-center sm:justify-between sm:px-6"><div className="flex min-w-0 items-start gap-3"><span className="mt-0.5 rounded-xl bg-[#EEF4FF] p-2.5 text-[#0B4599]"><SystemLogIcon /></span><div className="min-w-0"><p className="wrap-break-word text-sm font-bold text-[#173B70]">{log.action} <span className="font-normal text-slate-500">in {log.module}</span></p><p className="mt-1 wrap-break-word text-xs leading-5 text-slate-500">{log.description}</p></div></div><p className="shrink-0 text-xs font-medium text-slate-400">{formatDate(log.createdAt)} · {log.user?.name ?? "System"}</p></div>)}</div> : <p className="p-6 text-sm text-slate-500">No system activity has been recorded yet.</p>}
      </section>
    </div>
  );
}
