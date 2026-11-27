/**
 * Contenu statique — landing SOPECAM `/promote`.
 *
 * Sync manuelle catalogue produits :
 *   `strapi-abonnement-numerique/src/config/sopecam-product-catalog.ts`
 *
 * Source métier verbatim : document « OFFRE TARIFAIRE SOPECAM NUMERIQUE »
 * (cf. `ct/documentation/prompts-landing-sopecam-abonnement.md` Annexe A)
 */

export type SopecamProductCategory =
  | "pub_meta"
  | "abonnement"
  | "prestation"
  | "offre_speciale";

export type SopecamProduct = {
  code: string;
  label: string;
  category: SopecamProductCategory;
  priceLabel: string;
  tableGroup?: string;
};

export type SopecamTable = {
  headers: string[];
  rows: string[][];
  footnote?: string;
};

const NBSP = "\u00a0";

/** Formate un montant FCFA avec espaces insécables (affichage document). */
export function formatFcfa(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)} FCFA HT`;
}

export const SOPECAM_PAGE_TITLE = "Abonnement Cameroon Tribune";
export const SOPECAM_DOCUMENT_SUBTITLE = "OFFRE TARIFAIRE SOPECAM NUMERIQUE";

export const SOPECAM_PRESENTATION = {
  title: "Présentation",
  paragraphs: [
    "La SOPECAM (Société de Presse et d'Éditions du Cameroun) est une société à capitaux publics créée le 18 juillet 1977 par décret présidentiel, ayant son siège social à Yaoundé. Sa principale mission est la recherche et la mise à disposition de l'information à l'usage de tous les publics, à l'intérieur comme à l'extérieur du Cameroun, ou par tout moyen approprié, notamment la presse dans ses formats papiers et numériques. Elle assure également l'édition et la publication de tous ouvrages ainsi que l'impression de documents de toute nature.",
  ],
} as const;

export const SOPECAM_PRESS_PRODUCTS: string[] = [
  "Cameroon Tribune",
  "Cameroon Business Today",
  "Cameroon Insider",
  "Nyanga",
  "Weekend Sports et Loisirs",
];

export const SOPECAM_DIGITAL_STATS_INTRO =
  "Nous animons d'importantes communautés sur nos plateformes auxquelles nous proposons une gamme d'informations variées, touchant tous les secteurs et centres d'intérêts.";

export const SOPECAM_DIGITAL_STATS: { value: string; label: string }[] = [
  {
    value: "8 millions+",
    label: "Plus de 8 millions de vues sur l'ensemble de nos publications par mois",
  },
  {
    value: "35 ans",
    label:
      "Audience d'une moyenne d'âge de 35 ans, dont 70% d'hommes et 30% de femmes",
  },
  {
    value: "10+ pays",
    label:
      "Suivie dans plus de 10 pays, prioritairement en Afrique Centrale mais aussi en Côte d'Ivoire, Sénégal, Nigéria, France, États-Unis, Canada",
  },
  {
    value: "20 000+",
    label: "Plus de 20 000 visites/jour sur l'ensemble de nos plateformes",
  },
  {
    value: "7 formats",
    label:
      "Plus de 7 formats de contenus : réels, photos, liens d'articles, vidéos, podcasts, caricatures, graphiques",
  },
];

export const SOPECAM_PRESTATIONS: string[] = [
  "Couverture médiatique multimédia",
  "Publicités digitales (conception, réalisation créative)",
  "Communication événementielle",
  "Reportages Lives",
  "Offres spéciales (faire-part, mariage, anniversaire, nécrologie, etc.)",
];

export const SOPECAM_PUB_META_TABLE: SopecamTable = {
  headers: [
    "FORMAT",
    "DURÉE",
    "FRAIS TECHNIQUES DE RÉALISATION",
    "TARIFS CT",
    "TARIFS CBT/INSIDER",
    "TARIFS DUO CT/CBT",
    "TARIFS DUO MAGAZINE (NYANGA-WSL)",
  ],
  rows: [
    [
      "BANDEAU DE COUVERTURE (1702×630 px)",
      "1 semaine (7 jours)",
      `50${NBSP}000`,
      `200${NBSP}000`,
      `100${NBSP}000`,
      `250${NBSP}000`,
      `100${NBSP}000`,
    ],
    [
      "VISUEL SIMPLE (1080×1080 px)",
      "1 publication sponsorisée sur 7 jours",
      `50${NBSP}000`,
      `150${NBSP}000`,
      `80${NBSP}000`,
      `200${NBSP}000`,
      `80${NBSP}000`,
    ],
    [
      "VISUEL ÉPINGLÉ",
      "7 jours",
      `50${NBSP}000`,
      `200${NBSP}000`,
      `100${NBSP}000`,
      `250${NBSP}000`,
      `100${NBSP}000`,
    ],
    [
      "VISUEL AVEC LIEN ÉPINGLÉ",
      "7 jours",
      `50${NBSP}000`,
      `250${NBSP}000`,
      `150${NBSP}000`,
      `300${NBSP}000`,
      `150${NBSP}000`,
    ],
    [
      "VIDÉO SIMPLE (HD 720px — 60 sec max)",
      "1 publication sponsorisée sur 7 jours",
      `200${NBSP}000`,
      `200${NBSP}000`,
      `100${NBSP}000`,
      `250${NBSP}000`,
      `100${NBSP}000`,
    ],
    [
      "VIDÉO ÉPINGLÉE",
      "7 jours",
      `200${NBSP}000`,
      `250${NBSP}000`,
      `150${NBSP}000`,
      `300${NBSP}000`,
      `150${NBSP}000`,
    ],
    [
      "OFFRES SPÉCIALES (mariages, anniversaires, nécrologie, etc.)",
      "1 publication",
      "À négocier",
      `100${NBSP}000`,
      "",
      "",
      `50${NBSP}000`,
    ],
    [
      "BANDEAU D'HABILLAGE (862×148 px)",
      "1 semaine (3×/jour)",
      `50${NBSP}000`,
      `200${NBSP}000`,
      `200${NBSP}000`,
      `400${NBSP}000`,
      `150${NBSP}000`,
    ],
    [
      "PUBLI-REPORTAGE (3 min max — HD)",
      "7 jours publication épinglée et sponsorisée",
      "À négocier",
      `300${NBSP}000`,
      `300${NBSP}000`,
      `650${NBSP}000`,
      `250${NBSP}000`,
    ],
  ],
  footnote:
    "*Les frais techniques sont dus uniquement si la création du contenu est assurée par la SOPECAM.",
};

export const SOPECAM_ABO_TABLE: SopecamTable = {
  headers: [
    "QUANTITÉ/PÉRIODE",
    "NYANGA (MENSUEL)",
    "PACK3T (CT-CBT-CI)",
    "PACK2M (NYANGA-WSL)",
    "PACK PREMIUM (CT-CBT-CI-NY-WSL)",
  ],
  rows: [
    ["UNE ÉDITION", "225", "500", "200", "500"],
    ["ABONNEMENT MENSUEL", `4${NBSP}500`, "", "", ""],
    ["ABONNEMENT TRIMESTRIEL", `13${NBSP}500`, `6${NBSP}500`, `5${NBSP}000`, ""],
    [
      "ABONNEMENT 6 MOIS",
      `26${NBSP}000`,
      `13${NBSP}000`,
      `10${NBSP}000`,
      `90${NBSP}000`,
    ],
    [
      "ABONNEMENT ANNUEL",
      `52${NBSP}000`,
      `26${NBSP}000`,
      `20${NBSP}000`,
      `100${NBSP}000`,
    ],
  ],
};

export const SOPECAM_CONTACT = {
  direction: "Direction de la Production Numérique et du Marketing Digital",
  website: "www.sopecam.cm",
  phone: "+237 6 99 52 52 03",
  email: "serviceclient@sopecam.cm",
  address: "1218 Yaoundé, Cameroun",
} as const;

/**
 * Miroir de `strapi-abonnement-numerique/src/config/sopecam-product-catalog.ts` — sync manuelle.
 */
export const SOPECAM_PRODUCTS: SopecamProduct[] = [
  {
    code: "PREST-COUVERTURE-MEDIA",
    label: "Couverture médiatique multimédia",
    category: "prestation",
    priceLabel: "À négocier",
    tableGroup: "prestation",
  },
  {
    code: "PREST-PUB-DIGITAL",
    label: "Publicités digitales (conception, réalisation créative)",
    category: "prestation",
    priceLabel: "À négocier",
    tableGroup: "prestation",
  },
  {
    code: "PREST-COM-EVENT",
    label: "Communication événementielle",
    category: "prestation",
    priceLabel: "À négocier",
    tableGroup: "prestation",
  },
  {
    code: "PREST-REPORTAGE-LIVE",
    label: "Reportages Lives",
    category: "prestation",
    priceLabel: "À négocier",
    tableGroup: "prestation",
  },
  {
    code: "PREST-OFFRES-SPECIALES",
    label: "Offres spéciales (faire-part, mariage, anniversaire, nécrologie)",
    category: "prestation",
    priceLabel: "À négocier",
    tableGroup: "prestation",
  },
  {
    code: "PUB-BANDEAU-COUV-CT",
    label: "Bandeau couverture 1702×630 — CT",
    category: "pub_meta",
    priceLabel: `200${NBSP}000 FCFA HT`,
    tableGroup: "pub_meta",
  },
  {
    code: "PUB-BANDEAU-COUV-CBT",
    label: "Bandeau couverture — CBT/Insider",
    category: "pub_meta",
    priceLabel: `200${NBSP}000 FCFA HT`,
    tableGroup: "pub_meta",
  },
  {
    code: "PUB-VISUEL-SIMPLE-CT",
    label: "Visuel simple 1080×1080 — CT",
    category: "pub_meta",
    priceLabel: `150${NBSP}000 FCFA HT`,
    tableGroup: "pub_meta",
  },
  {
    code: "PUB-VISUEL-SIMPLE-CBT",
    label: "Visuel simple — CBT/Insider",
    category: "pub_meta",
    priceLabel: `150${NBSP}000 FCFA HT`,
    tableGroup: "pub_meta",
  },
  {
    code: "PUB-VISUEL-EPINGlé-CT",
    label: "Visuel épinglé — CT",
    category: "pub_meta",
    priceLabel: `200${NBSP}000 FCFA HT`,
    tableGroup: "pub_meta",
  },
  {
    code: "PUB-VISUEL-LIEN-EPINGlé-CT",
    label: "Visuel avec lien épinglé — CT",
    category: "pub_meta",
    priceLabel: `250${NBSP}000 FCFA HT`,
    tableGroup: "pub_meta",
  },
  {
    code: "PUB-VIDEO-SIMPLE-CT",
    label: "Vidéo simple HD 720p 60s — CT",
    category: "pub_meta",
    priceLabel: `200${NBSP}000 FCFA HT`,
    tableGroup: "pub_meta",
  },
  {
    code: "PUB-VIDEO-EPINGLÉE-CT",
    label: "Vidéo épinglée — CT",
    category: "pub_meta",
    priceLabel: `250${NBSP}000 FCFA HT`,
    tableGroup: "pub_meta",
  },
  {
    code: "PUB-OFFRES-SPECIALES",
    label: "Offres spéciales (mariages, nécrologie…)",
    category: "offre_speciale",
    priceLabel: "À négocier",
    tableGroup: "pub_meta",
  },
  {
    code: "PUB-BANDEAU-HABILLAGE-CT",
    label: "Bandeau habillage 862×148 — CT",
    category: "pub_meta",
    priceLabel: `200${NBSP}000 FCFA HT`,
    tableGroup: "pub_meta",
  },
  {
    code: "PUB-PUBLI-REPORTAGE-CT",
    label: "Publi-reportage 3 min HD — CT",
    category: "pub_meta",
    priceLabel: `300${NBSP}000 FCFA HT`,
    tableGroup: "pub_meta",
  },
  {
    code: "ABO-NYANGA-UNE",
    label: "Nyanga — 1 édition",
    category: "abonnement",
    priceLabel: `225 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PACK3T-UNE",
    label: "Pack3T (CT-CBT-CI) — 1 édition",
    category: "abonnement",
    priceLabel: `500 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PACK2M-UNE",
    label: "Pack2M (NYANGA-WSL) — 1 édition",
    category: "abonnement",
    priceLabel: `200 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PREMIUM-UNE",
    label: "Pack Premium — 1 édition",
    category: "abonnement",
    priceLabel: `500 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-NYANGA-MENSUEL",
    label: "Nyanga — mensuel",
    category: "abonnement",
    priceLabel: `4${NBSP}500 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-NYANGA-TRIM",
    label: "Nyanga — trimestriel",
    category: "abonnement",
    priceLabel: `13${NBSP}500 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-NYANGA-6M",
    label: "Nyanga — 6 mois",
    category: "abonnement",
    priceLabel: `26${NBSP}000 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-NYANGA-ANNUEL",
    label: "Nyanga — annuel",
    category: "abonnement",
    priceLabel: `52${NBSP}000 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PACK3T-TRIM",
    label: "Pack3T — trimestriel",
    category: "abonnement",
    priceLabel: `6${NBSP}500 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PACK3T-6M",
    label: "Pack3T — 6 mois",
    category: "abonnement",
    priceLabel: `13${NBSP}000 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PACK3T-ANNUEL",
    label: "Pack3T — annuel",
    category: "abonnement",
    priceLabel: `26${NBSP}000 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PACK2M-TRIM",
    label: "Pack2M — trimestriel",
    category: "abonnement",
    priceLabel: `5${NBSP}000 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PACK2M-6M",
    label: "Pack2M — 6 mois",
    category: "abonnement",
    priceLabel: `10${NBSP}000 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PACK2M-ANNUEL",
    label: "Pack2M — annuel",
    category: "abonnement",
    priceLabel: `20${NBSP}000 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PREMIUM-TRIM",
    label: "Pack Premium — trimestriel",
    category: "abonnement",
    priceLabel: `50${NBSP}000 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PREMIUM-6M",
    label: "Pack Premium — 6 mois",
    category: "abonnement",
    priceLabel: `90${NBSP}000 FCFA HT`,
    tableGroup: "abonnement",
  },
  {
    code: "ABO-PREMIUM-ANNUEL",
    label: "Pack Premium — annuel",
    category: "abonnement",
    priceLabel: `100${NBSP}000 FCFA HT`,
    tableGroup: "abonnement",
  },
];

const productsByCode = new Map(SOPECAM_PRODUCTS.map((product) => [product.code, product]));

export function getProductByCode(code: string): SopecamProduct | undefined {
  const normalized = code.trim();
  if (!normalized) {
    return undefined;
  }
  return productsByCode.get(normalized);
}

export function getProductsByCategory(
  category: SopecamProductCategory
): SopecamProduct[] {
  return SOPECAM_PRODUCTS.filter((product) => product.category === category);
}
