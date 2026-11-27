export const LANDING_STATS = [
  { value: "50+", label: "Ans d'archives numérisées" },
  { value: "15k+", label: "Lecteurs abonnés" },
  { value: "7j/7", label: "Éditions disponibles" },
  { value: "100%", label: "Paiement sécurisé" },
] as const;

export const LANDING_HOW_IT_WORKS = [
  {
    step: "01",
    title: "Choisissez votre formule",
    text: "Comparez les offres actives définies par l'administration et sélectionnez la durée adaptée à vos besoins.",
  },
  {
    step: "02",
    title: "Créez votre compte",
    text: "Inscription rapide, validation par e-mail et accès immédiat à votre espace abonné sécurisé.",
  },
  {
    step: "03",
    title: "Payez en toute confiance",
    text: "Orange Money, MTN MoMo, carte ou PayPal — reçu et activation automatique après validation.",
  },
  {
    step: "04",
    title: "Lisez partout",
    text: "Kiosque PDF, archives, articles premium web et synchronisation multi-appareils.",
  },
] as const;

export const LANDING_TRUST_ITEMS = [
  "Quotidien national de référence",
  "Données hébergées de manière sécurisée",
  "Support client dédié",
  "Facturation transparente",
] as const;

export const LANDING_FAQ_ITEMS = [
  {
    question: "À quel moment puis-je accéder au PDF ?",
    answer:
      "Dès validation du paiement, l'accès est activé et vous pouvez ouvrir le kiosque numérique depuis votre espace abonné.",
  },
  {
    question: "Puis-je acheter un seul numéro ?",
    answer:
      "Oui. Un achat unitaire peut être proposé sans engagement sur une formule récurrente. Choisissez l'édition du jour ou parcourez le kiosque.",
  },
  {
    question: "Quels moyens de paiement sont proposés ?",
    answer:
      "Orange Money, MTN Mobile Money, carte bancaire et PayPal sont disponibles sur la plateforme d'abonnement lors du règlement.",
  },
  {
    question: "Puis-je lire sur plusieurs appareils ?",
    answer:
      "Oui. Votre compte synchronise favoris, historique et préférences. Le nombre d'appareils simultanés est défini par la politique de votre formule.",
  },
  {
    question: "Les tarifs affichés sont-ils à jour ?",
    answer:
      "Les prix proviennent directement de l'administration abonnement (Strapi). Toute modification côté admin est reflétée automatiquement sur le site.",
  },
  {
    question: "Proposez-vous des formules pour les organisations ?",
    answer:
      "Des offres multi-sièges peuvent être configurées par l'administration avec facturation centralisée pour institutions et entreprises.",
  },
] as const;

export const LANDING_VALUE_PROPS = [
  {
    title: "Excellence Éditoriale",
    color: "#E8C21A",
    text: "Une information certifiée par le leader de la presse nationale. Nos journalistes décryptent pour vous les enjeux stratégiques du Cameroun.",
  },
  {
    title: "Archives d'Exception",
    color: "#0A8A43",
    text: "Une collection numérique unique remontant à 1974. Revivez l'histoire du pays à travers ses éditions originales archivées.",
  },
  {
    title: "Confort Numérique",
    color: "#1FA9E1",
    text: "Une expérience de lecture optimisée sur tous vos écrans. Emportez votre quotidien partout, même en déplacement.",
  },
] as const;

export const LANDING_SOCIAL_PROOF = {
  countLabel: "+15k",
  text: "Rejoignez une communauté de lecteurs engagés.",
} as const;

export const UNIT_EDITION_PRICE_FCFA = 400;

export function offerHighlights(
  offer: { durationMonths: number; description?: string }
): string[] {
  if (offer.description?.trim()) {
    const parsed = offer.description
      .split(/\n|•|;|\|/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (parsed.length > 0) return parsed.slice(0, 6);
  }

  const base = [
    "Kiosque numérique PDF",
    "Lecture cloud sécurisée",
    "Support client dédié",
  ];
  if (offer.durationMonths >= 12) {
    return ["Accès complet sur 12 mois", "Offre recommandée", ...base];
  }
  if (offer.durationMonths >= 6) {
    return ["Accès complet sur 6 mois", ...base];
  }
  return base;
}

export const PLATFORM_FEATURES = [
  {
    icon: "newspaper",
    title: "Kiosque numérique PDF",
    description:
      "Consultez chaque édition du Cameroon Tribune en haute définition, avec sommaire interactif et navigation fluide.",
    tag: "Lecture",
  },
  {
    icon: "archive",
    title: "Archives historiques",
    description:
      "Accédez à des décennies d'éditions numérisées pour vos recherches, vos études et votre veille institutionnelle.",
    tag: "Patrimoine",
  },
  {
    icon: "crown",
    title: "Contenus premium",
    description:
      "Articles exclusifs, enquêtes et analyses approfondies réservés aux abonnés sur le site Cameroon Tribune.",
    tag: "Premium",
  },
  {
    icon: "smartphone",
    title: "Multi-appareils",
    description:
      "Lisez sur ordinateur, tablette ou mobile. Votre compte synchronise favoris, historique et préférences.",
    tag: "Mobilité",
  },
  {
    icon: "bell",
    title: "Alertes éditoriales",
    description:
      "Recevez une notification dès qu'une nouvelle édition est publiée ou qu'un contenu important est mis en ligne.",
    tag: "Notifications",
  },
  {
    icon: "building",
    title: "Offres organisation",
    description:
      "Formules multi-sièges pour administrations, entreprises et institutions avec facturation centralisée.",
    tag: "B2B",
  },
  {
    icon: "shield",
    title: "Paiement sécurisé",
    description:
      "Orange Money, MTN MoMo, carte bancaire et PayPal. Validation et reçus disponibles dans votre espace.",
    tag: "Paiement",
  },
  {
    icon: "search",
    title: "Recherche avancée",
    description:
      "Retrouvez un article, une rubrique ou une édition en quelques secondes dans votre bibliothèque numérique.",
    tag: "Recherche",
  },
] as const;

export const COMPARISON_FEATURES = [
  { key: "kiosque", label: "Kiosque numérique PDF" },
  { key: "archives", label: "Archives & numéros passés" },
  { key: "premium", label: "Articles premium web" },
  { key: "offline", label: "Lecture hors-ligne" },
  { key: "notif", label: "Alertes nouvelle édition" },
  { key: "support", label: "Support prioritaire" },
  { key: "org", label: "Formule organisation" },
] as const;

export const PRODUCT_LINES = [
  {
    title: "Abonnement numérique",
    description:
      "Forfaits 6 ou 12 mois configurés par l'administration. Accès continu au kiosque et aux contenus premium.",
    href: "/pricing",
    cta: "Comparer les forfaits",
    accent: "#0A8A43",
  },
  {
    title: "Édition à l'unité",
    description:
      "Achetez un seul numéro PDF sans engagement. Idéal pour une lecture ponctuelle ou un besoin documentaire ciblé.",
    href: "/produits#editions",
    cta: "Voir les éditions",
    accent: "#1FA9E1",
  },
  {
    title: "Édition numérique web",
    description:
      "Parcourez l'actualité en ligne sur Cameroon Tribune avec favoris, historique et lecture article par article.",
    href: "/fonctionnalites#edition-web",
    cta: "Découvrir les fonctions",
    accent: "#E8C21A",
  },
] as const;
