"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ChevronRight, Shield, Lock, Eye, Database, Bell, UserCheck, Globe, FileText, Mail } from "lucide-react";

const LAST_UPDATE = "15 juin 2025";
const DPO_EMAIL = "dpo@cameroon-tribune.cm";
const COMPANY = "Société de Presse et d'Éditions du Cameroun (SOPECAM)";
const ADDRESS = "Boulevard du 20 Mai, BP 1218, Yaoundé, République du Cameroun";

const SECTIONS = [
  { id: "responsable", label: "Responsable du traitement" },
  { id: "donnees-collectees", label: "Données collectées" },
  { id: "bases-legales", label: "Bases légales" },
  { id: "finalites", label: "Finalités du traitement" },
  { id: "conservation", label: "Durée de conservation" },
  { id: "partage", label: "Partage des données" },
  { id: "cookies", label: "Cookies et traceurs" },
  { id: "droits", label: "Vos droits" },
  { id: "securite", label: "Sécurité" },
  { id: "mineurs", label: "Protection des mineurs" },
  { id: "transferts", label: "Transferts internationaux" },
  { id: "modifications", label: "Modifications" },
  { id: "contact", label: "Nous contacter" },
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
  return <h3 className="text-lg font-semibold text-[#1D2939] mb-3 mt-6">{children}</h3>;
}

function Para({ children }: { children: React.ReactNode }) {
  return <p className="text-[#4B5563] leading-relaxed mb-4">{children}</p>;
}

function InfoBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-[#F0FFF4] border border-[#0A8A43]/20 rounded-xl p-5 mb-6 text-sm text-[#166534] leading-relaxed">
      {children}
    </div>
  );
}

