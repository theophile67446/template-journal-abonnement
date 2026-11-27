"use client";

import { useState } from "react";
import { ArrowLeftRight, Bell, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import AdminSidebar from "@/components/AdminSidebar";
import { useApp } from "@/contexts/AppContext";
import AdminAnalytics from "@/components/pages/admin/AdminAnalytics";
import AdminCampaigns from "@/components/pages/admin/AdminCampaigns";
import AdminDashboard from "@/components/pages/admin/AdminDashboard";
import AdminEditionTypes from "@/components/pages/admin/AdminEditionTypes";
import AdminEditions from "@/components/pages/admin/AdminEditions";
import AdminLogs from "@/components/pages/admin/AdminLogs";
import AdminNotifications from "@/components/pages/admin/AdminNotifications";
import AdminSettings from "@/components/pages/admin/AdminSettings";
import AdminSubscribers from "@/components/pages/admin/AdminSubscribers";
import AdminSubscriptions from "@/components/pages/admin/AdminSubscriptions";
import AdminSupport from "@/components/pages/admin/AdminSupport";

const TITLES: Record<string, string> = {
  dashboard: "Tableau de bord",
  editions: "Gestion des editions",
  "edition-types": "Types d'editions",
  subscribers: "Gestion des abonnes",
  subscriptions: "Gestion des abonnements",
  notifications: "Notifications",
  campaigns: "Campagnes email",
  analytics: "Analytics & statistiques",
  support: "Support abonnes",
  logs: "Logs & audit",
  settings: "Parametres",
};

export default function AdminPanel() {
  const {
    adminSection,
    adminEditionTypeFilter,
    editionTypes,
    setView,
    currentAdmin,
    notificationBatches,
    setAdminSection,
  } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const firstActiveEditionType = editionTypes.find((type) => type.active) ?? editionTypes[0] ?? null;
  const editionFilterLabel =
    adminEditionTypeFilter === "all"
      ? firstActiveEditionType?.name ?? "Type non defini"
      : editionTypes.find((type) => type.code === adminEditionTypeFilter)?.name ?? adminEditionTypeFilter;

  function renderContent() {
    switch (adminSection) {
      case "editions":
        return <AdminEditions />;
      case "edition-types":
        return <AdminEditionTypes />;
      case "subscribers":
        return <AdminSubscribers />;
      case "subscriptions":
        return <AdminSubscriptions />;
      case "notifications":
        return <AdminNotifications />;
      case "campaigns":
        return <AdminCampaigns />;
      case "analytics":
        return <AdminAnalytics />;
      case "support":
        return <AdminSupport />;
      case "logs":
        return <AdminLogs />;
      case "settings":
        return <AdminSettings />;
      default:
        return <AdminDashboard />;
    }
  }

  return (
    <div className="flex min-h-screen bg-background lg:h-screen">
      <AdminSidebar className="hidden lg:flex" />
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex min-h-16 shrink-0 items-center justify-between border-b border-border bg-card px-4 py-3 lg:px-8">
          <div className="flex items-center gap-3">
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="lg:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px] p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Navigation administration</SheetTitle>
                  <SheetDescription>Acces rapide aux modules du back-office.</SheetDescription>
                </SheetHeader>
                <AdminSidebar className="h-full w-full" onNavigate={() => setMobileNavOpen(false)} />
              </SheetContent>
            </Sheet>
            <h1 className="text-xl font-bold text-foreground">
              {adminSection === "editions"
                ? `${TITLES[adminSection] || "Administration"} · ${editionFilterLabel}`
                : TITLES[adminSection] || "Administration"}
            </h1>
            <div className="hidden lg:block">
              <p className="text-xs text-muted-foreground">
                {currentAdmin ? `${currentAdmin.name} • ${currentAdmin.role}` : "Console admin"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setView("user")}
              className="gap-1.5 border-ct-green/20 text-xs font-semibold text-ct-green hover:bg-ct-green/5"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Vue Abonne
            </Button>
            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => setAdminSection("notifications")}
              >
                <Bell className="h-5 w-5" />
              </Button>
              {notificationBatches.length > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 lg:p-8">{renderContent()}</main>
      </div>
    </div>
  );
}
