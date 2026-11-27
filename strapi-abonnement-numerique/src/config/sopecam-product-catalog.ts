/**
 * Catalogue produits SOPECAM — whitelist serveur (landing /promote).
 *
 * Sync manuelle avec le front :
 *   `ct/next-journal-numerique/lib/sopecam-offer/content.ts` (prompts 2.1 / 3.1)
 *
 * Source métier : `ct/documentation/prompts-landing-sopecam-abonnement.md` Annexe A
 */

export type SopecamProduct = {
  code: string;
  label: string;
  category: 'pub_meta' | 'abonnement' | 'prestation' | 'offre_speciale';
  /** Ex. « 150 000 FCFA HT » ou « À négocier » */
  priceLabel: string;
  tableGroup?: string;
};

export const SOPECAM_PRODUCT_CATALOG: SopecamProduct[] = [
  // Prestations
  {
    code: 'PREST-COUVERTURE-MEDIA',
    label: 'Couverture médiatique multimédia',
    category: 'prestation',
    priceLabel: 'À négocier',
    tableGroup: 'prestation',
  },
  {
    code: 'PREST-PUB-DIGITAL',
    label: 'Publicités digitales (conception, réalisation créative)',
    category: 'prestation',
    priceLabel: 'À négocier',
    tableGroup: 'prestation',
  },
  {
    code: 'PREST-COM-EVENT',
    label: 'Communication événementielle',
    category: 'prestation',
    priceLabel: 'À négocier',
    tableGroup: 'prestation',
  },
  {
    code: 'PREST-REPORTAGE-LIVE',
    label: 'Reportages Lives',
    category: 'prestation',
    priceLabel: 'À négocier',
    tableGroup: 'prestation',
  },
  {
    code: 'PREST-OFFRES-SPECIALES',
    label: 'Offres spéciales (faire-part, mariage, anniversaire, nécrologie)',
    category: 'prestation',
    priceLabel: 'À négocier',
    tableGroup: 'prestation',
  },

  // Grille publicitaire Meta
  {
    code: 'PUB-BANDEAU-COUV-CT',
    label: 'Bandeau couverture 1702×630 — CT',
    category: 'pub_meta',
    priceLabel: '200 000 FCFA HT',
    tableGroup: 'pub_meta',
  },
  {
    code: 'PUB-BANDEAU-COUV-CBT',
    label: 'Bandeau couverture — CBT/Insider',
    category: 'pub_meta',
    priceLabel: '200 000 FCFA HT',
    tableGroup: 'pub_meta',
  },
  {
    code: 'PUB-VISUEL-SIMPLE-CT',
    label: 'Visuel simple 1080×1080 — CT',
    category: 'pub_meta',
    priceLabel: '150 000 FCFA HT',
    tableGroup: 'pub_meta',
  },
  {
    code: 'PUB-VISUEL-SIMPLE-CBT',
    label: 'Visuel simple — CBT/Insider',
    category: 'pub_meta',
    priceLabel: '150 000 FCFA HT',
    tableGroup: 'pub_meta',
  },
  {
    code: 'PUB-VISUEL-EPINGlé-CT',
    label: 'Visuel épinglé — CT',
    category: 'pub_meta',
    priceLabel: '200 000 FCFA HT',
    tableGroup: 'pub_meta',
  },
  {
    code: 'PUB-VISUEL-LIEN-EPINGlé-CT',
    label: 'Visuel avec lien épinglé — CT',
    category: 'pub_meta',
    priceLabel: '250 000 FCFA HT',
    tableGroup: 'pub_meta',
  },
  {
    code: 'PUB-VIDEO-SIMPLE-CT',
    label: 'Vidéo simple HD 720p 60s — CT',
    category: 'pub_meta',
    priceLabel: '200 000 FCFA HT',
    tableGroup: 'pub_meta',
  },
  {
    code: 'PUB-VIDEO-EPINGLÉE-CT',
    label: 'Vidéo épinglée — CT',
    category: 'pub_meta',
    priceLabel: '250 000 FCFA HT',
    tableGroup: 'pub_meta',
  },
  {
    code: 'PUB-OFFRES-SPECIALES',
    label: 'Offres spéciales (mariages, nécrologie…)',
    category: 'offre_speciale',
    priceLabel: 'À négocier',
    tableGroup: 'pub_meta',
  },
  {
    code: 'PUB-BANDEAU-HABILLAGE-CT',
    label: 'Bandeau habillage 862×148 — CT',
    category: 'pub_meta',
    priceLabel: '200 000 FCFA HT',
    tableGroup: 'pub_meta',
  },
  {
    code: 'PUB-PUBLI-REPORTAGE-CT',
    label: 'Publi-reportage 3 min HD — CT',
    category: 'pub_meta',
    priceLabel: '300 000 FCFA HT',
    tableGroup: 'pub_meta',
  },

  // Tarifaire abonnement numérique
  {
    code: 'ABO-NYANGA-UNE',
    label: 'Nyanga — 1 édition',
    category: 'abonnement',
    priceLabel: '225 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PACK3T-UNE',
    label: 'Pack3T (CT-CBT-CI) — 1 édition',
    category: 'abonnement',
    priceLabel: '500 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PACK2M-UNE',
    label: 'Pack2M (NYANGA-WSL) — 1 édition',
    category: 'abonnement',
    priceLabel: '200 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PREMIUM-UNE',
    label: 'Pack Premium — 1 édition',
    category: 'abonnement',
    priceLabel: '500 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-NYANGA-MENSUEL',
    label: 'Nyanga — mensuel',
    category: 'abonnement',
    priceLabel: '4 500 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-NYANGA-TRIM',
    label: 'Nyanga — trimestriel',
    category: 'abonnement',
    priceLabel: '13 500 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-NYANGA-6M',
    label: 'Nyanga — 6 mois',
    category: 'abonnement',
    priceLabel: '26 000 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-NYANGA-ANNUEL',
    label: 'Nyanga — annuel',
    category: 'abonnement',
    priceLabel: '52 000 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PACK3T-TRIM',
    label: 'Pack3T — trimestriel',
    category: 'abonnement',
    priceLabel: '6 500 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PACK3T-6M',
    label: 'Pack3T — 6 mois',
    category: 'abonnement',
    priceLabel: '13 000 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PACK3T-ANNUEL',
    label: 'Pack3T — annuel',
    category: 'abonnement',
    priceLabel: '26 000 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PACK2M-TRIM',
    label: 'Pack2M — trimestriel',
    category: 'abonnement',
    priceLabel: '5 000 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PACK2M-6M',
    label: 'Pack2M — 6 mois',
    category: 'abonnement',
    priceLabel: '10 000 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PACK2M-ANNUEL',
    label: 'Pack2M — annuel',
    category: 'abonnement',
    priceLabel: '20 000 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PREMIUM-TRIM',
    label: 'Pack Premium — trimestriel',
    category: 'abonnement',
    priceLabel: '50 000 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PREMIUM-6M',
    label: 'Pack Premium — 6 mois',
    category: 'abonnement',
    priceLabel: '90 000 FCFA HT',
    tableGroup: 'abonnement',
  },
  {
    code: 'ABO-PREMIUM-ANNUEL',
    label: 'Pack Premium — annuel',
    category: 'abonnement',
    priceLabel: '100 000 FCFA HT',
    tableGroup: 'abonnement',
  },
];

const catalogByCode = new Map(SOPECAM_PRODUCT_CATALOG.map((product) => [product.code, product]));

export function findSopecamProduct(code: string): SopecamProduct | undefined {
  const normalized = code.trim();
  if (!normalized) {
    return undefined;
  }
  return catalogByCode.get(normalized);
}

export function isValidSopecamProductCode(code: string): boolean {
  return !!findSopecamProduct(code);
}
