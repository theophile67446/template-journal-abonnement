"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail, CheckCircle2, Loader2, Bell, Globe, BarChart3,
  Zap, Shield, X, ChevronRight, ArrowRight, AlertCircle,
} from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Link from "next/link";
import { useNewsletterTopics, useNewsletterStats } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";

// Couleurs de fallback si la thématique n'a pas de couleur configurée
const TOPIC_FALLBACK_COLORS: Record<string, string> = {
  generalites: "#1D2939", politique: "#0A8A43", economie: "#0D6DAE",
  sports: "#F21F26", culture: "#E8C21A", societe: "#7C3AED", international: "#EA580C",
};

const BENEFITS = [
  {
    icon: <Bell className="w-6 h-6 text-[#0A8A43]" />,
    title: "Livraison chaque matin",
    text: "Recevez votre sélection d'actualités avant 7h pour démarrer la journée informé.",
  },
  {
    icon: <Globe className="w-6 h-6 text-[#0D6DAE]" />,
    title: "Thématiques à la carte",
    text: "Choisissez uniquement les rubriques qui vous intéressent.",
  },
  {
    icon: <Shield className="w-6 h-6 text-[#E8C21A]" />,
    title: "Double opt-in & RGPD",
    text: "Votre inscription est sécurisée. Désabonnement immédiat en un clic.",
  },
  {
    icon: <BarChart3 className="w-6 h-6 text-[#F21F26]" />,
    title: "Sélection éditoriale",
    text: "Nos journalistes trient les informations les plus importantes pour vous.",
  },
];

