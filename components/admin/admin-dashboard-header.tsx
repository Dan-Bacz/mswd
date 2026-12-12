import Link from "next/link";
import { ArrowUpRight, FolderTree, ShieldCheck } from "lucide-react";
import { DashboardClock } from "@/components/dashboard/dashboard-clock";

export function AdminDashboardHeader({
  name,
  initialTime,
}: {
  name: string;
  initialTime: string;
}) {
  return (
    <header className="relative isolate overflow-hidden rounded-2xl border border-[#243754] bg-[linear-gradient(90deg,rgba(16,29,53,0.98)_0%,rgba(16,29,53,0.94)_54%,rgba(16,29,53,0.66)_100%),url('/images/background.png')] bg-cover bg-center px-5 py-5 text-white sm:px-6 sm:py-5">
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#BFDBFE]">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Municipal Social Welfare and Development Office
          </div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Administrator Dashboard</h1>
          <p className="mt-1 text-xs text-[#E2E8F0] sm:text-sm">Welcome back, {name}. Here is your current service overview.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <DashboardClock initialTime={initialTime} />
          <Link
            href="/admin/categories"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-white px-3.5 text-xs font-semibold text-[#101D35] transition hover:bg-[#EFF6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-sm"
          >
            <FolderTree className="size-4" aria-hidden="true" />
            Manage categories
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
