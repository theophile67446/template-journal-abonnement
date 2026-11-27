"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, FileText, BookOpen, Users, Newspaper,
  AlertTriangle, BookMarked, Video, Star, Briefcase,
  ShoppingBag, LogOut, ChevronRight,
  Building2, Tag, Megaphone, MessageSquare, Scale, LayoutTemplate, Images,
  Sparkles, Flame, Phone, HelpCircle, Archive,
  BarChart3, ExternalLink, Settings, CreditCard, Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SPONSORED_ARTICLES_CLIENT_ENABLED } from "@/lib/sponsoredFlags";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  exact?: boolean;
  hidden?: boolean;
  external?: boolean;
}

const NAV: { label: string; items: NavItem[] }[] = [
  {
    label: "Tableau de bord",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Éditorial",
    items: [
      { href: "/admin/articles", label: "Articles", icon: FileText },
      { href: "/admin/rubriques", label: "Rubriques", icon: BookOpen },
      { href: "/admin/categories", label: "Catégories", icon: Tag },
      { href: "/admin/auteurs", label: "Auteurs", icon: Users },
      { href: "/admin/fact-checks", label: "Fact-checks", icon: Newspaper },
      { href: "/admin/commentaires", label: "Commentaires", icon: MessageSquare },
    ],
  },
  {
    label: "Kiosque & Multimédia",
    items: [
      { href: "/admin/editions", label: "Éditions PDF", icon: BookMarked },
      { href: "/admin/multimedia", label: "Multimédia", icon: Video },
      { href: "/admin/mediatheque", label: "Médiathèque", icon: Images },
      { href: "/admin/archives/collections", label: "Archives", icon: Archive },
    ],
  },
  {
    label: "Données",
    items: [
      { href: "/admin/personnalites", label: "Personnalités", icon: Star },
      { href: "/admin/emplois", label: "Emplois", icon: Briefcase, hidden: true },
      { href: "/admin/marches-publics", label: "Marchés publics", icon: ShoppingBag, hidden: true },
      { href: "/admin/annonces-legales", label: "Annonces légales", icon: Scale, hidden: true },
      { href: "/admin/gouvernement", label: "Gouvernement", icon: Building2 },
    ],
  },
  {
    label: "Plateforme",
    items: [
      { href: "/admin/pages-institutionnelles", label: "Pages institutionnelles", icon: LayoutTemplate },
      { href: "/admin/contact/messages",  label: "Messages contact",  icon: MessageSquare },
      { href: "/admin/contact/services",  label: "Services contact",  icon: Phone },
      { href: "/admin/contact/faq",       label: "FAQ",               icon: HelpCircle },
      { href: "/admin/parametres",        label: "Paramètres",        icon: Settings },
    ],
  },
  {
    label: "Abonnés CT",
    items: [
      { href: "/admin/abonnes",        label: "Abonnés",     icon: Users },
      { href: "/admin/abonnements",    label: "Abonnements", icon: CreditCard },
      { href: "/admin/forfaits",       label: "Forfaits",    icon: Layers },
    ],
  },
  {
    label: "Newsletter",
    items: [
      { href: "/admin/newsletter", label: "Newsletter", icon: Newspaper },
    ],
  },
];

// ---------------------------------------------------------------------------
// Section Pub & Sponsoring — 3 entrées de premier niveau
// ---------------------------------------------------------------------------

const PUB_SPONSORING_NAV: NavItem[] = [
  { href: "/admin/publicites",           label: "Publicités",  icon: Megaphone },
  { href: "/admin/articles-sponsorises/tableau-de-bord", label: "Sponsoring",  icon: Sparkles },
  { href: "/admin/annonceurs",           label: "Annonceurs",  icon: Building2 },
];

const ACTUALITE_CHAUDE_NAV: NavItem[] = [
  { href: "/admin/actualite-chaude/breaking-news", label: "Breaking News", icon: AlertTriangle },
];

interface Props {
  firstname: string;
  email: string;
  badges?: Record<string, number>;
}

