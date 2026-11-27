"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, Menu, ShieldX, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { getInitials } from "@/lib/data";

export default function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    currentSubscriber,
    currentSubscriberId,
    view,
    dataReady,
    currentNotifications,
    logout,
    sessionMustChangePassword,
    deviceAdminBlocked,
    refreshDeviceStatus,
  } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Vérifie l'état de l'appareil à chaque montage (refresh navigateur inclus)
  // Si l'appareil a été supprimé par un admin, refreshDeviceStatus déclenchera le logout
  useEffect(() => {
    if (mounted && currentSubscriberId) {
      refreshDeviceStatus().catch(() => {});
    }
  }, [mounted, currentSubscriberId, refreshDeviceStatus]);

  useEffect(() => {
    if (mounted && dataReady && !currentSubscriber && view !== "user" && !currentSubscriberId) {
      const redirect = encodeURIComponent(pathname);
      router.push(`/connexion?redirect=${redirect}`);
    }
  }, [currentSubscriber, currentSubscriberId, view, dataReady, router, mounted, pathname]);

  const needsPasswordChange =
    sessionMustChangePassword === true || currentSubscriber?.mustChangePassword === true;

  useEffect(() => {
    if (mounted && needsPasswordChange) {
      router.replace("/changer-mot-de-passe");
    }
  }, [needsPasswordChange, mounted, router]);

  if (!mounted || !currentSubscriber) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ct-green-600"></div>
      </div>
    );
  }

  const isLectureRoute = pathname.startsWith("/espace-abonne/lecture/");
  const unreadCount = currentNotifications.filter((n) => !n.read).length;
  const userName = currentSubscriber?.name || "Abonné";
  const userEmail = currentSubscriber?.email || "";
  const initials = getInitials(userName);

  if (needsPasswordChange) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ct-green-600"></div>
      </div>
    );
  }

  if (deviceAdminBlocked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
          <ShieldX className="h-10 w-10 text-red-600" />
        </div>
        <div className="max-w-sm space-y-2">
          <h1 className="text-xl font-bold text-foreground">Appareil non autorisé</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            L&apos;accès depuis cet appareil a été suspendu par un administrateur.
            Connectez-vous depuis un autre appareil ou contactez le support pour plus d&apos;informations.
          </p>
        </div>
        <button
          onClick={() => { logout(); router.push("/connexion"); }}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-foreground shadow-sm hover:bg-secondary"
        >
          <LogOut className="h-4 w-4" />
          Se déconnecter
        </button>
      </div>
    );
  }

  if (isLectureRoute) {
    return <>{children}</>;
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
                  <SheetTitle>Menu de navigation</SheetTitle>
                  <SheetDescription>
                    Accédez aux différentes sections de votre espace abonné
                  </SheetDescription>
                </SheetHeader>
                <UserSidebar className="h-full w-full" onNavigate={() => setMobileNavOpen(false)} />
              </SheetContent>
            </Sheet>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="relative"
              onClick={() => router.push("/espace-abonne/notifications")}
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-ct-gold-500 text-[10px] font-semibold text-ct-green-950">
                  {unreadCount}
                </span>
              )}
            </Button>

            {/* Profile dropdown */}
            <DropdownMenu open={profileOpen} onOpenChange={setProfileOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 p-0" sideOffset={8}>
                {/* En-tête profil utilisateur */}
                <div className="flex items-center gap-3 px-4 py-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ct-green text-sm font-bold text-white">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {userName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {userEmail}
                    </p>
                  </div>
                </div>

                <DropdownMenuSeparator className="mx-0 my-0" />

                <DropdownMenuGroup className="p-1.5">
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() => { router.push("/espace-abonne/profil"); setProfileOpen(false); }}
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                      <User className="h-4 w-4 text-foreground" />
                    </div>
                    <div className="flex flex-col items-start gap-0.5">
                      <span className="text-sm font-medium">Mon Profil</span>
                      <span className="text-xs text-muted-foreground">Gérer vos informations</span>
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() => { router.push("/espace-abonne/notifications"); setProfileOpen(false); }}
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                      <Bell className="h-4 w-4 text-foreground" />
                    </div>
                    <div className="flex flex-col items-start gap-0.5 flex-1">
                      <span className="text-sm font-medium">Notifications</span>
                      <span className="text-xs text-muted-foreground">Consultez vos alertes</span>
                    </div>
                    {unreadCount > 0 && (
                      <span className="ml-auto shrink-0 rounded-full bg-ct-gold-500 px-1.5 py-0.5 text-[10px] font-semibold text-ct-green-950">
                        {unreadCount}
                      </span>
                    )}
                  </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="mx-0 my-0" />

                <div className="p-1.5">
                  <DropdownMenuItem
                    variant="destructive"
                    className="cursor-pointer"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                      router.push("/connexion");
                    }}
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-destructive/10">
                      <LogOut className="h-4 w-4" />
                    </div>
                    <div className="flex flex-col items-start gap-0.5">
                      <span className="text-sm font-medium">Déconnexion</span>
                      <span className="text-xs text-muted-foreground">Fermer la session</span>
                    </div>
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Déconnexion mobile uniquement */}
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              title="Deconnexion"
              onClick={() => {
                logout();
                router.push("/connexion");
              }}
            >
              <LogOut className="h-4 w-4" />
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
