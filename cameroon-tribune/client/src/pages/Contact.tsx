/**
 * Page Contact — Cameroon Tribune / SOPECAM
 * Design: Charte CT — Vert Institutionnel #0A8A43, Vert Profond #066833
 * Typographie: Inter (interface) + Merriweather (lecture)
 * Sections: Hero, Infos SOPECAM, Formulaire, Contacts par service, Réseaux sociaux, FAQ, Accès/Carte
 */

import { useState } from "react";
import { Link } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BreakingNews from "@/components/BreakingNews";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ScrollReveal";
import {
  MapPin, Phone, Mail, Clock, Send, CheckCircle, Building2,
  Newspaper, Megaphone, CreditCard, Users, Globe, ChevronDown,
  ChevronUp, Facebook, Twitter, Instagram, Youtube, Linkedin,
  MessageSquare, FileText, AlertCircle, Briefcase, Headphones,
  ArrowRight
} from "lucide-react";

/* ─── Données des services SOPECAM ─── */
const services = [
  {
    icon: Newspaper,
    title: "Rédaction",
    description: "Proposer un sujet, signaler une information, envoyer un communiqué de presse",
    email: "redaction@cameroon-tribune.cm",
    phone: "+237 222 30 43 47",
    hours: "Lun-Ven : 7h30 - 17h00",
    color: "#066833",
  },
  {
    icon: Megaphone,
    title: "Régie Publicitaire",
    description: "Espaces publicitaires print et digital, tarifs et insertions",
    email: "publicite@cameroon-tribune.cm",
    phone: "+237 222 30 43 62",
    hours: "Lun-Ven : 8h00 - 16h30",
    color: "#1FA9E1",
  },
  {
    icon: CreditCard,
    title: "Abonnements",
    description: "Souscrire, renouveler ou gérer votre abonnement numérique ou papier",
    email: "abonnements@cameroon-tribune.cm",
    phone: "+237 222 30 43 58",
    hours: "Lun-Ven : 8h00 - 16h00",
    color: "#0A8A43",
  },
  {
    icon: Briefcase,
    title: "Direction Générale",
    description: "Partenariats institutionnels, demandes officielles, correspondance",
    email: "direction@sopecam.cm",
    phone: "+237 222 30 40 12",
    hours: "Lun-Ven : 8h00 - 15h30",
    color: "#1D2939",
  },
  {
    icon: Headphones,
    title: "Support Technique",
    description: "Problèmes d'accès, compte utilisateur, lecture du journal numérique",
    email: "support@cameroon-tribune.cm",
    phone: "+237 222 30 43 70",
    hours: "Lun-Sam : 7h00 - 20h00",
    color: "#F21F26",
  },
  {
    icon: Users,
    title: "Ressources Humaines",
    description: "Candidatures, stages, offres d'emploi et collaborations",
    email: "rh@sopecam.cm",
    phone: "+237 222 30 40 15",
    hours: "Lun-Ven : 8h00 - 15h30",
    color: "#E8C21A",
  },
];

