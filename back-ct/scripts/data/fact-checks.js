'use strict';

module.exports = [
  {
    slug: 'fact-check-rumeur-prorogation-pr',
    claim: "La prorogation de mandat concernerait également la présidentielle de 2025.",
    verdict: 'faux',
    sources: [
      "Communiqué officiel de l'Assemblée Nationale, mars 2026",
      "Code électoral camerounais, articles 50-52",
    ],
    summary: "Le projet de loi ne concerne que les députés et les conseillers municipaux, et non l'élection présidentielle.",
    explanation: "La rumeur circulant sur les réseaux sociaux mélange deux processus distincts. Le texte présenté à la Commission des Lois ne touche pas au mandat présidentiel et le calendrier de la présidentielle reste régi par la Constitution.",
    publishedDate: '2026-03-25',
    tags: ['Politique', 'Élections', 'Rumeur'],
  },
  {
    slug: 'fact-check-orange-money-frais',
    claim: 'Orange Money aurait doublé les frais sur tous les transferts.',
    verdict: 'trompeur',
    sources: [
      'Grille tarifaire officielle Orange Money Cameroun, mars 2026',
      "Communication officielle d'Orange Money",
    ],
    summary: "Les frais ont au contraire baissé sur plusieurs corridors. L'information virale s'appuie sur un faux barème.",
    explanation: "Les nouveaux tarifs introduits avec la campagne 'Bango Bango' réduisent les frais sur certains transferts inter-réseaux. Le visuel partagé en ligne provient de 2021 et n'est plus en vigueur.",
    publishedDate: '2026-03-26',
    tags: ['Fintech', 'Mobile Money', 'Désinformation'],
  },
  {
    slug: 'fact-check-papale-2026',
    claim: "Le pape Léon XIV aurait annulé sa visite au Cameroun.",
    verdict: 'faux',
    sources: ["Communiqué du Saint-Siège, 27 février 2026", "Confirmation du Palais de l'Unité"],
    summary: 'La visite est maintenue du 15 au 18 avril 2026 conformément au calendrier officiel.',
    explanation: "Une fausse information circule sur les réseaux concernant un éventuel report. Le Vatican et la Présidence camerounaise ont confirmé que les préparatifs se poursuivent normalement.",
    publishedDate: '2026-02-28',
    tags: ['Diplomatie', 'Religion', 'Vatican'],
  },
  {
    slug: 'fact-check-budget-sante-2026',
    claim: 'Le budget santé 2026 couvrirait intégralement la gratuité des soins primaires.',
    verdict: 'incomplet',
    sources: [
      { label: 'Loi de finances 2026 — Ministère des Finances', url: 'https://www.minfi.gov.cm' },
      { label: 'Note de présentation budget santé — MINSANTE', url: 'https://www.minsante.cm' },
    ],
    summary:
      "La hausse budgétaire est réelle mais les modalités de déploiement et le périmètre exact de la gratuité ne sont pas encore précisés.",
    explanation:
      "Le projet de loi de finances prévoit bien une augmentation des crédits alloués au secteur de la santé. Toutefois, les textes d'application et la liste des actes couverts par la gratuité n'ont pas encore été publiés. L'affirmation anticipe une généralisation qui reste partielle à ce stade.",
    publishedDate: '2026-03-20',
    tags: ['Santé', 'Budget', 'Politique publique'],
  },
  {
    slug: 'fact-check-coupure-internet-nord',
    claim: 'Une coupure internet généralisée aurait été ordonnée dans tout le Nord du Cameroun.',
    verdict: 'impossible-a-verifier',
    sources: [
      { label: 'Déclarations officielles ART — communiqué du 22 mars 2026' },
      { label: 'Rapport technique agrégateur — données partielles' },
    ],
    summary:
      "Les signalements utilisateurs sont contradictoires et aucune source indépendante ne permet de confirmer l'étendue ni la durée d'une éventuelle restriction.",
    explanation:
      "Plusieurs publications sur les réseaux sociaux évoquent des difficultés de connexion dans certaines localités. L'ART a reconnu des incidents techniques localisés sans confirmer une coupure nationale. En l'absence de données réseau consolidées et vérifiables, la rédaction ne peut pas trancher.",
    publishedDate: '2026-03-22',
    tags: ['Télécoms', 'Rumeur', 'Nord'],
  },
];
