"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  User, CreditCard, Bookmark, Lock, Bell, Clock, Download,
  ChevronRight, Settings, LogOut, FileText, Newspaper, Layers,
  Crown, CheckCircle2, Eye, EyeOff, Trash2, ToggleLeft, ToggleRight,
  Edit3, Camera, Shield, Smartphone, Monitor, Globe, AlertCircle,
  Calendar, TrendingUp, Star, ExternalLink, X, Check, Library, Search
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import KiosqueReader from "@/components/KiosqueReader";
import { useEditions, ABONNEMENT_BASE_URL } from "@/lib/hooks";
import { buildLoginUrl, buildSubscriptionUrl } from "@/lib/abonnementLinks";
import { usePathname, useSearchParams } from "next/navigation";
import { getPurchasedEditionIds, subscribeToEditionAccess } from "@/lib/editionAccess";
import { useI18n } from "@/i18n/client";

/**
 * ESPACE UTILISATEUR � MON COMPTE
 * Dashboard complet avec navigation lat�rale :
 * 1. Tableau de bord (overview)
 * 2. Profil (informations personnelles, photo, pr�f�rences)
 * 3. Abonnement (gestion des 2 piliers, upgrade, r�siliation)
 * 4. Articles sauvegard�s (avec filtres)
 * 5. Historique de lecture
 * 6. Notifications (pr�f�rences)
 * 7. S�curit� (mot de passe, sessions, 2FA)
 * 8. Factures & Paiements
 */

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png";

// --- MOCK DATA ---
const userData = {
  firstName: "Jean",
  lastName: "Kamdem",
  email: "jean.kamdem@example.com",
  phone: "+237 699 123 456",
  city: "Yaound�",
  country: "Cameroun",
  joinDate: "15 Janvier 2025",
  avatar: "JK",
};

const subscriptionData = {
  plan: "integrale",
  planLabel: "Offre Int�grale",
  status: "active",
  period: "annuel",
  startDate: "15 Jan 2025",
  endDate: "15 Jan 2026",
  nextBilling: "15 Avr 2026",
  priceMonthly: "6 500",
  priceTotal: "72 000",
  autoRenewal: true,
  paymentMethod: "Orange Money",
  paymentRef: "6XX XXX XXX",
  features: {
    premiumArticles: true,
    pdfJournal: true,
    archives: true,
    noAds: true,
    newsletter: true,
    earlyAccess: true,
  },
};

const savedArticles = [
  { id: 1, slug: "pape-leon-xiv-visite-cameroun", title: "Cameroun - Vatican : Le pape L�on XIV arrive en avril pour une visite apostolique historique", rubric: "POLITIQUE", color: "#066833", date: "26 F�v 2026", readTime: "8 min", premium: true },
  { id: 2, title: "Pr�paratifs pour la MC14 : Le Cameroun pr�t � accueillir les d�l�gu�s de l'OMC", rubric: "�CONOMIE", color: "#0A8A43", date: "24 Mar 2026", readTime: "5 min", premium: false },
  { id: 3, slug: "semaine-mondiale-argent-education", title: "Semaine mondiale de l'argent : Sensibilisation � l'�ducation financi�re", rubric: "�CONOMIE", color: "#0A8A43", date: "24 Mar 2026", readTime: "4 min", premium: true },
  { id: 4, slug: "lutte-haine-xenophobie-cameroun", title: "Lutte contre la haine et la x�nophobie : Le Cameroun s'engage", rubric: "SOCI�T�", color: "#475467", date: "21 Mar 2026", readTime: "6 min", premium: false },
  { id: 5, slug: "assemblee-nationale-datouo-president-bureau", title: "Assembl�e nationale : Th�odore Datouo �lu pr�sident du bureau permanent", rubric: "POLITIQUE", color: "#066833", date: "18 Mar 2026", readTime: "5 min", premium: true },
  { id: 6, slug: "senegal-elections-legislatives-anticipees", title: "S�n�gal : �lections l�gislatives anticip�es dans un contexte tendu", rubric: "INTERNATIONAL", color: "#1FA9E1", date: "15 Mar 2026", readTime: "7 min", premium: false },
];

const readHistory = [
  { id: 1, slug: "pape-leon-xiv-visite-cameroun", title: "Cameroun - Vatican : Le pape L�on XIV arrive en avril", rubric: "POLITIQUE", color: "#066833", readDate: "Aujourd'hui, 14h30", progress: 100 },
  { id: 2, slug: "mc14-cameroun-delegues-omc", title: "MC14 de l'OMC : Le Cameroun pr�t � accueillir les d�l�gu�s", rubric: "�CONOMIE", color: "#0A8A43", readDate: "Aujourd'hui, 10h15", progress: 100 },
  { id: 3, title: "�conomie num�rique : Le Cameroun acc�l�re sa transformation", rubric: "�CONOMIE", color: "#0A8A43", readDate: "Hier, 18h45", progress: 65 },
  { id: 4, title: "Assembl�e nationale : Les premiers actes du nouveau bureau", rubric: "POLITIQUE", color: "#066833", readDate: "Hier, 09h20", progress: 100 },
  { id: 5, slug: "lions-indomptables-stage-preparation-douala", title: "Sports : Lions Indomptables en stage de pr�paration � Douala", rubric: "SPORTS", color: "#0A8A43", readDate: "23 Mar, 16h00", progress: 40 },
  { id: 6, title: "R�gions : Le d�veloppement du Grand Nord en question", rubric: "R�GIONS", color: "#475467", readDate: "22 Mar, 11h30", progress: 100 },
];