/* ─── FAQ ─── */
const faqItems = [
  {
    question: "Comment m'abonner au journal numérique ?",
    answer: "Rendez-vous sur notre page Abonnement, choisissez votre formule (Articles Premium, Journal PDF ou Offre Intégrale), créez votre compte et procédez au paiement via Orange Money, MTN MoMo, carte bancaire ou PayPal. Votre accès est activé immédiatement après confirmation du paiement.",
  },
  {
    question: "Comment contacter la rédaction pour proposer un sujet ?",
    answer: "Vous pouvez envoyer votre proposition par email à redaction@cameroon-tribune.cm ou utiliser le formulaire de contact ci-dessus en sélectionnant 'Rédaction' comme destinataire. Joignez si possible des documents ou photos à l'appui. Notre équipe éditoriale examine chaque proposition.",
  },
  {
    question: "Quels sont les tarifs publicitaires ?",
    answer: "Les tarifs varient selon le format (bannière, encart, publi-reportage), l'emplacement (print ou digital) et la durée de diffusion. Contactez notre régie publicitaire à publicite@cameroon-tribune.cm ou au +237 222 30 43 62 pour recevoir notre grille tarifaire complète et un devis personnalisé.",
  },
  {
    question: "Comment récupérer mon mot de passe ?",
    answer: "Sur la page de connexion, cliquez sur 'Mot de passe oublié'. Entrez l'adresse email associée à votre compte. Vous recevrez un lien de réinitialisation par email dans les minutes qui suivent. Si le problème persiste, contactez notre support technique.",
  },
  {
    question: "Puis-je lire le journal sur plusieurs appareils ?",
    answer: "Oui, votre abonnement numérique vous permet de lire le journal sur tous vos appareils (smartphone, tablette, ordinateur). Il suffit de vous connecter avec vos identifiants. Vous pouvez être connecté simultanément sur 3 appareils maximum.",
  },
  {
    question: "Où se trouve le siège de la SOPECAM ?",
    answer: "Le siège de la Société de Presse et d'Éditions du Cameroun (SOPECAM) est situé à Yaoundé, avenue du 20 Mai, BP 1218 Yaoundé, Cameroun. Nos bureaux sont ouverts du lundi au vendredi de 7h30 à 17h00.",
  },
];

/* ─── Réseaux sociaux ─── */
const socialLinks = [
  { icon: Facebook, label: "Facebook", followers: "850K", color: "#1877F2" },
  { icon: Twitter, label: "X (Twitter)", followers: "320K", color: "#000000" },
  { icon: Instagram, label: "Instagram", followers: "180K", color: "#E4405F" },
  { icon: Youtube, label: "YouTube", followers: "95K", color: "#FF0000" },
  { icon: Linkedin, label: "LinkedIn", followers: "45K", color: "#0A66C2" },
];

