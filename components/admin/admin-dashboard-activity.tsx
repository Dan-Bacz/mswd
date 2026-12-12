import Link from "next/link";
import { Activity, CirclePlus, Pencil, ScrollText, Trash2 } from "lucide-react";

const activityDate = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
});

const activityStyles = {
  create: { icon: CirclePlus, color: "bg-emerald-50 text-emerald-700", badge: "bg-emerald-50 text-emerald-700" },
  update: { icon: Pencil, color: "bg-blue-50 text-blue-700", badge: "bg-blue-50 text-blue-700" },
  delete: { icon: Trash2, color: "bg-rose-50 text-rose-700", badge: "bg-rose-50 text-rose-700" },
  other: { icon: Activity, color: "bg-slate-100 text-slate-600", badge: "bg-slate-100 text-slate-600" },
};

type DashboardEvent = {
  key: string;
  action: string;
  module: string;
  officer: string;
  date: Date;
};

function getActivityStyle(action: string) {
  const normalized = action.toUpperCase();
  if (normalized.includes("CREATE")) return activityStyles.create;
  if (normalized.includes("UPDATE")) return activityStyles.update;
  if (normalized.includes("DELETE")) return activityStyles.delete;
  return activityStyles.other;
}

export function AdminDashboardActivity({ events }: { events: DashboardEvent[] }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_4px_16px_rgba(15,23,42,0.04)]" aria-labelledby="latest-activity">
      <header className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
            <Activity className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="latest-activity" className="text-sm font-bold text-[#0F172A]">Latest activity</h2>
            <p className="text-xs text-[#64748B]">Most recent system events</p>
          </div>
        </div>
        <Link
          href="/admin/settings#system-logs"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#475569] transition hover:border-[#BFDBFE] hover:bg-[#F8FAFC] hover:text-[#2563EB]"
        >
          <ScrollText className="size-3.5" aria-hidden="true" />
          View audit trail
        </Link>
      </header>
      {events.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[590px] table-fixed text-left">
            <thead className="bg-[#F8FAFC] text-[10px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
              <tr>
                <th scope="col" className="w-[30%] px-4 py-2.5 sm:px-5">Activity type</th>
                <th scope="col" className="w-[20%] px-3 py-2.5">Module</th>
                <th scope="col" className="w-[22%] px-3 py-2.5">Officer / user</th>
                <th scope="col" className="w-[28%] px-3 py-2.5 sm:px-5">Date and time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {events.map((event) => {
                const { icon: Icon, color, badge } = getActivityStyle(event.action);
                return (
                  <tr key={event.key} className="transition hover:bg-[#FAFCFF]">
                    <td className="px-4 py-2.5 sm:px-5">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className={`grid size-7 shrink-0 place-items-center rounded-md ${color}`}>
                          <Icon className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className={`truncate rounded-full px-2 py-1 text-[10px] font-semibold ${badge}`}>{event.action}</span>
                      </span>
                    </td>
                    <td className="truncate px-3 py-2.5 text-xs text-[#475569]">{event.module}</td>
                    <td className="truncate px-3 py-2.5 text-xs text-[#475569]">{event.officer}</td>
                    <td className="px-3 py-2.5 text-xs text-[#64748B] sm:px-5">
                      <time dateTime={event.date.toISOString()}>{activityDate.format(event.date)}</time>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-5 py-7 text-sm text-[#64748B]">No recent activity has been recorded.</p>
      )}
    </section>
  );
}
