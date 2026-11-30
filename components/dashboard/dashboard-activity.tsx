import Link from "next/link";
import { Activity, ArrowUpRight, Bell, HeartHandshake, Users } from "lucide-react";

const activityDate = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
});

const activityStyles = {
  audit: { icon: Activity, color: "bg-teal-100 text-teal-800" },
  beneficiary: { icon: Users, color: "bg-blue-100 text-blue-800" },
  assistance: { icon: HeartHandshake, color: "bg-teal-100 text-teal-800" },
  notification: { icon: Bell, color: "bg-violet-100 text-violet-800" },
};

type DashboardEvent = {
  key: string;
  kind: keyof typeof activityStyles;
  title: string;
  detail: string;
  date: Date;
  href?: string;
};

export function DashboardActivity({ events }: { events: DashboardEvent[] }) {
  return (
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
            const layout = "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5 sm:px-6";
            const content = (
              <>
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
                  {event.href && <ArrowUpRight className="size-4 text-[#3C766D]" aria-hidden="true" />}
                </span>
              </>
            );

            return (
              <li key={event.key}>
                {event.href ? (
                  <Link href={event.href} className={`${layout} hover:bg-[#F3FAF8] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#104982]`}>
                    {content}
                  </Link>
                ) : <div className={layout}>{content}</div>}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-6 py-8 text-sm text-[#4D6482]">No recent activity.</p>
      )}
    </section>
  );
}
