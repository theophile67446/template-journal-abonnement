"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ScrollReveal } from "@/components/ScrollReveal";

type StatItem = { value: string; label: string };
type Section = { type: "text"; title?: string; content: string } | { type: "list"; title?: string; items: string[] };
type CtaButton = { href: string; label: string };
type PageData = {
  eyebrow: string;
  title: string;
  intro: string;
  stats?: StatItem[];
  sections: Section[];
  cta?: { title: string; text: string; primary: CtaButton; secondary?: CtaButton };
};

const PAGES: Record<string, PageData> = {
  "/legal": {
    eyebrow: "Légal",
    title: "Annonces légales",
    intro: "Publication des actes juridiques officiels dans le quotidien national Cameroon Tribune.",
    sections: [
      { type: "text", title: "Service d'annonces légales", content: "Cameroon Tribune est habilité à publier les annonces légales au Cameroun. Toute personne morale ou physique peut faire publier ses actes officiels dans nos colonnes." },
      { type: "text", title: "Comment publier ?", content: "Contactez notre service commercial pour soumettre votre annonce légale. Nos équipes vous accompagnent dans la rédaction et la publication conforme aux exigences légales." },
    ],
    cta: { title: "Publier une annonce légale", text: "Pour toute demande de publication d'annonce légale, contactez notre service commercial.", primary: { href: "/contact", label: "Nous contacter" } },
  },
  "/privacy": {
    eyebrow: "Confidentialité",
    title: "Politique de confidentialité",
    intro: "Comment Cameroon Tribune collecte, utilise et protège vos données personnelles.",
    sections: [
      { type: "text", title: "Collecte des données", content: "Nous collectons les données que vous nous fournissez lors de votre inscription, abonnement ou contact avec nos services. Ces données incluent votre nom, adresse email et préférences de lecture." },
      { type: "text", title: "Utilisation des données", content: "Vos données sont utilisées pour gérer votre compte, personnaliser votre expérience et vous envoyer nos newsletters si vous y avez consenti. Nous ne vendons pas vos données à des tiers." },
      { type: "text", title: "Vos droits", content: "Conformément à la réglementation en vigueur, vous disposez d'un droit d'accès, de rectification et de suppression de vos données personnelles. Pour exercer ces droits, contactez-nous." },
    ],
    cta: { title: "Questions sur vos données ?", text: "Notre délégué à la protection des données est disponible pour répondre à vos questions.", primary: { href: "/contact", label: "Nous contacter" } },
  },
  "/cgu": {
    eyebrow: "Juridique",
    title: "Conditions générales d'utilisation",
    intro: "En accédant à Cameroon Tribune, vous acceptez les présentes conditions générales d'utilisation.",
    sections: [
      { type: "text", title: "Objet", content: "Les présentes CGU définissent les règles d'utilisation du site web et des services numériques de Cameroon Tribune, édité par la SOPECAM." },
      { type: "text", title: "Propriété intellectuelle", content: "L'ensemble du contenu publié sur Cameroon Tribune (articles, photos, infographies) est protégé par le droit d'auteur. Toute reproduction sans autorisation est interdite." },
      { type: "text", title: "Responsabilité", content: "Cameroon Tribune s'efforce d'assurer l'exactitude des informations publiées. Toutefois, nous ne pouvons garantir l'exactitude absolue des contenus et déclinons toute responsabilité en cas d'erreur." },
    ],
  },
  "/cookies": {
    eyebrow: "Cookies",
    title: "Politique des cookies",
    intro: "Cameroon Tribune utilise des cookies pour améliorer votre expérience de navigation.",
    sections: [
      { type: "text", title: "Qu'est-ce qu'un cookie ?", content: "Un cookie est un petit fichier texte déposé sur votre appareil lors de votre visite. Il permet de mémoriser vos préférences et d'améliorer votre expérience." },
      { type: "list", title: "Types de cookies utilisés", items: ["Cookies essentiels : nécessaires au fonctionnement du site", "Cookies analytiques : pour comprendre comment vous utilisez le site", "Cookies de personnalisation : pour mémoriser vos préférences"] },
      { type: "text", title: "Gestion des cookies", content: "Vous pouvez à tout moment modifier vos préférences en matière de cookies via les paramètres de votre navigateur ou via notre gestionnaire de consentement." },
    ],
  },
  "/conditions-abonnement": {
    eyebrow: "Abonnement",
    title: "Conditions d'abonnement",
    intro: "Les conditions régissant les abonnements numériques et papier à Cameroon Tribune.",
    sections: [
      { type: "text", title: "Offres d'abonnement", content: "Cameroon Tribune propose des abonnements numériques donnant accès à l'intégralité des contenus premium. Les tarifs et durées sont disponibles sur la page d'offres." },
      { type: "text", title: "Résiliation", content: "Vous pouvez résilier votre abonnement à tout moment depuis votre espace abonné. La résiliation prend effet à la fin de la période en cours." },
      { type: "text", title: "Remboursement", content: "En cas de problème technique imputable à nos services, vous pouvez demander un remboursement proportionnel à la durée non consommée." },
    ],
    cta: { title: "S'abonner à Cameroon Tribune", text: "Accédez à tous nos contenus premium avec un abonnement numérique.", primary: { href: "https://www.offresopecam.online/", label: "Voir les offres" } },
  },
  "/publications": {
    eyebrow: "Groupe SOPECAM",
    title: "Nos publications",
    intro: "Cameroon Tribune et les publications du groupe SOPECAM.",
    sections: [
      { type: "text", title: "Cameroon Tribune", content: "Le quotidien national du Cameroun depuis 1974. Politique, économie, société, culture et sports — l'actualité camerounaise et internationale chaque jour." },
      { type: "text", title: "Nyanga", content: "Magazine culturel et de société du groupe SOPECAM, dédié à la vie culturelle, aux arts et aux tendances camerounaises." },
      { type: "text", title: "CT Weekend Sport & Loisir", content: "Votre guide du week-end : sports, loisirs, sorties et événements à travers le Cameroun." },
    ],
  },
  "/partenariats": {
    eyebrow: "Business",
    title: "Partenariats & Publicité",
    intro: "Touchez l'audience la plus large du Cameroun avec Cameroon Tribune.",
    stats: [{ value: "500k+", label: "Lecteurs uniques / mois" }, { value: "1M+", label: "Pages vues / mois" }, { value: "#1", label: "Quotidien national" }],
    sections: [
      { type: "text", title: "Publicité display", content: "Bannières, habillages et formats rich media sur le site web de Cameroon Tribune. Ciblez l'audience la plus qualifiée du marché camerounais." },
      { type: "text", title: "Contenu sponsorisé", content: "Articles natifs, publi-reportages et newsletters sponsorisées pour communiquer efficacement avec nos lecteurs." },
    ],
    cta: { title: "Parlons de votre projet", text: "Notre équipe commerciale est disponible pour construire avec vous la solution qui correspond à vos objectifs.", primary: { href: "/contact", label: "Contacter l'équipe commerciale" } },
  },
  "/mobile": {
    eyebrow: "Applications",
    title: "Applications mobiles",
    intro: "Cameroon Tribune disponible sur iOS et Android — l'actualité dans votre poche.",
    sections: [
      { type: "text", title: "Application iOS & Android", content: "Téléchargez l'application Cameroon Tribune pour suivre l'actualité en temps réel, recevoir des notifications et lire nos articles même hors connexion." },
      { type: "list", title: "Fonctionnalités", items: ["Actualités en temps réel", "Notifications push pour les breaking news", "Lecture hors connexion", "Accès au kiosque numérique", "Partage sur les réseaux sociaux"] },
    ],
  },
  "/sitemap": {
    eyebrow: "Navigation",
    title: "Plan du site",
    intro: "Retrouvez l'ensemble des pages et rubriques de Cameroon Tribune.",
    sections: [
      { type: "list", title: "Rubriques", items: ["Politique", "Économie", "Société", "Sports", "Culture", "Régions", "International", "Présidentiel"] },
      { type: "list", title: "Services", items: ["Kiosque numérique", "Archives", "Newsletter", "Offres d'emploi", "Appels d'offres"] },
      { type: "list", title: "Informations légales", items: ["À propos", "Conditions générales", "Politique de confidentialité", "Cookies", "Conditions d'abonnement"] },
    ],
  },
};

