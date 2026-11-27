'use strict';

/**
 * Réservations publicitaires de démonstration.
 * Couvrent plusieurs scénarios : actives, passées, futures.
 * Aucun chevauchement sur un même package (respect de la contrainte métier).
 * Liées aux packages par `package_code` et aux annonceurs par `advertiser_name`. Uses booking_status field.
 */

const { IMAGES } = require('./article-images');

module.exports = [
  // ═══════════════════════════════════════════════════════════════════════════
  // LEADERBOARD HEADER — pack-leaderboard (header-leaderboard) — une seule réservation à la fois
  // Réservation "header uniquement". N'apparaît pas dans home après En continu grâce à la clé stricte.
  // ═══════════════════════════════════════════════════════════════════════════

  {
    reference: 'RES-2026-001',
    package_code: 'pack-leaderboard',
    advertiser_name: 'TotalEnergies Marketing Cameroun',
    start_date: '2026-06-01',
    end_date: '2026-06-30',
    booking_status: 'active',
    total_price: 850000,
    headline: 'Roulez plus loin avec TotalEnergies',
    body: 'La nouvelle gamme de carburants avec additifs Techron pour une performance optimale sur toutes les routes du Cameroun.',
    image_url: IMAGES.douala,
    link_url: 'https://totalenergies.cm',
    cta_label: 'Trouver une station',
    background_color: '#ED1C24',
    text_color: '#FFFFFF',
  },
  {
    reference: 'RES-2026-004',
    package_code: 'pack-leaderboard',
    advertiser_name: 'PMUC - Pari Mutuel Urbain Camerounais',
    start_date: '2026-05-01',
    end_date: '2026-05-31',
    booking_status: 'completed',
    total_price: 850000,
    headline: 'PMUC : le turf, c\'est du sport !',
    body: 'Pariez sur vos courses préférées et vivez l\'émotion du grand jour. Résultats en direct et gains instantanés.',
    image_url: IMAGES.douala,
    link_url: 'https://pmuc.cm',
    cta_label: 'Parier maintenant',
    background_color: '#0055A4',
    text_color: '#FFFFFF',
  },
  {
    reference: 'RES-2026-009',
    package_code: 'pack-leaderboard',
    advertiser_name: 'FGVC Banque',
    start_date: '2026-07-01',
    end_date: '2026-07-31',
    booking_status: 'pending',
    total_price: 850000,
    headline: 'FGVC Banque : la banque de demain, aujourd\'hui',
    body: 'Innovation financière au service des PME et des entrepreneurs camerounais. Ouvrez votre compte en ligne en 5 minutes.',
    image_url: IMAGES.bamileke,
    link_url: 'https://fgvcbank.com',
    cta_label: 'Ouvrir un compte',
    background_color: '#1A3A5C',
    text_color: '#FFFFFF',
  },

  // Demo réservation pour le slot home-leaderboard (après En continu) — distinct
  {
    reference: 'RES-2026-013',
    package_code: 'pack-home-leaderboard',
    advertiser_name: 'Guinness Cameroun (SABC)',
    start_date: '2026-07-01',
    end_date: '2026-07-31',
    booking_status: 'confirmed',
    total_price: 650000,
    headline: 'Le goût qui nous rassemble',
    body: 'Découvrez nos nouvelles bières artisanales et les classiques du Cameroun.',
    image_url: IMAGES.ngondo,
    link_url: 'https://brasseries.cm',
    cta_label: 'En savoir plus',
    background_color: '#C8102E',
    text_color: '#FFFFFF',
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // IN-ARTICLE — pack-publi-redactionnel (article-incontent). Dates consécutives.
  // ═══════════════════════════════════════════════════════════════════════════

  {
    reference: 'RES-2026-002',
    package_code: 'pack-publi-redactionnel',
    advertiser_name: 'Orange Cameroun',
    start_date: '2026-06-01',
    end_date: '2026-06-15',
    booking_status: 'active',
    total_price: 2400000,
    headline: 'Orange Money : votre banque dans votre téléphone',
    body: 'Envoyez de l\'argent, payez vos factures et gérez votre épargne en toute simplicité, partout au Cameroun.',
    image_url: IMAGES.yaounde,
    link_url: 'https://orange.cm/money',
    cta_label: 'Découvrir',
    background_color: '#F16E00',
    text_color: '#FFFFFF',
  },
  {
    reference: 'RES-2026-007',
    package_code: 'pack-publi-redactionnel',
    advertiser_name: 'Canal+ Cameroun',
    start_date: '2026-06-16',
    end_date: '2026-07-15',
    booking_status: 'active',
    total_price: 2400000,
    headline: 'Canal+ : le meilleur du sport en direct',
    body: 'Abonnez-vous dès maintenant et ne manquez aucun match de la CAN 2027. Toutes les compétitions, tous les sports.',
    image_url: IMAGES.yaounde,
    link_url: 'https://canal-plus.com/cm',
    cta_label: "Je m'abonne",
    background_color: '#000000',
    text_color: '#FFFFFF',
  },
  {
    reference: 'RES-2026-012',
    package_code: 'pack-publi-redactionnel',
    advertiser_name: 'BGFI Bank Cameroun',
    start_date: '2026-07-16',
    end_date: '2026-08-15',
    booking_status: 'active',
    total_price: 2400000,
    headline: 'BGFI Bank : financez votre croissance avec un partenaire engagé',
    body: 'De l\'accompagnement des startups au financement des grands projets industriels, BGFI Bank est à vos côtés à chaque étape.',
    image_url: IMAGES.bamileke,
    link_url: 'https://bgfibank.com/cm',
    cta_label: 'Contactez-nous',
    background_color: '#8B0000',
    text_color: '#FFFFFF',
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // MREC HOME — pack-mrec (home-mrec slot). Dates consécutives ou disjointes.
  // ═══════════════════════════════════════════════════════════════════════════

  {
    reference: 'RES-2026-003',
    package_code: 'pack-mrec',
    advertiser_name: 'MTN Cameroun',
    start_date: '2026-05-11',
    end_date: '2026-05-31',
    booking_status: 'confirmed',
    total_price: 380000,
    headline: "MTN Y'ello : la 4G+ à la vitesse de la lumière",
    body: 'Profitez du réseau le plus rapide du Cameroun avec nos forfaits illimités et notre couverture nationale.',
    image_url: IMAGES.bamileke,
    link_url: 'https://mtn.cm',
    cta_label: 'Souscrire',
    background_color: '#FFCB05',
    text_color: '#1D1D1B',
  },
  {
    reference: 'RES-2026-008',
    package_code: 'pack-mrec',
    advertiser_name: 'Société Générale Cameroun',
    start_date: '2026-06-01',
    end_date: '2026-06-09',
    booking_status: 'confirmed',
    total_price: 380000,
    headline: 'SG Privilège : l\'excellence bancaire à votre service',
    body: 'Un conseiller dédié, des avantages exclusifs et une gestion patrimoniale sur mesure pour les clients exigeants.',
    image_url: IMAGES.douala,
    link_url: 'https://societegenerale.cm',
    cta_label: 'Devenir client Privilège',
    background_color: '#E60028',
    text_color: '#FFFFFF',
  },
  {
    reference: 'RES-2026-005',
    package_code: 'pack-mrec',
    advertiser_name: 'Banque Atlantique Cameroun',
    start_date: '2026-06-10',
    end_date: '2026-07-10',
    booking_status: 'pending',
    total_price: 380000,
    headline: 'Votre projet mérite un partenaire solide',
    body: 'Découvrez nos solutions de financement sur mesure pour particuliers et entreprises. Simulation en ligne gratuite.',
    image_url: IMAGES.douala,
    link_url: 'https://banqueatlantique.cm',
    cta_label: 'Simuler mon crédit',
    background_color: '#073B7A',
    text_color: '#FFFFFF',
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // SIDEBAR — pack-skyscraper (sidebar-skyscraper). Peut être complété par pack-rubrique-mrec / pack-article-sidebar.
  // ═══════════════════════════════════════════════════════════════════════════

  {
    reference: 'RES-2026-006',
    package_code: 'pack-skyscraper',
    advertiser_name: 'DHL Express Cameroun',
    start_date: '2026-06-01',
    end_date: '2026-06-30',
    booking_status: 'confirmed',
    total_price: 620000,
    headline: 'DHL Express : livrez le monde entier',
    body: 'Solutions logistiques internationales pour vos envois urgents au départ du Cameroun. Suivi en temps réel.',
    image_url: IMAGES.bamileke,
    link_url: 'https://dhl.com/cm',
    cta_label: 'Devis express',
    background_color: '#FFCC00',
    text_color: '#1A1A1A',
  },
  {
    reference: 'RES-2026-011',
    package_code: 'pack-skyscraper',
    advertiser_name: 'EcoBank Cameroun',
    start_date: '2026-07-15',
    end_date: '2026-08-15',
    booking_status: 'confirmed',
    total_price: 620000,
    headline: 'EcoBank : la banque panafricaine de confiance',
    body: 'Plus de 30 pays, une même vision : votre réussite financière. Découvrez nos solutions adaptées au Cameroun.',
    image_url: IMAGES.douala,
    link_url: 'https://ecobank.com/cm',
    cta_label: 'Nous contacter',
    background_color: '#005B82',
    text_color: '#FFFFFF',
  },
];