function DataTable({ rows }: { rows: [string, string, string][] }) {
  return (
    <div className="overflow-x-auto mb-6">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-[#F8F9FA]">
            <th className="text-left px-4 py-3 font-semibold text-[#1D2939] border border-gray-200 w-1/3">Catégorie de données</th>
            <th className="text-left px-4 py-3 font-semibold text-[#1D2939] border border-gray-200 w-1/3">Exemples</th>
            <th className="text-left px-4 py-3 font-semibold text-[#1D2939] border border-gray-200 w-1/3">Source</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([cat, ex, src], i) => (
            <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-[#FAFAFA]"}>
              <td className="px-4 py-3 border border-gray-200 font-medium text-[#1D2939]">{cat}</td>
              <td className="px-4 py-3 border border-gray-200 text-[#667085]">{ex}</td>
              <td className="px-4 py-3 border border-gray-200 text-[#667085]">{src}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BulletList({ items }: { items: (string | React.ReactNode)[] }) {
  return (
    <ul className="space-y-2 mb-5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5 text-[#4B5563]">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0A8A43]" />
          <span className="leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function PrivacyPolicy() {
  const [activeSection, setActiveSection] = useState("responsable");
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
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
              <span className="text-white">Politique de confidentialité</span>
            </nav>
            <div className="max-w-3xl">
              <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-[#E8C21A]">Protection des données</p>
              <h1 className="mb-5 text-4xl sm:text-5xl font-bold text-white leading-tight">
                Politique de confidentialité
              </h1>
              <p className="text-lg leading-relaxed text-green-100 mb-6">
                La SOPECAM, éditrice de Cameroon Tribune, s&apos;engage à protéger la vie privée de ses lecteurs et utilisateurs. Cette politique détaille de manière transparente comment vos données personnelles sont collectées, traitées et protégées.
              </p>
              <div className="flex items-center gap-4 flex-wrap">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-xs text-white/70">
                  <Shield className="w-3.5 h-3.5 text-[#0A8A43]" />
                  Dernière mise à jour : {LAST_UPDATE}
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
                  <p className="text-xs font-bold text-[#1D2939] mb-2">Questions ?</p>
                  <p className="text-xs text-[#667085] mb-3">Notre délégué à la protection des données est disponible.</p>
                  <a href={`mailto:${DPO_EMAIL}`} className="text-xs font-medium text-[#0A8A43] hover:underline">{DPO_EMAIL}</a>
                </div>
              </div>
            </aside>

            {/* Contenu principal */}
            <div ref={contentRef} className="flex-1 min-w-0 max-w-3xl">

              {/* ─── 1. Responsable du traitement ─── */}
              <section className="mb-14">
                <SectionTitle id="responsable" icon={FileText}>1. Responsable du traitement</SectionTitle>
                <Para>
                  Le responsable du traitement de vos données personnelles est la <strong>{COMPANY}</strong>, société à capitaux publics placée sous la tutelle du Ministère de la Communication du Cameroun, ayant son siège social au :
                </Para>
                <InfoBox>
                  <strong>SOPECAM — Cameroon Tribune</strong><br />
                  {ADDRESS}<br />
                  Numéro de contribuable : M085600051407K<br />
                  Téléphone : +(237) 222 30 41 47<br />
                  Email : <a href="mailto:info@cameroon-tribune.cm" className="underline">info@cameroon-tribune.cm</a>
                </InfoBox>
                <Para>
                  Le site Cameroon Tribune est accessible à l&apos;adresse <strong>www.cameroon-tribune.cm</strong>. Toute question relative à la présente politique peut être adressée à notre Délégué à la Protection des Données (DPO) à l&apos;adresse <a href={`mailto:${DPO_EMAIL}`} className="text-[#0A8A43] underline">{DPO_EMAIL}</a>.
                </Para>
              </section>

              {/* ─── 2. Données collectées ─── */}
              <section className="mb-14">
                <SectionTitle id="donnees-collectees" icon={Database}>2. Données personnelles collectées</SectionTitle>
                <Para>
                  Dans le cadre de votre utilisation de nos services, nous sommes amenés à collecter différentes catégories de données personnelles. Nous appliquons le principe de minimisation des données : seules les données strictement nécessaires aux finalités poursuivies sont collectées.
                </Para>

                <SubTitle>2.1 Données collectées directement auprès de vous</SubTitle>
                <DataTable rows={[
                  ["Données d'identification", "Nom, prénom, pseudo, photo de profil", "Formulaire d'inscription / espace compte"],
                  ["Coordonnées", "Adresse email, numéro de téléphone", "Inscription, abonnement, contact"],
                  ["Données d'abonnement", "Type d'abonnement, date de souscription, historique de renouvellement", "Souscription d'un abonnement numérique ou papier"],
                  ["Données de paiement", "Moyen de paiement (Mobile Money, carte bancaire), référence de transaction", "Paiement d'un abonnement (données transmises au prestataire de paiement)"],
                  ["Préférences éditoriales", "Rubriques favorites, newsletters souscrites, langue de consultation", "Personnalisation du compte"],
                  ["Communications", "Contenu des messages adressés à notre rédaction ou service client", "Formulaire de contact"],
                ]} />

                <SubTitle>2.2 Données collectées automatiquement</SubTitle>
                <DataTable rows={[
                  ["Données de connexion", "Adresse IP, date et heure de connexion, pays de connexion", "Navigation sur le site"],
                  ["Données techniques", "Type de navigateur, système d'exploitation, résolution d'écran, langue du navigateur", "Navigation sur le site"],
                  ["Données de navigation", "Pages consultées, articles lus, temps passé sur chaque page, parcours de navigation", "Cookies analytiques"],
                  ["Données de localisation approximative", "Région ou ville déduite de l'adresse IP", "Fourniture de contenus régionaux"],
                  ["Identifiants de session", "Token d'authentification, identifiant de session", "Maintien de la connexion"],
                ]} />

                <Para>
                  Nous ne collectons aucune donnée dite « sensible » au sens de la législation applicable, c&apos;est-à-dire les données relatives à l&apos;origine raciale ou ethnique, aux opinions politiques, aux convictions religieuses, à la santé ou à l&apos;orientation sexuelle.
                </Para>
              </section>

              {/* ─── 3. Bases légales ─── */}
              <section className="mb-14">
                <SectionTitle id="bases-legales" icon={Shield}>3. Bases légales des traitements</SectionTitle>
                <Para>
                  Conformément à la loi camerounaise n° 2010/012 du 21 décembre 2010 relative à la cybersécurité et à la cybercriminalité au Cameroun, ainsi qu&apos;aux principes généraux reconnus en matière de protection des données personnelles, nos traitements reposent sur les bases légales suivantes :
                </Para>
                <BulletList items={[
                  <><strong>Exécution d'un contrat :</strong> lorsque le traitement est nécessaire à la fourniture du service souscrit (abonnement numérique, accès à l&apos;espace abonné, livraison de newsletters souscrites).</>,
                  <><strong>Intérêt légitime :</strong> pour les traitements destinés à améliorer nos services, détecter les comportements frauduleux, sécuriser notre infrastructure, réaliser des statistiques de fréquentation agrégées et anonymisées.</>,
                  <><strong>Consentement :</strong> pour l&apos;envoi de communications commerciales, le dépôt de cookies non essentiels, et tout traitement dont la base légale n&apos;est pas autrement justifiée.</>,
                  <><strong>Obligation légale :</strong> lorsqu&apos;un texte de loi ou une décision de justice nous impose de conserver ou de communiquer certaines données (logs de connexion, données comptables, etc.).</>,
                ]} />
              </section>

              {/* ─── 4. Finalités ─── */}
              <section className="mb-14">
                <SectionTitle id="finalites" icon={Eye}>4. Finalités du traitement</SectionTitle>
                <Para>
                  Vos données personnelles sont utilisées exclusivement pour les finalités suivantes :
                </Para>

                <SubTitle>4.1 Gestion de votre compte et des abonnements</SubTitle>
                <BulletList items={[
                  "Création, authentification et gestion de votre espace abonné",
                  "Traitement et suivi de vos souscriptions d'abonnement",
                  "Gestion des paiements et de la facturation",
                  "Envoi des confirmations de commande, factures et reçus",
                  "Assistance et support aux abonnés",
                ]} />

                <SubTitle>4.2 Personnalisation de l'expérience</SubTitle>
                <BulletList items={[
                  "Adaptation du contenu éditorial à vos préférences de lecture",
                  "Mémorisation de votre historique de navigation pour vous proposer des articles pertinents",
                  "Personnalisation des newsletters selon vos rubriques d'intérêt",
                  "Affichage de contenus régionaux adaptés à votre localisation approximative",
                ]} />

                <SubTitle>4.3 Communication et information</SubTitle>
                <BulletList items={[
                  "Envoi de newsletters éditoriales auxquelles vous avez souscrit",
                  "Alertes d'actualité et notifications push (avec votre consentement préalable)",
                  "Communications de service relatives à votre abonnement (renouvellement, expiration, modifications tarifaires)",
                  "Réponse à vos demandes de contact ou réclamations",
                ]} />

                <SubTitle>4.4 Amélioration de nos services</SubTitle>
                <BulletList items={[
                  "Mesure d'audience et analyse statistique de la fréquentation du site (données agrégées)",
                  "Évaluation des performances éditoriales (articles les plus lus, temps de lecture)",
                  "Détection et prévention des accès frauduleux, du partage non autorisé d'identifiants abonné",
                  "Tests et amélioration continue de l'ergonomie et de l'accessibilité du site",
                ]} />

                <SubTitle>4.5 Obligations légales</SubTitle>
                <BulletList items={[
                  "Conservation des logs de connexion conformément aux obligations légales en vigueur",
                  "Réponse aux réquisitions judiciaires ou administratives légalement fondées",
                  "Tenue de la comptabilité et conservation des documents comptables",
                ]} />
              </section>

              {/* ─── 5. Conservation ─── */}
              <section className="mb-14">
                <SectionTitle id="conservation" icon={Lock}>5. Durée de conservation</SectionTitle>
                <Para>
                  Vos données ne sont conservées que le temps strictement nécessaire aux finalités pour lesquelles elles ont été collectées, et dans le respect des délais légaux applicables.
                </Para>
                <DataTable rows={[
                  ["Données de compte", "Durée de vie du compte + 3 ans après clôture", "Gestion du compte abonné"],
                  ["Données d'abonnement et facturation", "10 ans à compter de la fin du contrat", "Obligation légale comptable (OHADA)"],
                  ["Logs de connexion", "12 mois à compter de la collecte", "Obligation légale (cybersécurité)"],
                  ["Cookies analytiques", "13 mois à compter du dépôt", "Paramètres cookies"],
                  ["Communications (formulaire contact)", "3 ans à compter de la dernière interaction", "Gestion des réclamations"],
                  ["Données de paiement", "Transmises au prestataire — non conservées par SOPECAM", "Sécurité des transactions"],
                  ["Données de newsletter", "Jusqu'à désinscription + 3 ans (preuve du consentement)", "Gestion des abonnements"],
                ]} />
                <Para>
                  À l&apos;issue des durées de conservation applicables, les données sont soit supprimées de manière sécurisée, soit anonymisées de façon irréversible à des fins statistiques.
                </Para>
              </section>

              {/* ─── 6. Partage ─── */}
              <section className="mb-14">
                <SectionTitle id="partage" icon={Globe}>6. Partage et destinataires des données</SectionTitle>

                <InfoBox>
                  <strong>Engagement SOPECAM :</strong> Nous ne vendons jamais vos données personnelles à des tiers. Vos données ne sont partagées qu&apos;avec des prestataires techniques strictement nécessaires au fonctionnement de nos services, dans le cadre de contrats garantissant un niveau de protection équivalent.
                </InfoBox>

                <SubTitle>6.1 Prestataires techniques (sous-traitants)</SubTitle>
                <Para>
                  Dans le cadre de la fourniture de nos services, nous faisons appel à des prestataires tiers qui traitent des données en notre nom et pour notre compte, selon nos instructions :
                </Para>
                <BulletList items={[
                  "Hébergement et infrastructure cloud (serveurs et bases de données)",
                  "Prestataires de solutions de paiement sécurisé (Mobile Money, paiement par carte)",
                  "Outils d'analyse d'audience et de mesure de performance éditoriale",
                  "Plateformes d'envoi de newsletters et d'emailing transactionnel",
                  "Services de protection contre les attaques informatiques (CDN, WAF)",
                  "Outils de gestion de la relation abonné (CRM)",
                ]} />
                <Para>
                  Chaque sous-traitant est sélectionné avec soin et s&apos;engage contractuellement à traiter vos données conformément à nos instructions et aux exigences légales applicables.
                </Para>

                <SubTitle>6.2 Autorités compétentes</SubTitle>
                <Para>
                  SOPECAM peut être tenue de communiquer vos données à des autorités judiciaires, administratives ou de sécurité, sur production d&apos;une réquisition légale valide (ordonnance judiciaire, demande des services de l&apos;État camerounais, etc.). Dans ces cas, nous notifions l&apos;utilisateur concerné dans la mesure où la loi nous y autorise.
                </Para>

                <SubTitle>6.3 Cession ou fusion</SubTitle>
                <Para>
                  En cas de fusion, acquisition ou cession d&apos;actifs impliquant la SOPECAM, vos données pourront faire partie des éléments transférés. Vous serez informé au préalable d&apos;un tel transfert et pourrez exercer vos droits.
                </Para>
              </section>

              {/* ─── 7. Cookies ─── */}
              <section className="mb-14">
                <SectionTitle id="cookies" icon={Eye}>7. Cookies et technologies de traçage</SectionTitle>
                <Para>
                  Notre site utilise des cookies et technologies similaires pour assurer son bon fonctionnement, analyser son utilisation et améliorer votre expérience. Un cookie est un petit fichier texte déposé sur votre terminal (ordinateur, téléphone, tablette) lors de votre visite.
                </Para>

                <SubTitle>7.1 Cookies strictement nécessaires (non soumis à consentement)</SubTitle>
                <BulletList items={[
                  "Cookies de session d'authentification : maintien de votre connexion à l'espace abonné",
                  "Cookies de préférences d'affichage : mémorisation de la langue et de la version mobile/desktop",
                  "Cookies de panier et de processus d'abonnement : maintien de votre progression lors de la souscription",
                  "Cookies de sécurité : protection contre les attaques CSRF et tentatives d'usurpation",
                ]} />

                <SubTitle>7.2 Cookies analytiques (soumis à consentement)</SubTitle>
                <BulletList items={[
                  "Mesure d'audience : nombre de visiteurs, pages vues, taux de rebond, sources de trafic",
                  "Analyse des parcours de lecture : articles lus, temps passé, interactions",
                  "Ces cookies permettent d'améliorer nos contenus en comprenant vos préférences éditoriales",
                ]} />

                <SubTitle>7.3 Cookies de personnalisation (soumis à consentement)</SubTitle>
                <BulletList items={[
                  "Mémorisation de vos rubriques favorites et préférences de contenu",
                  "Personnalisation des recommandations d'articles",
                ]} />

                <SubTitle>7.4 Gestion de vos préférences</SubTitle>
                <Para>
                  Lors de votre première visite, un bandeau de consentement vous permet de choisir les catégories de cookies que vous autorisez. Vous pouvez modifier vos préférences à tout moment via le lien « Gérer les cookies » présent en bas de chaque page. La désactivation des cookies analytiques n&apos;affecte pas l&apos;accès aux contenus du site.
                </Para>
                <Para>
                  Vous pouvez également configurer votre navigateur pour refuser tous les cookies ou être alerté lorsqu&apos;un cookie est déposé. Notez que le refus de certains cookies peut affecter le bon fonctionnement de votre espace abonné.
                </Para>
              </section>

              {/* ─── 8. Droits ─── */}
              <section className="mb-14">
                <SectionTitle id="droits" icon={UserCheck}>8. Vos droits sur vos données personnelles</SectionTitle>
                <Para>
                  Conformément à la réglementation applicable en matière de protection des données, vous disposez des droits suivants concernant vos données personnelles :
                </Para>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  {[
                    { title: "Droit d'accès", desc: "Obtenir la confirmation que vos données sont traitées et en recevoir une copie, ainsi que des informations sur les modalités du traitement." },
                    { title: "Droit de rectification", desc: "Faire corriger toute donnée inexacte vous concernant ou compléter des informations incomplètes." },
                    { title: "Droit à l'effacement", desc: "Obtenir la suppression de vos données dans certains cas (retrait du consentement, données non nécessaires aux finalités, etc.)." },
                    { title: "Droit à la limitation", desc: "Demander la suspension temporaire du traitement de vos données dans les cas prévus par la réglementation." },
                    { title: "Droit à la portabilité", desc: "Recevoir vos données dans un format structuré, lisible par machine, et les transmettre à un autre responsable de traitement." },
                    { title: "Droit d'opposition", desc: "Vous opposer au traitement de vos données pour des raisons tenant à votre situation particulière, notamment en cas de traitement fondé sur l'intérêt légitime." },
                  ].map(({ title, desc }) => (
                    <div key={title} className="border border-gray-200 rounded-xl p-4">
                      <p className="font-semibold text-[#1D2939] text-sm mb-2">{title}</p>
                      <p className="text-[#667085] text-sm leading-relaxed">{desc}</p>
                    </div>
                  ))}
                </div>

                <SubTitle>8.1 Comment exercer vos droits</SubTitle>
                <Para>
                  Pour exercer l&apos;un de ces droits, vous pouvez :
                </Para>
                <BulletList items={[
                  <>Envoyer un email à notre DPO : <a href={`mailto:${DPO_EMAIL}`} className="text-[#0A8A43] underline">{DPO_EMAIL}</a></>,
                  "Adresser un courrier postal à : SOPECAM — DPO, Boulevard du 20 Mai, BP 1218, Yaoundé, Cameroun",
                  "Gérer directement certains paramètres via votre espace abonné (modification des données, désinscription aux newsletters)",
                ]} />
                <Para>
                  Nous répondrons à votre demande dans un délai d&apos;un mois à compter de sa réception. Ce délai peut être prolongé de deux mois supplémentaires en raison de la complexité ou du nombre de demandes, auquel cas nous vous en informerons. Une pièce d&apos;identité pourra vous être demandée pour vérifier votre identité avant de donner suite à votre demande.
                </Para>

                <SubTitle>8.2 Droit de désinscription aux communications</SubTitle>
                <Para>
                  Si vous avez consenti à recevoir des newsletters ou notifications, vous pouvez retirer ce consentement à tout moment en cliquant sur le lien de désinscription présent dans chaque email, ou en gérant vos préférences depuis votre espace abonné. La désinscription ne remet pas en cause la licéité des traitements effectués avant votre retrait.
                </Para>
              </section>

              {/* ─── 9. Sécurité ─── */}
              <section className="mb-14">
                <SectionTitle id="securite" icon={Lock}>9. Sécurité des données</SectionTitle>
                <Para>
                  La SOPECAM met en œuvre des mesures techniques et organisationnelles appropriées pour protéger vos données personnelles contre toute perte, destruction, altération, accès ou divulgation non autorisés. Ces mesures incluent notamment :
                </Para>
                <BulletList items={[
                  "Chiffrement des données en transit via le protocole HTTPS/TLS",
                  "Chiffrement des données sensibles stockées en base de données",
                  "Contrôles d'accès stricts aux systèmes de traitement (authentification forte, principe du moindre privilège)",
                  "Journalisation et surveillance des accès aux données sensibles",
                  "Sauvegardes régulières et sécurisées avec chiffrement",
                  "Audits de sécurité périodiques et tests de pénétration",
                  "Formation et sensibilisation régulières de nos équipes à la protection des données",
                  "Procédure de réponse aux incidents de sécurité documentée",
                ]} />
                <Para>
                  En cas de violation de données susceptible d&apos;engendrer un risque pour vos droits et libertés, vous serez notifié dans les meilleurs délais par email ou notification sur votre espace abonné, conformément aux obligations légales applicables.
                </Para>
                <Para>
                  Malgré nos efforts, aucun système de sécurité n&apos;est infaillible. Si vous constatez un accès non autorisé à votre compte ou une anomalie, nous vous invitons à nous en informer immédiatement à <a href="mailto:securite@cameroon-tribune.cm" className="text-[#0A8A43] underline">securite@cameroon-tribune.cm</a>.
                </Para>
              </section>

              {/* ─── 10. Mineurs ─── */}
              <section className="mb-14">
                <SectionTitle id="mineurs" icon={Shield}>10. Protection des mineurs</SectionTitle>
                <Para>
                  Nos services ne sont pas destinés aux personnes de moins de 18 ans. Nous ne collectons pas sciemment de données personnelles auprès de mineurs. Si vous êtes parent ou tuteur et avez connaissance qu&apos;un mineur nous a fourni des données personnelles, nous vous invitons à nous contacter afin que nous procédions à leur suppression.
                </Para>
                <Para>
                  En cas de découverte d&apos;un compte ouvert par un mineur, SOPECAM se réserve le droit de le suspendre et d&apos;effacer les données associées sans préavis.
                </Para>
              </section>

              {/* ─── 11. Transferts ─── */}
              <section className="mb-14">
                <SectionTitle id="transferts" icon={Globe}>11. Transferts internationaux de données</SectionTitle>
                <Para>
                  Dans le cadre de notre activité, certains de nos prestataires techniques sont susceptibles d&apos;héberger ou de traiter des données en dehors du territoire camerounais. Lorsque de tels transferts ont lieu, nous veillons à ce que des garanties appropriées soient mises en place :
                </Para>
                <BulletList items={[
                  "Clauses contractuelles types garantissant un niveau de protection adéquat",
                  "Sélection de prestataires établis dans des pays reconnus pour leur niveau de protection des données",
                  "Chiffrement des données transférées et minimisation des données transmises",
                ]} />
                <Para>
                  Sur simple demande adressée à notre DPO, vous pouvez obtenir des informations sur les garanties en place pour tout transfert de vos données vers un pays tiers.
                </Para>
              </section>

              {/* ─── 12. Modifications ─── */}
              <section className="mb-14">
                <SectionTitle id="modifications" icon={FileText}>12. Modifications de la présente politique</SectionTitle>
                <Para>
                  SOPECAM se réserve le droit de modifier la présente politique de confidentialité à tout moment, notamment pour s&apos;adapter à l&apos;évolution de la réglementation, à de nouvelles pratiques de traitement des données ou à des changements dans notre organisation.
                </Para>
                <Para>
                  En cas de modification substantielle, nous vous en informerons par email (si vous êtes abonné) ou par un avis visible sur la page d&apos;accueil du site, au moins 30 jours avant l&apos;entrée en vigueur des modifications. La version en vigueur est toujours consultable sur cette page, avec sa date de dernière mise à jour.
                </Para>
                <Para>
                  Votre utilisation continue de nos services après la date d&apos;entrée en vigueur des modifications constitue votre acceptation de la politique révisée. Si vous n&apos;acceptez pas les modifications, vous devez cesser d&apos;utiliser nos services et, le cas échéant, clôturer votre compte.
                </Para>
              </section>

              {/* ─── 13. Contact ─── */}
              <section className="mb-14">
                <SectionTitle id="contact" icon={Mail}>13. Nous contacter</SectionTitle>
                <Para>
                  Pour toute question relative à la présente politique de confidentialité, au traitement de vos données ou pour exercer vos droits, vous pouvez contacter notre Délégué à la Protection des Données :
                </Para>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#F8F9FA] rounded-xl p-5 border border-gray-100">
                    <p className="font-semibold text-[#1D2939] mb-3 text-sm">Délégué à la Protection des Données</p>
                    <div className="space-y-2 text-sm text-[#667085]">
                      <p>SOPECAM — DPO</p>
                      <p>Boulevard du 20 Mai</p>
                      <p>BP 1218, Yaoundé, Cameroun</p>
                      <a href={`mailto:${DPO_EMAIL}`} className="block text-[#0A8A43] font-medium mt-2">{DPO_EMAIL}</a>
                    </div>
                  </div>
                  <div className="bg-[#F0FFF4] rounded-xl p-5 border border-[#0A8A43]/20">
                    <p className="font-semibold text-[#166534] mb-3 text-sm">Service abonnés & assistance</p>
                    <div className="space-y-2 text-sm text-[#166534]">
                      <p>+(237) 222 30 41 47</p>
                      <p>Lun – Ven : 08h00 – 17h00</p>
                      <a href="/contact" className="block font-medium mt-2 underline">Formulaire de contact</a>
                    </div>
                  </div>
                </div>
              </section>

              {/* Bas de page légal */}
              <div className="border-t border-gray-200 pt-8 mt-4">
                <p className="text-xs text-[#9CA3AF] leading-relaxed">
                  La présente politique de confidentialité est régie par le droit camerounais, notamment la loi n° 2010/012 du 21 décembre 2010 relative à la cybersécurité et à la cybercriminalité au Cameroun. Tout litige relatif à son application relève de la compétence exclusive des juridictions de Yaoundé, Cameroun.
                </p>
                <p className="text-xs text-[#9CA3AF] mt-2">
                  Version en vigueur depuis le {LAST_UPDATE} — <Link href="/legal" className="text-[#0A8A43] hover:underline">Conditions générales d&apos;utilisation</Link>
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
