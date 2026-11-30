import Link from "next/link";
import { ArrowUpRight, Bell, Check, CheckCheck, Inbox } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/permissions";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/app/actions/auth";

const timestamp = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
});

const views = [
  { id: "all", label: "All notifications", href: "/officer/notifications" },
  { id: "unread", label: "Unread", href: "/officer/notifications?view=unread" },
] as const;

export default async function OfficerNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const user = await requireRole("OFFICER");
  const { view } = await searchParams;
  const unreadOnly = view === "unread";
  const currentView = unreadOnly ? "unread" : "all";
  const [notifications, unread] = await Promise.all([
    db.notification.findMany({
      where: { userId: user.id, ...(unreadOnly ? { isRead: false } : {}) },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 100,
      select: { id: true, title: true, message: true, link: true, createdAt: true, isRead: true },
    }),
    db.notification.count({ where: { userId: user.id, isRead: false } }),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8">
      <header className="relative isolate overflow-hidden rounded-[28px] bg-linear-to-br from-[#081F40] via-[#123F72] to-[#216BA3] p-5 text-white shadow-[0_18px_36px_-22px_#102d4d] sm:p-7">
        <span aria-hidden="true" className="pointer-events-none absolute -right-14 -top-28 -z-10 size-72 rounded-full border-[36px] border-white/10" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-white/25 bg-white/15 text-[#F5CF75]"><Bell className="size-6" aria-hidden="true" /></span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">Notifications</h1>
              <p className="mt-1 text-sm text-[#E0EDFC]">{unread ? `${unread.toLocaleString()} unread ${unread === 1 ? "notification" : "notifications"}` : "You're all caught up"}</p>
            </div>
          </div>
          {unread > 0 && (
            <form action={markAllNotificationsReadAction}>
              <button type="submit" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#E3F2FF] px-4 text-sm font-bold text-[#0B4599] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                <CheckCheck className="size-4" aria-hidden="true" />Mark all as read
              </button>
            </form>
          )}
        </div>
      </header>

      <section aria-label="Notification inbox" className="overflow-hidden rounded-[24px] border border-[#D7E6F4] bg-white shadow-sm">
        <nav aria-label="Notification filters" className="flex flex-wrap gap-2 border-b border-[#D7E6F4] bg-[#F3F8FE] px-4 py-3 sm:px-5">
          {views.map(({ id, label, href }) => (
            <Link key={id} href={href} aria-current={currentView === id ? "page" : undefined} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599] ${currentView === id ? "bg-[#0B4599] text-white" : "text-[#174C71] hover:bg-[#E1EDFA]"}`}>
              {label}
              {id === "unread" && <span className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${unreadOnly ? "bg-white/20" : "bg-[#E1EDFA]"}`}>{unread.toLocaleString()}</span>}
            </Link>
          ))}
        </nav>

        {!notifications.length ? (
          <div className="px-5 py-12 text-center sm:py-16">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#EAF2FC] text-[#1763AB]"><Inbox className="size-7" aria-hidden="true" /></span>
            <h2 className="mt-4 font-bold text-[#102A4C]">{unreadOnly ? "No unread notifications" : "No notifications yet"}</h2>
            {unreadOnly ? <Link href="/officer/notifications" className="mt-2 inline-block text-sm font-semibold text-[#0B4599] underline underline-offset-4">View all notifications</Link> : <p className="mt-1 text-sm text-[#435E7C]">New updates for your account will appear here.</p>}
          </div>
        ) : (
          <ul className="divide-y divide-[#E1ECF6]">
            {notifications.map((notification) => (
              <li key={notification.id} className={`grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 border-l-4 px-3 py-4 sm:gap-x-4 sm:px-5 ${notification.isRead ? "border-transparent bg-white" : "border-[#2580CC] bg-[#F0F7FF]"}`}>
                <span className={`grid size-9 place-items-center rounded-xl sm:size-10 ${notification.isRead ? "bg-[#F0F4F8] text-[#536A82]" : "bg-[#DDEDFE] text-[#0B4599]"}`}>
                  <Bell className="size-4 sm:size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <h2 className="min-w-0 wrap-anywhere text-sm font-bold text-[#102A4C] sm:text-base">{notification.title}</h2>
                      {!notification.isRead && <span className="rounded-full bg-[#D8EAFD] px-2 py-0.5 text-xs font-bold text-[#0B4599]">Unread</span>}
                    </div>
                    <time dateTime={notification.createdAt.toISOString()} className="text-xs text-[#435E7C]">{timestamp.format(notification.createdAt)}</time>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed text-[#365575]">{notification.message}</p>
                  {(notification.link || !notification.isRead) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {notification.link && <Link href={notification.link} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#0B4599] px-3 text-xs font-bold text-white hover:bg-[#073783] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599]">
                        View details<ArrowUpRight className="size-4" aria-hidden="true" />
                      </Link>}
                      {!notification.isRead && (
                        <form action={markNotificationReadAction}>
                          <input type="hidden" name="notificationId" value={notification.id} />
                          <button type="submit" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#C6DBEF] bg-white px-3 text-xs font-bold text-[#174C71] hover:bg-[#E7F2FE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599]">
                            <Check className="size-4" aria-hidden="true" />Mark as read
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {notifications.length === 100 && <p className="border-t border-[#E1ECF6] px-5 py-3 text-xs text-[#435E7C]">Showing the latest 100 {unreadOnly ? "unread notifications" : "notifications"}.</p>}
      </section>
    </div>
  );
}
