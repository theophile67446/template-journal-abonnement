"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Menu } from "lucide-react";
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

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { currentAdmin, notificationBatches } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !currentAdmin) {
      router.push("/connexion");
    }
  }, [currentAdmin, router, mounted]);

  if (!mounted || !currentAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ct-green-600"></div>
      </div>
    );
  }

  const pendingNotifications = notificationBatches.length;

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
                  <SheetTitle>Menu administration</SheetTitle>
                  <SheetDescription>
                    Accédez aux différentes sections du panneau d'administration
                  </SheetDescription>
                </SheetHeader>
                <AdminSidebar onNavigate={() => setMobileNavOpen(false)} />
              </SheetContent>
            </Sheet>
            <h1 className="text-lg font-semibold text-foreground">
              Administration
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="relative"
              onClick={() => router.push("/admin/notifications")}
            >
              <Bell className="h-5 w-5" />
              {pendingNotifications > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-ct-gold-500 text-[10px] font-semibold text-ct-green-950">
                  {pendingNotifications}
                </span>
              )}
            </Button>
          </div>
        </header>
        <main className="flex-1 overflow-auto px-4 py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
