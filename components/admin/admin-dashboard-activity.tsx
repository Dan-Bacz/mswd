import { Activity, Bell, HeartHandshake, Users } from "lucide-react";

const activityDate = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
});

const activityStyles = {
  audit: { icon: Activity, color: "bg-[#E8F1FF] text-[#245AA4]" },
  beneficiary: { icon: Users, color: "bg-[#E8F1FF] text-[#245AA4]" },
  assistance: { icon: HeartHandshake, color: "bg-[#E8F5F2] text-[#147A68]" },
  notification: { icon: Bell, color: "bg-[#FFF6DE] text-[#9A6B00]" },
};

type DashboardEvent = {
  key: string;
  kind: keyof typeof activityStyles;
  title: string;
  detail: string;
  date: Date;
  href?: string;
};

export function AdminDashboardActivity({ events }: { events: DashboardEvent[] }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#D9E4F2] bg-white shadow-[0_18px_40px_-32px_rgba(15,52,102,0.8)]" aria-labelledby="latest-activity">
      <header className="flex items-center justify-between gap-3 border-b border-[#E7EEF7] bg-[#F8FBFF] px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-[#E8F1FF] text-[#245AA4]">
            <Activity className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="latest-activity" className="text-base font-bold text-[#0F2748]">Latest activity</h2>
            <p className="text-xs text-[#6B7F99]">Recent system events</p>
          </div>
        </div>
        <span className="hidden rounded-full border border-[#D9E4F2] bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#6B7F99] sm:inline-flex">Audit trail</span>
      </header>
      {events.length ? (
        <ul className="divide-y divide-[#E7EEF7]">
          {events.map((event) => {
            const { icon: Icon, color } = activityStyles[event.kind];
            const content = (
              <>
                <span className={`grid size-9 place-items-center rounded-xl ${color}`}><Icon className="size-4" aria-hidden="true" /></span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#16365D]">{event.title}</p>
                  <p className="mt-0.5 truncate text-xs text-[#6B7F99]">{event.detail}</p>
                  <time className="mt-1 block text-xs text-[#6B7F99] sm:hidden" dateTime={event.date.toISOString()}>{activityDate.format(event.date)}</time>
                </div>
                <time className="hidden shrink-0 text-xs text-[#6B7F99] sm:block" dateTime={event.date.toISOString()}>{activityDate.format(event.date)}</time>
              </>
            );
            return <li key={event.key}>{event.href ? <a href={event.href} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5 transition hover:bg-[#F7FAFF] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2563EB] sm:px-6">{content}</a> : <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5 sm:px-6">{content}</div>}</li>;
          })}
        </ul>
      ) : <p className="px-6 py-8 text-sm text-[#6B7F99]">No recent activity.</p>}
    </section>
  );
}
