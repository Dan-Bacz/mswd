"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const REFRESH_INTERVAL_MS = 15_000;

export function DashboardLiveRefresh() {
  const router = useRouter();

  useEffect(() => {
    const scrollStorageKey = "admin-dashboard-scroll-position";
    const navigation = window.performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type === "reload") {
      const savedScroll = window.sessionStorage.getItem(scrollStorageKey);
      if (savedScroll) {
        window.requestAnimationFrame(() => window.scrollTo(0, Number(savedScroll)));
        window.sessionStorage.removeItem(scrollStorageKey);
      }
    }

    const saveScrollPosition = () => {
      window.sessionStorage.setItem(scrollStorageKey, String(window.scrollY));
    };
    window.addEventListener("beforeunload", saveScrollPosition);

    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const interval = window.setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("beforeunload", saveScrollPosition);
    };
  }, [router]);

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800">
      <span className="relative flex size-2" aria-hidden="true"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-emerald-600" /></span>
      Updates every 15 seconds
    </span>
  );
}
