import { useMemo } from "react";
import { useApp } from "@/contexts/AppContext";
import { ASSETS } from "@/lib/data";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  Bell,
  CreditCard,
  Headphones,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Newspaper,
  ScrollText,
  Settings,
  Users,
} from "lucide-react";

const NAV_SECTIONS = [
  {
    label: "Principal",
    items: [
      { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
      { id: "editions", label: "Editions", icon: Newspaper },
    ],
  },
  {
    label: "Gestion",
    items: [
      { id: "subscribers", label: "Abonnes", icon: Users },
      { id: "subscriptions", label: "Abonnements", icon: CreditCard },
    ],
  },
  {
    label: "Communication",
    items: [
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "campaigns", label: "Campagnes", icon: Mail },
    ],
  },
  {
    label: "Supervision",
    items: [
      { id: "analytics", label: "Analytics", icon: BarChart3 },
      { id: "support", label: "Support", icon: Headphones },
      { id: "logs", label: "Logs & Audit", icon: ScrollText },
      { id: "settings", label: "Parametres", icon: Settings },
    ],
  },
  {
    label: "Parametrage editorial",
    items: [{ id: "edition-types", label: "Types d'editions", icon: Layers }],
  },
];

type AdminSidebarProps = {
  className?: string;
  onNavigate?: () => void;
};

export default function AdminSidebar({ className, onNavigate }: AdminSidebarProps) {
  const {
    adminSection,
    setAdminSection,
    adminEditionTypeFilter,
    setAdminEditionTypeFilter,
    editionTypes,
    currentAdmin,
    logout,
    supportTickets,
  } = useApp();
  const pendingTickets = supportTickets.filter((ticket) => ticket.status !== "résolu").length;
  const activeEditionTypes = useMemo(
    () => editionTypes.filter((type) => type.active),
    [editionTypes]
  );

  return (
    <aside
      className={cn(
        "flex h-screen w-[260px] flex-col shrink-0 overflow-y-auto bg-sidebar text-sidebar-foreground",
        className
      )}
    >
      <div className="border-b border-sidebar-border px-3 py-5">
        <img
          src={ASSETS.logo}
          alt="Cameroon Tribune"
          className="block h-auto w-[180px] max-w-full object-contain"
        />
        <div className="ml-0.5 mt-1 text-[10px] font-semibold uppercase tracking-wider text-ct-gold">
          Administration
        </div>
      </div>

      <div className="px-3 py-4">
        <nav className="space-y-5">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">
                {section.label}
              </div>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = adminSection === item.id;
                  const isEditionMenu = item.id === "editions";

                  return (
                    <div key={item.id}>
                      <button
                        onClick={() => {
                          if (isEditionMenu) {
                            setAdminSection("editions");
                            setAdminEditionTypeFilter((previous) => {
                              if (previous !== "all") {
                                return previous;
                              }
                              return activeEditionTypes[0]?.code ?? "all";
                            });
                          } else {
                            setAdminSection(item.id);
                          }
                          onNavigate?.();
                        }}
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
                      </button>

                      {isEditionMenu ? (
                        <div
                          className="ml-6 mt-1 space-y-1 rounded-lg border-l border-sidebar-border/60 pl-3"
                        >
                          {activeEditionTypes.map((type) => (
                            <button
                              key={type.id}
                              onClick={() => {
                                setAdminSection("editions");
                                setAdminEditionTypeFilter(type.code);
                                onNavigate?.();
                              }}
                              className={cn(
                                "flex w-full items-center rounded-md px-3 py-2 text-left text-xs font-medium transition",
                                adminSection === "editions" && adminEditionTypeFilter === type.code
                                  ? "bg-sidebar-accent/80 text-ct-gold shadow-sm"
                                  : "text-sidebar-foreground/55 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
                              )}
                            >
                              {type.name}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-6 border-t border-sidebar-border pt-4">
          <div className="mb-3 flex items-center gap-3 px-3">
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
            onClick={() => {
              logout();
              onNavigate?.();
            }}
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