const invoices = [
  { id: "CT-2026-0312", date: "15 Mar 2026", desc: "Offre Int�grale � Mensuel", amount: "6 500", method: "Orange Money", status: "paid" },
  { id: "CT-2026-0215", date: "15 F�v 2026", desc: "Offre Int�grale � Mensuel", amount: "6 500", method: "Orange Money", status: "paid" },
  { id: "CT-2026-0115", date: "15 Jan 2026", desc: "Offre Int�grale � Mensuel", amount: "6 500", method: "Orange Money", status: "paid" },
  { id: "CT-2025-1215", date: "15 D�c 2025", desc: "Offre Int�grale � Mensuel", amount: "6 500", method: "Orange Money", status: "paid" },
  { id: "CT-2025-1115", date: "15 Nov 2025", desc: "Offre Int�grale � Mensuel", amount: "6 500", method: "Orange Money", status: "paid" },
];

const notificationPrefs = [
  { id: "breaking", label: "Alertes Breaking News", desc: "Notifications push pour les informations urgentes", default: true },
  { id: "daily", label: "Newsletter quotidienne", desc: "L'essentiel de l'actualit� chaque matin � 6h", default: true },
  { id: "weekly", label: "R�sum� hebdomadaire", desc: "Les articles les plus lus de la semaine", default: false },
  { id: "politique", label: "Politique", desc: "Alertes sur l'actualit� politique nationale", default: true },
  { id: "daily", label: "Newsletter quotidienne", desc: "L'essentiel de l'actualit chaque matin  6h", default: true },
  { id: "weekly", label: "Rsum hebdomadaire", desc: "Les articles les plus lus de la semaine", default: false },
  { id: "politique", label: "Politique", desc: "Alertes sur l'actualit politique nationale", default: true },
  { id: "economie", label: "conomie", desc: "Alertes sur l'actualit conomique", default: false },
  { id: "international", label: "International", desc: "Alertes sur l'actualit internationale", default: true },
  { id: "sports", label: "Sports", desc: "Rsultats et actualits sportives", default: false },
  { id: "promo", label: "Offres et promotions", desc: "Offres spciales abonnement et vnements", default: true },
];

type TabId = "dashboard" | "library" | "profile" | "subscription" | "saved" | "history" | "notifications" | "security" | "invoices";

const DEFAULT_LIBRARY_EDITION_IDS = ["ct-12845", "ct-12844", "nyanga-154"];

