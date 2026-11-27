'use strict';

// Lightweight version of next-journal-numerique/lib/institutionalPages.tsx
// Sections stored as JSON, rendered client-side.

module.exports = [
  {
    slug: 'newsletter',
    eyebrow: 'Service Editorial',
    title: 'Newsletter Matinale',
    intro: "Recevez les titres du jour, l'édito et les indispensables avant 7h chaque matin.",
    stats: [
      { label: 'Abonnés', value: '45 000+' },
      { label: 'Taux d\'ouverture', value: '42%' },
      { label: 'Fréquence', value: '7j / 7' },
    ],
    sections: [
      { type: 'overview', paragraphs: ["La newsletter Cameroon Tribune synthétise chaque matin les essentiels éditoriaux, classés par rubriques et thématiques prioritaires.", "Elle inclut l'édito du jour, les titres clés et les liens vers les analyses signées de la rédaction."] },
      { type: 'cards', columns: 3, items: [
        { icon: 'Sun', title: 'Édition matinale', description: 'Livrée avant 7h dans votre boîte mail.' },
        { icon: 'Star', title: "Sélection rédaction", description: 'Les indispensables retenus par la rédaction.' },
        { icon: 'Mail', title: 'Sans engagement', description: 'Désabonnement en un clic, à tout moment.' },
      ] },
      { type: 'cta', label: "S'abonner gratuitement", href: '/inscription' },
    ],
  },
  {
    slug: 'mobile',
    eyebrow: 'Accès Numérique',
    title: 'Applications Mobiles et Accès sur Appareils',
    intro: "L'expérience Cameroon Tribune sur tous écrans : application native iOS/Android et site responsive.",
    stats: [
      { label: 'Téléchargements', value: '250 000+' },
      { label: 'Note moyenne', value: '4,6 / 5' },
      { label: 'Plateformes', value: 'iOS / Android' },
    ],
    sections: [
      { type: 'overview', paragraphs: ["Téléchargez l'application officielle pour suivre l'actualité hors-ligne, gérer vos favoris et recevoir les alertes push.", "Le site web reste pleinement responsive avec un mode lecture optimisé sur tablette."] },
      { type: 'cards', columns: 2, items: [
        { icon: 'Apple', title: 'App Store', description: 'Disponible sur iPhone et iPad — iOS 14+.' },
        { icon: 'Smartphone', title: 'Google Play', description: 'Android 9 et supérieur.' },
      ] },
      { type: 'cta', label: "Télécharger l'app", href: '/mobile' },
    ],
  },
  {
    slug: 'legal',
    eyebrow: 'Information Institutionnelle',
    title: 'Mentions Légales',
    intro: "Cadre éditorial, hébergement, contacts et responsabilité de la publication.",
    sections: [
      { type: 'overview', paragraphs: [
        "Cameroon Tribune est un titre édité par la Société de Presse et d'Édition du Cameroun (SOPECAM), société d'État à capital public.",
        "Siège social : Yaoundé — BP 1218. Numéro de téléphone : +237 222 23 04 99.",
      ] },
      { type: 'list', items: [
        "Directeur de Publication : Dr. Marie-Claire NNANA",
        "Hébergeur : SOPECAM IT Division — datacenter Yaoundé",
        "Crédits photos : agences AFP, Reuters, Archives CT",
      ] },
      { type: 'cta', label: 'Contacter la rédaction', href: '/contact' },
    ],
  },
  {
    slug: 'privacy',
    eyebrow: 'Protection Des Données',
    title: 'Politique de Confidentialité',
    intro: "Traitement des données personnelles dans le cadre des formulaires et services CT.",
    sections: [
      { type: 'overview', paragraphs: [
        "La présente politique décrit les modalités de collecte, d'utilisation et de protection des données personnelles.",
        "Elle s'applique aux formulaires d'abonnement, de contact, de commentaires et aux interactions avec le site.",
      ] },
      { type: 'cards', columns: 3, items: [
        { icon: 'Lock', title: 'Données collectées', description: 'Nom, email, préférences éditoriales.' },
        { icon: 'Server', title: 'Hébergement', description: 'Datacenter localisé au Cameroun.' },
        { icon: 'ShieldCheck', title: 'Vos droits', description: 'Accès, rectification, suppression sous 30 jours.' },
      ] },
      { type: 'list', items: [
        "Durée de conservation : 36 mois après la dernière activité",
        "Aucune cession à des tiers à des fins commerciales",
        "Cookies de mesure d'audience anonymisés",
      ] },
      { type: 'cta', label: 'Exercer mes droits', href: '/contact?subject=donnees-personnelles' },
    ],
  },
  {
    slug: 'cookies',
    eyebrow: 'Préférences De Lecture',
    title: 'Gestion des Cookies et Stockages Locaux',
    intro: "Mécanismes de stockage local utilisés pour personnaliser l'expérience.",
    sections: [
      { type: 'overview', paragraphs: [
        'Le site utilise des cookies fonctionnels nécessaires à son bon fonctionnement, ainsi que des cookies de mesure et de préférences.',
        "Vous pouvez modifier vos préférences à tout moment depuis cette page.",
      ] },
      { type: 'cards', columns: 3, items: [
        { icon: 'Settings', title: 'Cookies fonctionnels', description: 'Session, panier, langue.' },
        { icon: 'BarChart3', title: 'Cookies de mesure', description: 'Audience anonymisée.' },
        { icon: 'Heart', title: 'Cookies de préférences', description: 'Favoris, mode lecture, taille de texte.' },
      ] },
      { type: 'list', items: [
        'Stockage local : favoris, historique de lecture, mode sombre',
        'Aucun cookie publicitaire tiers sans consentement',
        "Durée de conservation maximale : 12 mois",
      ] },
      { type: 'cta', label: 'Gérer mes préférences', href: '/cookies' },
    ],
  },
  {
    slug: 'partenariats',
    eyebrow: 'Coopérations Institutionnelles',
    title: 'Partenariats Institutionnels',
    intro: "Coopérations en matière d'information publique, diffusion et co-éditions.",
    sections: [
      { type: 'overview', paragraphs: [
        "Cameroon Tribune collabore avec institutions, universités et organisations internationales pour la production et la diffusion d'information publique de référence.",
      ] },
      { type: 'cards', columns: 3, items: [
        { icon: 'Building2', title: 'Institutions', description: 'Présidence, ministères, organes consulaires.' },
        { icon: 'GraduationCap', title: 'Universités', description: 'Recherche, données et co-publications.' },
        { icon: 'Globe2', title: 'International', description: 'Médias partenaires africains et mondiaux.' },
      ] },
      { type: 'cta', label: 'Proposer un partenariat', href: '/contact?subject=partenariat' },
    ],
  },
  {
    slug: 'publications',
    eyebrow: 'Écosystème Editorial',
    title: 'Publications et Univers SOPECAM',
    intro: 'Titres et entrées cités dans le kiosque numérique de la SOPECAM.',
    sections: [
      { type: 'overview', paragraphs: [
        "La SOPECAM édite plusieurs titres complémentaires de la marque Cameroon Tribune.",
      ] },
      { type: 'cards', columns: 3, items: [
        { icon: 'Newspaper', title: 'Cameroon Tribune', description: 'Quotidien officiel bilingue.' },
        { icon: 'Book', title: 'Nyanga', description: 'Mensuel féminin et art de vivre.' },
        { icon: 'Star', title: 'CT Weekend', description: 'Édition spéciale du week-end.' },
      ] },
      { type: 'cta', label: 'Découvrir le kiosque', href: '/kiosque' },
    ],
  },
  {
    slug: 'cgu',
    eyebrow: "Cadre D'Utilisation",
    title: "Conditions Générales d'Utilisation",
    intro: 'Règles d\'usage des services : consultation, commentaires, partage et abonnements.',
    sections: [
      { type: 'overview', paragraphs: [
        "Les présentes CGU régissent l'accès aux services et fonctionnalités du site Cameroon Tribune.",
      ] },
      { type: 'list', items: [
        "Respect du droit d'auteur et des règles de citation",
        "Modération des commentaires selon la charte rédactionnelle",
        "Suspension possible des comptes contrevenants",
        "Litiges relevant des juridictions camerounaises",
      ] },
      { type: 'cards', columns: 2, items: [
        { icon: 'Scale', title: 'Cadre juridique', description: 'Loi camerounaise applicable.' },
        { icon: 'AlertTriangle', title: 'Sanctions', description: 'Avertissement, suspension, suppression.' },
      ] },
      { type: 'cta', label: 'Lire la charte de modération', href: '/contact' },
    ],
  },
  {
    slug: 'conditions-abonnement',
    eyebrow: 'Offres Numériques',
    title: "Conditions d'Abonnement",
    intro: 'Principes du tunnel d\'abonnement : tarifs, durée, paiement et résiliation.',
    stats: [
      { label: "Délai d'activation", value: 'Immédiat' },
      { label: 'Modes de paiement', value: '5 options' },
      { label: 'Résiliation', value: 'À tout moment' },
    ],
    sections: [
      { type: 'overview', paragraphs: [
        "Les abonnements sont valables pour la durée choisie (mensuelle, semestrielle ou annuelle).",
        "Le paiement est sécurisé par les plateformes Orange Money, MTN Mobile Money, Visa et Mastercard.",
      ] },
      { type: 'cards', columns: 3, items: [
        { icon: 'CreditCard', title: 'Paiement sécurisé', description: 'PCI-DSS niveau 1.' },
        { icon: 'RefreshCcw', title: 'Renouvellement', description: 'Automatique, désactivable depuis votre compte.' },
        { icon: 'X', title: 'Résiliation', description: 'À tout moment, sans frais.' },
      ] },
      { type: 'list', items: [
        'Période d\'essai non remboursable',
        "Possibilité de pause d'abonnement (max. 60 jours)",
        "Support dédié 7j/7 par chat et email",
      ] },
      { type: 'cta', label: "Voir les offres", href: '/subscription' },
    ],
  },
  {
    slug: 'sitemap',
    eyebrow: 'Navigation Globale',
    title: 'Plan du Site',
    intro: 'Navigation claire vers toutes les rubriques et services du site.',
    sections: [
      { type: 'links', groups: [
        { title: 'Actualités et Flux Éditoriaux', items: [
          { label: 'Accueil', href: '/' },
          { label: 'Politique', href: '/politique' },
          { label: 'Économie', href: '/economie' },
          { label: 'Société', href: '/societe' },
          { label: 'Régions', href: '/regions' },
          { label: 'International', href: '/international' },
          { label: 'Sports', href: '/sports' },
          { label: 'Culture', href: '/culture' },
          { label: 'Présidentiel', href: '/presidentiel' },
          { label: 'Grands événements', href: '/grands-evenements' },
          { label: 'Multimédia', href: '/multimedia' },
          { label: 'CT Vérifié', href: '/fact-check' },
        ] },
        { title: 'Institutions, Référence et Mémoire', items: [
          { label: 'Gouvernement', href: '/gouvernement' },
          { label: 'Personnalités', href: '/personnalites' },
          { label: 'Archives', href: '/archives' },
          { label: 'Statistiques', href: '/statistics' },
          { label: 'Recherche', href: '/recherche' },
        ] },
        { title: 'Abonnement, Compte et Lecture', items: [
          { label: 'Abonnement', href: '/subscription' },
          { label: 'Connexion', href: '/connexion' },
          { label: 'Inscription', href: '/inscription' },
          { label: 'Mon compte', href: '/account' },
          { label: 'Favoris', href: '/favorites' },
          { label: 'Kiosque', href: '/kiosque' },
          { label: 'Archives PDF', href: '/kiosque/archives' },
          { label: 'Newsletter', href: '/newsletter' },
          { label: 'Mobile', href: '/mobile' },
        ] },
        { title: 'Business, Carrières et Cadre Légal', items: [
          { label: 'Publicité', href: '/publicite' },
          { label: 'Annonces légales', href: '/annonces-legales' },
          { label: 'Espace recruteur', href: '/recruteur' },
          { label: 'Emplois', href: '/emplois' },
          { label: "Appels d'offres", href: '/appels-offres' },
          { label: 'À propos', href: '/about' },
          { label: 'Contact', href: '/contact' },
          { label: 'Mentions légales', href: '/legal' },
          { label: 'Vie privée', href: '/privacy' },
          { label: 'Cookies', href: '/cookies' },
          { label: 'Partenariats', href: '/partenariats' },
          { label: 'Publications', href: '/publications' },
          { label: 'CGU', href: '/cgu' },
          { label: "Conditions d'abonnement", href: '/conditions-abonnement' },
        ] },
      ] },
      { type: 'cta', label: 'Contacter la rédaction', href: '/contact' },
    ],
  },
  {
    slug: 'about',
    eyebrow: 'Cameroon Tribune',
    title: 'À Propos',
    intro: "Le quotidien national de référence du Cameroun depuis 1974.",
    sections: [
      { type: 'overview', paragraphs: [
        "Cameroon Tribune est le quotidien officiel bilingue du Cameroun, édité par la Société de Presse et d'Édition du Cameroun (SOPECAM).",
        "Fondé en 1974, il accompagne la nation dans toutes ses étapes institutionnelles, économiques et sociales.",
      ] },
      { type: 'cta', label: "Découvrir l'équipe", href: '/contact' },
    ],
  },
  {
    slug: 'contact',
    eyebrow: 'Contact et Aide',
    title: 'Contact',
    intro: 'Support et coordination de la rédaction Cameroon Tribune.',
    sections: [
      { type: 'overview', paragraphs: [
        "Notre équipe est à votre écoute pour toutes questions éditoriales, commerciales ou techniques.",
      ] },
      { type: 'cards', columns: 3, items: [
        { icon: 'Mail', title: 'Email', description: 'redaction@cameroon-tribune.cm' },
        { icon: 'Phone', title: 'Téléphone', description: '+237 222 23 04 99' },
        { icon: 'MapPin', title: 'Adresse', description: 'BP 1218 Yaoundé, Cameroun' },
      ] },
    ],
  },
  {
    slug: 'publicite',
    eyebrow: 'Régie Publicitaire',
    title: 'Publicité / Régie',
    intro: 'Formats de communication, tarifs et accompagnement personnalisé.',
    sections: [
      { type: 'overview', paragraphs: [
        "Cameroon Tribune propose une gamme complète de formats publicitaires online et print.",
        "Notre équipe régie vous accompagne dans la conception et l'optimisation de vos campagnes.",
      ] },
      { type: 'cta', label: 'Demander un devis', href: '/contact?subject=publicite' },
    ],
  },
];
