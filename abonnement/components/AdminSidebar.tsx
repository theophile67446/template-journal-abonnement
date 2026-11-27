"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/contexts/AppContext";
import { ASSETS } from "@/lib/data";
import { canAccessSection } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  Bell,
  CreditCard,
  Headphones,
  Inbox,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Newspaper,
  ScrollText,
  Settings,
  Trash2,
  Users,
  Building2,
} from "lucide-react";

const NAV_SECTIONS = [
  {
    label: "Principal",
    items: [
      { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard, href: "/admin" },
      { id: "editions", label: "Editions", icon: Newspaper, href: "/admin/editions" },
    ],
  },
  {
    label: "Gestion",
    items: [
      { id: "subscribers", label: "Abonnés", icon: Users, href: "/admin/abonnes" },
      { id: "organizations", label: "Organisations", icon: Building2, href: "/admin/organisations" },
      { id: "subscriptions", label: "Abonnements", icon: CreditCard, href: "/admin/abonnements" },
    ],
  },
  {
    label: "Communication",
    items: [
      { id: "notifications", label: "Notifications", icon: Bell, href: "/admin/notifications" },
      { id: "campaigns", label: "Campagnes", icon: Mail, href: "/admin/campagnes" },
      { id: "newsletter", label: "Newsletter", icon: Newspaper, href: "/admin/newsletter" },
    ],
  },
  {
    label: "Commercial",
    items: [
      { id: "demandes-sopecam", label: "Demandes SOPECAM", icon: Inbox, href: "/admin/demandes-sopecam" },
    ],
  },
  {
    label: "Supervision",
    items: [
      { id: "analytics", label: "Analytics", icon: BarChart3, href: "/admin/analytics" },
      { id: "support", label: "Support", icon: Headphones, href: "/admin/support" },
      { id: "logs", label: "Logs & Audit", icon: ScrollText, href: "/admin/logs" },
      { id: "settings", label: "Paramètres", icon: Settings, href: "/admin/parametres" },
    ],
  },
  {
    label: "Paramétrage éditorial",
    items: [{ id: "edition-types", label: "Types d'éditions", icon: Layers, href: "/admin/types-editions" }],
  },
];

type AdminSidebarProps = {
  className?: string;
  onNavigate?: () => void;
};

export default function AdminSidebar({ className, onNavigate }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    adminEditionTypeFilter,
    setAdminEditionTypeFilter,
    editionTypes,
    editions,
    subscribers,
    currentAdmin,
    logout,
    supportTickets,
  } = useApp();
  const pendingTickets = supportTickets.filter((ticket) => ticket.status !== "résolu").length;
  const trashedSubscribersCount = useMemo(
    () => subscribers.filter((s) => Boolean(s.deletedAt)).length,
    [subscribers]
  );
  const trashedEditionsCount = useMemo(
    () => editions.filter((e) => Boolean(e.deletedAt)).length,
    [editions]
  );
  const activeEditionTypes = useMemo(
    () => editionTypes.filter((type) => type.active),
    [editionTypes]
  );

  // Map sidebar IDs to RBAC sections
  const sidebarToRbac: Record<string, string> = {
    dashboard: "dashboard",
    editions: "editions",
    subscribers: "subscribers",
    organizations: "subscribers",
    subscriptions: "subscriptions",
    notifications: "notifications",
    campaigns: "campaigns",
    analytics: "dashboard",
    support: "support",
    logs: "activity-logs",
    settings: "settings",
    "edition-types": "edition-types",
    "demandes-sopecam": "leads-sopecam",
  };
  const adminRole = currentAdmin?.role;

  const handleLogout = () => {
    logout();
    router.push("/connexion");
    onNavigate?.();
  };

  return (
    <aside
      className={cn(
        "flex h-screen w-[260px] flex-col shrink-0 overflow-y-auto bg-sidebar text-sidebar-foreground",
        className
      )}
    >
      <div className="border-b border-sidebar-border px-3 py-5">
        <Link href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.logo}
            alt="Cameroon Tribune"
            className="block h-auto w-[180px] max-w-full object-contain"
          />
        </Link>
        <div className="ml-0.5 mt-1 text-[10px] font-semibold uppercase tracking-wider text-ct-gold">
          Administration
        </div>
      </div>

      <div className="px-3 py-4">
        <nav className="space-y-5">
          {NAV_SECTIONS.map((section) => {
            const visibleItems = section.items.filter((item) => {
              const rbacSection = sidebarToRbac[item.id];
              return rbacSection ? canAccessSection(adminRole, rbacSection) : true;
            });
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.label}>
                <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">
                  {section.label}
                </div>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href ||
                      (item.href !== "/admin" && pathname.startsWith(item.href));
                    const isEditionMenu = item.id === "editions";

                    return (
                      <div key={item.id}>
                        <Link
                          href={item.href}
                          onClick={() => onNavigate?.()}
                          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${isActive
                            ? "bg-sidebar-accent text-ct-gold"
                            : "text-sidebar-foreground/65 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                            }`}
                        >
                          <Icon className="h-[18px] w-[18px] shrink-0" />
                          <span>{item.label}</span>
                          {item.id === "support" && pendingTickets > 0 ? (
                            <span className="ml-auto rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-200">
                              {pendingTickets}
                            </span>
                          ) : null}
                        </Link>

                        {isEditionMenu ? (
                          <div
                            className="ml-6 mt-1 space-y-1 rounded-lg border-l border-sidebar-border/60 pl-3"
                          >
                            {activeEditionTypes.map((type) => (
                              <Link
                                key={type.id}
                                href={`/admin/editions/${type.code}`}
                                onClick={() => {
                                  setAdminEditionTypeFilter(type.code);
                                  onNavigate?.();
                                }}
                                className={cn(
                                  "flex w-full items-center rounded-md px-3 py-2 text-left text-xs font-medium transition",
                                  pathname === `/admin/editions/${type.code}`
                                    ? "bg-sidebar-accent/80 text-ct-gold shadow-sm"
                                    : "text-sidebar-foreground/55 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
                                )}
                              >
                                {type.name}
                              </Link>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-sidebar-border pt-4">
          <div className="mb-2 space-y-0.5">
            <Link
              href="/admin/corbeille"
              onClick={() => onNavigate?.()}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                pathname === "/admin/corbeille"
                  ? "bg-red-900/20 text-red-400 shadow-sm"
                  : "text-sidebar-foreground/50 hover:bg-red-900/10 hover:text-red-300"
              )}
            >
              <Trash2 className="h-[18px] w-[18px]" />
              <div className="flex flex-1 items-center justify-between">
                <span>Corbeille</span>
                {(trashedEditionsCount + trashedSubscribersCount) > 0 && (
                  <span className="rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-400">
                    {trashedEditionsCount + trashedSubscribersCount}
                  </span>
                )}
              </div>
            </Link>
          </div>

          <div className="mb-3 flex items-center gap-3 px-3 pt-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-ct-gold/20 text-xs font-bold text-ct-gold">
              {(currentAdmin?.name || "SA")
                .split(" ")
                .map((chunk) => chunk[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-sidebar-foreground">
                {currentAdmin?.name || "Super Admin"}
              </div>
              <div className="truncate text-[10px] text-sidebar-foreground/50">
                {currentAdmin?.email || "admin@cameroontribune.cm"}
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/50 transition-all duration-200 hover:bg-red-900/20 hover:text-red-300"
          >
            <LogOut className="h-[18px] w-[18px]" />
            <span>Deconnexion</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
