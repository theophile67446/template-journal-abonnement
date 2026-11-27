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
import { Link } from "wouter";
import KiosqueReader from "@/components/KiosqueReader";
import { EDITIONS } from "@/lib/kiosqueData";
import { getPurchasedEditionIds, subscribeToEditionAccess } from "@/lib/editionAccess";

/**
 * ESPACE UTILISATEUR — MON COMPTE
 * Dashboard complet avec navigation latérale :
 * 1. Tableau de bord (overview)
 * 2. Profil (informations personnelles, photo, préférences)
 * 3. Abonnement (gestion des 2 piliers, upgrade, résiliation)
 * 4. Articles sauvegardés (avec filtres)
 * 5. Historique de lecture
 * 6. Notifications (préférences)
 * 7. Sécurité (mot de passe, sessions, 2FA)
 * 8. Factures & Paiements
 */

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png";

// ─── MOCK DATA ───
const userData = {
  firstName: "Jean",
  lastName: "Kamdem",
  email: "jean.kamdem@example.com",
  phone: "+237 699 123 456",
  city: "Yaoundé",
  country: "Cameroun",
  joinDate: "15 Janvier 2025",
  avatar: "JK",
};

const subscriptionData = {
  plan: "integrale",
  planLabel: "Offre Intégrale",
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
  { id: 1, title: "Cameroun - Vatican : Le pape Léon XIV arrive en avril pour une visite apostolique historique", rubric: "POLITIQUE", color: "#066833", date: "26 Fév 2026", readTime: "8 min", premium: true },
  { id: 2, title: "Préparatifs pour la MC14 : Le Cameroun prêt à accueillir les délégués de l'OMC", rubric: "ÉCONOMIE", color: "#0A8A43", date: "24 Mar 2026", readTime: "5 min", premium: false },
  { id: 3, title: "Semaine mondiale de l'argent : Sensibilisation à l'éducation financière", rubric: "ÉCONOMIE", color: "#0A8A43", date: "24 Mar 2026", readTime: "4 min", premium: true },
  { id: 4, title: "Lutte contre la haine et la xénophobie : Le Cameroun s'engage", rubric: "SOCIÉTÉ", color: "#475467", date: "21 Mar 2026", readTime: "6 min", premium: false },
  { id: 5, title: "Assemblée nationale : Théodore Datouo élu président du bureau permanent", rubric: "POLITIQUE", color: "#066833", date: "18 Mar 2026", readTime: "5 min", premium: true },
  { id: 6, title: "Sénégal : Élections législatives anticipées dans un contexte tendu", rubric: "INTERNATIONAL", color: "#1FA9E1", date: "15 Mar 2026", readTime: "7 min", premium: false },
];

const readHistory = [
  { id: 1, title: "Cameroun - Vatican : Le pape Léon XIV arrive en avril", rubric: "POLITIQUE", color: "#066833", readDate: "Aujourd'hui, 14h30", progress: 100 },
  { id: 2, title: "MC14 de l'OMC : Le Cameroun prêt à accueillir les délégués", rubric: "ÉCONOMIE", color: "#0A8A43", readDate: "Aujourd'hui, 10h15", progress: 100 },
  { id: 3, title: "Économie numérique : Le Cameroun accélère sa transformation", rubric: "ÉCONOMIE", color: "#0A8A43", readDate: "Hier, 18h45", progress: 65 },
  { id: 4, title: "Assemblée nationale : Les premiers actes du nouveau bureau", rubric: "POLITIQUE", color: "#066833", readDate: "Hier, 09h20", progress: 100 },
  { id: 5, title: "Sports : Lions Indomptables en stage de préparation à Douala", rubric: "SPORTS", color: "#0A8A43", readDate: "23 Mar, 16h00", progress: 40 },
  { id: 6, title: "Régions : Le développement du Grand Nord en question", rubric: "RÉGIONS", color: "#475467", readDate: "22 Mar, 11h30", progress: 100 },
];

