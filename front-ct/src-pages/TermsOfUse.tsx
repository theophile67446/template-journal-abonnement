"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  ChevronRight, FileText, Copyright, AlertTriangle, UserCheck,
  CreditCard, Shield, Globe, Settings, Scale, Mail, BookOpen, Lock,
} from "lucide-react";

const LAST_UPDATE = "15 juin 2025";
const COMPANY = "Société de Presse et d'Éditions du Cameroun (SOPECAM)";
const ADDRESS = "Boulevard du 20 Mai, BP 1218, Yaoundé, République du Cameroun";
const SITE_URL = "www.cameroon-tribune.cm";
const CONTACT_EMAIL = "info@cameroon-tribune.cm";

const SECTIONS = [
  { id: "editeur", label: "Éditeur du site" },
  { id: "objet", label: "Objet et acceptation" },
  { id: "acces", label: "Accès aux services" },
  { id: "comptes", label: "Comptes utilisateurs" },
  { id: "propriete-intellectuelle", label: "Propriété intellectuelle" },
  { id: "contenu-editorial", label: "Contenu éditorial" },
  { id: "comportement", label: "Comportement des utilisateurs" },
  { id: "abonnements", label: "Abonnements et paiements" },
  { id: "donnees-personnelles", label: "Données personnelles" },
  { id: "disponibilite", label: "Disponibilité du service" },
  { id: "responsabilite", label: "Responsabilité" },
  { id: "liens", label: "Liens hypertextes" },
  { id: "droit-applicable", label: "Droit applicable" },
  { id: "modifications", label: "Modifications des CGU" },
  { id: "contact", label: "Contact" },
];

function SectionTitle({ id, icon: Icon, children }: { id: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-3 text-2xl font-bold text-[#1D2939] mb-6 pt-2 scroll-mt-24">
      <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#0A8A43]/10 shrink-0">
        <Icon className="w-5 h-5 text-[#0A8A43]" />
      </span>
      {children}
    </h2>
  );
}

function SubTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-lg font-semibold text-[#1D2939] mb-3 mt-8">{children}</h3>;
}

function Para({ children }: { children: React.ReactNode }) {
  return <p className="text-[#4B5563] leading-relaxed mb-4">{children}</p>;
}

function InfoBox({ color = "green", children }: { color?: "green" | "amber" | "red"; children: React.ReactNode }) {
  const styles = {
    green: "bg-[#F0FFF4] border-[#0A8A43]/20 text-[#166534]",
    amber: "bg-amber-50 border-amber-200 text-amber-800",
    red: "bg-red-50 border-red-200 text-red-800",
  };
  return (
    <div className={`border rounded-xl p-5 mb-6 text-sm leading-relaxed ${styles[color]}`}>
      {children}
    </div>
  );
}

function BulletList({ items }: { items: (string | React.ReactNode)[] }) {
  return (
    <ul className="space-y-2.5 mb-5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5 text-[#4B5563]">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0A8A43]" />
          <span className="leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function NumberedList({ items }: { items: (string | React.ReactNode)[] }) {
  return (
    <ol className="space-y-3 mb-5 counter-reset-list">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3 text-[#4B5563]">
          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#0A8A43]/10 text-[#0A8A43] text-xs font-bold shrink-0 mt-0.5">
            {i + 1}
          </span>
          <span className="leading-relaxed">{item}</span>
        </li>
      ))}
    </ol>
  );
}

