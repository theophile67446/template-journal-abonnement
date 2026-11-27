"use client";

import { useMemo, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/contexts/AppContext";
import { ASSETS, getInitials } from "@/lib/data";
import { cn } from "@/lib/utils";
import {
  BookOpen,
  Building2,
  CreditCard,
  FileText,
  Headphones,
  LayoutDashboard,
  Monitor,
  Newspaper,
  Search,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Accueil", icon: LayoutDashboard, href: "/espace-abonne" },
  { id: "kiosk", label: "Kiosque", icon: BookOpen, href: "/espace-abonne/kiosque" },
  { id: "edition-numerique", label: "Édition numérique", icon: Newspaper, href: "/espace-abonne/edition-numerique/favoris" },
  { id: "search", label: "Recherche", icon: Search, href: "/espace-abonne/recherche" },
  { id: "subscription", label: "Mon Abonnement", icon: CreditCard, href: "/espace-abonne/abonnement" },
  { id: "billing", label: "Facturation", icon: FileText, href: "/espace-abonne/facturation" },
  { id: "devices", label: "Appareils", icon: Monitor, href: "/espace-abonne/appareils" },
  { id: "support", label: "Support", icon: Headphones, href: "/espace-abonne/support" },
];

type UserSidebarProps = {
  className?: string;
  onNavigate?: () => void;
};

export default function UserSidebar({ className, onNavigate }: UserSidebarProps) {
  const pathname = usePathname();
  const { currentSubscriber, settings, refreshData } = useApp();

  useEffect(() => {
    function handleStorage(e: StorageEvent) {
      if (e.key === "cameroon-tribune-app-ui-state") {
        refreshData();
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [refreshData]);

  const visibleNavItems = useMemo(() => {
    const base = NAV_ITEMS.filter(
      (item) => item.id !== "search" || settings.enableAdvancedSearch
    );
    const filtered = base.filter((item) => item.id !== "edition-numerique");
    if (currentSubscriber?.organizationId) {
      return [
        ...filtered.slice(0, 3),
        {
          id: "organization",
          label: "Organisation",
          icon: Building2,
          href: "/espace-abonne/organisation",
        },
        ...filtered.slice(3),
      ];
    }
    return filtered;
  }, [currentSubscriber?.organizationId, settings.enableAdvancedSearch]);

  return (
    <aside className={cn("flex h-screen w-[260px] shrink-0 flex-col border-r border-border bg-white", className)}>
      <div className="border-b border-border px-6 py-5">
        <Link href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ASSETS.logo} alt="Cameroon Tribune" className="h-10 object-contain" />
        </Link>
      </div>

      <div className="border-b border-border px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-ct-green/10 text-sm font-bold text-ct-green">
            {getInitials(currentSubscriber?.name || "Cameroon Tribune")}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-foreground">
              {currentSubscriber?.name || "Compte demonstration"}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {currentSubscriber ? `Abonne ${currentSubscriber.category}` : "Acces personnel"}
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        {visibleNavItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/espace-abonne" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => onNavigate?.()}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-ct-green text-white shadow-sm"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