function SectionRenderer({ section }: { section: Section }) {
  if (section.type === "list") {
    return (
      <div>
        {section.title && <h3 className="mb-4 text-xl font-bold text-[#1D2939]">{section.title}</h3>}
        <ul className="space-y-2">
          {section.items.map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-[#667085]">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0A8A43]" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div>
      {section.title && <h3 className="mb-4 text-xl font-bold text-[#1D2939]">{section.title}</h3>}
      <p className="leading-relaxed text-[#667085]">{section.content}</p>
    </div>
  );
}

export default function InstitutionalInfo() {
  const pathname = usePathname();
  const page = PAGES[pathname] ?? PAGES["/cgu"];

  return (
    <div className="min-h-screen bg-white font-sans">
      <Header />
      <main>
        <section className="bg-[#101820] py-16 lg:py-20">
          <div className="mx-auto max-w-[1280px] px-4 lg:px-8">
            <nav className="mb-6 flex items-center gap-2 text-xs text-white/50">
              <Link href="/" className="hover:text-white transition-colors">Accueil</Link>
              <span>/</span>
              <span className="font-medium text-white">{page.title}</span>
            </nav>
            <ScrollReveal variant="fadeUp">
              <div className="max-w-4xl">
                <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-[#E8C21A]">
                  {page.eyebrow}
                </p>
                <h1 className="mb-5 text-4xl sm:text-5xl font-bold text-white">{page.title}</h1>
                <p className="text-lg leading-relaxed text-green-100">{page.intro}</p>
              </div>
            </ScrollReveal>
          </div>
        </section>

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-14">
          {page.stats && page.stats.length > 0 && (
            <ScrollReveal variant="fadeUp">
              <div className="mb-16 grid grid-cols-1 gap-5 sm:grid-cols-3">
                {page.stats.map((stat) => (
                  <div
                    key={`${stat.value}-${stat.label}`}
                    className="rounded-xl border border-gray-200 bg-[#F8F8F5] p-6 text-center"
                  >
                    <p className="text-2xl font-bold text-[#0A8A43]">{stat.value}</p>
                    <p className="mt-2 text-sm text-[#667085]">{stat.label}</p>
                  </div>
                ))}
              </div>
            </ScrollReveal>
          )}

          <div className="space-y-16">
            {page.sections.map((section, index) => (
              <ScrollReveal key={`${section.type}-${index}`} variant="fadeUp">
                <SectionRenderer section={section} />
              </ScrollReveal>
            ))}
          </div>

          {page.cta && (
            <ScrollReveal variant="fadeUp">
              <section className="mt-16 rounded-2xl border border-[#0A8A43]/20 bg-gradient-to-r from-[#F0FFF4] to-white p-8 lg:p-10">
                <h2 className="mb-3 text-3xl font-bold text-[#1D2939]">{page.cta.title}</h2>
                <p className="mb-6 max-w-3xl text-base leading-relaxed text-[#667085]">
                  {page.cta.text}
                </p>
                <div className="flex flex-col gap-4 sm:flex-row">
                  <Link
                    href={page.cta.primary.href}
                    className="inline-flex items-center justify-center rounded-lg bg-[#0A8A43] px-8 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#066833]"
                  >
                    {page.cta.primary.label}
                  </Link>
                  {page.cta.secondary && (
                    <Link
                      href={page.cta.secondary.href}
                      className="inline-flex items-center justify-center rounded-lg border-2 border-[#0A8A43] px-8 py-3.5 text-sm font-bold text-[#0A8A43] transition-colors hover:bg-[#F0FFF4]"
                    >
                      {page.cta.secondary.label}
                    </Link>
                  )}
                </div>
              </section>
            </ScrollReveal>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