/* ─── Composant FAQ Accordéon ─── */
function FAQItem({ question, answer, isOpen, onToggle }: {
  question: string; answer: string; isOpen: boolean; onToggle: () => void;
}) {
  return (
    <div className="border-b border-gray-200 last:border-b-0">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between py-5 px-1 text-left hover:text-[#0A8A43] transition-colors group"
      >
        <span className="font-semibold text-[15px] leading-snug pr-4 group-hover:text-[#0A8A43]">
          {question}
        </span>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-[#0A8A43] shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400 shrink-0 group-hover:text-[#0A8A43]" />
        )}
      </button>
      {isOpen && (
        <div className="pb-5 px-1">
          <p className="text-[14px] leading-relaxed text-[#475467] font-['Merriweather',serif]">
            {answer}
          </p>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════ */
/*                    PAGE CONTACT                        */
/* ═══════════════════════════════════════════════════════ */
export default function Contact() {
  const [formData, setFormData] = useState({
    nom: "", prenom: "", email: "", telephone: "",
    service: "", objet: "", message: "", rgpd: false,
  });
  const [formStep, setFormStep] = useState<"form" | "sending" | "success">("form");
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckbox = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, rgpd: e.target.checked }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormStep("sending");
    setTimeout(() => setFormStep("success"), 2000);
  };

  const resetForm = () => {
    setFormData({ nom: "", prenom: "", email: "", telephone: "", service: "", objet: "", message: "", rgpd: false });
    setFormStep("form");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F5]">
      <Header />
      <BreakingNews />

      {/* ═══ HERO ═══ */}
      <section className="bg-gradient-to-br from-[#066833] via-[#0A8A43] to-[#066833] text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full translate-y-1/3 -translate-x-1/4" />
          <div className="absolute top-1/2 left-1/2 w-[600px] h-[600px] border border-white/5 rounded-full -translate-x-1/2 -translate-y-1/2" />
        </div>
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20 relative z-10">
          <ScrollReveal variant="fadeUp">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="w-5 h-5 text-[#E8C21A]" />
              <span className="text-sm font-medium text-white/80 uppercase tracking-wider">Contactez-nous</span>
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold leading-tight mb-4 max-w-3xl">
              Nous sommes à votre écoute
            </h1>
            <p className="text-lg md:text-xl text-white/85 max-w-2xl leading-relaxed font-['Merriweather',serif]">
              La Société de Presse et d'Éditions du Cameroun (SOPECAM), éditeur de Cameroon Tribune depuis 1974, 
              vous accompagne au quotidien. Une question, une suggestion, un partenariat ? Écrivez-nous.
            </p>
          </ScrollReveal>

          {/* Raccourcis rapides */}
          <ScrollReveal variant="fadeUp" delay={0.2}>
            <div className="flex flex-wrap gap-3 mt-8">
              <a href="#formulaire" className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-2.5 text-sm font-medium transition-all">
                <FileText className="w-4 h-4" /> Formulaire de contact
              </a>
              <a href="#services" className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-2.5 text-sm font-medium transition-all">
                <Building2 className="w-4 h-4" /> Nos services
              </a>
              <a href="#faq" className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-2.5 text-sm font-medium transition-all">
                <AlertCircle className="w-4 h-4" /> FAQ
              </a>
              <a href="#acces" className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-2.5 text-sm font-medium transition-all">
                <MapPin className="w-4 h-4" /> Nous trouver
              </a>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ═══ INFOS RAPIDES ═══ */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
            <StaggerItem className="flex items-center gap-4 py-6 lg:py-8 px-4 lg:px-6">
              <div className="w-12 h-12 rounded-xl bg-[#0A8A43]/10 flex items-center justify-center shrink-0">
                <MapPin className="w-6 h-6 text-[#0A8A43]" />
              </div>
              <div>
                <p className="text-xs text-[#475467] uppercase tracking-wide font-medium mb-0.5">Adresse</p>
                <p className="text-sm font-semibold text-[#1D2939] leading-snug">Avenue du 20 Mai<br />BP 1218, Yaoundé</p>
              </div>
            </StaggerItem>
            <StaggerItem className="flex items-center gap-4 py-6 lg:py-8 px-4 lg:px-6">
              <div className="w-12 h-12 rounded-xl bg-[#1FA9E1]/10 flex items-center justify-center shrink-0">
                <Phone className="w-6 h-6 text-[#1FA9E1]" />
              </div>
              <div>
                <p className="text-xs text-[#475467] uppercase tracking-wide font-medium mb-0.5">Téléphone</p>
                <p className="text-sm font-semibold text-[#1D2939]">+237 222 30 40 12</p>
                <p className="text-xs text-[#475467]">+237 222 30 43 47</p>
              </div>
            </StaggerItem>
            <StaggerItem className="flex items-center gap-4 py-6 lg:py-8 px-4 lg:px-6">
              <div className="w-12 h-12 rounded-xl bg-[#F21F26]/10 flex items-center justify-center shrink-0">
                <Mail className="w-6 h-6 text-[#F21F26]" />
              </div>
              <div>
                <p className="text-xs text-[#475467] uppercase tracking-wide font-medium mb-0.5">Email</p>
                <p className="text-sm font-semibold text-[#1D2939]">contact@cameroon-tribune.cm</p>
              </div>
            </StaggerItem>
            <StaggerItem className="flex items-center gap-4 py-6 lg:py-8 px-4 lg:px-6">
              <div className="w-12 h-12 rounded-xl bg-[#E8C21A]/10 flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6 text-[#E8C21A]" />
              </div>
              <div>
                <p className="text-xs text-[#475467] uppercase tracking-wide font-medium mb-0.5">Horaires</p>
                <p className="text-sm font-semibold text-[#1D2939]">Lun - Ven : 7h30 - 17h00</p>
                <p className="text-xs text-[#475467]">Sam : 8h00 - 12h00</p>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </section>

      {/* ═══ FORMULAIRE + CONTACTS PAR SERVICE ═══ */}
      <section id="formulaire" className="py-12 md:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-12">

            {/* ── Formulaire (3/5) ── */}
            <ScrollReveal variant="fadeRight" className="lg:col-span-3">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-[#0A8A43] flex items-center justify-center">
                    <FileText className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-[#1D2939]">Formulaire de contact</h2>
                    <p className="text-sm text-[#475467]">Nous vous répondons sous 48h ouvrées</p>
                  </div>
                </div>

                {formStep === "form" && (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                    {/* Nom + Prénom */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Nom <span className="text-[#F21F26]">*</span></label>
                        <input
                          type="text" name="nom" value={formData.nom} onChange={handleChange} required
                          placeholder="Votre nom de famille"
                          className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43] transition-all bg-[#F8F8F5]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Prénom <span className="text-[#F21F26]">*</span></label>
                        <input
                          type="text" name="prenom" value={formData.prenom} onChange={handleChange} required
                          placeholder="Votre prénom"
                          className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43] transition-all bg-[#F8F8F5]"
                        />
                      </div>
                    </div>

                    {/* Email + Téléphone */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Email <span className="text-[#F21F26]">*</span></label>
                        <input
                          type="email" name="email" value={formData.email} onChange={handleChange} required
                          placeholder="votre@email.com"
                          className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43] transition-all bg-[#F8F8F5]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Téléphone</label>
                        <div className="flex">
                          <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-200 bg-gray-50 text-sm text-[#475467]">+237</span>
                          <input
                            type="tel" name="telephone" value={formData.telephone} onChange={handleChange}
                            placeholder="6XX XXX XXX"
                            className="w-full px-4 py-2.5 rounded-r-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43] transition-all bg-[#F8F8F5]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Service destinataire */}
                    <div>
                      <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Service destinataire <span className="text-[#F21F26]">*</span></label>
                      <select
                        name="service" value={formData.service} onChange={handleChange} required
                        className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43] transition-all bg-[#F8F8F5] appearance-none"
                      >
                        <option value="">Sélectionnez un service</option>
                        <option value="redaction">Rédaction</option>
                        <option value="publicite">Régie Publicitaire</option>
                        <option value="abonnements">Abonnements</option>
                        <option value="direction">Direction Générale</option>
                        <option value="support">Support Technique</option>
                        <option value="rh">Ressources Humaines</option>
                        <option value="autre">Autre</option>
                      </select>
                    </div>

                    {/* Objet */}
                    <div>
                      <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Objet <span className="text-[#F21F26]">*</span></label>
                      <input
                        type="text" name="objet" value={formData.objet} onChange={handleChange} required
                        placeholder="Objet de votre message"
                        className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43] transition-all bg-[#F8F8F5]"
                      />
                    </div>

                    {/* Message */}
                    <div>
                      <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Message <span className="text-[#F21F26]">*</span></label>
                      <textarea
                        name="message" value={formData.message} onChange={handleChange} required
                        rows={6} placeholder="Décrivez votre demande en détail..."
                        className="w-full px-4 py-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43] transition-all bg-[#F8F8F5] resize-none font-['Merriweather',serif] leading-relaxed"
                      />
                      <p className="text-xs text-[#475467] mt-1">{formData.message.length}/2000 caractères</p>
                    </div>

                    {/* Pièce jointe */}
                    <div>
                      <label className="block text-sm font-medium text-[#1D2939] mb-1.5">Pièce jointe <span className="text-xs text-[#475467] font-normal">(optionnel)</span></label>
                      <div className="border-2 border-dashed border-gray-200 rounded-lg p-4 text-center hover:border-[#0A8A43]/40 transition-colors cursor-pointer">
                        <div className="text-[#475467]">
                          <FileText className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                          <p className="text-sm">Glissez un fichier ici ou <span className="text-[#0A8A43] font-medium">parcourir</span></p>
                          <p className="text-xs text-gray-400 mt-1">PDF, DOC, JPG, PNG — Max 5 Mo</p>
                        </div>
                      </div>
                    </div>

                    {/* RGPD */}
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox" id="rgpd" checked={formData.rgpd} onChange={handleCheckbox} required
                        className="mt-0.5 w-4 h-4 rounded border-gray-300 text-[#0A8A43] focus:ring-[#0A8A43]"
                      />
                      <label htmlFor="rgpd" className="text-xs text-[#475467] leading-relaxed">
                        J'accepte que mes données soient traitées par la SOPECAM dans le cadre de cette demande, 
                        conformément à la <span className="text-[#0A8A43] underline cursor-pointer">politique de confidentialité</span>. 
                        Vos données ne seront jamais partagées avec des tiers. <span className="text-[#F21F26]">*</span>
                      </label>
                    </div>

                    {/* Bouton envoyer */}
                    <button
                      type="submit"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0A8A43] hover:bg-[#066833] text-white font-semibold px-8 py-3 rounded-lg transition-all shadow-sm hover:shadow-md"
                    >
                      <Send className="w-4 h-4" />
                      Envoyer le message
                    </button>
                  </form>
                )}

                {formStep === "sending" && (
                  <div className="mt-8 flex flex-col items-center justify-center py-16">
                    <div className="w-16 h-16 border-4 border-[#0A8A43]/20 border-t-[#0A8A43] rounded-full animate-spin mb-6" />
                    <p className="text-lg font-semibold text-[#1D2939]">Envoi en cours...</p>
                    <p className="text-sm text-[#475467] mt-1">Veuillez patienter quelques instants</p>
                  </div>
                )}

                {formStep === "success" && (
                  <div className="mt-8 flex flex-col items-center justify-center py-12">
                    <div className="w-20 h-20 rounded-full bg-[#0A8A43]/10 flex items-center justify-center mb-6">
                      <CheckCircle className="w-10 h-10 text-[#0A8A43]" />
                    </div>
                    <h3 className="text-xl font-bold text-[#1D2939] mb-2">Message envoyé avec succès !</h3>
                    <p className="text-sm text-[#475467] text-center max-w-md mb-2">
                      Votre message a bien été transmis au service <strong>{formData.service || "concerné"}</strong>. 
                      Nous vous répondrons dans un délai de 48 heures ouvrées.
                    </p>
                    <p className="text-xs text-[#475467] mb-6">
                      Référence : <span className="font-mono font-semibold text-[#0A8A43]">CT-{Date.now().toString(36).toUpperCase()}</span>
                    </p>
                    <div className="flex gap-3">
                      <button
                        onClick={resetForm}
                        className="inline-flex items-center gap-2 bg-[#0A8A43] hover:bg-[#066833] text-white font-medium px-6 py-2.5 rounded-lg transition-all text-sm"
                      >
                        Envoyer un autre message
                      </button>
                      <Link href="/">
                        <span className="inline-flex items-center gap-2 border border-gray-200 hover:border-[#0A8A43] text-[#1D2939] font-medium px-6 py-2.5 rounded-lg transition-all text-sm">
                          Retour à l'accueil
                        </span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </ScrollReveal>

            {/* ── Sidebar Contacts par service (2/5) ── */}
            <ScrollReveal variant="fadeLeft" className="lg:col-span-2">
              <div id="services" className="space-y-4">
                <h2 className="text-lg font-bold text-[#1D2939] mb-1">Contacts par service</h2>
                <p className="text-sm text-[#475467] mb-4">Contactez directement le service concerné pour une réponse plus rapide.</p>

                {services.map((service, i) => (
                  <div key={i} className="bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md transition-all group">
                    <div className="flex items-start gap-3">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${service.color}15` }}
                      >
                        <service.icon className="w-5 h-5" style={{ color: service.color }} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-[15px] text-[#1D2939] group-hover:text-[#0A8A43] transition-colors">
                          {service.title}
                        </h3>
                        <p className="text-xs text-[#475467] mt-0.5 leading-relaxed">{service.description}</p>
                        <div className="mt-3 space-y-1.5">
                          <div className="flex items-center gap-2 text-xs text-[#1D2939]">
                            <Mail className="w-3.5 h-3.5 text-[#475467]" />
                            <span className="font-medium">{service.email}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-[#1D2939]">
                            <Phone className="w-3.5 h-3.5 text-[#475467]" />
                            <span>{service.phone}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-[#475467]">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{service.hours}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ═══ RÉSEAUX SOCIAUX ═══ */}
      <section id="reseaux-sociaux" className="py-12 bg-white border-t border-gray-100">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="fadeUp">
            <div className="text-center mb-8">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Globe className="w-5 h-5 text-[#1FA9E1]" />
                <span className="text-sm font-medium text-[#475467] uppercase tracking-wider">Suivez-nous</span>
              </div>
              <h2 className="text-2xl font-bold text-[#1D2939]">Restez connecté avec Cameroon Tribune</h2>
              <p className="text-sm text-[#475467] mt-2 max-w-lg mx-auto">
                Retrouvez l'actualité en temps réel, les coulisses de la rédaction et du contenu exclusif sur nos réseaux sociaux.
              </p>
            </div>
          </ScrollReveal>

          <StaggerContainer className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {socialLinks.map((social, i) => (
              <StaggerItem key={i}>
                <div
                  className="group flex flex-col items-center p-5 rounded-xl border border-gray-100 hover:shadow-lg transition-all hover:-translate-y-1 bg-white"
                >
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center mb-3 transition-all group-hover:scale-110"
                    style={{ backgroundColor: `${social.color}12` }}
                  >
                    <social.icon className="w-6 h-6" style={{ color: social.color }} />
                  </div>
                  <span className="font-semibold text-sm text-[#1D2939]">{social.label}</span>
                  <span className="text-xs text-[#475467] mt-0.5">{social.followers} abonnés</span>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ═══ FAQ ═══ */}
      <section id="faq" className="py-12 md:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-12">
            <ScrollReveal variant="fadeRight" className="lg:col-span-2">
              <div className="sticky top-28">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-5 h-5 text-[#E8C21A]" />
                  <span className="text-sm font-medium text-[#475467] uppercase tracking-wider">FAQ</span>
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-[#1D2939] mb-3">Questions fréquentes</h2>
                <p className="text-sm text-[#475467] leading-relaxed font-['Merriweather',serif]">
                  Retrouvez les réponses aux questions les plus courantes. Si vous ne trouvez pas ce que vous cherchez, 
                  n'hésitez pas à nous contacter via le formulaire ci-dessus.
                </p>
                <div className="mt-6 p-4 bg-[#0A8A43]/5 rounded-xl border border-[#0A8A43]/10">
                  <p className="text-sm font-semibold text-[#066833] mb-1">Besoin d'aide urgente ?</p>
                  <p className="text-xs text-[#475467] mb-3">Notre support technique est disponible du lundi au samedi.</p>
                  <a href="tel:+237222304370" className="inline-flex items-center gap-2 text-sm font-medium text-[#0A8A43] hover:text-[#066833] transition-colors">
                    <Phone className="w-4 h-4" />
                    +237 222 30 43 70
                  </a>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="fadeLeft" className="lg:col-span-3">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
                {faqItems.map((item, i) => (
                  <FAQItem
                    key={i}
                    question={item.question}
                    answer={item.answer}
                    isOpen={openFaq === i}
                    onToggle={() => setOpenFaq(openFaq === i ? null : i)}
                  />
                ))}
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ═══ ACCÈS / LOCALISATION ═══ */}
      <section id="acces" className="py-12 md:py-16 bg-white border-t border-gray-100">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="fadeUp">
            <div className="text-center mb-10">
              <div className="flex items-center justify-center gap-2 mb-2">
                <MapPin className="w-5 h-5 text-[#F21F26]" />
                <span className="text-sm font-medium text-[#475467] uppercase tracking-wider">Nous trouver</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-[#1D2939]">Siège de la SOPECAM</h2>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Carte */}
            <ScrollReveal variant="fadeRight" className="lg:col-span-2">
              <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-sm h-[400px] bg-gray-100 relative">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3980.7!2d11.5167!3d3.8667!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x108bcf0a0e0e0e0f%3A0x0!2sYaound%C3%A9!5e0!3m2!1sfr!2scm!4v1"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Localisation SOPECAM Yaoundé"
                />
                {/* Overlay avec adresse */}
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-gray-100">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#0A8A43] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-[#1D2939]">SOPECAM — Siège Social</p>
                      <p className="text-xs text-[#475467] mt-0.5">Avenue du 20 Mai, BP 1218, Yaoundé, Cameroun</p>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Informations d'accès */}
            <ScrollReveal variant="fadeLeft">
              <div className="space-y-5">
                {/* À propos */}
                <div className="bg-[#F8F8F5] rounded-xl p-5 border border-gray-100">
                  <h3 className="font-bold text-[15px] text-[#1D2939] mb-2">À propos de la SOPECAM</h3>
                  <p className="text-xs text-[#475467] leading-relaxed font-['Merriweather',serif]">
                    La Société de Presse et d'Éditions du Cameroun (SOPECAM) est l'éditeur officiel de 
                    <strong> Cameroon Tribune</strong>, quotidien national bilingue fondé en 1974. 
                    Premier média de référence au Cameroun, Cameroon Tribune informe et connecte 
                    plus de 17 millions de Camerounais à travers le monde.
                  </p>
                </div>

                {/* Publications */}
                <div className="bg-[#F8F8F5] rounded-xl p-5 border border-gray-100">
                  <h3 className="font-bold text-[15px] text-[#1D2939] mb-3">Nos publications</h3>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-[#0A8A43]/10 flex items-center justify-center">
                        <Newspaper className="w-4 h-4 text-[#0A8A43]" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1D2939]">Cameroon Tribune</p>
                        <p className="text-xs text-[#475467]">Quotidien national bilingue</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-[#1FA9E1]/10 flex items-center justify-center">
                        <Newspaper className="w-4 h-4 text-[#1FA9E1]" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1D2939]">Nyanga</p>
                        <p className="text-xs text-[#475467]">Magazine culturel</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-[#E8C21A]/10 flex items-center justify-center">
                        <Newspaper className="w-4 h-4 text-[#E8C21A]" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1D2939]">CT Weekend</p>
                        <p className="text-xs text-[#475467]">Édition spéciale week-end</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CTA Abonnement */}
                <div className="bg-gradient-to-br from-[#066833] to-[#0A8A43] rounded-xl p-5 text-white">
                  <h3 className="font-bold text-[15px] mb-2">Abonnez-vous</h3>
                  <p className="text-xs text-white/80 leading-relaxed mb-4">
                    Accédez à l'intégralité de nos contenus premium et au journal numérique dès 400 FCFA.
                  </p>
                  <Link href="/subscription">
                    <span className="inline-flex items-center gap-2 bg-white text-[#066833] font-semibold text-sm px-5 py-2.5 rounded-lg hover:bg-[#E8C21A] hover:text-[#1D2939] transition-all">
                      Découvrir nos offres <ArrowRight className="w-4 h-4" />
                    </span>
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ═══ BANNIÈRE CTA FINALE ═══ */}
      <section className="bg-[#1D2939] text-white py-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="fadeUp">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <h2 className="text-xl md:text-2xl font-bold mb-1">Vous êtes un annonceur ?</h2>
                <p className="text-sm text-white/70">
                  Découvrez nos solutions publicitaires print et digital pour toucher une audience qualifiée de décideurs.
                </p>
              </div>
              <div className="flex gap-3 shrink-0">
                <a
                  href="mailto:publicite@cameroon-tribune.cm"
                  className="inline-flex items-center gap-2 bg-[#E8C21A] text-[#1D2939] font-semibold px-6 py-3 rounded-lg hover:bg-[#d4b118] transition-all text-sm"
                >
                  <Megaphone className="w-4 h-4" />
                  Demander un devis
                </a>
                <a
                  href="tel:+237222304362"
                  className="inline-flex items-center gap-2 border border-white/20 hover:bg-white/10 font-medium px-6 py-3 rounded-lg transition-all text-sm"
                >
                  <Phone className="w-4 h-4" />
                  Nous appeler
                </a>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <Footer />
    </div>
  );
}
