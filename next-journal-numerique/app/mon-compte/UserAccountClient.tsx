"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  User, CreditCard, Bookmark, Lock, Bell, Clock, Download,
  ChevronRight, LogOut, FileText, Newspaper, Layers,
  Crown, CheckCircle2, Eye, EyeOff, Trash2, ToggleLeft, ToggleRight,
  Edit3, Shield, Smartphone, Monitor, Globe, AlertCircle,
  Calendar, TrendingUp, Check, Search, Loader2, X, Library,
  Phone, Mail, MapPin,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { performClientLogout } from "@/lib/auth-client";
import { useFavorites } from "@/hooks/useFavorites";
import { useReadingHistory } from "@/hooks/useReadingHistory";
import { useAccountExtras } from "@/hooks/useAccountExtras";
import KiosqueReader from "@/components/KiosqueReader";
import { getPurchasedEditionIds, subscribeToEditionAccess } from "@/lib/editionAccess";
import type { Edition } from "@/lib/kiosqueData";

/* ─── types ─── */

type TabId =
  | "dashboard"
  | "library"
  | "profile"
  | "subscription"
  | "saved"
  | "history"
  | "notifications"
  | "security"
  | "invoices";

interface ProfileData {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  city?: string | null;
  country?: string | null;
  accountStatus: string;
  registeredAt?: string | null;
  subscription?: {
    status: string;
    planCode?: string | null;
    planLabel?: string | null;
    coversDigital?: boolean;
    coversPdf?: boolean;
    startDate?: string | null;
    endDate?: string | null;
    nextBillingDate?: string | null;
    priceMonthly?: number | null;
    paymentMethod?: string | null;
    autoRenewal?: boolean;
  } | null;
}

/* ─── helpers ─── */

function fmtDate(d?: string | number | null) {
  if (d == null || d === "") return "Non renseigne";
  try {
    return new Date(d).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return String(d);
  }
}

function fmtAmount(v?: string | number | null) {
  if (v == null || v === "") return "N/A";
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (isNaN(n)) return String(v);
  return n.toLocaleString("fr-FR") + " FCFA";
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/* ─── constants ─── */

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "dashboard", label: "Tableau de bord", icon: TrendingUp },
  { id: "library", label: "Mon Kiosque", icon: Library },
  { id: "profile", label: "Mon profil", icon: User },
  { id: "subscription", label: "Abonnement", icon: Crown },
  { id: "saved", label: "Articles sauvegardes", icon: Bookmark },
  { id: "history", label: "Historique de lecture", icon: Clock },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Securite", icon: Lock },
  { id: "invoices", label: "Factures et paiements", icon: FileText },
];

const NOTIF_PREFS = [
  { id: "breaking", label: "Alertes Breaking News", desc: "Notifications pour les informations urgentes", default: true },
  { id: "daily", label: "Newsletter quotidienne", desc: "L'essentiel de l'actualite chaque matin a 6h", default: true },
  { id: "weekly", label: "Resume hebdomadaire", desc: "Les articles les plus lus de la semaine", default: false },
  { id: "politique", label: "Politique", desc: "Alertes sur l'actualite politique nationale", default: true },
  { id: "economie", label: "Economie", desc: "Alertes sur l'actualite economique", default: false },
  { id: "international", label: "International", desc: "Alertes sur l'actualite internationale", default: true },
  { id: "sports", label: "Sports", desc: "Resultats et actualites sportives", default: false },
  { id: "promo", label: "Offres et promotions", desc: "Offres speciales abonnement et evenements", default: true },
];

const RUBRIQUES = ["Politique", "Economie", "Societe", "International", "Regions", "Sports", "Culture", "Editorial", "Presidentiel"];

/* ─── component ─── */

interface Props {
  userId: string;
  userEmail: string;
  allEditions: Edition[];
}

