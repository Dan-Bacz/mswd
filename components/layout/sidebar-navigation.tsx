"use client";

import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { NavLinks, type NavSection } from "@/components/layout/nav-links";

const STORAGE_KEY = "mswd-sidebar-collapsed";
const SIDEBAR_PREFERENCE_EVENT = "mswd-sidebar-preference-change";

function subscribeToSidebarPreference(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(SIDEBAR_PREFERENCE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(SIDEBAR_PREFERENCE_EVENT, onStoreChange);
  };
}

function getSidebarPreference() {
  return window.localStorage.getItem(STORAGE_KEY) === "true";
}

export function SidebarNavigation({
  municipality,
  sections,
}: {
  municipality: string;
  sections: NavSection[];
}) {
  const collapsed = useSyncExternalStore(
    subscribeToSidebarPreference,
    getSidebarPreference,
    () => false,
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsedForDisplay = collapsed && !mobileOpen;

  function toggleCollapsed() {
    window.localStorage.setItem(STORAGE_KEY, String(!collapsed));
    window.dispatchEvent(new Event(SIDEBAR_PREFERENCE_EVENT));
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen((open) => !open)}
        aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={mobileOpen}
        aria-controls="dashboard-sidebar"
        className="fixed left-4 top-4 z-[70] flex h-11 w-11 items-center justify-center rounded-xl bg-[#101D35] text-white shadow-lg transition hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/30 lg:hidden"
      >
        {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
      </button>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-[60] bg-[#071329]/55 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        id="dashboard-sidebar"
        className={`fixed inset-y-0 left-0 z-[65] flex h-dvh w-[min(84vw,280px)] flex-col border-r border-slate-200 bg-white text-[#0F172A] shadow-xl transition-[width,transform] duration-200 ease-out lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0 lg:shadow-[0_8px_30px_rgba(15,23,42,0.06)] ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${collapsed ? "lg:w-[80px]" : "lg:w-[264px]"}`}
      >
        <div className={`relative flex min-h-[76px] items-center border-b border-slate-100 p-4 ${collapsed ? "lg:justify-center lg:px-2" : ""}`}>
          <div className={`flex min-w-0 items-center gap-3 ${collapsed ? "lg:justify-center" : ""}`}>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-0.5">
              <Image src="/images/new mswd.png" width={400} height={400} alt="MSWD Mahayag logo" className="h-full w-full object-contain" />
            </div>
            <div className={collapsed ? "lg:hidden" : "min-w-0"}>
              <h1 className="text-xs font-bold leading-tight text-[#101D35]">MSWD Mahayag</h1>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-500">Administrator workspace</p>
            </div>
          </div>
        </div>

        <div className={`hidden px-3 pt-3 lg:flex ${collapsed ? "justify-center" : "justify-end"}`}>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Minimize sidebar"}
            title={collapsed ? "Expand sidebar" : "Minimize sidebar"}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-[#101D35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden="true" /> : <PanelLeftClose className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>

        <nav className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto py-4 ${collapsedForDisplay ? "px-2" : "px-3"}`}>
          <NavLinks
            sections={sections}
            collapsed={collapsedForDisplay}
            onNavigate={() => setMobileOpen(false)}
            className="space-y-1.5"
            activeClassName="!bg-[#2563EB] !text-white font-semibold shadow-sm hover:!bg-[#1D4ED8]"
          />
        </nav>

        <div className={`border-t border-slate-100 p-3 ${collapsed ? "lg:px-2" : ""}`}>
          <form action={logoutAction}>
            <button
              type="submit"
              title={collapsedForDisplay ? "Logout" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 ${
                collapsedForDisplay ? "justify-center px-2" : ""
              }`}
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className={collapsedForDisplay ? "sr-only" : ""}>Logout</span>
            </button>
          </form>
          {!collapsedForDisplay && (
            <p className="mt-2 truncate px-3 text-[10px] text-slate-400">{municipality} · Mahayag</p>
          )}
        </div>
      </aside>
    </>
  );
}
