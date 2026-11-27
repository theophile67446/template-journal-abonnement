'use strict';

// ============================================================
// MANDATS GOUVERNEMENTAUX — DONNÉES COHÉRENTES
// Sources croisées : government-post-history.js + web
// ============================================================
// Règles de cohérence :
// - Chaque _personalitySlug doit correspondre à une personnalité
//   existante (actuelle ou historique)
// - Les dates sont au format ISO (YYYY-MM-DD)
// - isCurrent=true uniquement si le mandat est en cours
// ============================================================

module.exports = [
  // ═══════════════════════════════════════════════════════════
  // MANDATS ACTUELS (isCurrent = true)
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'paul-biya-president',
    _personalitySlug: 'paul-biya',
    _functionId: 'president',
    startDate: '1982-11-06',
    startLabel: 'Depuis le 6 novembre 1982',
    context: 'Accession à la présidence suite à la démission d\'Ahmadou Ahidjo.',
    isCurrent: true
  },
  {
    mandateId: 'ferdinand-ngoh-ngoh-sgpr',
    _personalitySlug: 'ferdinand-ngoh-ngoh',
    _functionId: 'sgpr',
    startDate: '2011-12-09',
    startLabel: 'Depuis le 9 décembre 2011',
    context: 'Nomination au secrétariat général de la Présidence.',
    isCurrent: true
  },
  {
    mandateId: 'samuel-mvondo-ayolo-cabinet',
    _personalitySlug: 'samuel-mvondo-ayolo',
    _functionId: 'directeur-cabinet-civil',
    startDate: '2018-03-02',
    startLabel: 'Depuis le 2 mars 2018',
    context: 'Nomination au Cabinet civil de la Présidence.',
    isCurrent: true
  },
  {
    mandateId: 'joseph-beti-assomo-defense',
    _personalitySlug: 'joseph-beti-assomo',
    _functionId: 'ministre-delegue-defense',
    startDate: '2015-10-02',
    startLabel: 'Depuis le 2 octobre 2015',
    context: 'Nomination au portefeuille de la Défense.',
    isCurrent: true
  },
  {
    mandateId: 'francois-wakata-bolvine-relations',
    _personalitySlug: 'francois-wakata-bolvine',
    _functionId: 'ministre-delegue-relations-assemblees',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'rose-gwari-mbah-controle',
    _personalitySlug: 'rose-gwari-mbah-acha-fomundang',
    _functionId: 'ministre-delegue-controle-etat',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'ibrahim-talba-malla-marches',
    _personalitySlug: 'ibrahim-talba-malla',
    _functionId: 'ministre-delegue-marches-publics',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'joseph-dion-ngute-prime-minister',
    _personalitySlug: 'joseph-dion-ngute',
    _functionId: 'prime-minister',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination à la tête du Gouvernement.',
    isCurrent: true
  },
  {
    mandateId: 'louis-paul-motaze-finance',
    _personalitySlug: 'louis-paul-motaze',
    _functionId: 'finance',
    startDate: '2018-03-02',
    startLabel: 'Depuis le 2 mars 2018',
    context: 'Remaniement ministériel, succession à Alamine Ousmane Mey.',
    isCurrent: true
  },
  {
    mandateId: 'alamine-ousmane-mey-economy',
    _personalitySlug: 'alamine-ousmane-mey',
    _functionId: 'economy-planning',
    startDate: '2018-03-02',
    startLabel: 'Depuis le 2 mars 2018',
    context: 'Changement de portefeuille des Finances vers l\'Économie.',
    isCurrent: true
  },
  {
    mandateId: 'luc-magloire-mbarga-atangana-trade',
    _personalitySlug: 'luc-magloire-mbarga-atangana',
    _functionId: 'trade',
    startDate: '2004-12-08',
    startLabel: 'Depuis le 8 décembre 2004',
    context: 'Portefeuille durable au Commerce.',
    isCurrent: true
  },
  {
    mandateId: 'gabriel-dodo-ndonke-mines',
    _personalitySlug: 'gabriel-dodo-ndonke',
    _functionId: 'mines-industrie',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'jean-ernest-massena-ngalle-transport',
    _personalitySlug: 'jean-ernest-massena-ngalle-bibehe',
    _functionId: 'transport',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'emmanuel-nganou-djoumessi-travaux',
    _personalitySlug: 'emmanuel-nganou-djoumessi',
    _functionId: 'travaux-publics',
    startDate: '2018-03-02',
    startLabel: 'Depuis le 2 mars 2018',
    context: 'Nomination aux Travaux publics.',
    isCurrent: true
  },
  {
    mandateId: 'gaston-eloundou-essomba-eau',
    _personalitySlug: 'gaston-eloundou-essomba',
    _functionId: 'eau-energie',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'gabriel-mbairobe-agriculture',
    _personalitySlug: 'gabriel-mbairobe',
    _functionId: 'agriculture',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'dr-taiga-elevage',
    _personalitySlug: 'dr-taiga',
    _functionId: 'elevage-peche',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'jules-doret-ndongo-forets',
    _personalitySlug: 'jules-doret-ndongo',
    _functionId: 'forets-faune',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'celestine-ketcha-courtes-habitat',
    _personalitySlug: 'celestine-ketcha-courtes',
    _functionId: 'habitat-urbain',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'minette-libom-li-likeng-postes',
    _personalitySlug: 'minette-libom-li-likeng',
    _functionId: 'postes-telecoms',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'achille-bassilekin-pme',
    _personalitySlug: 'achille-bassilekin-iii',
    _functionId: 'pme-artisanat',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'paul-atanga-nji-territorial',
    _personalitySlug: 'paul-atanga-nji',
    _functionId: 'territorial-admin',
    startDate: '2018-03-02',
    startLabel: 'Depuis le 2 mars 2018',
    context: 'Remaniement ministériel.',
    isCurrent: true
  },
  {
    mandateId: 'georges-elanga-obam-decentralisation',
    _personalitySlug: 'georges-elanga-obam',
    _functionId: 'decentralisation',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'henri-eyebe-ayissi-domaines',
    _personalitySlug: 'henri-eyebe-ayissi',
    _functionId: 'domaines-fonciers',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'jacques-fame-ndongo-higher-ed',
    _personalitySlug: 'jacques-fame-ndongo',
    _functionId: 'higher-education',
    startDate: '2004-12-08',
    startLabel: 'Depuis le 8 décembre 2004',
    context: 'Portefeuille durable à l\'Enseignement supérieur.',
    isCurrent: true
  },
  {
    mandateId: 'laurent-serge-etoundi-education',
    _personalitySlug: 'laurent-serge-etoundi-ngoa',
    _functionId: 'education-base',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'pauline-egbe-nalova-secondaires',
    _personalitySlug: 'pauline-egbe-nalova-lyonga',
    _functionId: 'enseignements-secondaires',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'malachie-manaouda-sante',
    _personalitySlug: 'malachie-manaouda',
    _functionId: 'sante-publique',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'issa-tchiroma-emploi',
    _personalitySlug: 'issa-tchiroma-bakary',
    _functionId: 'emploi-formation',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'joseph-anderson-le-fonction',
    _personalitySlug: 'joseph-anderson-le',
    _functionId: 'fonction-publique',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'gregoire-owona-travail',
    _personalitySlug: 'gregoire-owona',
    _functionId: 'travail-securite-sociale',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'pauline-irene-kendeck-affaires',
    _personalitySlug: 'pauline-irene-kendeck',
    _functionId: 'affaires-sociales',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'marie-therese-abena-femme',
    _personalitySlug: 'marie-therese-abena-ondoa',
    _functionId: 'promotion-femme',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'mounouna-foutsou-jeunesse',
    _personalitySlug: 'mounouna-foutsou',
    _functionId: 'jeunesse-education-civique',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'narcisse-mouelle-kombi-sports',
    _personalitySlug: 'narcisse-mouelle-kombi',
    _functionId: 'sports',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Réaffectation de la Culture aux Sports.',
    isCurrent: true
  },
  {
    mandateId: 'lejeune-mbella-mbella-external',
    _personalitySlug: 'lejeune-mbella-mbella',
    _functionId: 'external-relations',
    startDate: '2015-10-02',
    startLabel: 'Depuis le 2 octobre 2015',
    context: 'Nomination à la diplomatie camerounaise.',
    isCurrent: true
  },
  {
    mandateId: 'laurent-esso-justice',
    _personalitySlug: 'laurent-esso',
    _functionId: 'justice',
    startDate: '2011-12-09',
    startLabel: 'Depuis le 9 décembre 2011',
    context: 'Nomination à la Justice.',
    isCurrent: true
  },
  {
    mandateId: 'rene-emmanuel-sadi-communication',
    _personalitySlug: 'rene-emmanuel-sadi',
    _functionId: 'communication',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },
  {
    mandateId: 'pierre-ismael-bidoung-culture',
    _personalitySlug: 'pierre-ismael-bidoung-mkpatt',
    _functionId: 'arts-culture',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Réaffectation des Sports à la Culture.',
    isCurrent: true
  },
  {
    mandateId: 'bello-bouba-tourisme',
    _personalitySlug: 'bello-bouba-maigari',
    _functionId: 'tourisme-loisirs',
    startDate: '2011-12-09',
    startLabel: 'Depuis le 9 décembre 2011',
    context: 'Nomination au Tourisme.',
    isCurrent: true
  },
  {
    mandateId: 'pierre-hele-environnement',
    _personalitySlug: 'pierre-hele',
    _functionId: 'environnement',
    startDate: '2004-12-08',
    startLabel: 'Depuis le 8 décembre 2004',
    context: 'Portefeuille durable à l\'Environnement.',
    isCurrent: true
  },
  {
    mandateId: 'madeleine-tchuinte-recherche',
    _personalitySlug: 'madeleine-tchuinte',
    _functionId: 'recherche-innovation',
    startDate: '2019-01-04',
    startLabel: 'Depuis le 4 janvier 2019',
    context: 'Nomination dans le gouvernement Dion Ngute.',
    isCurrent: true
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — PRÉSIDENCE
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'ahmadou-ahidjo-president',
    _personalitySlug: 'ahmadou-ahidjo',
    _functionId: 'president',
    startDate: '1960-01-01',
    endDate: '1982-11-06',
    startLabel: '1er janvier 1960',
    endLabel: '6 novembre 1982',
    context: 'Premier président de la République du Cameroun, père de l\'indépendance.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — PRIMATURE
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'paul-biya-pm',
    _personalitySlug: 'paul-biya',
    _functionId: 'prime-minister',
    startDate: '1975-06-30',
    endDate: '1982-11-06',
    startLabel: '30 juin 1975',
    endLabel: '6 novembre 1982',
    context: 'Premier ministre sous Ahmadou Ahidjo avant son accession à la présidence.',
    isCurrent: false
  },
  {
    mandateId: 'bello-bouba-maigari-pm',
    _personalitySlug: 'bello-bouba-maigari',
    _functionId: 'prime-minister',
    startDate: '1982-11-06',
    endDate: '1983-08-22',
    startLabel: '6 novembre 1982',
    endLabel: '22 août 1983',
    context: 'Premier Premier ministre nommé par Paul Biya.',
    isCurrent: false
  },
  {
    mandateId: 'luc-ayang-pm',
    _personalitySlug: 'luc-ayang',
    _functionId: 'prime-minister',
    startDate: '1983-08-22',
    endDate: '1984-01-25',
    startLabel: '22 août 1983',
    endLabel: '25 janvier 1984',
    context: 'Transition ; poste supprimé après son départ.',
    isCurrent: false
  },
  {
    mandateId: 'sadou-hayatou-pm',
    _personalitySlug: 'sadou-hayatou',
    _functionId: 'prime-minister',
    startDate: '1991-04-26',
    endDate: '1992-04-09',
    startLabel: '26 avril 1991',
    endLabel: '9 avril 1992',
    context: 'Premier ministre de transition pendant les années de crise.',
    isCurrent: false
  },
  {
    mandateId: 'simon-achidi-achu-pm',
    _personalitySlug: 'simon-achidi-achu',
    _functionId: 'prime-minister',
    startDate: '1992-04-09',
    endDate: '1996-09-19',
    startLabel: '9 avril 1992',
    endLabel: '19 septembre 1996',
    context: 'Premier ministre du multipartisme.',
    isCurrent: false
  },
  {
    mandateId: 'peter-mafany-musonge-pm',
    _personalitySlug: 'peter-mafany-musonge',
    _functionId: 'prime-minister',
    startDate: '1996-09-19',
    endDate: '2004-12-08',
    startLabel: '19 septembre 1996',
    endLabel: '8 décembre 2004',
    context: 'Longévité record à la Primature à l\'époque (8 ans).',
    isCurrent: false
  },
  {
    mandateId: 'ephraim-inoni-pm',
    _personalitySlug: 'ephraim-inoni',
    _functionId: 'prime-minister',
    startDate: '2004-12-08',
    endDate: '2009-06-30',
    startLabel: '8 décembre 2004',
    endLabel: '30 juin 2009',
    context: 'Premier ministre originaire des régions anglophones.',
    isCurrent: false
  },
  {
    mandateId: 'philemon-yang-pm',
    _personalitySlug: 'philemon-yang',
    _functionId: 'prime-minister',
    startDate: '2009-06-30',
    endDate: '2019-01-04',
    startLabel: '30 juin 2009',
    endLabel: '4 janvier 2019',
    context: 'Record absolu de longévité à la Primature (9 ans et demi).',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — SGPR
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'sadou-hayatou-sgpr',
    _personalitySlug: 'sadou-hayatou',
    _functionId: 'sgpr',
    startDate: '1990-12-07',
    endDate: '1991-04-26',
    startLabel: '7 décembre 1990',
    endLabel: '26 avril 1991',
    context: 'SGPR avant son passage à la Primature.',
    isCurrent: false
  },
  {
    mandateId: 'joseph-owona-sgpr',
    _personalitySlug: 'joseph-owona',
    _functionId: 'sgpr',
    startDate: '1992-04-09',
    endDate: '1994-07-21',
    startLabel: '9 avril 1992',
    endLabel: '21 juillet 1994',
    context: 'Ancien ministre de l\'Enseignement supérieur.',
    isCurrent: false
  },
  {
    mandateId: 'marafa-hamidou-yaya-sgpr',
    _personalitySlug: 'marafa-hamidou-yaya',
    _functionId: 'sgpr',
    startDate: '1994-07-21',
    endDate: '2002-04-24',
    startLabel: '21 juillet 1994',
    endLabel: '24 avril 2002',
    context: 'Longévité remarquable au poste stratégique de SGPR.',
    isCurrent: false
  },
  {
    mandateId: 'jean-marie-atangana-mebara-sgpr',
    _personalitySlug: 'jean-marie-atangana-mebara',
    _functionId: 'sgpr',
    startDate: '2002-04-24',
    endDate: '2004-12-08',
    startLabel: '24 avril 2002',
    endLabel: '8 décembre 2004',
    context: 'Ancien ministre des Relations extérieures.',
    isCurrent: false
  },
  {
    mandateId: 'laurent-esso-sgpr',
    _personalitySlug: 'laurent-esso',
    _functionId: 'sgpr',
    startDate: '2004-12-08',
    endDate: '2011-12-09',
    startLabel: '8 décembre 2004',
    endLabel: '9 décembre 2011',
    context: 'SGPR avant son passage à la Justice.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — CABINET CIVIL
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'martin-belinga-eboutou-cabinet',
    _personalitySlug: 'martin-belinga-eboutou',
    _functionId: 'directeur-cabinet-civil',
    startDate: '2009-06-30',
    endDate: '2018-03-02',
    startLabel: '30 juin 2009',
    endLabel: '2 mars 2018',
    context: 'Directeur du Cabinet civil, figure influente de la présidence.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — DÉFENSE
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'philippe-menye-me-mve-defense',
    _personalitySlug: 'philippe-menye-me-mve',
    _functionId: 'ministre-delegue-defense',
    startDate: '1996-09-19',
    endDate: '1997-12-07',
    startLabel: '19 septembre 1996',
    endLabel: '7 décembre 1997',
    context: 'Premier MINDEF de l\'ère contemporaine.',
    isCurrent: false
  },
  {
    mandateId: 'amadou-ali-defense',
    _personalitySlug: 'amadou-ali',
    _functionId: 'ministre-delegue-defense',
    startDate: '1997-12-07',
    endDate: '2001-04-27',
    startLabel: '7 décembre 1997',
    endLabel: '27 avril 2001',
    context: 'Ancien SGPR, futur ministre de la Justice.',
    isCurrent: false
  },
  {
    mandateId: 'laurent-esso-defense',
    _personalitySlug: 'laurent-esso',
    _functionId: 'ministre-delegue-defense',
    startDate: '2001-04-27',
    endDate: '2004-12-08',
    startLabel: '27 avril 2001',
    endLabel: '8 décembre 2004',
    context: 'Passage par la Défense avant le SGPR.',
    isCurrent: false
  },
  {
    mandateId: 'remy-ze-meka-defense',
    _personalitySlug: 'remy-ze-meka',
    _functionId: 'ministre-delegue-defense',
    startDate: '2004-12-08',
    endDate: '2009-06-30',
    startLabel: '8 décembre 2004',
    endLabel: '30 juin 2009',
    context: 'Modernisation des Forces armées camerounaises.',
    isCurrent: false
  },
  {
    mandateId: 'edgar-alain-mebe-ngoo-defense',
    _personalitySlug: 'edgar-alain-mebe-ngoo',
    _functionId: 'ministre-delegue-defense',
    startDate: '2009-06-30',
    endDate: '2015-10-02',
    startLabel: '30 juin 2009',
    endLabel: '2 octobre 2015',
    context: 'Muté aux Transports lors du remaniement de 2015.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — FINANCES
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'sadou-hayatou-finance',
    _personalitySlug: 'sadou-hayatou',
    _functionId: 'finance',
    startDate: '1987-12-04',
    endDate: '1988-05-16',
    startLabel: '4 décembre 1987',
    endLabel: '16 mai 1988',
    context: 'Ancien ministre des Finances avant la Primature.',
    isCurrent: false
  },
  {
    mandateId: 'justin-ndioro-finance',
    _personalitySlug: 'justin-ndioro',
    _functionId: 'finance',
    startDate: '1991-04-26',
    endDate: '1992-04-09',
    startLabel: '26 avril 1991',
    endLabel: '9 avril 1992',
    context: 'Période de crise économique.',
    isCurrent: false
  },
  {
    mandateId: 'michel-mevaa-meboutou-finance',
    _personalitySlug: 'michel-mevaa-meboutou',
    _functionId: 'finance',
    startDate: '2001-04-27',
    endDate: '2004-12-08',
    startLabel: '27 avril 2001',
    endLabel: '8 décembre 2004',
    context: 'Période de transition économique.',
    isCurrent: false
  },
  {
    mandateId: 'polycarpe-abah-abah-finance',
    _personalitySlug: 'polycarpe-abah-abah',
    _functionId: 'finance',
    startDate: '2004-12-08',
    endDate: '2007-09-07',
    startLabel: '8 décembre 2004',
    endLabel: '7 septembre 2007',
    context: 'Atteinte du point d\'achèvement PPTE en 2006.',
    isCurrent: false
  },
  {
    mandateId: 'essimi-menye-finance',
    _personalitySlug: 'essimi-menye',
    _functionId: 'finance',
    startDate: '2007-09-07',
    endDate: '2011-12-09',
    startLabel: '7 septembre 2007',
    endLabel: '9 décembre 2011',
    context: 'Lancement du premier emprunt obligataire en 2010.',
    isCurrent: false
  },
  {
    mandateId: 'alamine-ousmane-mey-finance',
    _personalitySlug: 'alamine-ousmane-mey',
    _functionId: 'finance',
    startDate: '2011-12-09',
    endDate: '2018-03-02',
    startLabel: '9 décembre 2011',
    endLabel: '2 mars 2018',
    context: 'Budget-programme et croissance à 5%.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — RELATIONS EXTÉRIEURES
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'jacques-roger-booh-booh-external',
    _personalitySlug: 'jacques-roger-booh-booh',
    _functionId: 'external-relations',
    startDate: '1992-04-09',
    endDate: '1997-12-07',
    startLabel: '9 avril 1992',
    endLabel: '7 décembre 1997',
    context: 'Ancien représentant de l\'ONU au Rwanda.',
    isCurrent: false
  },
  {
    mandateId: 'francois-xavier-ngoubeyou-external',
    _personalitySlug: 'francois-xavier-ngoubeyou',
    _functionId: 'external-relations',
    startDate: '2001-04-27',
    endDate: '2004-12-08',
    startLabel: '27 avril 2001',
    endLabel: '8 décembre 2004',
    context: 'Diplomate de carrière.',
    isCurrent: false
  },
  {
    mandateId: 'laurent-esso-external',
    _personalitySlug: 'laurent-esso',
    _functionId: 'external-relations',
    startDate: '2004-12-08',
    endDate: '2006-09-22',
    startLabel: '8 décembre 2004',
    endLabel: '22 septembre 2006',
    context: 'Passage éclair à la diplomatie.',
    isCurrent: false
  },
  {
    mandateId: 'jean-marie-atangana-mebara-external',
    _personalitySlug: 'jean-marie-atangana-mebara',
    _functionId: 'external-relations',
    startDate: '2006-09-22',
    endDate: '2007-09-07',
    startLabel: '22 septembre 2006',
    endLabel: '7 septembre 2007',
    context: 'Ancien SGPR.',
    isCurrent: false
  },
  {
    mandateId: 'henri-eyebe-ayissi-external',
    _personalitySlug: 'henri-eyebe-ayissi',
    _functionId: 'external-relations',
    startDate: '2007-09-07',
    endDate: '2011-12-09',
    startLabel: '7 septembre 2007',
    endLabel: '9 décembre 2011',
    context: 'Ancien ministre de l\'Urbanisme.',
    isCurrent: false
  },
  {
    mandateId: 'pierre-moukoko-mbonjo-external',
    _personalitySlug: 'pierre-moukoko-mbonjo',
    _functionId: 'external-relations',
    startDate: '2011-12-09',
    endDate: '2015-10-02',
    startLabel: '9 décembre 2011',
    endLabel: '2 octobre 2015',
    context: 'Ancien ministre de la Communication.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — ADMINISTRATION TERRITORIALE
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'gilbert-andze-tsoungui-minat',
    _personalitySlug: 'gilbert-andze-tsoungui',
    _functionId: 'territorial-admin',
    startDate: '1990-12-07',
    endDate: '1992-04-09',
    startLabel: '7 décembre 1990',
    endLabel: '9 avril 1992',
    context: 'Vice-Premier ministre chargé du MINAT.',
    isCurrent: false
  },
  {
    mandateId: 'samson-ename-ename-minat',
    _personalitySlug: 'samson-ename-ename',
    _functionId: 'territorial-admin',
    startDate: '1996-09-19',
    endDate: '1997-12-07',
    startLabel: '19 septembre 1996',
    endLabel: '7 décembre 1997',
    context: 'Passage éclair au MINAT.',
    isCurrent: false
  },
  {
    mandateId: 'marafa-hamidou-yaya-minat',
    _personalitySlug: 'marafa-hamidou-yaya',
    _functionId: 'territorial-admin',
    startDate: '2002-04-24',
    endDate: '2011-12-09',
    startLabel: '24 avril 2002',
    endLabel: '9 décembre 2011',
    context: 'Dix ans au MINAT ; écarté en 2011, condamné en 2012.',
    isCurrent: false
  },
  {
    mandateId: 'rene-emmanuel-sadi-minat',
    _personalitySlug: 'rene-emmanuel-sadi',
    _functionId: 'territorial-admin',
    startDate: '2011-12-09',
    endDate: '2018-03-02',
    startLabel: '9 décembre 2011',
    endLabel: '2 mars 2018',
    context: 'Ancien SG adjoint de la présidence.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — JUSTICE
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'laurent-esso-justice-old',
    _personalitySlug: 'laurent-esso',
    _functionId: 'justice',
    startDate: '1996-09-19',
    endDate: '2000-03-18',
    startLabel: '19 septembre 1996',
    endLabel: '18 mars 2000',
    context: 'Premier passage au ministère de la Justice.',
    isCurrent: false
  },
  {
    mandateId: 'robert-mbella-mbappe-justice',
    _personalitySlug: 'robert-mbella-mbappe',
    _functionId: 'justice',
    startDate: '2000-03-18',
    endDate: '2001-04-27',
    startLabel: '18 mars 2000',
    endLabel: '27 avril 2001',
    context: 'Magistrat de formation.',
    isCurrent: false
  },
  {
    mandateId: 'amadou-ali-justice',
    _personalitySlug: 'amadou-ali',
    _functionId: 'justice',
    startDate: '2001-04-27',
    endDate: '2011-12-09',
    startLabel: '27 avril 2001',
    endLabel: '9 décembre 2011',
    context: 'Vice-Premier ministre chargé de la Justice.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — COMMUNICATION
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'augustin-kontchou-kouomegni-communication',
    _personalitySlug: 'augustin-kontchou-kouomegni',
    _functionId: 'communication',
    startDate: '1990-12-07',
    endDate: '1992-04-09',
    startLabel: '7 décembre 1990',
    endLabel: '9 avril 1992',
    context: 'Ministre de l\'Information et de la Culture.',
    isCurrent: false
  },
  {
    mandateId: 'rene-ze-nguele-communication',
    _personalitySlug: 'rene-ze-nguele',
    _functionId: 'communication',
    startDate: '1997-12-07',
    endDate: '2000-03-18',
    startLabel: '7 décembre 1997',
    endLabel: '18 mars 2000',
    context: 'Période de transition.',
    isCurrent: false
  },
  {
    mandateId: 'jacques-fame-ndongo-communication',
    _personalitySlug: 'jacques-fame-ndongo',
    _functionId: 'communication',
    startDate: '2000-03-18',
    endDate: '2004-12-08',
    startLabel: '18 mars 2000',
    endLabel: '8 décembre 2004',
    context: 'Avant son passage à l\'Enseignement supérieur.',
    isCurrent: false
  },
  {
    mandateId: 'ebenezer-njoh-mouelle-communication',
    _personalitySlug: 'ebenezer-njoh-mouelle',
    _functionId: 'communication',
    startDate: '2004-12-08',
    endDate: '2006-09-22',
    startLabel: '8 décembre 2004',
    endLabel: '22 septembre 2006',
    context: 'Homme de médias.',
    isCurrent: false
  },
  {
    mandateId: 'jean-pierre-biyiti-bi-essam-communication',
    _personalitySlug: 'jean-pierre-biyiti-bi-essam',
    _functionId: 'communication',
    startDate: '2007-09-07',
    endDate: '2011-12-09',
    startLabel: '7 septembre 2007',
    endLabel: '9 décembre 2011',
    context: 'Technocrate de la communication.',
    isCurrent: false
  },
  {
    mandateId: 'issa-tchiroma-communication-old',
    _personalitySlug: 'issa-tchiroma-bakary',
    _functionId: 'communication',
    startDate: '2011-12-09',
    endDate: '2019-01-04',
    startLabel: '9 décembre 2011',
    endLabel: '4 janvier 2019',
    context: 'Porte-parole historique du gouvernement.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — CULTURE / SPORTS
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'augustin-kontchou-kouomegni-culture',
    _personalitySlug: 'augustin-kontchou-kouomegni',
    _functionId: 'arts-culture',
    startDate: '1990-12-07',
    endDate: '1992-04-09',
    startLabel: '7 décembre 1990',
    endLabel: '9 avril 1992',
    context: 'Ministre de l\'Information et de la Culture.',
    isCurrent: false
  },
  {
    mandateId: 'ferdinand-leopold-oyono-culture',
    _personalitySlug: 'ferdinand-leopold-oyono',
    _functionId: 'arts-culture',
    startDate: '2004-12-08',
    endDate: '2006-09-22',
    startLabel: '8 décembre 2004',
    endLabel: '22 septembre 2006',
    context: 'Écrivain de renommée mondiale.',
    isCurrent: false
  },
  {
    mandateId: 'ama-tutu-muna-culture',
    _personalitySlug: 'ama-tutu-muna',
    _functionId: 'arts-culture',
    startDate: '2007-09-07',
    endDate: '2015-10-02',
    startLabel: '7 septembre 2007',
    endLabel: '2 octobre 2015',
    context: 'Ministre de la Culture pendant 8 ans.',
    isCurrent: false
  },
  {
    mandateId: 'narcisse-mouelle-kombi-culture',
    _personalitySlug: 'narcisse-mouelle-kombi',
    _functionId: 'arts-culture',
    startDate: '2015-10-02',
    endDate: '2019-01-04',
    startLabel: '2 octobre 2015',
    endLabel: '4 janvier 2019',
    context: 'Premier portefeuille culturel avant les Sports.',
    isCurrent: false
  },
  {
    mandateId: 'augustin-edzoa-sports',
    _personalitySlug: 'augustin-edzoa',
    _functionId: 'sports',
    startDate: '2004-12-08',
    endDate: '2007-09-07',
    startLabel: '8 décembre 2004',
    endLabel: '7 septembre 2007',
    context: 'Homme politique influent.',
    isCurrent: false
  },
  {
    mandateId: 'pierre-ismael-bidoung-sports',
    _personalitySlug: 'pierre-ismael-bidoung-mkpatt',
    _functionId: 'sports',
    startDate: '2015-10-02',
    endDate: '2019-01-04',
    startLabel: '2 octobre 2015',
    endLabel: '4 janvier 2019',
    context: 'Ministre des Sports avant réaffectation à la Culture.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — TRANSPORTS / TRAVAUX PUBLICS
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'dakole-daissala-transport',
    _personalitySlug: 'dakole-daissala',
    _functionId: 'transport',
    startDate: '2004-12-08',
    endDate: '2007-09-07',
    startLabel: '8 décembre 2004',
    endLabel: '7 septembre 2007',
    context: 'Homme politique du Nord.',
    isCurrent: false
  },
  {
    mandateId: 'edgar-alain-mebe-ngoo-transport',
    _personalitySlug: 'edgar-alain-mebe-ngoo',
    _functionId: 'transport',
    startDate: '2015-10-02',
    endDate: '2019-01-04',
    startLabel: '2 octobre 2015',
    endLabel: '4 janvier 2019',
    context: 'Ancien ministre de la Défense.',
    isCurrent: false
  },
  {
    mandateId: 'bernard-messengue-avom-travaux',
    _personalitySlug: 'bernard-messengue-avom',
    _functionId: 'travaux-publics',
    startDate: '2004-12-08',
    endDate: '2018-03-02',
    startLabel: '8 décembre 2004',
    endLabel: '2 mars 2018',
    context: 'Plus de 13 ans aux Travaux publics.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — SANTÉ
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'urbain-olanguena-awono-sante',
    _personalitySlug: 'urbain-olanguena-awono',
    _functionId: 'sante-publique',
    startDate: '2004-12-08',
    endDate: '2007-09-07',
    startLabel: '8 décembre 2004',
    endLabel: '7 septembre 2007',
    context: 'Médecin engagé dans la lutte contre le VIH/SIDA.',
    isCurrent: false
  },
  {
    mandateId: 'andre-mama-fouda-sante',
    _personalitySlug: 'andre-mama-fouda',
    _functionId: 'sante-publique',
    startDate: '2007-09-07',
    endDate: '2019-01-04',
    startLabel: '7 septembre 2007',
    endLabel: '4 janvier 2019',
    context: 'Plus de 11 ans au ministère de la Santé.',
    isCurrent: false
  },

  // ═══════════════════════════════════════════════════════════
  // MANDATS HISTORIQUES — ÉCONOMIE / POSTES
  // ═══════════════════════════════════════════════════════════
  {
    mandateId: 'louis-paul-motaze-economy-old',
    _personalitySlug: 'louis-paul-motaze',
    _functionId: 'economy-planning',
    startDate: '2007-09-07',
    endDate: '2018-03-02',
    startLabel: '7 septembre 2007',
    endLabel: '2 mars 2018',
    context: 'Ancien SG des services du Premier ministre.',
    isCurrent: false
  },
  {
    mandateId: 'bello-bouba-maigari-postes',
    _personalitySlug: 'bello-bouba-maigari',
    _functionId: 'postes-telecoms',
    startDate: '2004-12-08',
    endDate: '2011-12-09',
    startLabel: '8 décembre 2004',
    endLabel: '9 décembre 2011',
    context: 'Ministre d\'État aux Postes et Télécoms.',
    isCurrent: false
  }
];