export default function Newsletter() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [topics, setTopics] = useState<Set<string>>(new Set(["generalites"]));
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  // Désabonnement
  const [unsubEmail, setUnsubEmail] = useState("");
  const [unsubStatus, setUnsubStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");

  // Données dynamiques
  const { data: topicsData } = useNewsletterTopics();
  const { data: statsData }  = useNewsletterStats();

  const TOPICS = (topicsData ?? []).map((t: any) => ({
    id:    t.topicId,
    label: t.label,
    desc:  t.description ?? "",
    color: t.color ?? TOPIC_FALLBACK_COLORS[t.topicId] ?? "#1D2939",
  }));

  // Gérer les redirections après confirm/unsubscribe
  useEffect(() => {
    const confirmed   = searchParams?.get("confirmed");
    const unsubscribed = searchParams?.get("unsubscribed");
    if (confirmed === "1")  setStatus("success");
    if (unsubscribed === "1") setUnsubStatus("done");
  }, [searchParams]);

  const toggleTopic = (id: string) => {
    setTopics(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size === 1) return next;
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setErrorMsg("");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          topics: Array.from(topics),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(body.error ?? "Une erreur est survenue.");
        setStatus("error");
        return;
      }
      setStatus("success");
    } catch {
      setErrorMsg("Une erreur est survenue. Veuillez réessayer dans quelques instants.");
      setStatus("error");
    }
  };

  const handleUnsubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnsubStatus("submitting");
    try {
      // Chercher le token via l'email et rediriger vers /api/newsletter/unsubscribe
      const searchRes = await fetch(
        `/api/strapi-public/newsletter-subscribers?filters[email][$eq]=${encodeURIComponent(unsubEmail)}&fields=unsubscribeToken&pagination[limit]=1`
      );
      const searchData = await searchRes.json().catch(() => ({}));
      const token = searchData?.data?.[0]?.unsubscribeToken;
      if (token) {
        window.location.href = `/api/newsletter/unsubscribe?token=${token}`;
      } else {
        // Email inconnu = considérer comme déjà désabonné
        setUnsubStatus("done");
      }
    } catch {
      setUnsubStatus("error");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      {/* Hero */}
      <section className="relative pt-24 pb-32 bg-[#1D2939] text-white overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0A8A43]/20 via-transparent to-transparent pointer-events-none" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#0A8A43]/5 rounded-full -mr-64 -mt-64 blur-[120px] pointer-events-none" />
        <div className="max-w-[1100px] mx-auto px-4 lg:px-8 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/10 rounded-full text-[10px] font-black tracking-widest mb-8 border border-white/20 uppercase">
              <Zap className="w-4 h-4 text-[#E8C21A]" />
              {t("newsletter.hero.badge")}
            </div>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-black mb-6 leading-tight">
              {t("newsletter.hero.title")}
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-12 leading-relaxed">
              Rejoignez les lecteurs qui commencent leur journée avec la sélection éditoriale de Cameroon Tribune, directement dans leur boîte mail.
            </p>

            <div className="flex justify-center gap-10 text-center">
              {[
                { value: statsData?.activeCount ? `${statsData.activeCount.toLocaleString("fr-FR")}+` : "—", label: t("newsletter.hero.subscribers", { n: "" }).replace(" +", "") },
                { value: "7h00", label: t("newsletter.hero.sendTime") },
                { value: "94%", label: t("newsletter.hero.delivery") },
              ].map((s, i) => (
                <div key={i}>
                  <div className="text-3xl font-black text-white">{s.value}</div>
                  <div className="text-[10px] text-gray-500 font-black uppercase tracking-wider mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Subscription Form */}
      <section className="py-24">
        <div className="max-w-[900px] mx-auto px-4 lg:px-8">
          <AnimatePresence mode="wait">
            {status === "success" ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-[3rem] p-12 lg:p-20 text-center shadow-2xl border border-gray-100"
              >
                <div className="w-24 h-24 bg-[#F0FFF4] rounded-full flex items-center justify-center mx-auto mb-8 border-4 border-white shadow-lg">
                  <CheckCircle2 className="w-12 h-12 text-[#0A8A43]" />
                </div>
                <h2 className="text-3xl lg:text-4xl font-black text-[#1D2939] mb-4">
                  {t("newsletter.form.successTitle")}
                </h2>
                <p className="text-gray-500 text-lg leading-relaxed mb-6 max-w-lg mx-auto">
                  {t("newsletter.form.successText", { email })}
                </p>
                <div className="p-5 bg-amber-50 rounded-2xl border border-amber-100 text-amber-800 text-sm font-bold max-w-md mx-auto mb-10">
                  {t("newsletter.form.spamNote")}
                </div>
                <div className="flex justify-center gap-4">
                  <button
                    onClick={() => { setStatus("idle"); setEmail(""); setTopics(new Set(["generalites"])); }}
                    className="px-8 py-4 bg-[#1D2939] text-white font-black text-xs tracking-widest rounded-2xl hover:bg-black transition-all"
                  >
                    {t("newsletter.form.subscribeAnotherBtn").toUpperCase()}
                  </button>
                  <Link
                    href="/"
                    className="px-8 py-4 bg-gray-100 text-gray-700 font-black text-xs tracking-widest rounded-2xl hover:bg-gray-200 transition-all"
                  >
                    {t("newsletter.form.backHome").toUpperCase()}
                  </Link>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-[3rem] p-10 lg:p-16 shadow-2xl border border-gray-100"
              >
                <div className="text-center mb-12">
                  <div className="inline-flex items-center gap-2 text-[#0A8A43] mb-4">
                    <Mail className="w-5 h-5" />
                    <span className="text-xs font-black uppercase tracking-widest">{t("newsletter.form.freeLabel")}</span>
                  </div>
                  <h2 className="text-3xl lg:text-4xl font-black text-[#1D2939]">{t("newsletter.form.title")}</h2>
                  <p className="text-gray-500 mt-3">{t("newsletter.form.subtitle")}</p>
                </div>

                <form onSubmit={handleSubscribe} className="space-y-10">
                  {/* Topics grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {TOPICS.map(topic => {
                      const selected = topics.has(topic.id);
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => toggleTopic(topic.id)}
                          className={`relative p-5 rounded-2xl border-2 text-left transition-all ${
                            selected
                              ? "border-[#0A8A43] bg-[#F0FFF4] shadow-md"
                              : "border-gray-100 bg-gray-50 hover:border-gray-200"
                          }`}
                        >
                          {selected && (
                            <div className="absolute top-3 right-3 w-5 h-5 bg-[#0A8A43] rounded-full flex items-center justify-center">
                              <CheckCircle2 className="w-3 h-3 text-white" />
                            </div>
                          )}
                          <div className={`w-2 h-2 rounded-full mb-3 ${topic.color}`} />
                          <div className="font-black text-sm text-[#1D2939]">{topic.label}</div>
                          <div className="text-xs text-gray-500 mt-1 font-medium">{topic.desc}</div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Email input */}
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 relative">
                      <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={e => { setEmail(e.target.value); if (status === "error") setStatus("idle"); }}
                        placeholder={t("newsletter.form.emailPlaceholder")}
                        className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:border-[#0A8A43] focus:bg-white transition-all text-sm font-bold"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={status === "submitting"}
                      className="px-10 py-5 bg-[#0A8A43] text-white font-black text-xs tracking-widest rounded-2xl hover:bg-[#066833] transition-all shadow-xl shadow-[#0A8A43]/20 flex items-center gap-3 disabled:opacity-50 whitespace-nowrap"
                    >
                      {status === "submitting" ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> {t("newsletter.form.subscribeBtn").toUpperCase()}...</>
                      ) : (
                        <>{t("newsletter.form.subscribeBtn").toUpperCase()} <ArrowRight className="w-4 h-4" /></>
                      )}
                    </button>
                  </div>

                  {status === "error" && (
                    <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-700 text-sm font-bold">
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      {errorMsg}
                    </div>
                  )}

                  <p className="text-center text-xs text-gray-400 font-bold leading-relaxed">
                    {t("newsletter.form.legal")}
                  </p>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-24 bg-white border-y border-gray-100">
        <div className="max-w-[1100px] mx-auto px-4 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-black text-[#1D2939] mb-3">{t("newsletter.benefits.title")}</h2>
            <p className="text-gray-500">{t("newsletter.benefits.subtitle")}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {BENEFITS.map((b, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -6 }}
                className="p-8 bg-gray-50 rounded-3xl border border-gray-100 hover:border-[#0A8A43]/20 hover:shadow-xl transition-all"
              >
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm border border-gray-100">
                  {b.icon}
                </div>
                <h3 className="font-black text-[#1D2939] mb-2">{t(`newsletter.benefits.${["morning","topics","gdpr","editorial"][i]}.title`)}</h3>
                <p className="text-sm text-gray-500 leading-relaxed font-medium">{t(`newsletter.benefits.${["morning","topics","gdpr","editorial"][i]}.text`)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Sample newsletter preview */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-[900px] mx-auto px-4 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-black text-[#1D2939] mb-3">Aperçu d'une édition type</h2>
            <p className="text-gray-500">Voici ce que vous recevrez chaque matin dans votre boîte mail.</p>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white rounded-3xl border border-gray-200 shadow-xl overflow-hidden"
          >
            {/* Email header mock */}
            <div className="bg-[#1D2939] px-8 py-6 flex items-center justify-between">
              <div className="text-white font-black text-lg">Cameroon Tribune — Matinale</div>
              <div className="text-gray-400 text-xs font-bold">Aujourd'hui, 07h00</div>
            </div>
            <div className="px-8 py-8 space-y-6">
              <div className="flex items-center gap-3 pb-6 border-b border-gray-100">
                <div className="w-2 h-2 bg-[#0A8A43] rounded-full" />
                <span className="text-[10px] font-black text-[#0A8A43] uppercase tracking-widest">Sélection éditoriale du jour</span>
              </div>
              {[
                { rubric: "Politique", title: "Le Président préside le Conseil des Ministres — les grandes décisions", minutes: "3 min" },
                { rubric: "Économie", title: "Le FMI revoit à la hausse ses prévisions de croissance pour le Cameroun", minutes: "2 min" },
                { rubric: "Sports", title: "Lions Indomptables : la composition officielle pour le prochain match de qualification", minutes: "2 min" },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-5 p-5 rounded-2xl hover:bg-gray-50 transition-colors">
                  <div className="w-16 h-16 bg-gray-100 rounded-xl flex-shrink-0" />
                  <div className="flex-1">
                    <div className="text-[9px] font-black text-[#0A8A43] uppercase tracking-widest mb-1">{item.rubric}</div>
                    <div className="font-black text-[#1D2939] text-sm leading-tight mb-2">{item.title}</div>
                    <div className="text-[10px] text-gray-400 font-bold">Lecture : {item.minutes}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 mt-1" />
                </div>
              ))}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-bold">© Cameroon Tribune 2026</span>
                <span className="text-[10px] text-gray-400 font-bold underline cursor-pointer">Se désabonner</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Unsubscribe section */}
      <section className="py-20 bg-white border-t border-gray-100" id="desabonnement">
        <div className="max-w-[600px] mx-auto px-4 lg:px-8 text-center">
          <div className="flex items-center justify-center mb-6">
            <X className="w-5 h-5 text-gray-400 mr-2" />
            <h2 className="text-xl font-black text-[#1D2939]">{t("newsletter.unsubscribe.title")}</h2>
          </div>
          <p className="text-gray-500 text-sm mb-8 leading-relaxed">
            {t("newsletter.unsubscribe.text")}
          </p>

          <AnimatePresence mode="wait">
            {unsubStatus === "done" ? (
              <motion.div
                key="unsub-done"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-6 bg-gray-50 rounded-2xl border border-gray-200 text-gray-700 font-bold text-sm"
              >
                <CheckCircle2 className="w-8 h-8 text-[#0A8A43] mx-auto mb-3" />
                {t("newsletter.unsubscribe.successText")}
              </motion.div>
            ) : (
              <motion.form
                key="unsub-form"
                onSubmit={handleUnsubscribe}
                className="flex flex-col sm:flex-row gap-3"
              >
                <input
                  required
                  type="email"
                  value={unsubEmail}
                  onChange={e => setUnsubEmail(e.target.value)}
                  placeholder={t("newsletter.unsubscribe.placeholder")}
                  className="flex-1 px-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:border-red-300 focus:bg-white transition-all text-sm font-bold"
                />
                <button
                  type="submit"
                  disabled={unsubStatus === "submitting"}
                  className="px-8 py-4 bg-gray-200 text-gray-700 font-black text-xs tracking-widest rounded-2xl hover:bg-red-50 hover:text-red-600 hover:border-red-200 border-2 border-transparent transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {unsubStatus === "submitting" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : t("newsletter.unsubscribe.btn")}
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {unsubStatus === "error" && (
            <p className="mt-4 text-red-600 text-sm font-bold">
              {t("newsletter.unsubscribe.errorText")}
            </p>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
