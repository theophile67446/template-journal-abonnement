"use client";

import Link from "next/link";
import { useState, useMemo, useEffect } from "react";
import {
  Scale, Search, Filter, Calendar, Building2, ChevronRight,
  FileText, Send, CheckCircle2, AlertCircle, X, Mail, Phone,
  CreditCard, Info,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useLegalNotices, useLegalNoticeTypes } from "@/lib/hooks";

const PAGE_SIZE = 10;
const LEGAL_EMAIL = "annonces-legales@cameroon-tribune.cm";

function formatDate(value: string) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return value;
  }
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("fr-FR").format(value) + " FCFA";
}

type TabId = "consultation" | "tarifs" | "publier";

export default function AnnoncesLegales() {
  const [activeTab, setActiveTab] = useState<TabId>("consultation");
  const [search, setSearch] = useState("");
  const [noticeType, setNoticeType] = useState("all");
  const [period, setPeriod] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [formSent, setFormSent] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    company: "",
    email: "",
    phone: "",
    noticeType: "",
    message: "",
  });

  const { data: notices, loading: loadingNotices } = useLegalNotices();
  const { data: pricingTypes, loading: loadingTypes } = useLegalNoticeTypes();
  const noticeList = notices || [];
  const types = pricingTypes || [];

  const filtered = useMemo(() => {
    const now = new Date();
    return noticeList.filter((n) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !search ||
        n.title.toLowerCase().includes(q) ||
        n.companyName.toLowerCase().includes(q) ||
        n.reference.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q);

      const matchesType = noticeType === "all" || n.noticeType === noticeType;

      let matchesPeriod = true;
      if (n.publishDate && period !== "all") {
        const d = new Date(n.publishDate);
        const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
        if (period === "30") matchesPeriod = diffDays <= 30;
        else if (period === "90") matchesPeriod = diffDays <= 90;
        else if (period === "365") matchesPeriod = diffDays <= 365;
      }

      return matchesSearch && matchesType && matchesPeriod;
    });
  }, [noticeList, search, noticeType, period]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, noticeType, period]);

  const visibleNotices = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visibleCount;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const typeLabel = types.find((t) => t.code === form.noticeType)?.label || form.noticeType;
    const subject = encodeURIComponent(
      `Demande de publication — ${typeLabel} — ${form.company || form.fullName}`
    );
    const body = encodeURIComponent(
      `Nom : ${form.fullName}\n` +
        `Société : ${form.company}\n` +
        `Email : ${form.email}\n` +
        `Téléphone : ${form.phone}\n` +
        `Type d'annonce : ${typeLabel}\n\n` +
        `Message :\n${form.message}`
    );
    window.location.href = `mailto:${LEGAL_EMAIL}?subject=${subject}&body=${body}`;
    setFormSent(true);
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: "consultation", label: "Annonces publiées" },
    { id: "tarifs", label: "Tarifs" },
    { id: "publier", label: "Publier une annonce" },
  ];

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      <main>
        <section className="bg-gradient-to-br from-[#1D2939] to-[#066833] text-white py-12 lg:py-16 relative overflow-hidden">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
            <nav className="flex items-center gap-2 text-xs text-green-200 mb-6">
              <Link href="/" className="hover:text-white transition-colors">Accueil</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="font-bold text-white uppercase tracking-wider">Annonces légales</span>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <div className="flex items-center gap-3 mb-4">
                  <Scale className="w-10 h-10 text-[#E8C21A]" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#E8C21A]">
                    Service juridique premium
                  </span>
                </div>
                <h1
                  className="text-4xl lg:text-5xl font-black mb-4 leading-tight"
                  style={{ fontFamily: "'Merriweather', serif" }}
                >
                  Annonces légales &amp; judiciaires
                </h1>
                <p className="text-lg text-green-50 opacity-90 leading-relaxed">
                  Publiez vos actes juridiques dans Cameroon Tribune : création de société, modifications
                  statutaires, dissolutions, changements de dirigeant, avis de citation… Service payant,
                  indépendant de l&apos;abonnement lecteur.
                </p>
              </div>
              <div className="flex items-center gap-2 p-1 bg-white/10 rounded-xl backdrop-blur-sm">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                      activeTab === tab.id ? "bg-white text-[#066833]" : "text-white/80 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          {activeTab === "consultation" && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              <aside className="lg:col-span-1">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Filter className="w-4 h-4 text-[#0A8A43]" />
                    Filtres
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-bold text-[#667085] uppercase mb-2 block">
                        Type d&apos;annonce
                      </label>
                      <select
                        value={noticeType}
                        onChange={(e) => setNoticeType(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="all">Tous les types</option>
                        {types.map((t) => (
                          <option key={t.code} value={t.code}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-[#667085] uppercase mb-2 block">
                        Période
                      </label>
                      <select
                        value={period}
                        onChange={(e) => setPeriod(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="all">Toutes les dates</option>
                        <option value="30">30 derniers jours</option>
                        <option value="90">3 derniers mois</option>
                        <option value="365">12 derniers mois</option>
                      </select>
                    </div>
                  </div>
                </div>
              </aside>

              <div className="lg:col-span-3 space-y-6">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#667085]" />
                  <input
                    type="text"
                    placeholder="Rechercher par société, référence ou mot-clé..."
                    className="w-full pl-12 pr-10 py-4 bg-white rounded-xl border border-gray-100 shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                    >
                      <X className="w-4 h-4 text-gray-400" />
                    </button>
                  )}
                </div>

                {loadingNotices && (
                  <p className="text-center py-12 text-[#667085]">Chargement des annonces…</p>
                )}

                {!loadingNotices && (
                  <div className="space-y-4">
                    {visibleNotices.map((notice) => (
                      <article
                        key={notice.reference}
                        className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:border-[#0A8A43]/30 transition-colors"
                      >
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="text-[10px] font-bold text-[#667085]">{notice.reference}</span>
                          <span className="px-2 py-0.5 bg-[#0A8A43]/10 text-[#0A8A43] text-[10px] font-bold rounded uppercase">
                            {notice.noticeTypeLabel}
                          </span>
                        </div>
                        <h2 className="text-lg font-bold text-[#1D2939] mb-2">{notice.title}</h2>
                        <div className="flex flex-wrap gap-4 text-xs text-[#667085] mb-3">
                          <span className="flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-[#0A8A43]" />
                            {notice.companyName}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#0A8A43]" />
                            Publié le {formatDate(notice.publishDate)}
                          </span>
                        </div>
                        <p className="text-sm text-[#475467] leading-relaxed line-clamp-3">{notice.summary}</p>
                      </article>
                    ))}

                    {filtered.length === 0 && (
                      <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
                        <AlertCircle className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                        <p className="text-[#667085]">Aucune annonce ne correspond à vos critères.</p>
                      </div>
                    )}
                  </div>
                )}

                {remaining > 0 && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                      className="px-8 py-3 bg-white font-bold text-[#0A8A43] rounded-xl border border-gray-100 hover:bg-gray-50"
                    >
                      Voir plus ({remaining})
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "tarifs" && (
            <div className="max-w-4xl mx-auto">
              <div className="bg-[#E8C21A]/10 border border-[#E8C21A]/30 rounded-2xl p-4 mb-8 flex gap-3">
                <Info className="w-5 h-5 text-[#B8960A] shrink-0 mt-0.5" />
                <p className="text-sm text-[#475467]">
                  La publication d&apos;une annonce légale est un service payant facturé à l&apos;annonceur.
                  Les tarifs ci-dessous sont indicatifs ; un devis personnalisé vous sera transmis après
                  examen de votre dossier. Ce service n&apos;est pas conditionné à un abonnement lecteur.
                </p>
              </div>

              {loadingTypes && <p className="text-center text-[#667085]">Chargement des tarifs…</p>}

              {!loadingTypes && (
                <div className="grid gap-4">
                  {types.map((t) => (
                    <div
                      key={t.code}
                      className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <FileText className="w-4 h-4 text-[#0A8A43]" />
                          <h3 className="font-bold text-[#1D2939]">{t.label}</h3>
                        </div>
                        <p className="text-sm text-[#667085]">{t.description}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-2xl font-black text-[#0A8A43]">{formatPrice(t.priceFcf)}</p>
                        <p className="text-[10px] text-[#667085] uppercase tracking-widest">par publication</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => setActiveTab("publier")}
                  className="px-8 py-4 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-xl transition-colors"
                >
                  Soumettre une demande de publication
                </button>
              </div>
            </div>
          )}

          {activeTab === "publier" && (
            <div className="max-w-2xl mx-auto">
              {formSent ? (
                <div className="bg-white rounded-2xl p-10 text-center shadow-sm border border-gray-100">
                  <CheckCircle2 className="w-14 h-14 text-[#0A8A43] mx-auto mb-4" />
                  <h2 className="text-2xl font-black text-[#1D2939] mb-2">Demande prête à envoyer</h2>
                  <p className="text-[#667085] mb-6">
                    Votre client mail va s&apos;ouvrir avec les informations préremplies. Notre service
                    juridique vous recontactera pour finaliser la publication et le règlement.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFormSent(false);
                      setForm({
                        fullName: "",
                        company: "",
                        email: "",
                        phone: "",
                        noticeType: "",
                        message: "",
                      });
                    }}
                    className="text-sm font-bold text-[#0A8A43] hover:underline"
                  >
                    Nouvelle demande
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 space-y-5"
                >
                  <h2 className="text-xl font-black text-[#1D2939] mb-2">Demande de publication</h2>
                  <p className="text-sm text-[#667085] mb-4">
                    Remplissez ce formulaire. Vous serez redirigé vers votre messagerie pour envoyer la
                    demande à <strong>{LEGAL_EMAIL}</strong>. Paiement à la publication, sans abonnement requis.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#667085] uppercase mb-1 block">
                        Nom complet *
                      </label>
                      <input
                        required
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#667085] uppercase mb-1 block">
                        Société / Raison sociale
                      </label>
                      <input
                        value={form.company}
                        onChange={(e) => setForm({ ...form, company: e.target.value })}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[#667085] uppercase mb-1 block flex items-center gap-1">
                        <Mail className="w-3 h-3" /> Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#667085] uppercase mb-1 block flex items-center gap-1">
                        <Phone className="w-3 h-3" /> Téléphone *
                      </label>
                      <input
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#667085] uppercase mb-1 block">
                      Type d&apos;annonce *
                    </label>
                    <select
                      required
                      value={form.noticeType}
                      onChange={(e) => setForm({ ...form, noticeType: e.target.value })}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm"
                    >
                      <option value="">Sélectionnez un type</option>
                      {types.map((t) => (
                        <option key={t.code} value={t.code}>
                          {t.label} — {formatPrice(t.priceFcf)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#667085] uppercase mb-1 block">
                      Texte de l&apos;annonce / instructions *
                    </label>
                    <textarea
                      required
                      rows={6}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Décrivez l'acte à publier, les parties concernées et toute information utile..."
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm resize-y"
                    />
                  </div>

                  <div className="flex items-start gap-2 p-3 bg-gray-50 rounded-xl text-xs text-[#667085]">
                    <CreditCard className="w-4 h-4 shrink-0 mt-0.5 text-[#0A8A43]" />
                    <span>
                      Après validation éditoriale, vous recevrez un devis et les modalités de paiement
                      (virement, chèque ou mobile money). La publication intervient après règlement.
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-4 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    Envoyer la demande
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