const invoices = [
  { id: "CT-2026-0312", date: "15 Mar 2026", desc: "Offre Intégrale — Mensuel", amount: "6 500", method: "Orange Money", status: "paid" },
  { id: "CT-2026-0215", date: "15 Fév 2026", desc: "Offre Intégrale — Mensuel", amount: "6 500", method: "Orange Money", status: "paid" },
  { id: "CT-2026-0115", date: "15 Jan 2026", desc: "Offre Intégrale — Mensuel", amount: "6 500", method: "Orange Money", status: "paid" },
  { id: "CT-2025-1215", date: "15 Déc 2025", desc: "Offre Intégrale — Mensuel", amount: "6 500", method: "Orange Money", status: "paid" },
  { id: "CT-2025-1115", date: "15 Nov 2025", desc: "Offre Intégrale — Mensuel", amount: "6 500", method: "Orange Money", status: "paid" },
];

const notificationPrefs = [
  { id: "breaking", label: "Alertes Breaking News", desc: "Notifications push pour les informations urgentes", default: true },
  { id: "daily", label: "Newsletter quotidienne", desc: "L'essentiel de l'actualité chaque matin à 6h", default: true },
  { id: "weekly", label: "Résumé hebdomadaire", desc: "Les articles les plus lus de la semaine", default: false },
  { id: "politique", label: "Politique", desc: "Alertes sur l'actualité politique nationale", default: true },
  { id: "economie", label: "Économie", desc: "Alertes sur l'actualité économique", default: false },
  { id: "international", label: "International", desc: "Alertes sur l'actualité internationale", default: true },
  { id: "sports", label: "Sports", desc: "Résultats et actualités sportives", default: false },
  { id: "promo", label: "Offres et promotions", desc: "Offres spéciales abonnement et événements", default: true },
];

type TabId = "dashboard" | "library" | "profile" | "subscription" | "saved" | "history" | "notifications" | "security" | "invoices";

const DEFAULT_LIBRARY_EDITION_IDS = ["ct-12845", "ct-12844", "nyanga-154"];

const tabs: { id: TabId; label: string; icon: any; badge?: number }[] = [
  { id: "dashboard", label: "Tableau de bord", icon: TrendingUp },
  { id: "library", label: "Mon Kiosque", icon: Library, badge: 3 },
  { id: "profile", label: "Mon profil", icon: User },
  { id: "subscription", label: "Abonnement", icon: Crown },
  { id: "saved", label: "Articles sauvegardés", icon: Bookmark, badge: savedArticles.length },
  { id: "history", label: "Historique de lecture", icon: Clock },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Sécurité", icon: Lock },
  { id: "invoices", label: "Factures & Paiements", icon: FileText },
];