export default function AdminSidebar({ firstname, email, badges = {} }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/connexion");
  }

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-ct-anthracite flex flex-col z-40">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <img
            src="https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png"
            alt="Cameroon Tribune"
            className="h-8 w-auto object-contain shrink-0"
          />
          <p className="text-white/50 text-xs leading-tight">Admin éditorial</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto sidebar-scroll px-3 py-4 space-y-6">
        {NAV.map((section) => (
          <div key={section.label}>
            <p className="text-white/40 text-xs font-semibold uppercase tracking-wider px-3 mb-2">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items.filter((item) => !item.hidden).map((item) => {
                const active = !item.external && isActive(item.href, item.exact);
                return (
                  <li key={item.href}>
                    {item.external ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn("sidebar-nav-link", "inactive")}
                      >
                        <item.icon size={16} />
                        <span className="flex-1">{item.label}</span>
                        <ExternalLink size={11} className="opacity-40" />
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        className={cn("sidebar-nav-link", active ? "active" : "inactive")}
                      >
                        <item.icon size={16} />
                        <span className="flex-1">{item.label}</span>
                        {badges[item.href] > 0 ? (
                          <span className="bg-[#d63638] text-white text-[9px] font-bold min-w-[16px] h-4 rounded-full flex items-center justify-center px-1 leading-none tabular-nums">
                            {badges[item.href] > 99 ? "99+" : badges[item.href]}
                          </span>
                        ) : (
                          active && <ChevronRight size={12} className="opacity-40" />
                        )}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {/* Actualité chaude (CT-DOC-BREAKING-001 §M5) */}
        <div>
          <p className="text-white/40 text-xs font-semibold uppercase tracking-wider px-3 mb-2 flex items-center gap-1.5">
            <Flame size={12} className="text-orange-400" />
            Actualité chaude
          </p>
          <ul className="space-y-0.5">
            {ACTUALITE_CHAUDE_NAV.map((item) => {
              const active = pathname.startsWith("/admin/actualite-chaude/");
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "sidebar-nav-link",
                      active ? "active" : "inactive"
                    )}
                  >
                    <item.icon size={16} />
                    <span className="flex-1">{item.label}</span>
                    {badges[item.href] > 0 ? (
                      <span className="bg-[#d63638] text-white text-[9px] font-bold min-w-[16px] h-4 rounded-full flex items-center justify-center px-1 leading-none tabular-nums">
                        {badges[item.href] > 99 ? "99+" : badges[item.href]}
                      </span>
                    ) : (
                      active && <ChevronRight size={12} className="opacity-40" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Pub & Sponsoring */}
        <div>
          <p className="text-white/40 text-xs font-semibold uppercase tracking-wider px-3 mb-2">
            Pub & Sponsoring
          </p>
          <ul className="space-y-0.5">
            {PUB_SPONSORING_NAV.filter(
              (item) =>
                SPONSORED_ARTICLES_CLIENT_ENABLED ||
                !item.href.startsWith("/admin/articles-sponsorises")
            ).map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "sidebar-nav-link",
                      active ? "active" : "inactive"
                    )}
                  >
                    <item.icon size={16} />
                    <span className="flex-1">{item.label}</span>
                    {badges[item.href] > 0 ? (
                      <span className="bg-[#d63638] text-white text-[9px] font-bold min-w-[16px] h-4 rounded-full flex items-center justify-center px-1 leading-none tabular-nums">
                        {badges[item.href] > 99 ? "99+" : badges[item.href]}
                      </span>
                    ) : (
                      active && <ChevronRight size={12} className="opacity-40" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* User footer */}
      <div className="px-3 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-ct-green/20 flex items-center justify-center shrink-0">
            <span className="text-ct-green text-xs font-bold uppercase">
              {firstname?.charAt(0) ?? "A"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-medium truncate">{firstname}</p>
            <p className="text-white/50 text-xs truncate">{email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="sidebar-nav-link inactive w-full hover:text-ct-red/80"
        >
          <LogOut size={16} />
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>
  );
}
