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
import UserSidebar from "@/components/UserSidebar";
import { useApp } from "@/contexts/AppContext";
import UserDashboard from "@/components/pages/user/UserDashboard";
import PDFReader from "@/components/pages/user/PDFReader";
import UserBilling from "@/components/pages/user/UserBilling";
import UserDevices from "@/components/pages/user/UserDevices";
import UserKiosk from "@/components/pages/user/UserKiosk";
import UserNotifications from "@/components/pages/user/UserNotifications";
import UserProfile from "@/components/pages/user/UserProfile";
import UserSubscription from "@/components/pages/user/UserSubscription";
import UserSupport from "@/components/pages/user/UserSupport";

const TITLES: Record<string, string> = {
  dashboard: "Espace abonne",
  kiosk: "Kiosque numerique",
  subscription: "Mon abonnement",
  billing: "Facturation",
  profile: "Mon profil",
  devices: "Mes appareils",
  notifications: "Notifications",
  support: "Support & assistance",
};

export default function UserPanel() {
  const { userSection, setView, readingEdition, currentSubscriber, currentNotifications, setUserSection } =
    useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (readingEdition) {
    return <PDFReader />;
  }

  function renderContent() {
    switch (userSection) {
      case "kiosk":
        return <UserKiosk />;
      case "profile":
        return <UserProfile />;
      case "devices":
        return <UserDevices />;
      case "subscription":
        return <UserSubscription />;
      case "billing":
        return <UserBilling />;
      case "notifications":
        return <UserNotifications />;
      case "support":
        return <UserSupport />;
      default:
        return <UserDashboard />;
    }
  }

  return (
    <div className="flex min-h-screen bg-background lg:h-screen">
      <UserSidebar className="hidden lg:flex" />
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
                  <SheetTitle>Navigation abonne</SheetTitle>
                  <SheetDescription>Acces rapide a votre espace personnel.</SheetDescription>
                </SheetHeader>
                <UserSidebar className="h-full w-full" onNavigate={() => setMobileNavOpen(false)} />
              </SheetContent>
            </Sheet>
            <h1 className="text-xl font-bold text-foreground">
              {TITLES[userSection] || "Espace abonne"}
            </h1>
            <div className="hidden lg:block">
              <p className="text-xs text-muted-foreground">
                {currentSubscriber
                  ? `${currentSubscriber.name} • Statut ${currentSubscriber.status}`
                  : "Session de demonstration"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setView("admin")}
              className="gap-1.5 border-ct-green/20 text-xs font-semibold text-ct-green hover:bg-ct-green/5"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Vue Admin
            </Button>
            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => setUserSection("notifications")}
              >
                <Bell className="h-5 w-5" />
              </Button>
              {currentNotifications.some((item) => !item.read) && (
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
