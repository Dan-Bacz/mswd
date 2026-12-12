"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

const dateFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});

const timeFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

export function DashboardClock({ initialTime }: { initialTime: string }) {
  const [now, setNow] = useState(() => new Date(initialTime));

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2">
      <Clock className="size-4 shrink-0 text-[#BFDBFE]" aria-hidden="true" />
      <time dateTime={now.toISOString()} className="text-[#E2E8F0]">
        <span className="block text-[10px]">{dateFormat.format(now)}</span>
        <span className="block text-xs font-semibold tabular-nums text-white">{timeFormat.format(now)}</span>
        <span className="sr-only"> Philippine Time</span>
      </time>
    </div>
  );
}
