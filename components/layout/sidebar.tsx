import { db } from "@/lib/db";
import type { NavSection } from "@/components/layout/nav-links";
import { SidebarNavigation } from "@/components/layout/sidebar-navigation";

const adminSections: NavSection[] = [
  {
    items: [
      { href: "/admin/dashboard", label: "Dashboard", icon: "dashboard" },
      { href: "/admin/categories", label: "Programs & Services", icon: "categories" },
      { href: "/admin/reports", label: "General Reports", icon: "reports" },
      { href: "/admin/beneficiaries", label: "Beneficiaries", icon: "beneficiaries" },
      { href: "/admin/membership", label: "Membership Form", icon: "membership" },
      { href: "/admin/assistance", label: "Assistance", icon: "assistance" },
      { href: "/admin/officers", label: "Officers", icon: "users" },
      { href: "/admin/notifications", label: "Notifications", icon: "notifications" },
      { href: "/admin/settings", label: "Settings", icon: "settings" },
    ],
  },
];

export async function Sidebar({ role }: { role: "ADMIN" | "OFFICER" }) {
  const settings = await db.systemSetting.findMany({
    select: { key: true, value: true },
  });

  const municipality =
    settings.find((setting) => ["municipality", "municipality_name", "municipal_name", "local_government_unit"].includes(setting.key.toLowerCase()))?.value ??
    "Municipal Government";

  let sections = adminSections;
  if (role === "OFFICER") {
    sections = [
      {
        items: [
          { href: "/officer/dashboard", label: "Dashboard", icon: "dashboard" },
          { href: "/officer/select-category", label: "My assigned categories", icon: "categories" },
          { href: "/officer/beneficiaries", label: "Beneficiaries", icon: "beneficiaries" },
          { href: "/officer/membership", label: "Membership Form", icon: "membership" },
          { href: "/officer/assistance", label: "Assistance", icon: "assistance" },
          { href: "/officer/reports", label: "General Reports", icon: "reports" },
          { href: "/officer/accomplishment-reports", label: "Accomplishment Reports", icon: "reports" },
          { href: "/officer/notifications", label: "Notifications", icon: "notifications" },
          { href: "/officer/profile", label: "My Profile", icon: "profile" },
        ],
      },
    ];
  }

  return <SidebarNavigation municipality={municipality} sections={sections} />;
}