export default function TermsOfUse() {
  const [activeSection, setActiveSection] = useState("editeur");
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) setActiveSection(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -70% 0px", threshold: 0 }
    );
    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-white font-sans">
      <Header />
      <main>
        {/* Hero */}
        <section className="bg-[#101820] py-16 lg:py-20">
          <div className="mx-auto max-w-[1280px] px-4 lg:px-8">
            <nav className="mb-6 flex items-center gap-2 text-xs text-white/50">
              <Link href="/" className="hover:text-white transition-colors">Accueil</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-white">Conditions générales d&apos;utilisation</span>
            </nav>
            <div className="max-w-3xl">
              <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-[#E8C21A]">Juridique</p>
              <h1 className="mb-5 text-4xl sm:text-5xl font-bold text-white leading-tight">
                Conditions générales d&apos;utilisation
              </h1>
              <p className="text-lg leading-relaxed text-green-100 mb-6">
                Les présentes conditions régissent l&apos;accès et l&apos;utilisation du site web et des services numériques de Cameroon Tribune, édité par la SOPECAM. En accédant à nos services, vous acceptez ces conditions dans leur intégralité.
              </p>
              <div className="flex items-center gap-4 flex-wrap">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-xs text-white/70">
                  <Scale className="w-3.5 h-3.5 text-[#0A8A43]" />
                  En vigueur depuis le {LAST_UPDATE}
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[1280px] px-4 lg:px-8 py-12">
          <div className="flex flex-col lg:flex-row gap-12">

            {/* Sidebar — Table des matières */}
            <aside className="hidden lg:block w-64 shrink-0">
              <div className="sticky top-24">
                <p className="text-xs font-bold uppercase tracking-widest text-[#9CA3AF] mb-4">Table des matières</p>
                <nav className="space-y-1">
                  {SECTIONS.map(({ id, label }) => (
                    <a
                      key={id}
                      href={`#${id}`}
                      className={`block px-3 py-2 rounded-lg text-sm transition-all ${
                        activeSection === id
                          ? "bg-[#0A8A43]/10 text-[#0A8A43] font-semibold border-l-2 border-[#0A8A43]"
                          : "text-[#667085] hover:text-[#1D2939] hover:bg-gray-50"
                      }`}
                    >
                      {label}
                    </a>
                  ))}
                </nav>
                <div className="mt-8 p-4 rounded-xl bg-[#F8F9FA] border border-gray-100">
                  <p className="text-xs font-bold text-[#1D2939] mb-2">Politique de confidentialité</p>
                  <p className="text-xs text-[#667085] mb-3">Pour en savoir plus sur vos données personnelles.</p>
                  <Link href="/privacy" className="text-xs font-medium text-[#0A8A43] hover:underline">Consulter →</Link>
                </div>
              </div>
            </aside>

            {/* Contenu principal */}
            <div ref={contentRef} className="flex-1 min-w-0 max-w-3xl">

              {/* ─── 1. Éditeur ─── */}
              <section className="mb-14">
                <SectionTitle id="editeur" icon={FileText}>1. Éditeur du site</SectionTitle>
                <Para>
                  Le site <strong>{SITE_URL}</strong> est édité par la <strong>{COMPANY}</strong>, société à capitaux publics placée sous la tutelle du Ministère de la Communication de la République du Cameroun.
                </Para>
                <InfoBox>
                  <strong>SOPECAM — Cameroon Tribune</strong><br />
                  {ADDRESS}<br />
                  Numéro de contribuable : M085600051407K<br />
                  Capital social : 1 milliard de FCFA<br />
                  Téléphone : +(237) 222 30 41 47<br />
                  Email : <a href={`mailto:${CONTACT_EMAIL}`} className="underline">{CONTACT_EMAIL}</a><br /><br />
                  <strong>Directeur de la Publication :</strong> Le Directeur Général de la SOPECAM<br />
                  <strong>Hébergeur :</strong> Serveurs dédiés — prestataires référencés disponibles sur demande
                </InfoBox>
              </section>

              {/* ─── 2. Objet ─── */}
              <section className="mb-14">
                <SectionTitle id="objet" icon={BookOpen}>2. Objet et acceptation des CGU</SectionTitle>
                <Para>
                  Les présentes Conditions Générales d&apos;Utilisation (ci-après « CGU ») ont pour objet de définir les modalités et conditions d&apos;accès et d&apos;utilisation du site internet <strong>{SITE_URL}</strong> (ci-après « le Site »), de l&apos;ensemble des services numériques associés — kiosque numérique, newsletters, espace abonné, application mobile — ainsi que les droits et obligations respectifs de la SOPECAM et des utilisateurs.
                </Para>
                <Para>
                  L&apos;accès au Site et l&apos;utilisation de ses services impliquent l&apos;acceptation pleine et entière des présentes CGU. Si vous n&apos;acceptez pas ces conditions, vous devez cesser immédiatement d&apos;utiliser le Site. L&apos;acceptation des CGU est formalisée par la case à cocher lors de la création d&apos;un compte ou de la souscription d&apos;un abonnement.
                </Para>
                <Para>
                  Les CGU s&apos;appliquent à toute personne physique ou morale (ci-après « l&apos;Utilisateur ») accédant au Site, quel que soit son moyen d&apos;accès (navigateur web, application mobile, flux RSS, API, etc.) et depuis quelque pays que ce soit.
                </Para>
                <InfoBox color="amber">
                  <strong>Important :</strong> Les présentes CGU sont susceptibles d&apos;être modifiées à tout moment. La version applicable est celle en vigueur à la date de votre utilisation du Site. Consultez régulièrement cette page pour prendre connaissance des éventuelles évolutions.
                </InfoBox>
              </section>

              {/* ─── 3. Accès ─── */}
              <section className="mb-14">
                <SectionTitle id="acces" icon={Globe}>3. Accès aux services</SectionTitle>

                <SubTitle>3.1 Accès aux contenus gratuits</SubTitle>
                <Para>
                  Un accès partiel au Site est proposé gratuitement à tout visiteur, sans création de compte, dans les limites suivantes :
                </Para>
                <BulletList items={[
                  "Consultation d'un nombre limité d'articles par mois (quota défini par la SOPECAM et susceptible d'évoluer)",
                  "Accès aux titres, sous-titres et images d'illustration de l'ensemble des articles",
                  "Consultation des sommaires des éditions du kiosque numérique",
                  "Accès aux informations institutionnelles, aux rubriques emploi et appels d'offres dans les limites définies",
                ]} />

                <SubTitle>3.2 Accès aux contenus premium</SubTitle>
                <Para>
                  L&apos;accès illimité aux contenus éditoriaux, à l&apos;intégralité des archives numériques et au kiosque PDF nécessite la souscription d&apos;un abonnement payant. Les offres d&apos;abonnement et leurs tarifs sont disponibles sur la page des offres d&apos;abonnement.
                </Para>
                <BulletList items={[
                  "Lecture intégrale de tous les articles sans limitation de quota",
                  "Accès aux archives numériques complètes depuis 1974",
                  "Téléchargement des éditions PDF du journal",
                  "Newsletters Premium avec analyses et contenus exclusifs",
                  "Accès anticipé à certains contenus éditoriaux",
                ]} />

                <SubTitle>3.3 Conditions techniques d'accès</SubTitle>
                <Para>
                  L&apos;accès au Site nécessite une connexion à internet. L&apos;Utilisateur est seul responsable du coût de sa connexion. La SOPECAM ne peut être tenue responsable des difficultés d&apos;accès liées à la qualité du réseau, à la configuration de l&apos;équipement de l&apos;Utilisateur ou aux restrictions imposées par son opérateur. Le Site est optimisé pour les navigateurs modernes dans leurs versions récentes.
                </Para>
              </section>

              {/* ─── 4. Comptes ─── */}
              <section className="mb-14">
                <SectionTitle id="comptes" icon={UserCheck}>4. Comptes utilisateurs</SectionTitle>

                <SubTitle>4.1 Création de compte</SubTitle>
                <Para>
                  Pour accéder aux services nécessitant une authentification, l&apos;Utilisateur doit créer un compte en fournissant des informations exactes, complètes et à jour. L&apos;Utilisateur garantit que toutes les informations renseignées sont véridiques et s&apos;engage à les maintenir à jour.
                </Para>
                <Para>
                  La création d&apos;un compte est réservée aux personnes physiques majeures (âgées de 18 ans ou plus) et aux représentants légaux des personnes morales. La SOPECAM se réserve le droit de vérifier l&apos;exactitude des informations fournies et de refuser ou suspendre tout compte dont les informations seraient inexactes, frauduleuses ou portant atteinte aux droits de tiers.
                </Para>

                <SubTitle>4.2 Sécurité des identifiants</SubTitle>
                <Para>
                  L&apos;Utilisateur est seul responsable de la confidentialité de ses identifiants de connexion (email et mot de passe). Il s&apos;engage à :
                </Para>
                <BulletList items={[
                  "Choisir un mot de passe robuste et unique pour l'accès au Site",
                  "Ne jamais communiquer ses identifiants à des tiers",
                  "Notifier immédiatement la SOPECAM en cas de suspicion de compromission de son compte à l'adresse " + CONTACT_EMAIL,
                  "Se déconnecter systématiquement de son espace abonné après chaque session sur un appareil partagé",
                ]} />
                <Para>
                  Toute utilisation du Service réalisée avec les identifiants d&apos;un Utilisateur est présumée faite par cet Utilisateur. La SOPECAM ne saurait être tenue responsable des conséquences d&apos;une utilisation frauduleuse due à la négligence de l&apos;Utilisateur dans la conservation de ses identifiants.
                </Para>

                <SubTitle>4.3 Partage de compte interdit</SubTitle>
                <Para>
                  L&apos;abonnement numérique est personnel et strictement individuel. Le partage des identifiants de connexion entre plusieurs personnes est formellement interdit et constitue une violation des présentes CGU. La SOPECAM se réserve le droit de détecter et de sanctionner tout partage d&apos;identifiants, pouvant conduire à la suspension immédiate du compte sans remboursement.
                </Para>

                <SubTitle>4.4 Suspension et résiliation de compte</SubTitle>
                <Para>
                  La SOPECAM se réserve le droit de suspendre ou de résilier tout compte, avec ou sans préavis, en cas de :
                </Para>
                <BulletList items={[
                  "Violation des présentes CGU ou de la législation applicable",
                  "Fourniture d'informations fausses lors de la création du compte",
                  "Utilisation frauduleuse ou abusive du service (partage d'identifiants, contournement du paywall, etc.)",
                  "Comportement portant atteinte à l'image ou aux intérêts de la SOPECAM",
                  "Non-paiement des sommes dues dans le cadre d'un abonnement",
                  "Demande de l'Utilisateur lui-même",
                ]} />
              </section>

              {/* ─── 5. Propriété intellectuelle ─── */}
              <section className="mb-14">
                <SectionTitle id="propriete-intellectuelle" icon={Copyright}>5. Propriété intellectuelle</SectionTitle>

                <SubTitle>5.1 Droits de la SOPECAM</SubTitle>
                <Para>
                  L&apos;ensemble des éléments constitutifs du Site et des services de Cameroon Tribune est protégé par les lois et traités en vigueur relatifs à la propriété intellectuelle et industrielle, notamment :
                </Para>
                <BulletList items={[
                  "Les articles, reportages, éditoriaux, chroniques, analyses et tout autre contenu rédactionnel",
                  "Les photographies, illustrations, infographies, vidéos et contenus audiovisuels",
                  "La maquette, le design, la charte graphique et l'architecture du Site",
                  "Les bases de données, notamment les archives numériques",
                  "Les marques « Cameroon Tribune », « SOPECAM » et les logos associés",
                  "Les logiciels, codes sources et algorithmes développés par ou pour la SOPECAM",
                ]} />
                <Para>
                  Ces éléments sont la propriété exclusive de la SOPECAM ou font l&apos;objet de licences consenties à son bénéfice. Toute reproduction, représentation, modification, publication, transmission ou dénaturation, totale ou partielle, de ces éléments est strictement interdite sans l&apos;autorisation préalable écrite de la SOPECAM.
                </Para>

                <SubTitle>5.2 Utilisations autorisées</SubTitle>
                <Para>
                  Dans les limites fixées par les présentes CGU et le droit applicable, l&apos;Utilisateur est autorisé à :
                </Para>
                <BulletList items={[
                  "Consulter les contenus du Site sur ses appareils personnels à des fins strictement privées et non commerciales",
                  "Partager les liens des articles sur les réseaux sociaux ou par email, à condition d'en mentionner la source",
                  "Reproduire des extraits limités (citation courte) à des fins d'information ou de critique, à condition de mentionner clairement l'auteur, la source et la date de publication originale",
                  "Télécharger les éditions PDF pour un usage personnel dans le cadre d'un abonnement actif",
                ]} />

                <SubTitle>5.3 Usages interdits</SubTitle>
                <InfoBox color="red">
                  <strong>Interdictions formelles :</strong> Il est strictement interdit de reproduire, copier, publier, diffuser ou exploiter commercialement tout ou partie des contenus de Cameroon Tribune sans autorisation écrite préalable de la SOPECAM. Toute violation peut engager la responsabilité civile et pénale de son auteur.
                </InfoBox>
                <BulletList items={[
                  "Reproduire intégralement ou substantiellement des articles sur d'autres sites, blogs ou publications",
                  "Republier des contenus sur des réseaux sociaux au-delà des extraits autorisés",
                  "Utiliser des robots, scrapers ou tout outil automatisé pour collecter les contenus du Site",
                  "Créer des œuvres dérivées basées sur les contenus de Cameroon Tribune sans autorisation",
                  "Utiliser les contenus à des fins commerciales ou dans un cadre professionnel sans licence",
                  "Contourner les mesures techniques de protection du contenu premium (paywall)",
                ]} />
                <Para>
                  Pour toute demande de reproduction ou d&apos;utilisation des contenus à des fins autres que celles autorisées, contactez notre service des droits : <a href="mailto:droits@cameroon-tribune.cm" className="text-[#0A8A43] underline">droits@cameroon-tribune.cm</a>
                </Para>
              </section>

              {/* ─── 6. Contenu éditorial ─── */}
              <section className="mb-14">
                <SectionTitle id="contenu-editorial" icon={BookOpen}>6. Contenu éditorial et exactitude de l'information</SectionTitle>

                <SubTitle>6.1 Ligne éditoriale</SubTitle>
                <Para>
                  Cameroon Tribune est le quotidien national du Cameroun, édité par la SOPECAM depuis 1974. La SOPECAM s&apos;engage à diffuser une information de qualité, vérifiée par ses équipes journalistiques, conformément aux règles déontologiques de la profession et à la législation sur la presse camerounaise.
                </Para>

                <SubTitle>6.2 Exactitude et mises à jour</SubTitle>
                <Para>
                  La SOPECAM s&apos;efforce d&apos;assurer l&apos;exactitude et l&apos;actualité des informations diffusées sur le Site. Cependant, l&apos;information journalistique étant par nature évolutive, certains contenus peuvent devenir inexacts au fil du temps. La SOPECAM se réserve le droit de corriger, compléter ou retirer tout contenu à sa seule discrétion.
                </Para>
                <Para>
                  En cas d&apos;erreur factuelle avérée dans un article, les Utilisateurs peuvent signaler l&apos;inexactitude à la rédaction via le formulaire de contact. La SOPECAM s&apos;engage à examiner les signalements et à publier les corrections nécessaires dans les meilleurs délais.
                </Para>

                <SubTitle>6.3 Publicités et contenus sponsorisés</SubTitle>
                <Para>
                  Le Site est susceptible de contenir des espaces publicitaires et des contenus sponsorisés ou de marque. Ces contenus sont clairement identifiés comme tels par les mentions « Publicité », « Sponsorisé » ou « Communiqué de presse ». La SOPECAM ne saurait être tenue responsable du contenu des espaces publicitaires tiers ni des sites vers lesquels ils renvoient.
                </Para>
              </section>

              {/* ─── 7. Comportement ─── */}
              <section className="mb-14">
                <SectionTitle id="comportement" icon={AlertTriangle}>7. Comportement des Utilisateurs</SectionTitle>

                <SubTitle>7.1 Obligations générales</SubTitle>
                <Para>
                  L&apos;Utilisateur s&apos;engage à utiliser le Site et ses services de manière licite, loyale et conformément à l&apos;objet pour lequel ils sont proposés. Il s&apos;engage notamment à :
                </Para>
                <BulletList items={[
                  "Respecter les lois et réglementations applicables, en particulier la législation camerounaise",
                  "Ne pas porter atteinte aux droits des tiers (droit à la vie privée, droit à l'image, propriété intellectuelle)",
                  "Fournir des informations exactes et à jour lors de toute interaction avec nos services",
                  "Ne pas utiliser le Site à des fins frauduleuses, illégales ou contraires à l'ordre public",
                  "Signaler tout contenu ou comportement contraire aux présentes CGU",
                ]} />

                <SubTitle>7.2 Comportements prohibés</SubTitle>
                <Para>
                  Sans que cette liste soit exhaustive, les comportements suivants sont formellement interdits :
                </Para>
                <NumberedList items={[
                  "Tenter d'accéder de manière non autorisée aux systèmes informatiques, bases de données ou comptes de tiers de la SOPECAM",
                  "Utiliser des outils techniques pour contourner les protections du contenu premium (paywall, DRM, captchas)",
                  "Diffuser des logiciels malveillants, virus ou tout code susceptible d'endommager les systèmes de la SOPECAM ou de tiers",
                  "Procéder à des opérations de scraping, harvesting ou à toute collecte automatisée de données sans autorisation préalable écrite",
                  "Créer de faux comptes, usurper l'identité d'une autre personne ou organisation",
                  "Publier des commentaires ou messages à caractère haineux, discriminatoire, diffamatoire, obscène ou portant atteinte à la dignité humaine",
                  "Spammer, envoyer des messages non sollicités ou des communications commerciales via nos services",
                  "Faire usage de la réputation de Cameroon Tribune à des fins commerciales personnelles sans autorisation",
                  "Interférer avec le bon fonctionnement du Site par des attaques de type DoS, DDoS ou toute autre méthode de perturbation",
                ]} />
                <Para>
                  La violation de ces interdictions pourra entraîner la suspension ou la résiliation immédiate du compte, sans remboursement, et pourra faire l&apos;objet de poursuites judiciaires conformément aux lois camerounaises et aux conventions internationales applicables.
                </Para>
              </section>

              {/* ─── 8. Abonnements ─── */}
              <section className="mb-14">
                <SectionTitle id="abonnements" icon={CreditCard}>8. Abonnements et paiements</SectionTitle>

                <SubTitle>8.1 Offres d'abonnement</SubTitle>
                <Para>
                  La SOPECAM propose différentes formules d&apos;abonnement numérique au Site Cameroon Tribune. Les caractéristiques, tarifs et durées des offres en vigueur sont disponibles sur la page des abonnements. La SOPECAM se réserve le droit de faire évoluer ses offres et tarifs, sous réserve d&apos;en informer les abonnés dans les conditions définies à l&apos;article 14.
                </Para>

                <SubTitle>8.2 Modalités de paiement</SubTitle>
                <Para>
                  Les paiements sont effectués par les moyens acceptés par la SOPECAM au moment de la souscription, notamment :
                </Para>
                <BulletList items={[
                  "Mobile Money (MTN Mobile Money, Orange Money)",
                  "Carte bancaire Visa / Mastercard via prestataire sécurisé",
                  "Virement bancaire (pour les abonnements institutionnels)",
                ]} />
                <Para>
                  Les paiements par carte bancaire sont entièrement sécurisés par notre prestataire de paiement agréé. La SOPECAM ne stocke aucune donnée bancaire sur ses propres serveurs.
                </Para>

                <SubTitle>8.3 Renouvellement et résiliation</SubTitle>
                <Para>
                  Les abonnements à durée déterminée sont renouvelés automatiquement à leur échéance pour une durée identique, sauf résiliation de l&apos;Utilisateur avant la date d&apos;expiration. L&apos;Utilisateur sera informé par email du prochain renouvellement 7 jours avant l&apos;échéance.
                </Para>
                <Para>
                  La résiliation peut être effectuée à tout moment depuis l&apos;espace abonné ou en contactant notre service client. Elle prend effet à la fin de la période d&apos;abonnement en cours. Aucun remboursement au prorata n&apos;est accordé pour la période non consommée, sauf en cas de manquement imputable à la SOPECAM.
                </Para>

                <SubTitle>8.4 Droit de rétractation</SubTitle>
                <Para>
                  Conformément aux dispositions applicables, l&apos;Utilisateur dispose d&apos;un droit de rétractation de 7 jours calendaires à compter de la souscription de l&apos;abonnement, sous réserve qu&apos;il n&apos;ait pas commencé à consommer les services pendant ce délai. La demande de rétractation doit être formulée par email à <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#0A8A43] underline">{CONTACT_EMAIL}</a> avec la mention « Rétractation abonnement ».
                </Para>

                <SubTitle>8.5 Impayés et défaut de paiement</SubTitle>
                <Para>
                  En cas d&apos;échec du paiement automatique lors du renouvellement, la SOPECAM tentera d&apos;en informer l&apos;Utilisateur par email. Un délai de grâce de 5 jours pourra être accordé, à l&apos;issue duquel, en l&apos;absence de régularisation, l&apos;accès aux contenus premium pourra être suspendu.
                </Para>
              </section>

              {/* ─── 9. Données personnelles ─── */}
              <section className="mb-14">
                <SectionTitle id="donnees-personnelles" icon={Shield}>9. Données personnelles</SectionTitle>
                <Para>
                  Dans le cadre de l&apos;utilisation du Site et des services associés, la SOPECAM est amenée à collecter et traiter des données à caractère personnel vous concernant.
                </Para>
                <Para>
                  Le traitement de vos données personnelles est régi par notre <Link href="/privacy" className="text-[#0A8A43] underline font-medium">Politique de confidentialité</Link>, qui fait partie intégrante des présentes CGU. En acceptant les présentes CGU, vous acceptez également les termes de notre Politique de confidentialité.
                </Para>
                <BulletList items={[
                  "Vous disposez d'un droit d'accès, de rectification, d'effacement et de portabilité de vos données",
                  "Vous pouvez vous opposer à certains traitements ou en demander la limitation",
                  "Pour exercer vos droits, contactez notre DPO à dpo@cameroon-tribune.cm",
                  "Consultez notre Politique de confidentialité pour une information complète sur le traitement de vos données",
                ]} />
              </section>

              {/* ─── 10. Disponibilité ─── */}
              <section className="mb-14">
                <SectionTitle id="disponibilite" icon={Settings}>10. Disponibilité du service</SectionTitle>
                <Para>
                  La SOPECAM s&apos;efforce d&apos;assurer la disponibilité du Site 24h/24 et 7j/7. Toutefois, elle ne peut garantir une disponibilité ininterrompue en raison de contraintes techniques ou d&apos;opérations de maintenance.
                </Para>
                <BulletList items={[
                  "Des interruptions de service peuvent survenir pour des opérations de maintenance planifiées, annoncées au préalable dans la mesure du possible",
                  "Des interruptions imprévisibles peuvent résulter de pannes techniques, d'attaques informatiques ou de cas de force majeure",
                  "En cas d'interruption prolongée imputable à la SOPECAM, les abonnés pourront bénéficier d'une compensation sous forme de prolongation de leur abonnement",
                  "La SOPECAM met en œuvre les mesures raisonnables pour minimiser les interruptions et rétablir le service dans les meilleurs délais",
                ]} />
                <Para>
                  La SOPECAM se réserve le droit de modifier, suspendre temporairement ou définitivement tout ou partie des services, avec ou sans préavis, pour des raisons techniques, éditoriales ou commerciales, sans que cela ne donne lieu à indemnisation au-delà du remboursement au prorata pour les abonnés en cours.
                </Para>
              </section>

              {/* ─── 11. Responsabilité ─── */}
              <section className="mb-14">
                <SectionTitle id="responsabilite" icon={AlertTriangle}>11. Limitation de responsabilité</SectionTitle>

                <SubTitle>11.1 Responsabilité de la SOPECAM</SubTitle>
                <Para>
                  La SOPECAM s&apos;engage à mettre en œuvre tous les moyens raisonnables pour assurer la qualité et la fiabilité de ses services. Sa responsabilité ne peut être engagée qu&apos;en cas de faute prouvée directement imputable à la SOPECAM. En tout état de cause, la responsabilité de la SOPECAM est limitée aux dommages directs et prévisibles, et plafonnée au montant des sommes versées par l&apos;Utilisateur au cours des six derniers mois.
                </Para>
                <Para>
                  La SOPECAM ne saurait être tenue responsable des dommages indirects, pertes d&apos;exploitation, préjudices commerciaux ou pertes de données subis par l&apos;Utilisateur du fait de l&apos;utilisation ou de l&apos;impossibilité d&apos;utiliser le Site.
                </Para>

                <SubTitle>11.2 Cas d'exonération</SubTitle>
                <Para>
                  La SOPECAM est exonérée de toute responsabilité en cas de :
                </Para>
                <BulletList items={[
                  "Force majeure (au sens du droit camerounais) : catastrophe naturelle, pandémie, guerre, grève générale, décision gouvernementale",
                  "Comportement fautif ou négligence de l'Utilisateur",
                  "Actes de tiers malveillants (pirates informatiques, cyberattaques) malgré les mesures de sécurité mises en place",
                  "Interruptions du réseau internet ou des services de télécommunication hors du contrôle de la SOPECAM",
                  "Incompatibilité du matériel ou logiciel de l'Utilisateur avec le Site",
                  "Dommages résultant de l'utilisation par l'Utilisateur des contenus du Site en violation des présentes CGU",
                ]} />

                <SubTitle>11.3 Responsabilité de l'Utilisateur</SubTitle>
                <Para>
                  L&apos;Utilisateur est seul responsable de l&apos;usage qu&apos;il fait des contenus accessibles sur le Site et des conséquences de cet usage. Il garantit la SOPECAM contre toute réclamation de tiers résultant de son utilisation du Site ou de ses services.
                </Para>
              </section>

              {/* ─── 12. Liens ─── */}
              <section className="mb-14">
                <SectionTitle id="liens" icon={Globe}>12. Liens hypertextes</SectionTitle>

                <SubTitle>12.1 Liens depuis le Site vers des tiers</SubTitle>
                <Para>
                  Le Site peut contenir des liens vers des sites internet tiers (agences de presse, sources officielles, partenaires institutionnels, etc.). Ces liens sont fournis à titre informatif. La SOPECAM n&apos;exerce aucun contrôle sur ces sites et n&apos;assume aucune responsabilité quant à leur contenu, leurs pratiques en matière de confidentialité ou leur disponibilité. La présence d&apos;un lien vers un site tiers ne constitue pas une approbation ou une validation de son contenu par la SOPECAM.
                </Para>

                <SubTitle>12.2 Liens de tiers vers le Site</SubTitle>
                <Para>
                  Tout lien hypertexte établi vers le Site doit respecter les conditions suivantes :
                </Para>
                <BulletList items={[
                  "Le lien doit pointer vers la page d'accueil ou vers une page d'article spécifique, sans encadrement (framing)",
                  "Le lien ne doit pas suggérer une association, un partenariat ou un endossement de la SOPECAM non autorisé",
                  "Les logos et marques de Cameroon Tribune ne peuvent être utilisés dans les liens sans autorisation écrite préalable",
                  "La SOPECAM se réserve le droit de demander la suppression de tout lien ne respectant pas ces conditions",
                ]} />
                <Para>
                  Pour demander l&apos;autorisation d&apos;établir un partenariat de liens ou un accord de contenus, contactez : <a href="mailto:partenariats@cameroon-tribune.cm" className="text-[#0A8A43] underline">partenariats@cameroon-tribune.cm</a>
                </Para>
              </section>

              {/* ─── 13. Droit applicable ─── */}
              <section className="mb-14">
                <SectionTitle id="droit-applicable" icon={Scale}>13. Droit applicable et résolution des litiges</SectionTitle>

                <SubTitle>13.1 Droit applicable</SubTitle>
                <Para>
                  Les présentes CGU sont soumises au droit camerounais, notamment :
                </Para>
                <BulletList items={[
                  "La loi n° 2010/012 du 21 décembre 2010 relative à la cybersécurité et à la cybercriminalité au Cameroun",
                  "La loi n° 98/014 du 14 juillet 1998 régissant les télécommunications au Cameroun",
                  "La loi n° 90/052 du 19 décembre 1990 relative à la liberté de communication sociale",
                  "L'acte uniforme OHADA relatif au droit commercial général",
                  "Le Code civil camerounais et les principes généraux du droit des obligations",
                ]} />

                <SubTitle>13.2 Résolution amiable des litiges</SubTitle>
                <Para>
                  En cas de litige entre l&apos;Utilisateur et la SOPECAM relatif à l&apos;application des présentes CGU, les parties s&apos;engagent à rechercher une solution amiable avant tout recours judiciaire. L&apos;Utilisateur doit adresser sa réclamation par email à <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#0A8A43] underline">{CONTACT_EMAIL}</a> ou par courrier au siège de la SOPECAM. La SOPECAM s&apos;engage à répondre dans un délai de 30 jours.
                </Para>

                <SubTitle>13.3 Juridiction compétente</SubTitle>
                <Para>
                  À défaut de résolution amiable, tout litige relatif à l&apos;interprétation ou à l&apos;exécution des présentes CGU sera soumis aux juridictions compétentes de Yaoundé, République du Cameroun, même en cas de pluralité de défendeurs ou d&apos;appel en garantie.
                </Para>
              </section>

              {/* ─── 14. Modifications ─── */}
              <section className="mb-14">
                <SectionTitle id="modifications" icon={FileText}>14. Modifications des CGU</SectionTitle>
                <Para>
                  La SOPECAM se réserve le droit de modifier les présentes CGU à tout moment, notamment pour s&apos;adapter aux évolutions législatives et réglementaires, aux changements de ses services ou à de nouvelles pratiques commerciales.
                </Para>
                <Para>
                  Toute modification substantielle des CGU fera l&apos;objet d&apos;une notification par email aux Utilisateurs disposant d&apos;un compte actif, au moins 30 jours avant leur entrée en vigueur. Les modifications mineures (corrections typographiques, clarifications de libellé sans impact sur les droits des Utilisateurs) peuvent être effectuées sans préavis.
                </Para>
                <Para>
                  La poursuite de l&apos;utilisation du Site après l&apos;entrée en vigueur des nouvelles CGU vaut acceptation de celles-ci. Si un Utilisateur n&apos;accepte pas les nouvelles CGU, il peut clôturer son compte et, le cas échéant, exercer son droit de résiliation sans frais dans le délai prévu à cet effet.
                </Para>
                <Para>
                  La version des CGU applicable à toute relation contractuelle est celle en vigueur à la date de la souscription ou du dernier renouvellement de l&apos;abonnement, sous réserve des modifications notifiées conformément aux présentes dispositions.
                </Para>
              </section>

              {/* ─── 15. Contact ─── */}
              <section className="mb-14">
                <SectionTitle id="contact" icon={Mail}>15. Contact</SectionTitle>
                <Para>
                  Pour toute question relative aux présentes CGU, à vos droits ou à nos services, vous pouvez contacter la SOPECAM par les moyens suivants :
                </Para>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#F8F9FA] rounded-xl p-5 border border-gray-100">
                    <p className="font-semibold text-[#1D2939] mb-3 text-sm">Service juridique et contractuel</p>
                    <div className="space-y-2 text-sm text-[#667085]">
                      <p>SOPECAM — Direction juridique</p>
                      <p>Boulevard du 20 Mai, BP 1218</p>
                      <p>Yaoundé, Cameroun</p>
                      <a href={`mailto:${CONTACT_EMAIL}`} className="block text-[#0A8A43] font-medium mt-2">{CONTACT_EMAIL}</a>
                    </div>
                  </div>
                  <div className="bg-[#F0FFF4] rounded-xl p-5 border border-[#0A8A43]/20">
                    <p className="font-semibold text-[#166534] mb-3 text-sm">Service abonnés</p>
                    <div className="space-y-2 text-sm text-[#166534]">
                      <p>+(237) 222 30 41 47</p>
                      <p>Lun – Ven : 08h00 – 17h00</p>
                      <Link href="/contact" className="block font-medium mt-2 underline">Formulaire de contact</Link>
                    </div>
                  </div>
                </div>
              </section>

              {/* Pied de page légal */}
              <div className="border-t border-gray-200 pt-8 mt-4">
                <p className="text-xs text-[#9CA3AF] leading-relaxed">
                  Les présentes Conditions Générales d&apos;Utilisation sont régies par le droit camerounais. En cas de conflit entre une version traduite et la version française, la version française prévaudra. Toute clause des présentes CGU déclarée nulle ou inapplicable par une juridiction compétente sera réputée non écrite, sans affecter la validité des autres clauses.
                </p>
                <p className="text-xs text-[#9CA3AF] mt-2">
                  Version en vigueur depuis le {LAST_UPDATE} — <Link href="/privacy" className="text-[#0A8A43] hover:underline">Politique de confidentialité</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