export default function UserAccount() {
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
  }, [libraryRefreshKey]);

  useEffect(() => {
    const syncLibrary = () => {
      setLibraryRefreshKey((currentValue) => currentValue + 1);
    };

    return subscribeToEditionAccess(syncLibrary);
  }, []);

  const legacyPurchasedEditions = [
     { id: "ct-12845", num: "N° 12.845", date: "28 Mar 2026", pub: "Cameroon Tribune", img: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/edition-numerique-6.webp" },
     { id: "ct-12844", num: "N° 12.844", date: "27 Mar 2026", pub: "Cameroon Tribune", img: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/edition-numerique-2.webp" },
     { id: "nyanga-154", num: "N° 154", date: "Mars 2026", pub: "Nyanga", img: "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/nyanga-3.webp" },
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
              <Link href="/" className="hover:text-[#0A8A43] transition-colors">Accueil</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-[#1D2939] font-medium">Mon compte</span>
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
                    <Crown className="w-3 h-3" /> ABONNÉ INTÉGRAL
                  </span>
                </div>
                <p className="text-green-100 text-sm">Membre depuis {userData.joinDate}</p>
              </div>
              <div className="hidden sm:flex items-center gap-3">
                <Link href="/kiosque" className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-sm font-bold rounded-lg border border-white/20 transition-colors flex items-center gap-2">
                  <Newspaper className="w-4 h-4" /> Kiosque
                </Link>
                <Link href="/subscription" className="px-4 py-2 bg-[#E8C21A] hover:bg-[#D4B118] text-[#1D2939] text-sm font-bold rounded-lg transition-colors flex items-center gap-2">
                  <Crown className="w-4 h-4" /> Gérer l'abonnement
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

            {/* ═══ SIDEBAR ═══ */}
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
                  <Link href="/connexion" className="w-full flex items-center gap-3 px-5 py-3.5 text-sm font-medium text-[#F21F26] hover:bg-red-50 transition-colors">
                    <LogOut className="w-4 h-4" />
                    Se déconnecter
                  </Link>
                </div>
              </nav>
            </aside>

            {/* ═══ MAIN CONTENT ═══ */}
            <div className="lg:col-span-9 space-y-6">

              {/* ─── TABLEAU DE BORD ─── */}
              {activeTab === "dashboard" && (
                <>
                  {/* Stats Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: "Articles lus", value: "147", sub: "ce mois", icon: Eye, color: "#0A8A43" },
                      { label: "Sauvegardés", value: String(savedArticles.length), sub: "articles", icon: Bookmark, color: "#1FA9E1" },
                      { label: "Abonnement", value: "Actif", sub: "Intégrale", icon: Crown, color: "#E8C21A" },
                      { label: "Prochain paiement", value: "15 Avr", sub: "6 500 FCFA", icon: Calendar, color: "#066833" },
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
                          <Clock className="w-4 h-4 text-[#667085]" /> Lectures récentes
                        </h3>
                        <button onClick={() => setActiveTab("history")} className="text-xs text-[#0A8A43] font-bold hover:underline">Tout voir</button>
                      </div>
                      <div className="space-y-3">
                        {readHistory.slice(0, 4).map((item) => (
                          <Link key={item.id} href="/article" className="flex items-start gap-3 group">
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
                          <Bookmark className="w-4 h-4 text-[#667085]" /> Articles sauvegardés
                        </h3>
                        <button onClick={() => setActiveTab("saved")} className="text-xs text-[#0A8A43] font-bold hover:underline">Tout voir</button>
                      </div>
                      <div className="space-y-3">
                        {savedArticles.slice(0, 4).map((item) => (
                          <Link key={item.id} href="/article" className="flex items-start gap-3 group">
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
                          <span className="text-sm font-bold text-green-200">OFFRE INTÉGRALE</span>
                        </div>
                        <p className="text-lg font-bold mb-1">Articles Premium + Journal Numérique</p>
                        <p className="text-green-200 text-sm">Prochain renouvellement le {subscriptionData.nextBilling} — {subscriptionData.priceMonthly} FCFA/mois</p>
                      </div>
                      <button onClick={() => setActiveTab("subscription")} className="px-5 py-2.5 bg-white/15 hover:bg-white/25 text-white font-bold text-sm rounded-lg border border-white/20 transition-colors flex-shrink-0">
                        Gérer →
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* ─── MON KIOSQUE (BIBLIOTHÈQUE PDF) ─── */}
              {activeTab === "library" && (
                <div className="space-y-6">
                  <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                      <div>
                        <h2 className="text-xl font-black text-[#1D2939]">Ma Bibliothèque Numérique</h2>
                        <p className="text-sm text-[#667085]">Accédez à vos éditions achetées et abonnements.</p>
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
                        <input
                          type="text"
                          placeholder="Rechercher par date ou numéro..."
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
                        <h4 className="text-sm font-bold text-[#1D2939]">Aucune édition trouvée</h4>
                        <p className="text-xs text-[#667085] mt-1">Vos éditions achetées apparaîtront ici.</p>
                      </div>
                    )}
                  </div>

                  <div className="bg-[#FFF9E6] border border-[#FFE4A1] rounded-xl p-5 flex gap-4 items-start">
                    <Shield className="w-5 h-5 text-[#B28C00] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-[#8C6D00] mb-1">Accès sécurisé exclusivement</p>
                      <p className="text-xs text-[#B28C00] leading-relaxed">
                        Pour des raisons de sécurité et de protection des droits, les éditions PDF sont consultables uniquement via notre lecteur interactif haute définition. Le téléchargement local n'est plus autorisé.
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
                      <p className="text-sm font-medium text-[#0A8A43]">Vos informations ont été mises à jour avec succès.</p>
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
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Prénom</label>
                          <input type="text" defaultValue={userData.firstName} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Nom</label>
                          <input type="text" defaultValue={userData.lastName} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Adresse e-mail</label>
                          <input type="email" defaultValue={userData.email} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Téléphone</label>
                          <input type="tel" defaultValue={userData.phone} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Ville</label>
                          <input type="text" defaultValue={userData.city} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Pays</label>
                          <input type="text" defaultValue={userData.country} disabled={!editingProfile}
                            className={`w-full px-4 py-2.5 border rounded-lg text-sm transition-colors ${editingProfile ? "border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" : "border-transparent bg-[#F8F8F5] text-[#1D2939]"}`} />
                        </div>
                      </div>
                      {editingProfile && (
                        <div className="mt-6 pt-5 border-t border-gray-200 flex gap-3">
                          <button onClick={handleSaveProfile} className="px-6 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                            Enregistrer les modifications
                          </button>
                          <button onClick={() => setEditingProfile(false)} className="px-6 py-2.5 border border-gray-300 text-[#475467] text-sm rounded-lg hover:bg-gray-50 transition-colors">
                            Annuler
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Newsletter Preferences */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">Préférences de contenu</h2>
                    </div>
                    <div className="p-6">
                      <p className="text-sm text-[#475467] mb-4">Sélectionnez les rubriques qui vous intéressent pour personnaliser votre fil d'actualités.</p>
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

              {/* ─── ABONNEMENT ─── */}
              {activeTab === "subscription" && (
                <div className="space-y-6">
                  {/* Current Plan */}
                  <div className="bg-white rounded-xl border-2 border-[#0A8A43] overflow-hidden">
                    <div className="bg-gradient-to-r from-[#066833] to-[#0A8A43] px-6 py-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Layers className="w-5 h-5 text-[#E8C21A]" />
                        <div>
                          <h2 className="text-white font-bold">{subscriptionData.planLabel}</h2>
                          <p className="text-green-200 text-xs">Articles Premium + Journal Numérique (e-Reader)</p>
                        </div>
                      </div>
                      <span className="px-3 py-1 bg-white/20 text-white text-xs font-bold rounded-full">ACTIF</span>
                    </div>
                    <div className="p-6">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                        <div className="bg-[#F8F8F5] rounded-lg p-3.5">
                          <p className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mb-1">Période</p>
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
                      <h3 className="text-sm font-bold text-[#1D2939] mb-3">Inclus dans votre abonnement</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-6">
                        {[
                          { label: "Articles premium illimités", active: subscriptionData.features.premiumArticles },
                          { label: "Journal numérique quotidien", active: subscriptionData.features.pdfJournal },
                          { label: "Archives complètes", active: subscriptionData.features.archives },
                          { label: "Navigation sans publicité", active: subscriptionData.features.noAds },
                          { label: "Newsletters exclusives", active: subscriptionData.features.newsletter },
                          { label: "Accès anticipé aux éditions", active: subscriptionData.features.earlyAccess },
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
                          <p className="text-sm font-bold text-[#1D2939]">Renouvellement automatique</p>
                          <p className="text-xs text-[#667085]">Votre abonnement sera renouvelé automatiquement à la date d'échéance.</p>
                        </div>
                        <button className="text-[#0A8A43]">
                          {subscriptionData.autoRenewal ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8 text-gray-300" />}
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
                        <Link href="/subscription" className="px-5 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                          Changer de formule
                        </Link>
                        <button className="px-5 py-2.5 border border-gray-300 text-[#475467] text-sm rounded-lg hover:bg-gray-50 transition-colors">
                          Modifier le moyen de paiement
                        </button>
                        <button onClick={() => setShowCancelModal(true)} className="px-5 py-2.5 text-[#F21F26] text-sm font-medium hover:bg-red-50 rounded-lg transition-colors">
                          Résilier l'abonnement
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Other Plans */}
                  <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <h3 className="text-base font-bold text-[#1D2939] mb-4">Autres formules disponibles</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="border border-gray-200 rounded-xl p-5 hover:border-[#0A8A43] transition-colors">
                        <div className="flex items-center gap-2 mb-2">
                          <FileText className="w-5 h-5 text-[#0A8A43]" />
                          <h4 className="font-bold text-[#1D2939]">Articles Premium</h4>
                        </div>
                        <p className="text-xs text-[#667085] mb-3">Accès illimité aux contenus exclusifs du site.</p>
                        <p className="text-lg font-black text-[#1D2939]">3 500 <span className="text-sm font-normal text-[#667085]">FCFA/mois</span></p>
                      </div>
                      <div className="border border-gray-200 rounded-xl p-5 hover:border-[#1FA9E1] transition-colors">
                        <div className="flex items-center gap-2 mb-2">
                          <Newspaper className="w-5 h-5 text-[#1FA9E1]" />
                          <h4 className="font-bold text-[#1D2939]">Journal Numérique</h4>
                        </div>
                        <p className="text-xs text-[#667085] mb-3">Éditions numériques complètes + archives.</p>
                        <p className="text-lg font-black text-[#1D2939]">4 375 <span className="text-sm font-normal text-[#667085]">FCFA/mois</span></p>
                      </div>
                    </div>
                  </div>

                  {/* Cancel Modal */}
                  {showCancelModal && (
                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-bold text-[#1D2939]">Résilier l'abonnement ?</h3>
                          <button onClick={() => setShowCancelModal(false)} className="p-1 hover:bg-gray-100 rounded"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="bg-[#FFF3CD] border border-[#E8C21A]/30 rounded-lg p-4 mb-5">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-[#B8960A] flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-sm font-bold text-[#1D2939]">Vous perdrez l'accès à :</p>
                              <ul className="text-xs text-[#475467] mt-1 space-y-1">
                                <li>• Articles premium exclusifs</li>
                                <li>• Journal numérique PDF quotidien</li>
                                <li>• Archives complètes</li>
                                <li>• Navigation sans publicité</li>
                              </ul>
                            </div>
                          </div>
                        </div>
                        <p className="text-sm text-[#475467] mb-5">Votre abonnement restera actif jusqu'au <strong>{subscriptionData.endDate}</strong>. Vous ne serez pas remboursé pour la période en cours.</p>
                        <div className="flex gap-3">
                          <button onClick={() => setShowCancelModal(false)} className="flex-1 px-4 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                            Garder mon abonnement
                          </button>
                          <button onClick={() => setShowCancelModal(false)} className="px-4 py-2.5 border border-[#F21F26] text-[#F21F26] text-sm font-medium rounded-lg hover:bg-red-50 transition-colors">
                            Confirmer la résiliation
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ─── ARTICLES SAUVEGARDÉS ─── */}
              {activeTab === "saved" && (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center gap-3">
                    <h2 className="text-lg font-bold text-[#1D2939] flex-1">Articles sauvegardés ({savedArticles.length})</h2>
                    <div className="flex gap-2">
                      {["all", "POLITIQUE", "ÉCONOMIE", "SOCIÉTÉ", "INTERNATIONAL"].map((f) => (
                        <button
                          key={f}
                          onClick={() => setSavedFilter(f)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                            savedFilter === f ? "bg-[#0A8A43] text-white" : "bg-gray-100 text-[#475467] hover:bg-gray-200"
                          }`}
                        >
                          {f === "all" ? "Tous" : f}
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
                            <Link href="/article" className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors block">{a.title}</Link>
                            <div className="flex items-center gap-3 mt-1.5 text-xs text-[#667085]">
                              <span>{a.date}</span>
                              <span className="opacity-40">•</span>
                              <span>{a.readTime}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Link href="/article" className="p-1.5 text-[#667085] hover:text-[#0A8A43] transition-colors"><ExternalLink className="w-4 h-4" /></Link>
                            <button className="p-1.5 text-[#667085] hover:text-[#F21F26] transition-colors"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* ─── HISTORIQUE DE LECTURE ─── */}
              {activeTab === "history" && (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#1D2939]">Historique de lecture</h2>
                    <button className="text-xs text-[#F21F26] font-medium hover:underline">Effacer l'historique</button>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {readHistory.map((item) => (
                      <Link key={item.id} href="/article" className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50 transition-colors group">
                        <div className="w-1.5 h-12 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-bold tracking-wider" style={{ color: item.color }}>{item.rubric}</span>
                          <h3 className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors mt-0.5">{item.title}</h3>
                          <p className="text-xs text-[#667085] mt-1">{item.readDate}</p>
                        </div>
                        <div className="flex-shrink-0 text-right">
                          {item.progress === 100 ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0A8A43]">
                              <Check className="w-3 h-3" /> Lu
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

              {/* ─── NOTIFICATIONS ─── */}
              {activeTab === "notifications" && (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h2 className="text-lg font-bold text-[#1D2939]">Préférences de notifications</h2>
                    <p className="text-sm text-[#475467] mt-1">Choisissez les alertes et newsletters que vous souhaitez recevoir.</p>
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
                      Vous pouvez modifier ces préférences à tout moment. Nous ne partageons jamais vos données avec des tiers.
                    </p>
                  </div>
                </div>
              )}

              {/* ─── SÉCURITÉ ─── */}
              {activeTab === "security" && (
                <div className="space-y-6">
                  {passwordChanged && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#0A8A43]" />
                      <p className="text-sm font-medium text-[#0A8A43]">Votre mot de passe a été modifié avec succès.</p>
                    </div>
                  )}

                  {/* Change Password */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">Modifier le mot de passe</h2>
                    </div>
                    <form onSubmit={handleChangePassword} className="p-6 space-y-4 max-w-lg">
                      <div>
                        <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Mot de passe actuel</label>
                        <div className="relative">
                          <input type={showPassword ? "text" : "password"} placeholder="••••••••" required
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" />
                          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085]">
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Nouveau mot de passe</label>
                        <input type="password" placeholder="Minimum 8 caractères" required minLength={8}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#667085] uppercase tracking-wider mb-1.5">Confirmer le nouveau mot de passe</label>
                        <input type="password" placeholder="Retapez le nouveau mot de passe" required minLength={8}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]" />
                      </div>
                      <button type="submit" className="px-6 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                        Mettre à jour le mot de passe
                      </button>
                    </form>
                  </div>

                  {/* Active Sessions */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                      <h2 className="text-lg font-bold text-[#1D2939]">Sessions actives</h2>
                      <button className="text-xs text-[#F21F26] font-medium hover:underline">Déconnecter toutes les sessions</button>
                    </div>
                    <div className="divide-y divide-gray-100">
                      {[
                        { device: "Chrome — Windows 11", icon: Monitor, location: "Yaoundé, Cameroun", ip: "197.159.xxx.xxx", lastActive: "Maintenant", current: true },
                        { device: "Safari — iPhone 15", icon: Smartphone, location: "Yaoundé, Cameroun", ip: "197.159.xxx.xxx", lastActive: "Il y a 2h", current: false },
                        { device: "Firefox — macOS", icon: Globe, location: "Douala, Cameroun", ip: "41.204.xxx.xxx", lastActive: "Hier, 18h30", current: false },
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
                            <p className="text-xs text-[#667085] mt-0.5">{s.location} • {s.ip} • {s.lastActive}</p>
                          </div>
                          {!s.current && (
                            <button className="text-xs text-[#F21F26] font-bold hover:underline flex-shrink-0">Déconnecter</button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Two-Factor Authentication */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">Authentification à deux facteurs (2FA)</h2>
                    </div>
                    <div className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-[#F8F8F5] rounded-lg flex items-center justify-center flex-shrink-0">
                          <Shield className="w-6 h-6 text-[#667085]" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-[#1D2939] mb-1">Protection supplémentaire</p>
                          <p className="text-xs text-[#667085] mb-4">Ajoutez une couche de sécurité à votre compte en activant la vérification par SMS lors de la connexion.</p>
                          <button className="px-5 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm rounded-lg transition-colors">
                            Activer la 2FA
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
                        <h3 className="text-sm font-bold text-[#F21F26] mb-1">Supprimer mon compte</h3>
                        <p className="text-xs text-[#667085] mb-3">Cette action est irréversible. Toutes vos données, articles sauvegardés et historique seront définitivement supprimés.</p>
                        <button className="px-4 py-2 border border-[#F21F26] text-[#F21F26] text-xs font-bold rounded-lg hover:bg-red-50 transition-colors">
                          Supprimer définitivement mon compte
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ─── FACTURES & PAIEMENTS ─── */}
              {activeTab === "invoices" && (
                <div className="space-y-6">
                  {/* Payment Method */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h2 className="text-lg font-bold text-[#1D2939]">Moyen de paiement</h2>
                    </div>
                    <div className="p-6">
                      <div className="flex items-center gap-4 p-4 bg-[#F8F8F5] rounded-lg border border-gray-200">
                        <div className="w-12 h-12 bg-[#FF6600] rounded-lg flex items-center justify-center text-white font-black text-xs">OM</div>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-[#1D2939]">Orange Money</p>
                          <p className="text-xs text-[#667085]">{subscriptionData.paymentRef}</p>
                        </div>
                        <span className="px-2 py-0.5 bg-green-100 text-[#0A8A43] text-[10px] font-bold rounded">PAR DÉFAUT</span>
                        <button className="text-xs text-[#0A8A43] font-bold hover:underline">Modifier</button>
                      </div>
                      <button className="mt-3 text-sm text-[#0A8A43] font-bold hover:underline flex items-center gap-1">
                        + Ajouter un moyen de paiement
                      </button>
                    </div>
                  </div>

                  {/* Invoices Table */}
                  <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                      <h2 className="text-lg font-bold text-[#1D2939]">Historique des factures</h2>
                      <button className="text-xs text-[#0A8A43] font-bold hover:underline flex items-center gap-1">
                        <Download className="w-3.5 h-3.5" /> Tout télécharger
                      </button>
                    </div>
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
                              <td className="px-6 py-3.5 text-[#475467]">{inv.date}</td>
                              <td className="px-6 py-3.5 text-[#1D2939]">{inv.desc}</td>
                              <td className="px-6 py-3.5 font-bold text-[#1D2939]">{inv.amount} FCFA</td>
                              <td className="px-6 py-3.5 text-[#475467]">{inv.method}</td>
                              <td className="px-6 py-3.5">
                                <span className="px-2 py-0.5 bg-green-100 text-[#0A8A43] text-[10px] font-bold rounded">Payée</span>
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
                      <p className="text-xs text-[#667085]">Total payé sur les 12 derniers mois : <strong className="text-[#1D2939]">72 000 FCFA</strong></p>
                      <p className="text-xs text-[#667085]">5 factures</p>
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
