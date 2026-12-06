"use client";

import type { ReactNode } from "react";
import { FolderTree, KeyRound, UserRound } from "lucide-react";
import { useState } from "react";

const tabs = [
  { id: "profile", label: "Profile info", icon: UserRound },
  { id: "account", label: "Account settings", icon: KeyRound },
  { id: "categories", label: "Assigned category", icon: FolderTree },
] as const;

export function OfficerProfileTabs({
  profileInfo,
  accountSettings,
  assignedCategories,
}: {
  profileInfo: ReactNode;
  accountSettings: ReactNode;
  assignedCategories: ReactNode;
}) {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]["id"]>("profile");
  const panels = { profile: profileInfo, account: accountSettings, categories: assignedCategories };

  return (
    <section aria-label="Officer profile sections" className="space-y-5">
      <div role="tablist" aria-label="Officer profile navigation" className="grid gap-2 rounded-2xl border border-[#C9D9EA] bg-white p-2 shadow-[0_16px_35px_-28px_rgba(11,69,153,0.65)] sm:grid-cols-3">
        {tabs.map(({ id, label, icon: Icon }) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              id={id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`officer-profile-panel-${id}`}
              onClick={() => setActiveTab(id)}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4599] ${selected ? "bg-[#0B4599] text-white shadow-sm" : "text-[#405B80] hover:bg-[#EEF6FF] hover:text-[#0B4599]"}`}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>
      {tabs.map(({ id }) => (
        <div key={id} id={`officer-profile-panel-${id}`} role="tabpanel" aria-labelledby={id} hidden={activeTab !== id}>
          {panels[id]}
        </div>
      ))}
    </section>
  );
}
