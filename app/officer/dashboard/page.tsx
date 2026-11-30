import Link from "next/link";
import { Activity, ArrowUpRight, Bell, FolderTree, HeartHandshake, Users } from "lucide-react";
import { requireRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { AssistanceChart } from "./assistance-chart";
import { DashboardClock } from "./dashboard-clock";
import { PieChart } from "./pie-chart";

export const dynamic = "force-dynamic";

const activityLimit = 6;
const activityDate = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
});

const activityStyles = {
  beneficiary: { icon: Users, color: "bg-blue-100 text-blue-800" },
  assistance: { icon: HeartHandshake, color: "bg-teal-100 text-teal-800" },
  notification: { icon: Bell, color: "bg-violet-100 text-violet-800" },
};

export default async function OfficerDashboardPage() {
  const user = await requireRole("OFFICER");
  const categoryScope = { in: user.categoryIds };

  const [categories, registrations, assistance, notifications] = await Promise.all([
    db.category.findMany({
      where: { id: categoryScope },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { id: true, name: true, _count: { select: { beneficiaries: true } } },
    }),
    db.beneficiary.findMany({
      where: { categoryId: categoryScope },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: activityLimit,
      select: {
        id: true, beneficiaryNumber: true, createdAt: true,
        category: { select: { name: true } },
      },
    }),
    db.beneficiaryAssistance.findMany({
      where: { beneficiary: { categoryId: categoryScope } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: activityLimit,
      select: {
        id: true, referenceNumber: true, createdAt: true,
        beneficiary: { select: { category: { select: { id: true, name: true } } } },
      },
    }),
    db.notification.findMany({
      where: { userId: user.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: activityLimit,
      select: { id: true, title: true, createdAt: true },
    }),
  ]);

  const beneficiaryData = categories.map(({ id, name, _count }) => ({ id, name, count: _count.beneficiaries }));
  const assistanceData = await Promise.all(categories.map(async ({ id, name }) => ({
    id,
    name,
    count: await db.beneficiaryAssistance.count({ where: { beneficiary: { categoryId: id } } }),
  })));

  const events = [
    ...registrations.map((entry) => ({
      key: `beneficiary-${entry.id}`,
      kind: "beneficiary" as const,
      title: "Beneficiary registered",
      detail: `${entry.category.name} · ${entry.beneficiaryNumber}`,
      href: `/officer/beneficiaries/${encodeURIComponent(entry.id)}`,
      date: entry.createdAt,
    })),
    ...assistance.map((entry) => ({
      key: `assistance-${entry.id}`,
      kind: "assistance" as const,
      title: "Assistance recorded",
      detail: `${entry.beneficiary.category.name} · ${entry.referenceNumber}`,
      href: `/officer/assistance?categoryId=${encodeURIComponent(entry.beneficiary.category.id)}`,
      date: entry.createdAt,
    })),
    ...notifications.map((entry) => ({
      key: `notification-${entry.id}`,
      kind: "notification" as const,
      title: entry.title,
      detail: "Notification",
      href: "/officer/notifications",
      date: entry.createdAt,
    })),
  ].sort((first, second) => second.date.getTime() - first.date.getTime()).slice(0, activityLimit);

  return (
    <div className="space-y-6">
      <header className="relative isolate overflow-hidden rounded-[30px] bg-linear-to-br from-[#071A35] via-[#123E67] to-[#19716D] px-6 py-8 text-white shadow-[0_22px_48px_-30px_#082a58] sm:px-8 sm:py-10">
        <div aria-hidden="true" className="absolute -right-20 -top-40 -z-10 size-96 rounded-full border-[42px] border-[#B7F5DD]/15" />
        <div aria-hidden="true" className="absolute -bottom-32 right-32 -z-10 size-60 rounded-full bg-[#71E6C3]/20 blur-3xl" />
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <div aria-hidden="true" className="mb-4 h-1 w-9 rounded-full bg-[#F5CF75]" />
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">Officer dashboard</h1>
            <p className="mt-2 text-sm text-[#CFEBF5]">Welcome back, {user.name}.</p>
          </div>
          <DashboardClock initialTime={new Date().toISOString()} />
          <Link
            href="/officer/select-category"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#D7F8EA] px-4 text-sm font-bold text-[#103B3A] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <FolderTree className="size-4" aria-hidden="true" />
            My assigned categories
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section aria-label="Category overview" className="grid items-start gap-5 xl:grid-cols-2">
        <PieChart title="Beneficiaries by category" totalLabel="beneficiaries" categories={beneficiaryData} />
        <AssistanceChart categories={assistanceData} />
      </section>

      <section className="overflow-hidden rounded-[28px] border border-[#DCE7F5] bg-white shadow-sm">
        <header className="flex items-center gap-3 border-b border-[#E6EDF6] bg-linear-to-r from-[#F2F7FC] to-[#F0FAF7] px-5 py-4 sm:px-6">
          <span className="grid size-9 place-items-center rounded-xl bg-[#DAF2EA] text-[#156658]">
            <Activity className="size-5" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold text-[#0B1A3E]">Latest activity</h2>
        </header>
        {events.length ? (
          <ul className="divide-y divide-[#E6EDF6]">
            {events.map((event) => {
              const { icon: Icon, color } = activityStyles[event.kind];
              return (
                <li key={event.key}>
                  <Link href={event.href} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5 hover:bg-[#F3FAF8] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#104982] sm:px-6">
                    <span className={`grid size-9 place-items-center rounded-xl ${color}`}>
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B1A3E]">{event.title}</p>
                      <p className="mt-0.5 text-xs text-[#4D6482]">{event.detail}</p>
                      <time className="mt-1 block text-xs text-[#4D6482] sm:hidden" dateTime={event.date.toISOString()}>{activityDate.format(event.date)}</time>
                    </div>
                    <span className="flex items-center gap-3">
                      <time className="hidden text-xs text-[#4D6482] sm:block" dateTime={event.date.toISOString()}>{activityDate.format(event.date)}</time>
                      <ArrowUpRight className="size-4 text-[#3C766D]" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-6 py-8 text-sm text-[#4D6482]">No recent activity.</p>
        )}
      </section>
    </div>
  );
}
