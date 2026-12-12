import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bell, ChevronDown } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/permissions";
import { getInitials } from "@/lib/utils";
import { logoutAction } from "@/app/actions/auth";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  const notificationCount = await db.notification.count({
    where: { userId: user.id, isRead: false },
  });
  const profile = await db.userProfile.findUnique({ where: { userId: user.id }, select: { photoContent: true } });
  return (
    <div className="app-shell app-admin flex min-h-screen">
      <Sidebar role="ADMIN" />
      <div className="app-content min-w-0 flex-1">
        <header className="border-b border-[#243754] bg-[#101D35] px-4 py-3 text-white sm:px-6 lg:px-8">
          <div className="flex min-h-12 items-center justify-between gap-3 pl-12 sm:pl-0">
            <div className="flex min-w-0 items-center gap-3">
              <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/15 bg-white p-0.5">
                <Image src="/images/new mswd.png" width={400} height={400} alt="MSWD Mahayag official logo" className="h-full w-full object-contain" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-white sm:text-base">MSWD Management System</p>
                <p className="truncate text-[10px] text-slate-300 sm:text-xs">
                  Municipal Social Welfare and Development Office – Mahayag, Zamboanga del Sur
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-3">
              <Link
                href="/admin/notifications"
                aria-label={`${notificationCount} unread notifications`}
                className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD]"
              >
                <Bell className="h-4 w-4" />
                {notificationCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E31837] px-1 text-[10px] font-semibold text-white">
                    {notificationCount > 99 ? "99+" : notificationCount}
                  </span>
                )}
              </Link>

              <details className="group relative">
                <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-2 py-1.5 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] sm:gap-3">
                  <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-white text-sm font-bold text-[#101D35]">
                    {profile?.photoContent ? <Image src="/api/profile/photo" alt="Administrator profile photo" fill unoptimized className="object-cover" /> : getInitials(user.name)}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block max-w-36 truncate text-sm font-semibold text-white">{user.name}</span>
                    <span className="block text-[10px] uppercase tracking-[0.12em] text-slate-300">Administrator</span>
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-300 transition-transform group-open:rotate-180" />
                </summary>
                <div className="absolute right-0 z-20 mt-2 w-52 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                  <p className="truncate px-3 py-2 text-xs text-slate-500">{user.email}</p>
                  <Link
                    href="/admin/settings"
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Account settings
                  </Link>
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      Sign out
                    </button>
                  </form>
                </div>
              </details>
            </div>
          </div>
        </header>
        <main className="app-main">{children}</main>
      </div>
    </div>
  );
}
