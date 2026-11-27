"use client";

import Link from "next/link";
import { Award, Users, Target, BookOpen, Globe, Heart, ChevronRight, Linkedin, Twitter, Mail } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { buildSubscriptionUrl } from "@/lib/abonnementLinks";
import { ScrollReveal } from "@/components/ScrollReveal";
import { useI18n } from "@/i18n/client";

/**
 * PAGE À PROPOS
 * - Présentation institutionnelle de la SOPECAM
 * - Histoire de Cameroon Tribune depuis 1974
 * - Valeurs et mission
 * - Équipe rédactionnelle
 * - Chiffres clés
 * - Partenaires
 */

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png";

const team = [
  {
    name: "Achille Mbembe",
    role: "Rédacteur en Chef",
    bio: "Journaliste chevronné avec 25 ans d'expérience. Spécialiste des enjeux politiques africains.",
    avatar: "AM",
    email: "a.mbembe@cameroon-tribune.cm",
  },
  {
    name: "Henriette Ngwa",
    role: "Directrice Générale",
    bio: "Gestionnaire de médias avec expertise en transformation numérique et stratégie éditoriale.",
    avatar: "HN",
    email: "h.ngwa@cameroon-tribune.cm",
  },
  {
    name: "Jean Francis Nkongho",
    role: "Chef de Rubrique Politique",
    bio: "Correspondant diplomatique basé à Yaoundé. Couvre les enjeux institutionnels et électoraux.",
    avatar: "JF",
    email: "j.nkongho@cameroon-tribune.cm",
  },
  {
    name: "Marie-Louise Etoa",
    role: "Chef de Rubrique Économie",
    bio: "Analyste économique spécialisée en finances publiques et secteur privé camerounais.",
    avatar: "ME",
    email: "m.etoa@cameroon-tribune.cm",
  },
  {
    name: "Séverin Fotso",
    role: "Chef de Rubrique Société",
    bio: "Journaliste d'investigation. Focus sur les enjeux sociaux, éducation et santé.",
    avatar: "SF",
    email: "s.fotso@cameroon-tribune.cm",
  },
  {
    name: "Yannick Kamga",
    role: "Directeur Multimédia",
    bio: "Producteur vidéo et photographe. Responsable du contenu audiovisuel et des réseaux sociaux.",
    avatar: "YK",
    email: "y.kamga@cameroon-tribune.cm",
  },
];

const values = [
  {
    icon: BookOpen,
    title: "Rigueur Éditoriale",
    description: "Vérification systématique des faits, sources fiables, respect de la déontologie journalistique.",
  },
  {
    icon: Globe,
    title: "Indépendance",
    description: "Couverture équilibrée et impartiale de tous les enjeux. Liberté éditoriale garantie.",
  },
  {
    icon: Heart,
    title: "Service Public",
    description: "Informer les citoyens pour renforcer la démocratie et l'engagement civique.",
  },
  {
    icon: Target,
    title: "Excellence",
    description: "Qualité de l'écriture, profondeur de l'analyse, innovation dans la narration.",
  },
];

const keyFigures = [
  { number: "50 ans", label: "D'expérience éditoriale" },
  { number: "2.5M+", label: "Lecteurs mensuels" },
  { number: "150+", label: "Journalistes et contributeurs" },
  { number: "8", label: "Rubriques principales" },
];

