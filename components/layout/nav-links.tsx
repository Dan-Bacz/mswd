"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  BarChart3,
  Bell,
  ChevronDown,
  ClipboardCheck,
  DatabaseBackup,
  Eye,
  FileText,
  FolderTree,
  HeartHandshake,
  Plus,
  Settings,
  ShieldCheck,
  UserCircle2,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const iconMap: Record<string, LucideIcon> = {
  dashboard: BarChart3,
  reports: FileText,
  categories: FolderTree,
  settings: Settings,
  users: ShieldCheck,
  profile: UserCircle2,
  beneficiaries: Users,
  assistance: HeartHandshake,
  notifications: Bell,
  membership: ClipboardCheck,
  backup: DatabaseBackup,
  add: Plus,
  view: Eye,
};

export type NavLinkItem = {
  href?: string;
  label: string;
  icon: keyof typeof iconMap;
  children?: NavLinkItem[];
};

export type NavSection = {
  title?: string;
  items: NavLinkItem[];
};

function hrefMatches(pathname: string, searchParams: URLSearchParams, href: string) {
  const [path, query] = href.split("?");
  if (pathname !== path && !pathname.startsWith(`${path}/`)) return false;
  if (!query) return true;
  const wantedCategory = new URLSearchParams(query).get("categoryId");
  return !wantedCategory || searchParams.get("categoryId") === wantedCategory;
}

export function NavLinks({
  sections,
  className,
  activeClassName,
  collapsed = false,
  onNavigate,
}: {
  sections: NavSection[];
  className?: string;
  activeClassName?: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <>
      {sections.map((section, sectionIndex) => {
        const items = (
          <ul className={className}>
            {section.items.map((item) => {
              const { href, label, icon, children } = item;
              const Icon = iconMap[icon] ?? FolderTree;
              const active = href ? hrefMatches(pathname, searchParams, href) : false;

              return (
                <li key={href ?? label}>
                  {href ? (
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? label : undefined}
                      onClick={onNavigate}
                      className={cn(
                      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sky-100/90 transition duration-200 ease-out hover:translate-x-0.5 hover:bg-white/10 hover:text-white",
                      collapsed && "justify-center px-2 hover:translate-x-0",
                        active && activeClassName,
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span className={collapsed ? "sr-only" : "truncate"}>{label}</span>
                    </Link>
                  ) : (
                    <span
                      title={collapsed ? label : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white",
                        collapsed && "justify-center px-2",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span className={collapsed ? "sr-only" : "truncate"}>{label}</span>
                    </span>
                  )}
                  {children?.length ? (
                    <ul className={cn("mt-1 space-y-0.5 border-l border-white/10", collapsed ? "ml-4 pl-2" : "ml-4 pl-3")}>
                      {children.map((child) => {
                        const ChildIcon = iconMap[child.icon] ?? FolderTree;
                        const childActive = child.href ? hrefMatches(pathname, searchParams, child.href) : false;
                        return (
                          <li key={child.href ?? child.label}>
                            {child.href ? (
                              <Link
                                href={child.href}
                                aria-current={childActive ? "page" : undefined}
                                title={collapsed ? child.label : undefined}
                                onClick={onNavigate}
                                className={cn(
                                  "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-sky-100/80 transition duration-200 hover:bg-white/10 hover:text-white",
                                  collapsed && "justify-center px-2",
                                  childActive && activeClassName,
                                )}
                              >
                                <ChildIcon className="h-3.5 w-3.5" />
                                <span className={collapsed ? "sr-only" : "truncate"}>{child.label}</span>
                              </Link>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        );

        if (!section.title) return <div key={sectionIndex}>{items}</div>;

        return (
          <details key={section.title} className="group/categories mt-5">
            <summary
              title={collapsed ? section.title : undefined}
              className={cn(
                "flex cursor-pointer list-none items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sky-100/90 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD21F] [&::-webkit-details-marker]:hidden",
                collapsed && "justify-center gap-1 px-2",
              )}
            >
              <FolderTree className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className={collapsed ? "sr-only" : "flex-1"}>{section.title}</span>
              <ChevronDown className="h-4 w-4 shrink-0 group-open/categories:rotate-180" aria-hidden="true" />
            </summary>
            <div className="mt-1">
              {section.items.length ? items : (
                <p className="px-2 py-2 text-xs text-sky-100/80">No categories assigned</p>
              )}
            </div>
          </details>
        );
      })}
    </>
  );
}
