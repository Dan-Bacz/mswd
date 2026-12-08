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
    <header className="relative isolate overflow-hidden rounded-3xl border border-[#214D85] bg-[linear-gradient(90deg,rgba(7,29,61,0.98),rgba(13,52,112,0.9)),url('/images/background.png')] bg-cover bg-center px-5 py-6 text-white shadow-[0_24px_55px_-32px_rgba(9,47,105,0.9)] sm:px-8 sm:py-7">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 size-80 rounded-full border-[28px] border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-[18%] size-52 rounded-full border border-[#74B5FF]/25 bg-[#74B5FF]/10 blur-[1px]" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-[-3rem] left-[38%] h-28 w-[70%] -skew-x-12 rounded-[50%] border-t-[18px] border-[#69B7FF]/45 bg-[#69B7FF]/10" />
      <div className="relative flex flex-wrap items-center justify-between gap-6">
        <div className="min-w-0">
          <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#BBD7FF]">
            <ShieldCheck className="size-4" aria-hidden="true" />
            MSWD administration
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">Administrator dashboard</h1>
          <p className="mt-2 text-sm text-[#D7E8FF]">Welcome back, {name}. Here is your current service overview.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DashboardClock initialTime={initialTime} />
          <Link
            href="/admin/categories"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-[#123B70] shadow-[0_8px_20px_-12px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 hover:bg-[#EAF3FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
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