export default function About() {
  const { locale, t } = useI18n();
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">
        {locale === "en" && (
          <div className="flex items-center gap-2 px-4 py-3 bg-blue-50 border-b border-blue-200 text-sm text-blue-700 justify-center">
            <span>ℹ️</span>
            <span>This page is available in French only.</span>
          </div>
        )}
        {/* Hero Section */}
        <ScrollReveal variant="fadeUp">
          <div className="bg-gradient-to-r from-[#0A8A43] to-[#066833]">
            <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-16 sm:py-20">
              <div className="max-w-3xl">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-4">À propos de nous</h1>
                <p className="text-lg sm:text-xl text-green-100 leading-relaxed">
                  Depuis 1974, Cameroon Tribune est le quotidien national du Cameroun. Média de référence, nous informons les citoyens avec rigueur, indépendance et excellence.
                </p>
              </div>
            </div>
          </div>
        </ScrollReveal>

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-16">
          {/* Key Figures */}
          <ScrollReveal variant="fadeUp">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-20">
              {keyFigures.map((fig, idx) => (
                <div key={idx} className="text-center">
                  <p className="text-3xl sm:text-4xl font-bold text-[#0A8A43] mb-2">{fig.number}</p>
                  <p className="text-sm sm:text-base text-[#667085]">{fig.label}</p>
                </div>
              ))}
            </div>
          </ScrollReveal>

          {/* History Section */}
          <ScrollReveal variant="fadeUp">
            <section className="mb-20">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1D2939] mb-8">Notre histoire</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
                <div>
                  <p className="text-lg text-[#475467] leading-relaxed mb-6">
                    Cameroon Tribune a été fondée en 1974 par la Société de Presse et d'Éditions du Cameroun (SOPECAM), une entreprise publique dédiée à l'information et à la communication. Depuis ses débuts, le journal s'est imposé comme une voix fiable et respectée dans le paysage médiatique camerounais.
                  </p>
                  <p className="text-lg text-[#475467] leading-relaxed mb-6">
                    Au fil des décennies, Cameroon Tribune a couvert les grands événements politiques, économiques et sociaux du Cameroun. Du journal papier à la plateforme numérique, nous avons constamment innové pour rester au cœur de l'information.
                  </p>
                  <p className="text-lg text-[#475467] leading-relaxed">
                    Aujourd'hui, notre mission reste inchangée : informer les citoyens camerounais avec rigueur, indépendance et excellence, en tant que média de référence au service de la démocratie et du développement national.
                  </p>
                </div>
                <div className="bg-gradient-to-br from-[#F0FFF4] to-[#E8F5E9] rounded-xl p-8 border border-[#0A8A43]/20">
                  <div className="space-y-6">
                    <div className="border-l-4 border-[#0A8A43] pl-6">
                      <p className="text-sm font-bold text-[#0A8A43] uppercase tracking-wider">1974</p>
                      <p className="text-lg font-bold text-[#1D2939] mt-1">Fondation</p>
                      <p className="text-sm text-[#667085] mt-2">Création de Cameroon Tribune par la SOPECAM</p>
                    </div>
                    <div className="border-l-4 border-[#0A8A43] pl-6">
                      <p className="text-sm font-bold text-[#0A8A43] uppercase tracking-wider">2010</p>
                      <p className="text-lg font-bold text-[#1D2939] mt-1">Transition numérique</p>
                      <p className="text-sm text-[#667085] mt-2">Lancement du site web cameroon-tribune.cm</p>
                    </div>
                    <div className="border-l-4 border-[#0A8A43] pl-6">
                      <p className="text-sm font-bold text-[#0A8A43] uppercase tracking-wider">2020</p>
                      <p className="text-lg font-bold text-[#1D2939] mt-1">Plateforme premium</p>
                      <p className="text-sm text-[#667085] mt-2">Lancement de l'abonnement numérique et du kiosque e-Paper</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </ScrollReveal>

          {/* Values Section */}
          <ScrollReveal variant="fadeUp">
            <section className="mb-20">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1D2939] mb-8">Nos valeurs</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {values.map((val, idx) => {
                  const Icon = val.icon;
                  return (
                    <div key={idx} className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-shadow">
                      <div className="w-12 h-12 bg-[#F0FFF4] rounded-lg flex items-center justify-center mb-4">
                        <Icon className="w-6 h-6 text-[#0A8A43]" />
                      </div>
                      <h3 className="font-bold text-[#1D2939] mb-2">{val.title}</h3>
                      <p className="text-sm text-[#667085]">{val.description}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </ScrollReveal>

          {/* Team Section */}
          <ScrollReveal variant="fadeUp">
            <section className="mb-20">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1D2939] mb-8">Notre équipe rédactionnelle</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {team.map((member, idx) => (
                  <div key={idx} className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-shadow">
                    {/* Avatar */}
                    <div className="h-32 bg-gradient-to-r from-[#0A8A43] to-[#066833] flex items-center justify-center">
                      <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center text-2xl font-bold text-[#0A8A43]">
                        {member.avatar}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-6">
                      <h3 className="font-bold text-[#1D2939] text-lg mb-1">{member.name}</h3>
                      <p className="text-sm font-bold text-[#0A8A43] mb-3">{member.role}</p>
                      <p className="text-sm text-[#667085] mb-4 leading-relaxed">{member.bio}</p>

                      {/* Social Links */}
                      <div className="flex gap-2 pt-4 border-t border-gray-100">
                        <a
                          href={`mailto:${member.email}`}
                          className="flex-1 px-3 py-2 bg-[#F0FFF4] text-[#0A8A43] hover:bg-[#0A8A43] hover:text-white rounded text-xs font-bold transition-colors text-center"
                          title="Email"
                        >
                          <Mail className="w-4 h-4 inline mr-1" /> Contacter
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </ScrollReveal>

          {/* Mission Section */}
          <ScrollReveal variant="fadeUp">
            <section className="bg-gradient-to-r from-[#F0FFF4] to-[#E8F5E9] rounded-xl p-8 sm:p-12 mb-20 border border-[#0A8A43]/20">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1D2939] mb-6">Notre mission</h2>
              <p className="text-lg text-[#475467] leading-relaxed mb-6">
                Cameroon Tribune s'engage à fournir une information fiable, vérifiée et de qualité aux citoyens camerounais. En tant que média de référence, nous jouons un rôle crucial dans le renforcement de la démocratie, la promotion de la transparence et l'engagement civique.
              </p>
              <p className="text-lg text-[#475467] leading-relaxed mb-6">
                Nous couvrons les enjeux majeurs du Cameroun et du monde avec rigueur éditoriale, indépendance d'esprit et excellence journalistique. Notre équipe de professionnels dédiés travaille quotidiennement pour vous informer, vous éclairer et vous engager.
              </p>
              <p className="text-lg text-[#475467] leading-relaxed">
                À l'ère du numérique, nous innovons constamment pour vous offrir une expérience de lecture optimale, sur tous les appareils, avec du contenu premium, des analyses approfondies et des enquêtes exclusives.
              </p>
            </section>
          </ScrollReveal>

          {/* CTA Section */}
          <ScrollReveal variant="fadeUp">
            <section className="text-center">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#1D2939] mb-4">Rejoignez notre communauté</h2>
              <p className="text-lg text-[#667085] mb-8 max-w-2xl mx-auto">
                Abonnez-vous pour accéder à du contenu premium, des analyses exclusives et une expérience de lecture sans publicité.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href={buildSubscriptionUrl()}
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-lg transition-colors"
                >
                  S'abonner maintenant <ChevronRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 border-2 border-[#0A8A43] text-[#0A8A43] hover:bg-[#F0FFF4] font-bold rounded-lg transition-colors"
                >
                  Nous contacter
                </Link>
              </div>
            </section>
          </ScrollReveal>
        </div>
      </main>

      <Footer />
    </div>
  );
}
