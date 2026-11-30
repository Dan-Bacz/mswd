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
    <div className="flex items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-3 py-2">
      <Clock className="size-5 shrink-0 text-[#F5CF75]" aria-hidden="true" />
      <time dateTime={now.toISOString()} className="text-[#CFEBF5]">
        <span className="block text-xs">{dateFormat.format(now)}</span>
        <span className="block font-bold tabular-nums text-white">{timeFormat.format(now)}</span>
        <span className="sr-only"> Philippine Time</span>
      </time>
    </div>
  );
}
