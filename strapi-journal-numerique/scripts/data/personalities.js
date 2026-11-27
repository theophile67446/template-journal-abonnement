'use strict';

// Generic "personalities" content type (Suivi de personnalités).
// Mirrors next-journal-numerique/lib/governmentData.ts but keeps slimmer payload.

module.exports = [
  { slug: 'paul-biya', name: 'Paul BIYA', role: 'Président de la République du Cameroun', category: 'politique', bio: 'Chef de l\'État camerounais depuis 1982. Profil central de la continuité institutionnelle.', articlesCount: 342, views: 45200, tags: ['Présidence', 'Institution'] },
  { slug: 'ferdinand-ngoh-ngoh', name: 'Ferdinand NGOH NGOH', role: "Ministre d'État, Secrétaire général de la Présidence", category: 'politique', bio: "Secrétaire général de la Présidence, en charge de la coordination administrative de l'exécutif.", articlesCount: 124, views: 18400, tags: ['Présidence', 'Coordination'] },
  { slug: 'joseph-dion-ngute', name: 'Joseph DION NGUTE', role: 'Premier ministre, chef du Gouvernement', category: 'politique', bio: "Premier ministre depuis le 4 janvier 2019.", articlesCount: 187, views: 28700, tags: ['Primature', 'Gouvernement'] },
  { slug: 'louis-paul-motaze', name: 'Louis Paul MOTAZE', role: 'Ministre des Finances', category: 'economie', bio: 'Pilote des Finances depuis le 2 mars 2018.', articlesCount: 98, views: 15800, tags: ['Budget', 'Finances'] },
  { slug: 'alamine-ousmane-mey', name: 'Alamine OUSMANE MEY', role: "Ministre de l'Économie, de la Planification", category: 'economie', bio: 'Ancien Ministre des Finances, à la tête du MINEPAT depuis 2018.', articlesCount: 64, views: 12100, tags: ['Planification', 'Développement'] },
  { slug: 'samuel-eto-o', name: 'Samuel ETO\'O FILS', role: 'Président de la Fédération Camerounaise de Football', category: 'sports', bio: "Légende du football africain, président de la Fécafoot depuis 2021.", articlesCount: 156, views: 38900, tags: ['Football', 'Fécafoot'] },
  { slug: 'achille-mbembe', name: 'Achille MBEMBÉ', role: 'Philosophe & Historien', category: 'societe', bio: "Penseur de la décolonisation et figure intellectuelle majeure du Cameroun.", articlesCount: 47, views: 12800, tags: ['Philosophie', 'Académique'] },
  { slug: 'francoise-mbango', name: 'Françoise MBANGO ÉTONÉ', role: 'Championne olympique', category: 'sports', bio: 'Double championne olympique du triple saut (Athènes 2004, Pékin 2008).', articlesCount: 28, views: 8400, tags: ['Athlétisme', 'JO'] },
];