export default function UserAccount() {
  const { t } = useI18n();
  const pathname = usePathname() ?? "/account";
  const searchParams = useSearchParams();
  const loginHref = buildLoginUrl(
    pathname + (searchParams.toString() ? `?${searchParams.toString()}` : "")
  );

  const tabs: { id: TabId; label: string; icon: any; badge?: number }[] = [
    { id: "dashboard", label: t("userAccount.tabs.dashboard"), icon: TrendingUp },
    { id: "library", label: t("userAccount.tabs.library"), icon: Library, badge: 3 },
    { id: "profile", label: t("userAccount.tabs.profile"), icon: User },
    { id: "subscription", label: t("userAccount.tabs.subscription"), icon: Crown },
    { id: "saved", label: t("userAccount.tabs.saved"), icon: Bookmark, badge: savedArticles.length },
    { id: "history", label: t("userAccount.tabs.history"), icon: Clock },
    { id: "notifications", label: t("userAccount.tabs.notifications"), icon: Bell },
    { id: "security", label: t("userAccount.tabs.security"), icon: Lock },
    { id: "invoices", label: t("userAccount.tabs.invoices"), icon: FileText },
  ];

  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [editingProfile, setEditingProfile] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [savedFilter, setSavedFilter] = useState("all");
  const [notifications, setNotifications] = useState<Record<string, boolean>>(
    Object.fromEntries(notificationPrefs.map((n) => [n.id, n.default]))
  );
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const [selectedEdition, setSelectedEdition] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [libraryRefreshKey, setLibraryRefreshKey] = useState(0);
  const { data: fetchedEditions } = useEditions();
  const EDITIONS = fetchedEditions || [];

  const purchasedEditions = useMemo(() => {
    const ids = new Set([...DEFAULT_LIBRARY_EDITION_IDS, ...getPurchasedEditionIds()]);

    return EDITIONS.filter((edition) => ids.has(edition.id)).map((edition) => ({
      id: edition.id,
      num: edition.num,
      date: edition.date,
      pub: edition.publication,
      img: edition.coverUrl,
      pages: edition.pages,
      price: edition.price,
    }));
  }, [libraryRefreshKey, EDITIONS]);

  useEffect(() => {
    const syncLibrary = () => {
      setLibraryRefreshKey((currentValue) => currentValue + 1);
    };

    return subscribeToEditionAccess(syncLibrary);
  }, []);

  const legacyPurchasedEditions = [
     { id: "ct-12845", num: "N 12.845", date: "28 Mar 2026", pub: "Cameroon Tribune", img: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/edition-numerique-6.webp" },
     { id: "ct-12844", num: "N 12.844", date: "27 Mar 2026", pub: "Cameroon Tribune", img: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/edition-numerique-2.webp" },
     { id: "nyanga-154", num: "N 154", date: "Mars 2026", pub: "Nyanga", img: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/nyanga-3.webp" },
  ];

  void legacyPurchasedEditions;

  const handleSaveProfile = () => {
    setProfileSaved(true);
    setEditingProfile(false);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordChanged(true);
    setTimeout(() => setPasswordChanged(false), 3000);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F2] flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="bg-white border-b border-gray-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-3">
            <nav className="flex items-center gap-2 text-xs text-[#667085]">
              <Link href="/" className="hover:text-[#0A8A43] transition-colors">{t("nav.home")}</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-[#1D2939] font-medium">{t("userAccount.breadcrumb")}</span>
            </nav>
          </div>
        </div>

        {/* User Header Banner */}
        <div className="bg-gradient-to-r from-[#066833] to-[#0A8A43] relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/3" />
            <div className="absolute bottom-0 left-1/4 w-64 h-64 bg-white/5 rounded-full translate-y-1/2" />
          </div>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8 relative">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="relative group">
                <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm border-2 border-white/40 flex items-center justify-center text-white text-2xl font-black">
                  {userData.avatar}
                </div>
                <button className="absolute -bottom-1 -right-1 w-7 h-7 bg-white rounded-full flex items-center justify-center shadow-md text-[#0A8A43] hover:bg-gray-50 transition-colors">
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h1 className="text-2xl font-black text-white">{userData.firstName} {userData.lastName}</h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A]/20 text-[#E8C21A] text-[10px] font-bold rounded">
                    <Crown className="w-3 h-3" /> {t("userAccount.header.plan")}
                  </span>
                </div>
                <p className="text-green-100 text-sm">{t("userAccount.header.memberSince", { date: userData.joinDate })}</p>
              </div>
              <div className="hidden sm:flex items-center gap-3">
                <Link href={`${ABONNEMENT_BASE_URL}/espace-abonne/kiosque`} className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-sm font-bold rounded-lg border border-white/20 transition-colors flex items-center gap-2">
                  <Newspaper className="w-4 h-4" /> {t("userAccount.header.kiosqueBtn")}
                </Link>
                <Link href={buildSubscriptionUrl()} className="px-4 py-2 bg-[#E8C21A] hover:bg-[#D4B118] text-[#1D2939] text-sm font-bold rounded-lg transition-colors flex items-center gap-2">
                  <Crown className="w-4 h-4" /> {t("userAccount.header.manageBtn")}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Tab Shortcuts */}
        <div className="lg:hidden bg-white border-b border-gray-200 overflow-x-auto">
          <div className="flex px-4 gap-1 py-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    activeTab === tab.id
                      ? "bg-[#0A8A43] text-white"
                      : "text-[#475467] hover:bg-gray-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                  {tab.badge && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                      activeTab === tab.id ? "bg-white/20 text-white" : "bg-gray-200 text-gray-600"
                    }`}>{tab.badge}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

            {/* --- SIDEBAR --- */}
            <aside className="hidden lg:block lg:col-span-3">
              <nav className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm sticky top-20">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-5 py-3.5 text-sm font-medium text-left border-l-[3px] transition-all ${
                        activeTab === tab.id
                          ? "border-[#0A8A43] bg-[#F0FFF4] text-[#0A8A43]"
                          : "border-transparent text-[#475467] hover:bg-gray-50 hover:text-[#1D2939]"
                      }`}
                    >
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      <span className="flex-1">{tab.label}</span>
                      {tab.badge && (
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                          activeTab === tab.id ? "bg-[#0A8A43] text-white" : "bg-gray-200 text-gray-600"
                        }`}>{tab.badge}</span>
                      )}
                    </button>
                  );
                })}
                <div className="border-t border-gray-200">
                  <a href={loginHref} className="w-full flex items-center gap-3 px-5 py-3.5 text-sm font-medium text-[#F21F26] hover:bg-red-50 transition-colors">
                    <LogOut className="w-4 h-4" />
                    {t("nav.logout")}
                  </a>
                </div>
              </nav>
            </aside>

            {/* --- MAIN CONTENT --- */}
            <div className="lg:col-span-9 space-y-6">

              {/* --- TABLEAU DE BORD --- */}
              {activeTab === "dashboard" && (
                <>
                  {/* Stats Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: t("userAccount.dashboard.stats.read"), value: "147", sub: t("userAccount.dashboard.stats.readSub"), icon: Eye, color: "#0A8A43" },
                      { label: t("userAccount.dashboard.stats.saved"), value: String(savedArticles.length), sub: t("userAccount.dashboard.stats.savedSub"), icon: Bookmark, color: "#1FA9E1" },
                      { label: t("userAccount.dashboard.stats.sub"), value: t("userAccount.dashboard.stats.subStatus"), sub: t("userAccount.dashboard.stats.subPlan"), icon: Crown, color: "#E8C21A" },
                      { label: t("userAccount.dashboard.stats.nextPayment"), value: "15 Avr", sub: "6 500 FCFA", icon: Calendar, color: "#066833" },
                    ].map((stat) => (
                      <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-sm transition-shadow">
                        <div className="flex items-center justify-between mb-3">
                          <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: stat.color + "12" }}>
                            <stat.icon className="w-4 h-4" style={{ color: stat.color }} />
                          </div>
                        </div>
                        <p className="text-2xl font-black text-[#1D2939]">{stat.value}</p>
                        <p className="text-xs text-[#667085] mt-0.5">{stat.sub}</p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Access */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Recent Reading */}
                    <div className="bg-white rounded-xl border border-gray-200 p-5">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-[#1D2939] flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#667085]" /> {t("userAccount.dashboard.quickAccess.recentReading")}
                        </h3>
                        <button onClick={() => setActiveTab("history")} className="text-xs text-[#0A8A43] font-bold hover:underline">{t("userAccount.dashboard.quickAccess.viewAll")}</button>
                      </div>
                      <div className="space-y-3">
                        {readHistory.slice(0, 4).map((item) => (
                          <Link key={item.id} href={item.slug ? `/article/${item.slug}` : "#"} className="flex items-start gap-3 group">
                            <div className="w-1 h-10 rounded-full flex-shrink-0 mt-0.5" style={{ backgroundColor: item.color }} />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-[#1D2939] group-hover:text-[#0A8A43] transition-colors line-clamp-1">{item.title}</p>
                              <p className="text-[10px] text-[#667085] mt-0.5">{item.readDate}</p>
                            </div>
                            {item.progress < 100 && (
                              <span className="text-[10px] font-bold text-[#E8C21A] bg-[#E8C21A]/10 px-1.5 py-0.5 rounded flex-shrink-0">{item.progress}%</span>
                            )}
                          </Link>
                        ))}
                      </div>
                    </div>

                    {/* Saved Articles */}
                    <div className="bg-white rounded-xl border border-gray-200 p-5">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-[#1D2939] flex items-center gap-2">
                          <Bookmark className="w-4 h-4 text-[#667085]" /> {t("userAccount.dashboard.quickAccess.savedArticles")}
                        </h3>
                        <button onClick={() => setActiveTab("saved")} className="text-xs text-[#0A8A43] font-bold hover:underline">{t("userAccount.dashboard.quickAccess.viewAll")}</button>
                      </div>
                      <div className="space-y-3">
                        {savedArticles.slice(0, 4).map((item) => (
                          <Link key={item.id} href={item.slug ? `/article/${item.slug}` : "#"} className="flex items-start gap-3 group">
                            <Bookmark className="w-3.5 h-3.5 text-[#0A8A43] flex-shrink-0 mt-1" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-[#1D2939] group-hover:text-[#0A8A43] transition-colors line-clamp-1">{item.title}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] font-bold" style={{ color: item.color }}>{item.rubric}</span>
                                {item.premium && <Crown className="w-2.5 h-2.5 text-[#E8C21A]" />}
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Subscription Summary */}
                  <div className="bg-gradient-to-r from-[#066833] to-[#0A8A43] rounded-xl p-6 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4" />
                    <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Crown className="w-5 h-5 text-[#E8C21A]" />
                          <span className="text-sm font-bold text-green-200">{t("userAccount.dashboard.subscription.planLabel")}</span>
                        </div>
                        <p className="text-lg font-bold mb-1">{t("userAccount.dashboard.subscription.planDesc")}</p>
                        <p className="text-green-200 text-sm">{t("userAccount.dashboard.subscription.renewal", { date: subscriptionData.nextBilling, price: subscriptionData.priceMonthly })}</p>
                      </div>
                      <button onClick={() => setActiveTab("subscription")} className="px-5 py-2.5 bg-white/15 hover:bg-white/25 text-white font-bold text-sm rounded-lg border border-white/20 transition-colors flex-shrink-0">
                        {t("userAccount.dashboard.subscription.manageBtn")}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* --- MON KIOSQUE (BIBLIOTHÈQUE PDF) --- */}
              {activeTab === "library" && (
                <div className="space-y-6">
                  <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                      <div>
                        <h2 className="text-xl font-black text-[#1D2939]">{t("userAccount.library.title")}</h2>
                        <p className="text-sm text-[#667085]">{t("userAccount.library.subtitle")}</p>
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                        <input
                          type="text"
                          placeholder={t("userAccount.library.searchPlaceholder")}
                          className="pl-10 pr-4 py-2 bg-[#F8F9FA] border border-gray-200 rounded-lg text-sm w-full md:w-64 focus:outline-none focus:border-[#0A8A43]"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                      {purchasedEditions
                        .filter(ed => ed.num.toLowerCase().includes(searchQuery.toLowerCase()) || ed.date.toLowerCase().includes(searchQuery.toLowerCase()))
                        .map((edition) => (
                        <div key={edition.id} className="group cursor-pointer" onClick={() => { setSelectedEdition(edition); setIsReaderOpen(true); }}>
                          <div className="relative aspect-[3/4] rounded-lg overflow-hidden border border-gray-200 shadow-sm mb-3">
                             <img src={edition.img} alt={edition.num} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                             <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-[#1D2939] shadow-xl">
                                   <Eye className="w-6 h-6" />
                                </div>
                             </div>
                             <div className="absolute top-2 left-2 px-2 py-1 bg-[#0A8A43] text-white text-[9px] font-black rounded uppercase tracking-widest pointer-events-none">ABONNÉ</div>
                          </div>
                          <h4 className="text-xs font-black text-[#1D2939] mb-0.5">{edition.pub}</h4>
                          <p className="text-xs font-bold text-[#667085]">{edition.num}</p>
                          <p className="text-[10px] text-[#98A2B3]">{edition.date}</p>
                        </div>
                      ))}
                    </div>

                    {purchasedEditions.length === 0 && (
                      <div className="py-20 text-center bg-[#F8F9FA] rounded-xl border-2 border-dashed border-gray-200">
                        <Library className="w-12 h-12 text-[#98A2B3] mx-auto mb-3" />
                        <h4 className="text-sm font-bold text-[#1D2939]">{t("userAccount.library.noEditions")}</h4>
                        <p className="text-xs text-[#667085] mt-1">{t("userAccount.library.noEditionsDesc")}</p>
                      </div>
                    )}
                  </div>

                  <div className="bg-[#FFF9E6] border border-[#FFE4A1] rounded-xl p-5 flex gap-4 items-start">
                    <Shield className="w-5 h-5 text-[#B28C00] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-[#8C6D00] mb-1">{t("userAccount.library.secureAccess")}</p>
                      <p className="text-xs text-[#B28C00] leading-relaxed">
                        {t("userAccount.library.secureDesc")}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* --- PROFIL --- */}
              {activeTab === "profile" && (
                <>
                  {profileSaved && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#0A8A43]" />
                      <p className="text-sm font-medium text-[#0A8A43]">{t("userAccount.profile.successMsg")}</p>
                    </div>
                  )}

                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">{t("userAccount.profile.title")}</h2>
                      <button
                        onClick={() => setEditingProfile(!editingProfile)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                          editingProfile ? "bg-gray-100 text-[#667085]" : "bg-[#0A8A43]/10 text-[#0A8A43] hover:bg-[#0A8A43]/20"
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {editingProfile ? t("userAccount.profile.cancel") : t("userAccount.profile.edit")}
                      </button>
                    </div>
                    <div className="p-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">{t("userAccount.profile.fields.firstName")}</label>
                          <input type="text" defaultValue={userData.firstName} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">{t("userAccount.profile.fields.lastName")}</label>
                          <input type="text" defaultValue={userData.lastName} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">{t("userAccount.profile.fields.email")}</label>
                          <input type="email" defaultValue={userData.email} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">{t("userAccount.profile.fields.phone")}</label>
                          <input type="tel" defaultValue={userData.phone} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">{t("userAccount.profile.fields.city")}</label>
                          <input type="text" defaultValue={userData.city} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">{t("userAccount.profile.fields.country")}</label>
                          <input type="text" defaultValue={userData.country} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                      </div>
                      {editingProfile && (
                        <div className="mt-6 pt-5 border-t border-gray-200 flex gap-3">
                          <button onClick={handleSaveProfile} className="px-6 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                            {t("userAccount.profile.save")}
                          </button>
                          <button onClick={() => setEditingProfile(false)} className="px-6 py-2.5 border border-gray-300 text-[#475467] text-sm rounded-lg hover:bg-gray-50 transition-colors">
                            {t("userAccount.profile.cancel")}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Newsletter Preferences */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">{t("userAccount.profile.preferences.title")}</h2>
                    </div>
                    <div className="p-6">
                      <p className="text-sm text-[#475467] mb-4">{t("userAccount.profile.preferences.desc")}</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {["Politique", "Économie", "Société", "International", "Régions", "Sports", "Culture", "Éditorial", "Présidentiel"].map((r) => (
                          <label key={r} className="flex items-center gap-2.5 px-3 py-2.5 border border-gray-200 rounded-lg hover:border-[#0A8A43] transition-colors cursor-pointer">
                            <input type="checkbox" defaultChecked={["Politique", "Économie", "International"].includes(r)}
                              className="w-4 h-4 rounded border-gray-300 text-[#0A8A43] focus:ring-[#0A8A43]" />
                            <span className="text-sm text-[#1D2939]">{r}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* --- ABONNEMENT --- */}
              {activeTab === "subscription" && (
                <div className="space-y-6">
                  {/* Current Plan */}
                  <div className="bg-white rounded-xl border-2 border-[#0A8A43] overflow-hidden">
                    <div className="bg-gradient-to-r from-[#066833] to-[#0A8A43] px-6 py-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Layers className="w-5 h-5 text-[#E8C21A]" />
                        <div>
                          <h2 className="text-white font-bold">{subscriptionData.planLabel}</h2>
                          <p className="text-green-200 text-xs">Articles Premium + Journal Numrique (e-Reader)</p>
                        </div>
                      </div>
                      <span className="px-3 py-1 bg-white/20 text-white text-xs font-bold rounded-full">ACTIF</span>
                    </div>
                    <div className="p-6">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                        <div className="bg-[#F8F8F5] rounded-lg p-3.5">
                          <p className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mb-1">Priode</p>
                          <p className="text-sm font-bold text-[#1D2939] capitalize">{subscriptionData.period}</p>
                        </div>
                        <div className="bg-[#F8F8F5] rounded-lg p-3.5">
                          <p className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mb-1">Montant</p>
                          <p className="text-sm font-bold text-[#1D2939]">{subscriptionData.priceMonthly} FCFA/mois</p>
                        </div>
                        <div className="bg-[#F8F8F5] rounded-lg p-3.5">
                          <p className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mb-1">Prochain paiement</p>
                          <p className="text-sm font-bold text-[#1D2939]">{subscriptionData.nextBilling}</p>
                        </div>
                        <div className="bg-[#F8F8F5] rounded-lg p-3.5">
                          <p className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mb-1">Moyen de paiement</p>
                          <p className="text-sm font-bold text-[#1D2939]">{subscriptionData.paymentMethod}</p>
                        </div>
                      </div>

                      {/* Features included */}
                      <h3 className="text-sm font-bold text-[#1D2939] mb-3">{t("userAccount.subscriptionTab.included")}</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-6">
                        {[
                          { label: t("userAccount.subscriptionTab.features.premiumArticles"), active: subscriptionData.features.premiumArticles },
                          { label: t("userAccount.subscriptionTab.features.pdfJournal"), active: subscriptionData.features.pdfJournal },
                          { label: t("userAccount.subscriptionTab.features.archives"), active: subscriptionData.features.archives },
                          { label: t("userAccount.subscriptionTab.features.noAds"), active: subscriptionData.features.noAds },
                          { label: t("userAccount.subscriptionTab.features.newsletter"), active: subscriptionData.features.newsletter },
                          { label: t("userAccount.subscriptionTab.features.earlyAccess"), active: subscriptionData.features.earlyAccess },
                        ].map((f) => (
                          <div key={f.label} className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${f.active ? "text-[#0A8A43]" : "text-gray-300"}`} />
                            <span className={f.active ? "text-[#1D2939]" : "text-[#667085] line-through"}>{f.label}</span>
                          </div>
                        ))}
                      </div>

                      {/* Auto-renewal toggle */}
                      <div className="flex items-center justify-between py-4 border-t border-gray-200">
                        <div>
                          <p className="text-sm font-bold text-[#1D2939]">{t("userAccount.subscriptionTab.autoRenewal")}</p>
                          <p className="text-xs text-[#667085]">{t("userAccount.subscriptionTab.autoRenewalDesc")}</p>
                        </div>
                        <button className="text-[#0A8A43]">
                          {subscriptionData.autoRenewal ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8 text-gray-300" />}
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
                        <Link href={buildSubscriptionUrl()} className="px-5 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                          {t("userAccount.subscriptionTab.changePlan")}
                        </Link>
                        <button className="px-5 py-2.5 border border-gray-300 text-[#475467] text-sm rounded-lg hover:bg-gray-50 transition-colors">
                          {t("userAccount.subscriptionTab.changePayment")}
                        </button>
                        <button onClick={() => setShowCancelModal(true)} className="px-5 py-2.5 text-[#F21F26] text-sm font-medium hover:bg-red-50 rounded-lg transition-colors">
                          {t("userAccount.subscriptionTab.cancelBtn")}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Other Plans */}
                  <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <h3 className="text-base font-bold text-[#1D2939] mb-4">{t("userAccount.subscriptionTab.otherPlans")}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="border border-gray-200 rounded-xl p-5 hover:border-[#0A8A43] transition-colors">
                        <div className="flex items-center gap-2 mb-2">
                          <FileText className="w-5 h-5 text-[#0A8A43]" />
                          <h4 className="font-bold text-[#1D2939]">{t("userAccount.subscriptionTab.premiumPlan.title")}</h4>
                        </div>
                        <p className="text-xs text-[#667085] mb-3">{t("userAccount.subscriptionTab.premiumPlan.desc")}</p>
                        <p className="text-lg font-black text-[#1D2939]">{t("userAccount.subscriptionTab.premiumPlan.price", { price: "3 500" })}</p>
                      </div>
                      <div className="border border-gray-200 rounded-xl p-5 hover:border-[#1FA9E1] transition-colors">
                        <div className="flex items-center gap-2 mb-2">
                          <Newspaper className="w-5 h-5 text-[#1FA9E1]" />
                          <h4 className="font-bold text-[#1D2939]">{t("userAccount.subscriptionTab.digitalPlan.title")}</h4>
                        </div>
                        <p className="text-xs text-[#667085] mb-3">{t("userAccount.subscriptionTab.digitalPlan.desc")}</p>
                        <p className="text-lg font-black text-[#1D2939]">{t("userAccount.subscriptionTab.digitalPlan.price", { price: "4 375" })}</p>
                      </div>
                    </div>
                  </div>

                  {/* Cancel Modal */}
                  {showCancelModal && (
                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-bold text-[#1D2939]">{t("userAccount.subscriptionTab.cancelModal.title")}</h3>
                          <button onClick={() => setShowCancelModal(false)} className="p-1 hover:bg-gray-100 rounded"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="bg-[#FFF3CD] border border-[#E8C21A]/30 rounded-lg p-4 mb-5">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-[#B8960A] flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-sm font-bold text-[#1D2939]">{t("userAccount.subscriptionTab.cancelModal.warningTitle")}</p>
                              <ul className="text-xs text-[#475467] mt-1 space-y-1">
                                {t("userAccount.subscriptionTab.cancelModal.warningFeatures", { returnObjects: true }).map((feat: string, i: number) => (
                                  <li key={i}>• {feat}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                        <p className="text-sm text-[#475467] mb-5">{t("userAccount.subscriptionTab.cancelModal.info", { date: subscriptionData.endDate })}</p>
                        <div className="flex gap-3">
                          <button onClick={() => setShowCancelModal(false)} className="flex-1 px-4 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                            {t("userAccount.subscriptionTab.cancelModal.keepBtn")}
                          </button>
                          <button onClick={() => setShowCancelModal(false)} className="px-4 py-2.5 border border-[#F21F26] text-[#F21F26] text-sm font-medium rounded-lg hover:bg-red-50 transition-colors">
                            {t("userAccount.subscriptionTab.cancelModal.confirmBtn")}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* --- ARTICLES SAUVEGARDS --- */}
              {activeTab === "saved" && (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center gap-3">
                    <h2 className="text-lg font-bold text-[#1D2939] flex-1">{t("userAccount.saved.title", { count: savedArticles.length })}</h2>
                    <div className="flex gap-2">
                      {["all", "POLITIQUE", "ÉCONOMIE", "SOCIÉTÉ", "INTERNATIONAL"].map((f) => (
                        <button
                          key={f}
                          onClick={() => setSavedFilter(f)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                            savedFilter === f ? "bg-[#0A8A43] text-white" : "bg-gray-100 text-[#475467] hover:bg-gray-200"
                          }`}
                        >
                          {f === "all" ? t("userAccount.saved.filters.all") : f}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {savedArticles
                      .filter((a) => savedFilter === "all" || a.rubric === savedFilter)
                      .map((a) => (
                        <div key={a.id} className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50 transition-colors group">
                          <Bookmark className="w-4 h-4 text-[#0A8A43] flex-shrink-0 mt-1" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-bold tracking-wider" style={{ color: a.color }}>{a.rubric}</span>
                              {a.premium && <span className="flex items-center gap-0.5 text-[9px] font-bold text-[#B8960A]"><Crown className="w-2.5 h-2.5" /> PREMIUM</span>}
                            </div>
                            <Link href={a.slug ? `/article/${a.slug}` : "#"} className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors block">{a.title}</Link>
                            <div className="flex items-center gap-3 mt-1.5 text-xs text-[#667085]">
                              <span>{a.date}</span>
                              <span className="opacity-40"></span>
                              <span>{a.readTime}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Link href={a.slug ? `/article/${a.slug}` : "#"} className="p-1.5 text-[#667085] hover:text-[#0A8A43] transition-colors"><ExternalLink className="w-4 h-4" /></Link>
                            <button className="p-1.5 text-[#667085] hover:text-[#F21F26] transition-colors"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* --- HISTORIQUE DE LECTURE --- */}
              {activeTab === "history" && (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#1D2939]">{t("userAccount.history.title")}</h2>
                    <button className="text-xs text-[#F21F26] font-medium hover:underline">{t("userAccount.history.clearBtn")}</button>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {readHistory.map((item) => (
                      <Link key={item.id} href={item.slug ? `/article/${item.slug}` : "#"} className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50 transition-colors group">
                        <div className="w-1.5 h-12 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-bold tracking-wider" style={{ color: item.color }}>{item.rubric}</span>
                          <h3 className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors mt-0.5">{item.title}</h3>
                          <p className="text-xs text-[#667085] mt-1">{item.readDate}</p>
                        </div>
                        <div className="flex-shrink-0 text-right">
                          {item.progress === 100 ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0A8A43]">
                              <Check className="w-3 h-3" /> {t("userAccount.history.read")}
                            </span>
                          ) : (
                            <div className="text-right">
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
                </div>
              )}

              {/* --- NOTIFICATIONS --- */}
              {activeTab === "notifications" && (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h2 className="text-lg font-bold text-[#1D2939]">{t("userAccount.notifications.title")}</h2>
                    <p className="text-sm text-[#475467] mt-1">{t("userAccount.notifications.subtitle")}</p>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {notificationPrefs.map((pref) => (
                      <div key={pref.id} className="flex items-center justify-between px-6 py-4">
                        <div className="flex-1 min-w-0 mr-4">
                          <p className="text-sm font-bold text-[#1D2939]">{pref.label}</p>
                          <p className="text-xs text-[#667085] mt-0.5">{pref.desc}</p>
                        </div>
                        <button
                          onClick={() => setNotifications({ ...notifications, [pref.id]: !notifications[pref.id] })}
                          className="flex-shrink-0"
                        >
                          {notifications[pref.id] ? (
                            <ToggleRight className="w-9 h-9 text-[#0A8A43]" />
                          ) : (
                            <ToggleLeft className="w-9 h-9 text-gray-300" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="px-6 py-4 bg-[#F8F8F5] border-t border-gray-200">
                    <p className="text-xs text-[#667085]">
                      <Shield className="w-3 h-3 inline mr-1" />
                      {t("userAccount.notifications.securityNote")}
                    </p>
                  </div>
                </div>
              )}

              {/* --- SCURIT --- */}
              {activeTab === "security" && (
                <div className="space-y-6">
                  {passwordChanged && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#0A8A43]" />
                      <p className="text-sm font-medium text-[#0A8A43]">{t("userAccount.security.successMsg")}</p>
                    </div>
                  )}

                  {/* Change Password */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">{t("userAccount.security.passwordTitle")}</h2>
                    </div>
                    <form onSubmit={handleChangePassword} className="p-6 space-y-4 max-w-lg">
                      <div>
                        <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">{t("userAccount.security.currentPassword")}</label>
                        <div className="relative">
                          <input type={showPassword ? "text" : "password"} placeholder="••••••••" required
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" />
                          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085]">
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">{t("userAccount.security.newPassword")}</label>
                        <input type="password" placeholder={t("userAccount.security.newPasswordPlaceholder")} required minLength={8}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">{t("userAccount.security.confirmPassword")}</label>
                        <input type="password" placeholder="" required minLength={8}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" />
                      </div>
                      <button type="submit" className="px-6 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                        {t("userAccount.security.updatePasswordBtn")}
                      </button>
                    </form>
                  </div>

                  {/* Active Sessions */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                      <h2 className="text-lg font-bold text-[#1D2939]">{t("userAccount.security.sessionsTitle")}</h2>
                      <button className="text-xs text-[#F21F26] font-medium hover:underline">{t("userAccount.security.disconnectAll")}</button>
                    </div>
                    <div className="divide-y divide-gray-100">
                      {[
                        { device: "Chrome · Windows 11", icon: Monitor, location: "Yaoundé, Cameroun", ip: "197.159.xxx.xxx", lastActive: "Maintenant", current: true },
                        { device: "Safari · iPhone 15", icon: Smartphone, location: "Yaoundé, Cameroun", ip: "197.159.xxx.xxx", lastActive: "Il y a 2h", current: false },
                        { device: "Firefox · macOS", icon: Globe, location: "Douala, Cameroun", ip: "41.204.xxx.xxx", lastActive: "Hier, 18h30", current: false },
                      ].map((s, i) => (
                        <div key={i} className="flex items-center gap-4 px-6 py-4">
                          <div className="w-10 h-10 bg-[#F8F8F5] rounded-lg flex items-center justify-center flex-shrink-0">
                            <s.icon className="w-5 h-5 text-[#475467]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-[#1D2939]">{s.device}</p>
                              {s.current && <span className="px-1.5 py-0.5 bg-green-100 text-[#0A8A43] text-[9px] font-bold rounded">{t("userAccount.security.currentSession")}</span>}
                            </div>
                            <p className="text-xs text-[#667085] mt-0.5">{s.location} · {s.ip} · {s.lastActive}</p>
                          </div>
                          {!s.current && (
                            <button className="text-xs text-[#F21F26] font-bold hover:underline flex-shrink-0">{t("userAccount.security.disconnectSession")}</button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Two-Factor Authentication */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">{t("userAccount.security.twoFactorTitle")}</h2>
                    </div>
                    <div className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-[#F8F8F5] rounded-lg flex items-center justify-center flex-shrink-0">
                          <Shield className="w-6 h-6 text-[#667085]" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-[#1D2939] mb-1">{t("userAccount.security.twoFactorSubtitle")}</p>
                          <p className="text-xs text-[#667085] mb-4">{t("userAccount.security.twoFactorDesc")}</p>
                          <button className="px-5 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                            {t("userAccount.security.enableTwoFactor")}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Delete Account */}
                  <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
                    <div className="p-6 flex items-start gap-4">
                      <AlertCircle className="w-5 h-5 text-[#F21F26] flex-shrink-0 mt-0.5" />
                      <div>
                        <h3 className="text-sm font-bold text-[#F21F26] mb-1">{t("userAccount.security.deleteTitle")}</h3>
                        <p className="text-xs text-[#667085] mb-3">{t("userAccount.security.deleteDesc")}</p>
                        <button className="px-4 py-2 border border-[#F21F26] text-[#F21F26] text-xs font-bold rounded-lg hover:bg-red-50 transition-colors">
                          {t("userAccount.security.deleteBtn")}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* --- FACTURES & PAIEMENTS --- */}
              {activeTab === "invoices" && (
                <div className="space-y-6">
                  {/* Payment Method */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">{t("userAccount.invoices.paymentMethodTitle")}</h2>
                    </div>
                    <div className="p-6">
                      <div className="flex items-center gap-4 p-4 bg-[#F8F8F5] rounded-lg border border-gray-200">
                        <div className="w-12 h-12 bg-[#FF6600] rounded-lg flex items-center justify-center text-white font-black text-xs">OM</div>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-[#1D2939]">Orange Money</p>
                          <p className="text-xs text-[#667085]">{subscriptionData.paymentRef}</p>
                        </div>
                        <span className="px-2 py-0.5 bg-green-100 text-[#0A8A43] text-[10px] font-bold rounded">{t("userAccount.invoices.defaultBadge")}</span>
                        <button className="text-xs text-[#0A8A43] font-bold hover:underline">{t("userAccount.invoices.editBtn")}</button>
                      </div>
                      <button className="mt-3 text-sm text-[#0A8A43] font-bold hover:underline flex items-center gap-1">
                        {t("userAccount.invoices.addMethod")}
                      </button>
                    </div>
                  </div>

                  {/* Invoices Table */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                      <h2 className="text-lg font-bold text-[#1D2939]">{t("userAccount.invoices.historyTitle")}</h2>
                      <button className="text-xs text-[#0A8A43] font-bold hover:underline flex items-center gap-1">
                        <Download className="w-3.5 h-3.5" /> {t("userAccount.invoices.downloadAll")}
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-[#F8F8F5]">
                            <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">{t("userAccount.invoices.table.invoiceNo")}</th>
                            <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">{t("userAccount.invoices.table.date")}</th>
                            <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">{t("userAccount.invoices.table.desc")}</th>
                            <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">{t("userAccount.invoices.table.amount")}</th>
                            <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">{t("userAccount.invoices.table.payment")}</th>
                            <th className="text-left px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">{t("userAccount.invoices.table.status")}</th>
                            <th className="text-right px-6 py-3 font-bold text-[#667085] text-[10px] uppercase tracking-wider">{t("userAccount.invoices.table.action")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {invoices.map((inv) => (
                            <tr key={inv.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                              <td className="px-6 py-3.5 font-mono text-xs font-bold text-[#1D2939]">{inv.id}</td>
                              <td className="px-6 py-3.5 text-[#475467]">{inv.date}</td>
                              <td className="px-6 py-3.5 text-[#1D2939]">{inv.desc}</td>
                              <td className="px-6 py-3.5 font-bold text-[#1D2939]">{inv.amount} FCFA</td>
                              <td className="px-6 py-3.5 text-[#475467]">{inv.method}</td>
                              <td className="px-6 py-3.5">
                                <span className="px-2 py-0.5 bg-green-100 text-[#0A8A43] text-[10px] font-bold rounded">{t("userAccount.invoices.paid")}</span>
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
                      <p className="text-xs text-[#667085]">{t("userAccount.invoices.totalPaid", { amount: "72 000" })}</p>
                      <p className="text-xs text-[#667085]">{t("userAccount.invoices.invoiceCount", { count: 5 })}</p>
                    </div>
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
          edition={{
            id: selectedEdition.id,
            num: selectedEdition.num,
            date: selectedEdition.date,
            fullDate: new Date(),
            publication: selectedEdition.pub,
            coverUrl: selectedEdition.img,
            previewUrl: selectedEdition.img,
            fileSize: "4.2 MB",
            pages: 24,
            isPremium: true,
            price: 400
          }}
          onClose={() => setIsReaderOpen(false)}
          isSubscribed={true}
        />
      )}
    </div>
  );
}
