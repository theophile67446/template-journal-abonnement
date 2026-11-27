import { useApp } from "@/contexts/AppContext";
import { ASSETS, getInitials } from "@/lib/data";
import { cn } from "@/lib/utils";
import {
  Bell,
  BookOpen,
  CreditCard,
  FileText,
  Headphones,
  LayoutDashboard,
  LogOut,
  Monitor,
  User,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Accueil", icon: LayoutDashboard },
  { id: "kiosk", label: "Kiosque", icon: BookOpen },
  { id: "subscription", label: "Mon Abonnement", icon: CreditCard },
  { id: "billing", label: "Facturation", icon: FileText },
  { id: "profile", label: "Mon Profil", icon: User },
  { id: "devices", label: "Appareils", icon: Monitor },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "support", label: "Support", icon: Headphones },
];

type UserSidebarProps = {
  className?: string;
  onNavigate?: () => void;
};

export default function UserSidebar({ className, onNavigate }: UserSidebarProps) {
  const {
    userSection,
    setUserSection,
    currentSubscriber,
    currentNotifications,
    logout,
  } = useApp();
  const unreadCount = currentNotifications.filter((item) => !item.read).length;

  return (
    <aside className={cn("flex h-screen w-[260px] shrink-0 flex-col border-r border-border bg-white", className)}>
      <div className="border-b border-border px-6 py-5">
        <img src={ASSETS.logo} alt="Cameroon Tribune" className="h-10 object-contain" />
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
        {NAV_ITEMS.map((item) => {
          const isActive = userSection === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => {
                setUserSection(item.id);
                onNavigate?.();
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${isActive
                  ? "bg-ct-green text-white shadow-sm"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span>{item.label}</span>
              {item.id === "notifications" && unreadCount > 0 && (
                <span
                  className={`ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-bold ${isActive ? "bg-white/20 text-white" : "bg-red-100 text-red-600"
                    }`}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-border px-3 py-4">
        <button
          onClick={() => {
            logout();
            onNavigate?.();
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-all duration-200 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-[18px] w-[18px]" />
          <span>Deconnexion</span>
        </button>
      </div>
    </aside>
  );
}
