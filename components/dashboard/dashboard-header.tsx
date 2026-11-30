import Link from "next/link";
import { ArrowUpRight, FolderTree } from "lucide-react";
import { DashboardClock } from "./dashboard-clock";

export function DashboardHeader({ title, name, initialTime, href, action }: {
  title: string;
  name: string;
  initialTime: string;
  href: string;
  action: string;
}) {
  return (
    <header className="relative isolate overflow-hidden rounded-[30px] bg-linear-to-br from-[#071A35] via-[#123E67] to-[#19716D] px-6 py-8 text-white shadow-[0_22px_48px_-30px_#082a58] sm:px-8 sm:py-10">
      <div aria-hidden="true" className="absolute -right-20 -top-40 -z-10 size-96 rounded-full border-[42px] border-[#B7F5DD]/15" />
      <div aria-hidden="true" className="absolute -bottom-32 right-32 -z-10 size-60 rounded-full bg-[#71E6C3]/20 blur-3xl" />
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <div aria-hidden="true" className="mb-4 h-1 w-9 rounded-full bg-[#F5CF75]" />
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-2 text-sm text-[#CFEBF5]">Welcome back, {name}.</p>
        </div>
        <DashboardClock initialTime={initialTime} />
        <Link
          href={href}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#D7F8EA] px-4 text-sm font-bold text-[#103B3A] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <FolderTree className="size-4" aria-hidden="true" />
          {action}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