export default function UserAccountClient({ userId: _userId, userEmail, allEditions }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  /* profile edit */
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editCountry, setEditCountry] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  /* password */
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);

  /* UI */
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [savedFilter, setSavedFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [notifState, setNotifState] = useState<Record<string, boolean>>(
    Object.fromEntries(NOTIF_PREFS.map((n) => [n.id, n.default]))
  );

  /* kiosque */
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const [selectedEdition, setSelectedEdition] = useState<Edition | null>(null);
  const [libraryRefreshKey, setLibraryRefreshKey] = useState(0);

  /* hooks */
  const { favorites, count: favCount, removeFavorite } = useFavorites();
  const { articleHistory } = useReadingHistory();
  const { invoices, payments, devices, loading: extLoading } = useAccountExtras();

  /* purchased editions */
  const purchasedEditions = useMemo(() => {
    const ids = new Set(getPurchasedEditionIds());
    return allEditions.filter((e) => ids.has(e.id));
  }, [libraryRefreshKey, allEditions]);

  useEffect(() => {
    return subscribeToEditionAccess(() => setLibraryRefreshKey((k) => k + 1));
  }, []);

  /* load profile */
  useEffect(() => {
    fetch("/api/user/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.subscriber) {
          setProfile(d.subscriber);
          setEditName(d.subscriber.name ?? "");
          setEditPhone(d.subscriber.phone ?? "");
          setEditCity(d.subscriber.city ?? "");
          setEditCountry(d.subscriber.country ?? "");
        }
      })
      .catch(() => {})
      .finally(() => setLoadingProfile(false));
  }, []);

  function flash(msg: string, type: "ok" | "err" = "ok") {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 4500);
  }

  async function saveProfile() {
    setSavingProfile(true);
    const res = await fetch("/api/user/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName, phone: editPhone }),
    });
    const d = await res.json().catch(() => null);
    setSavingProfile(false);
    if (res.ok && d?.ok) {
      setProfile((p) =>
        p ? { ...p, name: editName, phone: editPhone || null, city: editCity || null, country: editCountry || null } : p
      );
      setEditingProfile(false);
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } else {
      flash(d?.error ?? "Erreur lors de la mise a jour.", "err");
    }
  }

  async function changePwd(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPwd) { flash("Veuillez saisir votre mot de passe actuel.", "err"); return; }
    if (!newPwd || newPwd.length < 8) { flash("Le nouveau mot de passe doit contenir au moins 8 caracteres.", "err"); return; }
    if (newPwd !== confirmPwd) { flash("Les mots de passe ne correspondent pas.", "err"); return; }
    setSavingPwd(true);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPassword: newPwd }),
    });
    setSavingPwd(false);
    if (res.ok) {
      setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
      setPasswordChanged(true);
      setTimeout(() => setPasswordChanged(false), 3000);
    } else {
      flash("Erreur lors du changement de mot de passe.", "err");
    }
  }

  const sub = profile?.subscription;
  const isSubActive = sub?.status === "actif";

  const tabBadges: Partial<Record<TabId, number>> = {
    library: purchasedEditions.length > 0 ? purchasedEditions.length : undefined,
    saved: favCount > 0 ? favCount : undefined,
  };

  const displayName = profile?.name ?? userEmail;
  const displayInitials = profile?.name ? initials(profile.name) : (userEmail[0] ?? "?").toUpperCase();

  if (loadingProfile) {
    return (
      <>
        <Header />
        <main className="min-h-screen flex items-center justify-center bg-[#F5F5F2]">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </main>
        <Footer />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F2] flex flex-col">
      <Header />

      <main className="flex-1">

        {/* Breadcrumb */}
        <div className="bg-white border-b border-gray-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-3">
            <nav className="flex items-center gap-2 text-xs text-[#667085]">
              <Link href="/" className="hover:text-[#0A8A43] transition-colors">Accueil</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-[#1D2939] font-medium">Mon compte</span>
            </nav>
          </div>
        </div>

        {/* Hero banner */}
        <div className="bg-gradient-to-r from-[#066833] to-[#0A8A43] relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/3" />
            <div className="absolute bottom-0 left-1/4 w-64 h-64 bg-white/5 rounded-full translate-y-1/2" />
          </div>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8 relative">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="relative group">
                <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm border-2 border-white/40 flex items-center justify-center text-white text-2xl font-black select-none">
                  {displayInitials}
                </div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h1 className="text-2xl font-black text-white">{displayName}</h1>
                  {isSubActive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A]/20 text-[#E8C21A] text-[10px] font-bold rounded">
                      <Crown className="w-3 h-3" />
                      {(sub?.planLabel ?? sub?.planCode ?? "ABONNE").toUpperCase()}
                    </span>
                  )}
                </div>
                <p className="text-green-100 text-sm">
                  {profile?.registeredAt ? `Membre depuis ${fmtDate(profile.registeredAt)}` : profile?.email ?? userEmail}
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-3">
                <Link
                  href="/kiosque"
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-sm font-bold rounded-lg border border-white/20 transition-colors flex items-center gap-2"
                >
                  <Newspaper className="w-4 h-4" /> Kiosque
                </Link>
                <a
                  href="https://www.offresopecam.online/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-[#E8C21A] hover:bg-[#D4B118] text-[#1D2939] text-sm font-bold rounded-lg transition-colors flex items-center gap-2"
                >
                  <Crown className="w-4 h-4" /> Gerer l&apos;abonnement
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile tabs */}
        <div className="lg:hidden bg-white border-b border-gray-200 overflow-x-auto">
          <div className="flex px-4 gap-1 py-2">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const badge = tabBadges[tab.id];
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0 ${
                    active ? "bg-[#0A8A43] text-white" : "text-[#475467] hover:bg-gray-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                  {badge != null && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${active ? "bg-white/20 text-white" : "bg-gray-200 text-gray-600"}`}>
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

            {/* ═══ SIDEBAR ═══ */}
            <aside className="hidden lg:block lg:col-span-3">
              <nav className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm sticky top-20">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const badge = tabBadges[tab.id];
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-5 py-3.5 text-sm font-medium text-left border-l-[3px] transition-all ${
                        active
                          ? "border-[#0A8A43] bg-[#F0FFF4] text-[#0A8A43]"
                          : "border-transparent text-[#475467] hover:bg-gray-50 hover:text-[#1D2939]"
                      }`}
                    >
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      <span className="flex-1">{tab.label}</span>
                      {badge != null && (
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active ? "bg-[#0A8A43] text-white" : "bg-gray-200 text-gray-600"}`}>
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
                <div className="border-t border-gray-200">
                  <button
                    onClick={() => performClientLogout({ redirectTo: "/" })}
                    className="w-full flex items-center gap-3 px-5 py-3.5 text-sm font-medium text-[#F21F26] hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Se deconnecter
                  </button>
                </div>
              </nav>
            </aside>

            {/* ═══ MAIN CONTENT ═══ */}
            <div className="lg:col-span-9 space-y-6">

              {/* Notice globale */}
              {notice && (
                <div className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm border ${
                  notice.type === "ok" ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-800"
                }`}>
                  {notice.type === "ok" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                  <span className="flex-1">{notice.msg}</span>
                  <button onClick={() => setNotice(null)} className="opacity-50 hover:opacity-100"><X className="w-4 h-4" /></button>
                </div>
              )}

              {/* ─── TABLEAU DE BORD ─── */}
              {activeTab === "dashboard" && (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: "Articles lus", value: String(articleHistory.length), sub: "ce mois", icon: Eye, color: "#0A8A43" },
                      { label: "Sauvegardes", value: String(favCount), sub: "articles", icon: Bookmark, color: "#1FA9E1" },
                      { label: "Abonnement", value: isSubActive ? "Actif" : "Inactif", sub: sub?.planLabel ?? sub?.planCode ?? "Aucun plan", icon: Crown, color: "#E8C21A" },
                      {
                        label: "Prochain paiement",
                        value: sub?.nextBillingDate ? new Date(sub.nextBillingDate).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "N/A",
                        sub: sub?.priceMonthly ? fmtAmount(sub.priceMonthly) : "",
                        icon: Calendar,
                        color: "#066833",
                      },
                    ].map((stat) => (
                      <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-sm transition-shadow">
                        <div className="flex items-center justify-between mb-3">
                          <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: stat.color + "15" }}>
                            <stat.icon className="w-4 h-4" style={{ color: stat.color }} />
                          </div>
                        </div>
                        <p className="text-2xl font-black text-[#1D2939]">{stat.value}</p>
                        <p className="text-xs text-[#667085] mt-0.5">{stat.sub}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Lectures recentes */}
                    <div className="bg-white rounded-xl border border-gray-200 p-5">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-[#1D2939] flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#667085]" /> Lectures recentes
                        </h3>
                        <button onClick={() => setActiveTab("history")} className="text-xs text-[#0A8A43] font-bold hover:underline">Tout voir</button>
                      </div>
                      {articleHistory.length === 0 ? (
                        <p className="text-xs text-[#667085] py-6 text-center">Aucun article lu recemment.</p>
                      ) : (
                        <div className="space-y-3">
                          {articleHistory.slice(0, 4).map((item) => (
                            <Link key={item.articleSlug} href={`/article/${item.articleSlug}`} className="flex items-start gap-3 group">
                              <div className="w-1 h-10 rounded-full flex-shrink-0 mt-0.5 bg-[#0A8A43]" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-[#1D2939] group-hover:text-[#0A8A43] transition-colors line-clamp-1">{item.articleTitle}</p>
                                <p className="text-[10px] text-[#667085] mt-0.5">{fmtDate(item.readAt)}</p>
                              </div>
                              {item.progress < 100 && (
                                <span className="text-[10px] font-bold text-[#E8C21A] bg-[#E8C21A]/10 px-1.5 py-0.5 rounded flex-shrink-0">{item.progress}%</span>
                              )}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Articles sauvegardes */}
                    <div className="bg-white rounded-xl border border-gray-200 p-5">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-[#1D2939] flex items-center gap-2">
                          <Bookmark className="w-4 h-4 text-[#667085]" /> Articles sauvegardes
                        </h3>
                        <button onClick={() => setActiveTab("saved")} className="text-xs text-[#0A8A43] font-bold hover:underline">Tout voir</button>
                      </div>
                      {favorites.length === 0 ? (
                        <p className="text-xs text-[#667085] py-6 text-center">Aucun article sauvegarde.</p>
                      ) : (
                        <div className="space-y-3">
                          {favorites.slice(0, 4).map((f) => (
                            <Link key={f.slug || f.id} href={f.slug ? `/article/${f.slug}` : "#"} className="flex items-start gap-3 group">
                              <Bookmark className="w-3.5 h-3.5 text-[#0A8A43] flex-shrink-0 mt-1" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-[#1D2939] group-hover:text-[#0A8A43] transition-colors line-clamp-1">{f.title}</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  {f.rubric && <span className="text-[10px] font-bold text-[#667085]">{f.rubric}</span>}
                                  {f.isPremium && <Crown className="w-2.5 h-2.5 text-[#E8C21A]" />}
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Banniere abonnement */}
                  {isSubActive ? (
                    <div className="bg-gradient-to-r from-[#066833] to-[#0A8A43] rounded-xl p-6 text-white relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none" />
                      <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Crown className="w-5 h-5 text-[#E8C21A]" />
                            <span className="text-sm font-bold text-green-200">{(sub?.planLabel ?? sub?.planCode ?? "ABONNEMENT").toUpperCase()}</span>
                          </div>
                          <p className="text-lg font-bold mb-1">
                            {[sub?.coversDigital && "Articles Premium", sub?.coversPdf && "Journal Numerique"].filter(Boolean).join(" + ")}
                          </p>
                          <p className="text-green-200 text-sm">
                            {sub?.nextBillingDate ? `Prochain renouvellement le ${fmtDate(sub.nextBillingDate)}` : sub?.endDate ? `Expire le ${fmtDate(sub.endDate)}` : ""}
                            {sub?.priceMonthly ? ` — ${fmtAmount(sub.priceMonthly)}/mois` : ""}
                          </p>
                        </div>
                        <button
                          onClick={() => setActiveTab("subscription")}
                          className="px-5 py-2.5 bg-white/15 hover:bg-white/25 text-white font-bold text-sm rounded-lg border border-white/20 transition-colors flex-shrink-0"
                        >
                          Gerer
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-8 text-center">
                      <Crown className="w-10 h-10 text-[#E8C21A] mx-auto mb-3" />
                      <h3 className="text-base font-bold text-[#1D2939] mb-1">Aucun abonnement actif</h3>
                      <p className="text-sm text-[#667085] mb-4">Acces aux articles premium, journal numerique et archives.</p>
                      <a
                        href="https://www.offresopecam.online/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors"
                      >
                        <Crown className="w-4 h-4" /> Decouvrir nos offres
                      </a>
                    </div>
                  )}
                </>
              )}

              {/* ─── MON KIOSQUE ─── */}
              {activeTab === "library" && (
                <div className="space-y-6">
                  <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                      <div>
                        <h2 className="text-xl font-black text-[#1D2939]">Ma Bibliotheque Numerique</h2>
                        <p className="text-sm text-[#667085]">Acces a vos editions achetees et abonnements.</p>
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                        <input
                          type="text"
                          placeholder="Rechercher par date ou numero..."
                          className="pl-10 pr-4 py-2 bg-[#F8F9FA] border border-gray-200 rounded-lg text-sm w-full md:w-64 focus:outline-none focus:border-[#0A8A43]"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                        />
                      </div>
                    </div>

                    {purchasedEditions.length === 0 ? (
                      <div className="py-20 text-center bg-[#F8F9FA] rounded-xl border-2 border-dashed border-gray-200">
                        <Library className="w-12 h-12 text-[#98A2B3] mx-auto mb-3" />
                        <h4 className="text-sm font-bold text-[#1D2939]">Aucune edition trouvee</h4>
                        <p className="text-xs text-[#667085] mt-1">Vos editions achetees apparaitront ici.</p>
                        <Link href="/kiosque" className="inline-flex items-center gap-2 mt-4 px-5 py-2 bg-[#0A8A43] text-white text-sm font-bold rounded-lg hover:bg-[#066833] transition-colors">
                          Aller au kiosque
                        </Link>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                        {purchasedEditions
                          .filter((ed) =>
                            !searchQuery ||
                            ed.num.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            ed.date.toLowerCase().includes(searchQuery.toLowerCase())
                          )
                          .map((edition) => (
                            <div
                              key={edition.id}
                              className="group cursor-pointer"
                              onClick={() => { setSelectedEdition(edition); setIsReaderOpen(true); }}
                            >
                              <div className="relative aspect-[3/4] rounded-lg overflow-hidden border border-gray-200 shadow-sm mb-3">
                                <img
                                  src={edition.coverUrl}
                                  alt={edition.num}
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-[#1D2939] shadow-xl">
                                    <Eye className="w-6 h-6" />
                                  </div>
                                </div>
                                <div className="absolute top-2 left-2 px-2 py-1 bg-[#0A8A43] text-white text-[9px] font-black rounded uppercase tracking-widest pointer-events-none">ABONNE</div>
                              </div>
                              <h4 className="text-xs font-black text-[#1D2939] mb-0.5">{edition.publication}</h4>
                              <p className="text-xs font-bold text-[#667085]">{edition.num}</p>
                              <p className="text-[10px] text-[#98A2B3]">{edition.date}</p>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-[#FFF9E6] border border-[#FFE4A1] rounded-xl p-5 flex gap-4 items-start">
                    <Shield className="w-5 h-5 text-[#B28C00] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-[#8C6D00] mb-1">Acces securise exclusivement</p>
                      <p className="text-xs text-[#B28C00] leading-relaxed">
                        Pour des raisons de securite et de protection des droits, les editions PDF sont consultables uniquement via notre lecteur interactif haute definition. Le telechargement local n&apos;est plus autorise.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ─── PROFIL ─── */}
              {activeTab === "profile" && (
                <>
                  {profileSaved && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#0A8A43]" />
                      <p className="text-sm font-medium text-[#0A8A43]">Vos informations ont ete mises a jour avec succes.</p>
                    </div>
                  )}

                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">Informations personnelles</h2>
                      <button
                        onClick={() => setEditingProfile(!editingProfile)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                          editingProfile ? "bg-gray-100 text-[#667085]" : "bg-[#0A8A43]/10 text-[#0A8A43] hover:bg-[#0A8A43]/20"
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {editingProfile ? "Annuler" : "Modifier"}
                      </button>
                    </div>
                    <div className="p-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Prenom</label>
                          <input
                            type="text"
                            value={editingProfile ? editName.split(" ")[0] ?? "" : (profile?.name?.split(" ")[0] ?? "")}
                            onChange={(e) => { if (editingProfile) setEditName(e.target.value + " " + (editName.split(" ").slice(1).join(" "))) ; }}
                            disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Nom</label>
                          <input
                            type="text"
                            value={editingProfile ? editName.split(" ").slice(1).join(" ") : (profile?.name?.split(" ").slice(1).join(" ") ?? "")}
                            onChange={(e) => { if (editingProfile) setEditName((editName.split(" ")[0] ?? "") + " " + e.target.value); }}
                            disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Adresse e-mail</label>
                          <input
                            type="email"
                            value={profile?.email ?? userEmail}
                            disabled
                            className="w-full px-4 py-2.5 border border-transparent bg-[#F8F8F5] rounded-lg text-sm text-[#98A2B3] cursor-not-allowed"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Telephone</label>
                          <input
                            type="tel"
                            value={editingProfile ? editPhone : (profile?.phone ?? "")}
                            onChange={(e) => setEditPhone(e.target.value)}
                            disabled={!editingProfile}
                            placeholder="+237 6XX XXX XXX"
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Ville</label>
                          <input
                            type="text"
                            value={editingProfile ? editCity : (profile?.city ?? "")}
                            onChange={(e) => setEditCity(e.target.value)}
                            disabled={!editingProfile}
                            placeholder="Yaounde"
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Pays</label>
                          <input
                            type="text"
                            value={editingProfile ? editCountry : (profile?.country ?? "")}
                            onChange={(e) => setEditCountry(e.target.value)}
                            disabled={!editingProfile}
                            placeholder="Cameroun"
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`}
                          />
                        </div>
                      </div>
                      {editingProfile && (
                        <div className="mt-6 pt-5 border-t border-gray-200 flex gap-3">
                          <button
                            onClick={saveProfile}
                            disabled={savingProfile}
                            className="px-6 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                          >
                            {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                            Enregistrer les modifications
                          </button>
                          <button
                            onClick={() => setEditingProfile(false)}
                            className="px-6 py-2.5 border border-gray-300 text-[#475467] text-sm rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            Annuler
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Preferences contenu */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">Preferences de contenu</h2>
                    </div>
                    <div className="p-6">
                      <p className="text-sm text-[#475467] mb-4">Selectionnez les rubriques qui vous interessent pour personnaliser votre fil d&apos;actualites.</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {RUBRIQUES.map((r) => (
                          <label key={r} className="flex items-center gap-2.5 px-3 py-2.5 border border-gray-200 rounded-lg hover:border-[#0A8A43] transition-colors cursor-pointer">
                            <input
                              type="checkbox"
                              defaultChecked={["Politique", "Economie", "International"].includes(r)}
                              className="w-4 h-4 rounded border-gray-300 text-[#0A8A43] focus:ring-[#0A8A43]"
                            />
                            <span className="text-sm text-[#1D2939]">{r}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* ─── ABONNEMENT ─── */}
              {activeTab === "subscription" && (
                <div className="space-y-6">
                  {isSubActive && sub ? (
                    <div className="bg-white rounded-xl border-2 border-[#0A8A43] overflow-hidden">
                      <div className="bg-gradient-to-r from-[#066833] to-[#0A8A43] px-6 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Layers className="w-5 h-5 text-[#E8C21A]" />
                          <div>
                            <h2 className="text-white font-bold">{sub.planLabel ?? sub.planCode ?? "Abonnement"}</h2>
                            <p className="text-green-200 text-xs">
                              {[sub.coversDigital && "Articles Premium", sub.coversPdf && "Journal Numerique (e-Reader)"].filter(Boolean).join(" + ")}
                            </p>
                          </div>
                        </div>
                        <span className="px-3 py-1 bg-white/20 text-white text-xs font-bold rounded-full">ACTIF</span>
                      </div>
                      <div className="p-6">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                          {[
                            { label: "Periode", value: sub.startDate ? `Depuis ${fmtDate(sub.startDate)}` : "N/A" },
                            { label: "Montant", value: sub.priceMonthly ? `${fmtAmount(sub.priceMonthly)}/mois` : "N/A" },
                            { label: "Prochain paiement", value: sub.nextBillingDate ? fmtDate(sub.nextBillingDate) : fmtDate(sub.endDate) },
                            { label: "Moyen de paiement", value: sub.paymentMethod ?? "N/A" },
                          ].map(({ label, value }) => (
                            <div key={label} className="bg-[#F8F8F5] rounded-lg p-3.5">
                              <p className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mb-1">{label}</p>
                              <p className="text-sm font-bold text-[#1D2939]">{value}</p>
                            </div>
                          ))}
                        </div>

                        <h3 className="text-sm font-bold text-[#1D2939] mb-3">Inclus dans votre abonnement</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-6">
                          {[
                            { label: "Articles premium illimites", active: sub.coversDigital ?? false },
                            { label: "Journal numerique quotidien", active: sub.coversPdf ?? false },
                            { label: "Archives completes", active: sub.coversDigital ?? false },
                            { label: "Navigation sans publicite", active: isSubActive },
                            { label: "Newsletters exclusives", active: true },
                            { label: "Acces anticipe aux editions", active: sub.coversPdf ?? false },
                          ].map((f) => (
                            <div key={f.label} className="flex items-center gap-2 text-sm">
                              <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${f.active ? "text-[#0A8A43]" : "text-gray-300"}`} />
                              <span className={f.active ? "text-[#1D2939]" : "text-[#667085] line-through"}>{f.label}</span>
                            </div>
                          ))}
                        </div>

                        {/* Toggle renouvellement auto */}
                        <div className="flex items-center justify-between py-4 border-t border-gray-200">
                          <div>
                            <p className="text-sm font-bold text-[#1D2939]">Renouvellement automatique</p>
                            <p className="text-xs text-[#667085]">Votre abonnement sera renouvele automatiquement a la date d&apos;echeance.</p>
                          </div>
                          <button className="text-[#0A8A43]">
                            {sub.autoRenewal !== false
                              ? <ToggleRight className="w-8 h-8" />
                              : <ToggleLeft className="w-8 h-8 text-gray-300" />}
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
                          <a
                            href="https://www.offresopecam.online/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-5 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors"
                          >
                            Changer de formule
                          </a>
                          <button className="px-5 py-2.5 border border-gray-300 text-[#475467] text-sm rounded-lg hover:bg-gray-50 transition-colors">
                            Modifier le moyen de paiement
                          </button>
                          <button
                            onClick={() => setShowCancelModal(true)}
                            className="px-5 py-2.5 text-[#F21F26] text-sm font-medium hover:bg-red-50 rounded-lg transition-colors"
                          >
                            Resilier l&apos;abonnement
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
                      <Crown className="w-12 h-12 text-[#E8C21A] mx-auto mb-3" />
                      <h3 className="text-base font-bold text-[#1D2939] mb-1">Aucun abonnement actif</h3>
                      <p className="text-sm text-[#667085] mb-5">Souscrivez a l&apos;une de nos offres pour acceder aux articles premium et au journal numerique.</p>
                      <a
                        href="https://www.offresopecam.online/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors"
                      >
                        <Crown className="w-4 h-4" /> Voir les offres d&apos;abonnement
                      </a>
                    </div>
                  )}

                  {/* Autres formules */}
                  <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <h3 className="text-base font-bold text-[#1D2939] mb-4">Autres formules disponibles</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <a href="https://www.offresopecam.online/" target="_blank" rel="noopener noreferrer" className="border border-gray-200 rounded-xl p-5 hover:border-[#0A8A43] transition-colors block">
                        <div className="flex items-center gap-2 mb-2">
                          <FileText className="w-5 h-5 text-[#0A8A43]" />
                          <h4 className="font-bold text-[#1D2939]">Articles Premium</h4>
                        </div>
                        <p className="text-xs text-[#667085] mb-3">Acces illimite aux contenus exclusifs du site.</p>
                        <p className="text-lg font-black text-[#1D2939]">3 500 <span className="text-sm font-normal text-[#667085]">FCFA/mois</span></p>
                      </a>
                      <a href="https://www.offresopecam.online/" target="_blank" rel="noopener noreferrer" className="border border-gray-200 rounded-xl p-5 hover:border-[#1FA9E1] transition-colors block">
                        <div className="flex items-center gap-2 mb-2">
                          <Newspaper className="w-5 h-5 text-[#1FA9E1]" />
                          <h4 className="font-bold text-[#1D2939]">Journal Numerique</h4>
                        </div>
                        <p className="text-xs text-[#667085] mb-3">Editions numeriques completes + archives.</p>
                        <p className="text-lg font-black text-[#1D2939]">4 375 <span className="text-sm font-normal text-[#667085]">FCFA/mois</span></p>
                      </a>
                    </div>
                  </div>

                  {/* Modal résiliation */}
                  {showCancelModal && (
                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-bold text-[#1D2939]">Resilier l&apos;abonnement ?</h3>
                          <button onClick={() => setShowCancelModal(false)} className="p-1 hover:bg-gray-100 rounded"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="bg-[#FFF3CD] border border-[#E8C21A]/30 rounded-lg p-4 mb-5">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-[#B8960A] flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-sm font-bold text-[#1D2939]">Vous perdrez l&apos;acces a :</p>
                              <ul className="text-xs text-[#475467] mt-1 space-y-1">
                                <li>Articles premium exclusifs</li>
                                <li>Journal numerique PDF quotidien</li>
                                <li>Archives completes</li>
                                <li>Navigation sans publicite</li>
                              </ul>
                            </div>
                          </div>
                        </div>
                        {sub?.endDate && (
                          <p className="text-sm text-[#475467] mb-5">
                            Votre abonnement restera actif jusqu&apos;au <strong>{fmtDate(sub.endDate)}</strong>. Vous ne serez pas rembourse pour la periode en cours.
                          </p>
                        )}
                        <div className="flex gap-3">
                          <button onClick={() => setShowCancelModal(false)} className="flex-1 px-4 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                            Garder mon abonnement
                          </button>
                          <a
                            href="https://www.offresopecam.online/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2.5 border border-[#F21F26] text-[#F21F26] text-sm font-medium rounded-lg hover:bg-red-50 transition-colors"
                          >
                            Confirmer la resiliation
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ─── ARTICLES SAUVEGARDES ─── */}
              {activeTab === "saved" && (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center gap-3">
                    <h2 className="text-lg font-bold text-[#1D2939] flex-1">Articles sauvegardes ({favCount})</h2>
                    <div className="flex flex-wrap gap-2">
                      {["all", ...Array.from(new Set(favorites.map((f) => f.rubric).filter(Boolean)))].slice(0, 5).map((f) => (
                        <button
                          key={f}
                          onClick={() => setSavedFilter(f)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${savedFilter === f ? "bg-[#0A8A43] text-white" : "bg-gray-100 text-[#475467] hover:bg-gray-200"}`}
                        >
                          {f === "all" ? "Tous" : f}
                        </button>
                      ))}
                    </div>
                  </div>
                  {favorites.length === 0 ? (
                    <div className="py-16 text-center">
                      <Bookmark className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                      <p className="text-sm text-[#667085]">Aucun article sauvegarde</p>
                      <p className="text-xs text-[#98A2B3] mt-1">Cliquez sur le signet pendant la lecture pour sauvegarder.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {favorites
                        .filter((f) => savedFilter === "all" || f.rubric === savedFilter)
                        .map((f) => (
                          <div key={f.slug || f.id} className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50 transition-colors group">
                            <Bookmark className="w-4 h-4 text-[#0A8A43] flex-shrink-0 mt-1" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                {f.rubric && <span className="text-[10px] font-bold tracking-wider text-[#667085]">{f.rubric}</span>}
                                {f.isPremium && <span className="flex items-center gap-0.5 text-[9px] font-bold text-[#B8960A]"><Crown className="w-2.5 h-2.5" /> PREMIUM</span>}
                              </div>
                              <Link href={f.slug ? `/article/${f.slug}` : "#"} className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors block">
                                {f.title}
                              </Link>
                              {f.date && (
                                <div className="flex items-center gap-3 mt-1.5 text-xs text-[#667085]">
                                  <span>{f.date}</span>
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <Link href={f.slug ? `/article/${f.slug}` : "#"} className="p-1.5 text-[#667085] hover:text-[#0A8A43] transition-colors">
                                <Eye className="w-4 h-4" />
                              </Link>
                              <button onClick={() => removeFavorite(f.slug || f.id)} className="p-1.5 text-[#667085] hover:text-[#F21F26] transition-colors">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {/* ─── HISTORIQUE DE LECTURE ─── */}
              {activeTab === "history" && (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#1D2939]">Historique de lecture</h2>
                    <button className="text-xs text-[#F21F26] font-medium hover:underline">Effacer l&apos;historique</button>
                  </div>
                  {articleHistory.length === 0 ? (
                    <div className="py-16 text-center">
                      <Clock className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                      <p className="text-sm text-[#667085]">Aucun article lu pour l&apos;instant.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {articleHistory.map((item) => (
                        <Link key={item.articleSlug} href={`/article/${item.articleSlug}`} className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50 transition-colors group">
                          <div className="w-1.5 h-12 rounded-full flex-shrink-0 bg-[#0A8A43]" />
                          <div className="flex-1 min-w-0">
                            {item.rubricSlug && <span className="text-[10px] font-bold tracking-wider text-[#667085]">{item.rubricSlug}</span>}
                            <h3 className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors mt-0.5">{item.articleTitle}</h3>
                            <p className="text-xs text-[#667085] mt-1">{fmtDate(item.readAt)}</p>
                          </div>
                          <div className="flex-shrink-0 text-right">
                            {item.progress >= 100 ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0A8A43]">
                                <Check className="w-3 h-3" /> Lu
                              </span>
                            ) : (
                              <div>
                                <span className="text-xs font-bold text-[#E8C21A]">{item.progress}%</span>
                                <div className="w-16 h-1.5 bg-gray-200 rounded-full mt-1">
                                  <div className="h-full bg-[#E8C21A] rounded-full" style={{ width: `${item.progress}%` }} />
                                </div>
                              </div>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ─── NOTIFICATIONS ─── */}
              {activeTab === "notifications" && (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h2 className="text-lg font-bold text-[#1D2939]">Preferences de notifications</h2>
                    <p className="text-sm text-[#475467] mt-1">Choisissez les alertes et newsletters que vous souhaitez recevoir.</p>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {NOTIF_PREFS.map((pref) => (
                      <div key={pref.id} className="flex items-center justify-between px-6 py-4">
                        <div className="flex-1 min-w-0 mr-4">
                          <p className="text-sm font-bold text-[#1D2939]">{pref.label}</p>
                          <p className="text-xs text-[#667085] mt-0.5">{pref.desc}</p>
                        </div>
                        <button onClick={() => setNotifState((s) => ({ ...s, [pref.id]: !s[pref.id] }))} className="flex-shrink-0">
                          {notifState[pref.id]
                            ? <ToggleRight className="w-9 h-9 text-[#0A8A43]" />
                            : <ToggleLeft className="w-9 h-9 text-gray-300" />}
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="px-6 py-4 bg-[#F8F8F5] border-t border-gray-200">
                    <p className="text-xs text-[#667085]">
                      <Shield className="w-3 h-3 inline mr-1" />
                      Vous pouvez modifier ces preferences a tout moment. Nous ne partageons jamais vos donnees avec des tiers.
                    </p>
                  </div>
                </div>
              )}

              {/* ─── SECURITE ─── */}
              {activeTab === "security" && (
                <div className="space-y-6">
                  {passwordChanged && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#0A8A43]" />
                      <p className="text-sm font-medium text-[#0A8A43]">Votre mot de passe a ete modifie avec succes.</p>
                    </div>
                  )}

                  {/* Changer mot de passe */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">Modifier le mot de passe</h2>
                    </div>
                    <form onSubmit={changePwd} className="p-6 space-y-4 max-w-lg">
                      <div>
                        <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Mot de passe actuel</label>
                        <div className="relative">
                          <input
                            type={showPassword ? "text" : "password"}
                            value={currentPwd}
                            onChange={(e) => setCurrentPwd(e.target.value)}
                            placeholder="••••••••"
                            required
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] pr-10"
                          />
                          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085]">
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Nouveau mot de passe</label>
                        <input
                          type="password"
                          value={newPwd}
                          onChange={(e) => setNewPwd(e.target.value)}
                          placeholder="Minimum 8 caracteres"
                          required
                          minLength={8}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Confirmer le nouveau mot de passe</label>
                        <input
                          type="password"
                          value={confirmPwd}
                          onChange={(e) => setConfirmPwd(e.target.value)}
                          placeholder="Retapez le nouveau mot de passe"
                          required
                          minLength={8}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingPwd}
                        className="px-6 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                      >
                        {savingPwd && <Loader2 className="w-4 h-4 animate-spin" />}
                        Mettre a jour le mot de passe
                      </button>
                    </form>
                  </div>

                  {/* Sessions actives */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                      <h2 className="text-lg font-bold text-[#1D2939]">Sessions actives</h2>
                      <button className="text-xs text-[#F21F26] font-medium hover:underline">Deconnecter toutes les sessions</button>
                    </div>
                    <div className="divide-y divide-gray-100">
                      {[
                        { device: "Navigateur Web", icon: Monitor, location: "Session actuelle", ip: "", lastActive: "Maintenant", current: true },
                        ...(devices && devices.personalCount > 1
                          ? Array.from({ length: devices.personalCount - 1 }).map((_, i) => ({
                              device: `Appareil ${i + 2}`,
                              icon: Smartphone,
                              location: "Cameroun",
                              ip: "",
                              lastActive: "Recemment",
                              current: false,
                            }))
                          : []),
                      ].map((s, i) => (
                        <div key={i} className="flex items-center gap-4 px-6 py-4">
                          <div className="w-10 h-10 bg-[#F8F8F5] rounded-lg flex items-center justify-center flex-shrink-0">
                            <s.icon className="w-5 h-5 text-[#475467]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-[#1D2939]">{s.device}</p>
                              {s.current && <span className="px-1.5 py-0.5 bg-green-100 text-[#0A8A43] text-[9px] font-bold rounded">ACTUELLE</span>}
                            </div>
                            <p className="text-xs text-[#667085] mt-0.5">{s.location}{s.ip ? ` • ${s.ip}` : ""} • {s.lastActive}</p>
                          </div>
                          {!s.current && (
                            <button className="text-xs text-[#F21F26] font-bold hover:underline flex-shrink-0">Deconnecter</button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2FA */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">Authentification a deux facteurs (2FA)</h2>
                    </div>
                    <div className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-[#F8F8F5] rounded-lg flex items-center justify-center flex-shrink-0">
                          <Shield className="w-6 h-6 text-[#667085]" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-[#1D2939] mb-1">Protection supplementaire</p>
                          <p className="text-xs text-[#667085] mb-4">Ajoutez une couche de securite a votre compte en activant la verification par SMS lors de la connexion.</p>
                          <button className="px-5 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                            Activer la 2FA
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Supprimer compte */}
                  <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
                    <div className="p-6 flex items-start gap-4">
                      <AlertCircle className="w-5 h-5 text-[#F21F26] flex-shrink-0 mt-0.5" />
                      <div>
                        <h3 className="text-sm font-bold text-[#F21F26] mb-1">Supprimer mon compte</h3>
                        <p className="text-xs text-[#667085] mb-3">Cette action est irreversible. Toutes vos donnees, articles sauvegardes et historique seront definitivement supprimes.</p>
                        <button className="px-4 py-2 border border-[#F21F26] text-[#F21F26] text-xs font-bold rounded-lg hover:bg-red-50 transition-colors">
                          Supprimer definitivement mon compte
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ─── FACTURES ET PAIEMENTS ─── */}
              {activeTab === "invoices" && (
                <div className="space-y-6">
                  {/* Moyen de paiement */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">Moyen de paiement</h2>
                    </div>
                    <div className="p-6">
                      {payments.length > 0 ? (
                        <>
                          <div className="flex items-center gap-4 p-4 bg-[#F8F8F5] rounded-lg border border-gray-200">
                            <div className="w-12 h-12 bg-[#FF6600] rounded-lg flex items-center justify-center text-white font-black text-xs flex-shrink-0">
                              {(payments[0].provider ?? "OM").slice(0, 2).toUpperCase()}
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-bold text-[#1D2939]">{payments[0].provider ?? "N/A"}</p>
                              {payments[0].phone && <p className="text-xs text-[#667085]">{payments[0].phone}</p>}
                            </div>
                            <span className="px-2 py-0.5 bg-green-100 text-[#0A8A43] text-[10px] font-bold rounded">PAR DEFAUT</span>
                            <button className="text-xs text-[#0A8A43] font-bold hover:underline">Modifier</button>
                          </div>
                          <button className="mt-3 text-sm text-[#0A8A43] font-bold hover:underline flex items-center gap-1">
                            + Ajouter un moyen de paiement
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-4 p-4 bg-[#F8F8F5] rounded-lg border border-gray-200">
                          <div className="w-12 h-12 bg-gray-300 rounded-lg flex items-center justify-center text-white font-black text-xs flex-shrink-0">
                            <CreditCard className="w-5 h-5" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm text-[#667085]">Aucun moyen de paiement enregistre.</p>
                          </div>
                          <button className="text-xs text-[#0A8A43] font-bold hover:underline">Ajouter</button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tableau factures */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                      <h2 className="text-lg font-bold text-[#1D2939]">Historique des factures</h2>
                      <button className="text-xs text-[#0A8A43] font-bold hover:underline flex items-center gap-1">
                        <Download className="w-3.5 h-3.5" /> Tout telecharger
                      </button>
                    </div>
                    {extLoading ? (
                      <div className="flex justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></div>
                    ) : invoices.length === 0 ? (
                      <div className="py-16 text-center">
                        <FileText className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                        <p className="text-sm text-[#667085]">Aucune facture disponible.</p>
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-[#F8F8F5]">
                                <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">N° Facture</th>
                                <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">Date</th>
                                <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">Description</th>
                                <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">Montant</th>
                                <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">Paiement</th>
                                <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">Statut</th>
                                <th className="text-right px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {invoices.map((inv) => (
                                <tr key={inv.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                                  <td className="px-6 py-3.5 font-mono text-xs font-bold text-[#1D2939]">{inv.id}</td>
                                  <td className="px-6 py-3.5 text-[#475467]">{fmtDate(inv.date)}</td>
                                  <td className="px-6 py-3.5 text-[#1D2939]">{inv.description ?? "Abonnement"}</td>
                                  <td className="px-6 py-3.5 font-bold text-[#1D2939]">{fmtAmount(inv.amount)}</td>
                                  <td className="px-6 py-3.5 text-[#475467]">{inv.provider ?? "N/A"}</td>
                                  <td className="px-6 py-3.5">
                                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${inv.status === "paid" || inv.status === "Paye" ? "bg-green-100 text-[#0A8A43]" : "bg-gray-100 text-[#475467]"}`}>
                                      {inv.status === "paid" ? "Payee" : (inv.status ?? "En attente")}
                                    </span>
                                  </td>
                                  <td className="px-6 py-3.5 text-right">
                                    <button className="text-[#0A8A43] hover:underline text-xs font-bold flex items-center gap-1 ml-auto">
                                      <Download className="w-3.5 h-3.5" /> PDF
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div className="px-6 py-4 bg-[#F8F8F5] border-t border-gray-200 flex items-center justify-between">
                          <p className="text-xs text-[#667085]">
                            Total : <strong className="text-[#1D2939]">{fmtAmount(invoices.reduce((s, i) => s + (parseFloat(String(i.amount ?? 0)) || 0), 0))}</strong>
                          </p>
                          <p className="text-xs text-[#667085]">{invoices.length} facture{invoices.length > 1 ? "s" : ""}</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </main>

      <Footer />

      {isReaderOpen && selectedEdition && (
        <KiosqueReader
          edition={selectedEdition}
          onClose={() => setIsReaderOpen(false)}
          isSubscribed={isSubActive}
        />
      )}
    </div>
  );
}
