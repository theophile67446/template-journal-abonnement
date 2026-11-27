'use strict';

// ============================================================
// HISTORIQUE DES GRANDS POSTES DU GOUVERNEMENT CAMEROUNAIS
// Sources : Osidimbea, ActuCameroun, Wikipedia, Investir au Cameroun
// Date de compilation : juin 2026
// ============================================================
// Structure : chaque clé correspond à un functionId existant dans
// government-functions.js. Les occupants sont listés par ordre
// chronologique croissant (du plus ancien au plus récent).
// ============================================================

module.exports = {
  // ============================================================
  // PRÉSIDENCE
  // ============================================================
  president: [
    {
      name: 'Ahmadou Ahidjo',
      slug: 'ahmadou-ahidjo',
      startDate: '1960-01-01',
      endDate: '1982-11-06',
      period: '1960 — 1982',
      note: 'Père de l\'indépendance, premier Président de la République'
    },
    {
      name: 'Paul Biya',
      slug: 'paul-biya',
      startDate: '1982-11-06',
      period: '1982 — aujourd\'hui',
      note: 'Plus ancien chef d\'État en exercice au monde'
    }
  ],

  // ============================================================
  // PRIMATURE
  // ============================================================
  'prime-minister': [
    {
      name: 'Ahmadou Ahidjo',
      slug: 'paul-biya',
      startDate: '1958-02-20',
      endDate: '1960-05-15',
      period: 'fév. 1958 — mai 1960',
      note: 'Premier chef de gouvernement sous la tutelle française'
    },
    {
      name: 'Charles Assalé',
      slug: 'charles-assale',
      startDate: '1960-05-15',
      endDate: '1965-06-19',
      period: 'mai 1960 — juin 1965',
      note: 'Premier Premier ministre de la République fédérale'
    },
    {
      name: 'Vincent de Paul Ahanda',
      slug: 'vincent-de-paul-ahanda',
      startDate: '1965-06-19',
      endDate: '1965-11-20',
      period: 'juin 1965 — nov. 1965',
      note: 'Bref passage à la Primature'
    },
    {
      name: 'Simon Pierre Tchoungui',
      slug: 'simon-pierre-tchoungui',
      startDate: '1965-11-20',
      endDate: '1972-06-02',
      period: 'nov. 1965 — juin 1972',
      note: 'Dernière période fédérale ; poste supprimé en 1972'
    },
    {
      name: 'Paul Biya',
      slug: 'paul-biya',
      startDate: '1975-06-30',
      endDate: '1982-11-06',
      period: 'juin 1975 — nov. 1982',
      note: 'Premier ministre sous Ahidjo avant son accession à la présidence'
    },
    {
      name: 'Bello Bouba Maïgari',
      slug: 'bello-bouba-maigari',
      startDate: '1982-11-06',
      endDate: '1983-08-22',
      period: 'nov. 1982 — août 1983',
      note: 'Premier PM nommé par Paul Biya'
    },
    {
      name: 'Luc Ayang',
      slug: 'luc-ayang',
      startDate: '1983-08-22',
      endDate: '1984-01-25',
      period: 'août 1983 — janv. 1984',
      note: 'Transition ; poste supprimé de 1984 à 1991'
    },
    {
      name: 'Sadou Hayatou',
      slug: 'sadou-hayatou',
      startDate: '1991-04-26',
      endDate: '1992-04-09',
      period: 'avr. 1991 — avr. 1992',
      note: 'PM de transition pendant les années de crise'
    },
    {
      name: 'Simon Achidi Achu',
      slug: 'simon-achidi-achu',
      startDate: '1992-04-09',
      endDate: '1996-09-19',
      period: 'avr. 1992 — sept. 1996',
      note: 'Premier ministre du multipartisme'
    },
    {
      name: 'Peter Mafany Musonge',
      slug: 'peter-mafany-musonge',
      startDate: '1996-09-19',
      endDate: '2004-12-08',
      period: 'sept. 1996 — déc. 2004',
      note: 'Longévité record à la Primature à l\'époque'
    },
    {
      name: 'Ephraïm Inoni',
      slug: 'ephraim-inoni',
      startDate: '2004-12-08',
      endDate: '2009-06-30',
      period: 'déc. 2004 — juin 2009',
      note: 'Premier ministre originaire des régions anglophones'
    },
    {
      name: 'Philémon Yang',
      slug: 'philemon-yang',
      startDate: '2009-06-30',
      endDate: '2019-01-04',
      period: 'juin 2009 — janv. 2019',
      note: 'Record de longévité (9 ans)'
    },
    {
      name: 'Joseph Dion Ngute',
      slug: 'joseph-dion-ngute',
      startDate: '2019-01-04',
      period: 'janv. 2019 — aujourd\'hui',
      note: 'Premier ministre actuel'
    }
  ],

  // ============================================================
  // PRÉSIDENCE — SGPR
  // ============================================================
  sgpr: [
    {
      name: 'Sadou Hayatou',
      slug: 'sadou-hayatou',
      startDate: '1990-12-07',
      endDate: '1991-04-26',
      period: 'déc. 1990 — avr. 1991',
      note: 'SGPR avant son passage à la Primature'
    },
    {
      name: 'Joseph Owona',
      slug: 'joseph-owona',
      startDate: '1992-04-09',
      endDate: '1994-07-21',
      period: 'avr. 1992 — juill. 1994',
      note: 'Ancien ministre de l\'Enseignement supérieur'
    },
    {
      name: 'Marafa Hamidou Yaya',
      slug: 'marafa-hamidou-yaya',
      startDate: '1994-07-21',
      endDate: '2002-04-24',
      period: 'juill. 1994 — avr. 2002',
      note: 'Longévité remarquable au poste stratégique de SGPR'
    },
    {
      name: 'Jean-Marie Atangana Mebara',
      slug: 'jean-marie-atangana-mebara',
      startDate: '2002-04-24',
      endDate: '2004-12-08',
      period: 'avr. 2002 — déc. 2004',
      note: 'Ancien ministre des Relations extérieures'
    },
    {
      name: 'Laurent Esso',
      slug: 'laurent-esso',
      startDate: '2004-12-08',
      endDate: '2011-12-09',
      period: 'déc. 2004 — déc. 2011',
      note: 'SGPR avant son passage à la Justice'
    },
    {
      name: 'Ferdinand Ngoh Ngoh',
      slug: 'ferdinand-ngoh-ngoh',
      startDate: '2011-12-09',
      period: 'déc. 2011 — aujourd\'hui',
      note: 'SGPR actuel, promu ministre d\'État en 2019'
    }
  ],

  // ============================================================
  // PRÉSIDENCE — CABINET CIVIL
  // ============================================================
  'directeur-cabinet-civil': [
    {
      name: 'Martin Belinga Eboutou',
      slug: 'martin-belinga-eboutou',
      startDate: '1996-09-19',
      endDate: '1997-12-08',
      period: 'sept. 1996 — déc. 1997',
      note: 'Premier passage au Cabinet civil'
    },
    {
      name: 'Martin Belinga Eboutou',
      slug: 'martin-belinga-eboutou',
      startDate: '2009-06-30',
      endDate: '2018-03-02',
      period: 'juin 2009 — mars 2018',
      note: 'Second passage ; figure influente de la présidence'
    },
    {
      name: 'Samuel Mvondo Ayolo',
      slug: 'samuel-mvondo-ayolo',
      startDate: '2018-03-02',
      period: 'mars 2018 — aujourd\'hui',
      note: 'Directeur du Cabinet civil actuel'
    }
  ],

  // ============================================================
  // PRÉSIDENCE — DÉFENSE
  // ============================================================
  'ministre-delegue-defense': [
    {
      name: 'Philippe Menye Me Mve',
      slug: 'philippe-menye-me-mve',
      startDate: '1996-09-19',
      endDate: '1997-12-07',
      period: 'sept. 1996 — déc. 1997',
      note: 'Premier MINDEF de l\'ère contemporaine'
    },
    {
      name: 'Amadou Ali',
      slug: 'amadou-ali',
      startDate: '1997-12-07',
      endDate: '2001-04-27',
      period: 'déc. 1997 — avr. 2001',
      note: 'Ancien SGPR, futur ministre de la Justice'
    },
    {
      name: 'Laurent Esso',
      slug: 'laurent-esso',
      startDate: '2001-04-27',
      endDate: '2004-12-08',
      period: 'avr. 2001 — déc. 2004',
      note: 'Passage par la Défense avant le SGPR'
    },
    {
      name: 'Rémy Ze Meka',
      slug: 'remy-ze-meka',
      startDate: '2004-12-08',
      endDate: '2009-06-30',
      period: 'déc. 2004 — juin 2009',
      note: 'Période marquée par la modernisation des forces armées'
    },
    {
      name: 'Edgar Alain Mebe Ngo\'o',
      slug: 'edgar-alain-mebe-ngoo',
      startDate: '2009-06-30',
      endDate: '2015-10-02',
      period: 'juin 2009 — oct. 2015',
      note: 'Muté aux Transports lors du remaniement de 2015'
    },
    {
      name: 'Joseph Beti Assomo',
      slug: 'joseph-beti-assomo',
      startDate: '2015-10-02',
      period: 'oct. 2015 — aujourd\'hui',
      note: 'En poste pendant la guerre contre Boko Haram'
    }
  ],

  // ============================================================
  // FINANCES
  // ============================================================
  finance: [
    {
      name: 'Sadou Hayatou',
      slug: 'sadou-hayatou',
      startDate: '1987-12-04',
      endDate: '1988-05-16',
      period: 'déc. 1987 — mai 1988',
      note: 'Ancien ministre des Finances avant la Primature'
    },
    {
      name: 'Justin Ndioro',
      slug: 'justin-ndioro',
      startDate: '1991-04-26',
      endDate: '1992-04-09',
      period: 'avr. 1991 — avr. 1992',
      note: 'Période de crise économique'
    },
    {
      name: 'Michel Meva\'a M\'Eboutou',
      slug: 'michel-mevaa-meboutou',
      startDate: '2001-04-27',
      endDate: '2004-12-08',
      period: 'avr. 2001 — déc. 2004',
      note: 'Période de transition économique'
    },
    {
      name: 'Polycarpe Abah Abah',
      slug: 'polycarpe-abah-abah',
      startDate: '2004-12-08',
      endDate: '2007-09-07',
      period: 'déc. 2004 — sept. 2007',
      note: 'Atteinte du point d\'achèvement PPTE en 2006'
    },
    {
      name: 'Essimi Menye Lazare',
      slug: 'essimi-menye',
      startDate: '2007-09-07',
      endDate: '2011-12-09',
      period: 'sept. 2007 — déc. 2011',
      note: 'Lancement du premier emprunt obligataire en 2010'
    },
    {
      name: 'Alamine Ousmane Mey',
      slug: 'alamine-ousmane-mey',
      startDate: '2011-12-09',
      endDate: '2018-03-02',
      period: 'déc. 2011 — mars 2018',
      note: 'Budget-programme et croissance à 5%'
    },
    {
      name: 'Louis Paul Motaze',
      slug: 'louis-paul-motaze',
      startDate: '2018-03-02',
      period: 'mars 2018 — aujourd\'hui',
      note: 'Ministre des Finances actuel'
    }
  ],

  // ============================================================
  // RELATIONS EXTÉRIEURES
  // ============================================================
  'external-relations': [
    {
      name: 'Jacques Roger Booh Booh',
      slug: 'jacques-roger-booh-booh',
      startDate: '1992-04-09',
      endDate: '1997-12-07',
      period: 'avr. 1992 — déc. 1997',
      note: 'Ancien représentant de l\'ONU au Rwanda'
    },
    {
      name: 'François-Xavier Ngoubeyou',
      slug: 'francois-xavier-ngoubeyou',
      startDate: '2001-04-27',
      endDate: '2004-12-08',
      period: 'avr. 2001 — déc. 2004',
      note: 'Diplomate de carrière'
    },
    {
      name: 'Laurent Esso',
      slug: 'laurent-esso',
      startDate: '2004-12-08',
      endDate: '2006-09-22',
      period: 'déc. 2004 — sept. 2006',
      note: 'Passage éclair à la diplomatie'
    },
    {
      name: 'Jean-Marie Atangana Mebara',
      slug: 'jean-marie-atangana-mebara',
      startDate: '2006-09-22',
      endDate: '2007-09-07',
      period: 'sept. 2006 — sept. 2007',
      note: 'Ancien SGPR'
    },
    {
      name: 'Henri Eyebe Ayissi',
      slug: 'henri-eyebe-ayissi',
      startDate: '2007-09-07',
      endDate: '2011-12-09',
      period: 'sept. 2007 — déc. 2011',
      note: 'Ancien ministre de l\'Urbanisme'
    },
    {
      name: 'Pierre Moukoko Mbonjo',
      slug: 'pierre-moukoko-mbonjo',
      startDate: '2011-12-09',
      endDate: '2015-10-02',
      period: 'déc. 2011 — oct. 2015',
      note: 'Ancien ministre de la Communication'
    },
    {
      name: 'Lejeune Mbella Mbella',
      slug: 'lejeune-mbella-mbella',
      startDate: '2015-10-02',
      period: 'oct. 2015 — aujourd\'hui',
      note: 'Diplomate de carrière, docteur en relations internationales'
    }
  ],

  // ============================================================
  // ADMINISTRATION TERRITORIALE
  // ============================================================
  'territorial-admin': [
    {
      name: 'Gilbert Andze Tsoungui',
      slug: 'gilbert-andze-tsoungui',
      startDate: '1990-12-07',
      endDate: '1992-04-09',
      period: 'déc. 1990 — avr. 1992',
      note: 'Vice-Premier ministre chargé du MINAT'
    },
    {
      name: 'Samson Ename Ename',
      slug: 'samson-ename-ename',
      startDate: '1996-09-19',
      endDate: '1997-12-07',
      period: 'sept. 1996 — déc. 1997',
      note: 'Passage éclair au MINAT'
    },
    {
      name: 'Marafa Hamidou Yaya',
      slug: 'marafa-hamidou-yaya',
      startDate: '2002-04-24',
      endDate: '2011-12-09',
      period: 'avr. 2002 — déc. 2011',
      note: 'Dix ans au MINAT ; écarté en 2011, condamné en 2012'
    },
    {
      name: 'René Emmanuel Sadi',
      slug: 'rene-emmanuel-sadi',
      startDate: '2011-12-09',
      endDate: '2018-03-02',
      period: 'déc. 2011 — mars 2018',
      note: 'Ancien SG adjoint de la présidence'
    },
    {
      name: 'Paul Atanga Nji',
      slug: 'paul-atanga-nji',
      startDate: '2018-03-02',
      period: 'mars 2018 — aujourd\'hui',
      note: 'En poste pendant la crise anglophone'
    }
  ],

  // ============================================================
  // JUSTICE
  // ============================================================
  justice: [
    {
      name: 'Laurent Esso',
      slug: 'laurent-esso',
      startDate: '1996-09-19',
      endDate: '2000-03-18',
      period: 'sept. 1996 — mars 2000',
      note: 'Premier passage au ministère de la Justice'
    },
    {
      name: 'Robert Mbella Mbappe',
      slug: 'robert-mbella-mbappe',
      startDate: '2000-03-18',
      endDate: '2001-04-27',
      period: 'mars 2000 — avr. 2001',
      note: 'Magistrat de formation'
    },
    {
      name: 'Amadou Ali',
      slug: 'amadou-ali',
      startDate: '2001-04-27',
      endDate: '2011-12-09',
      period: 'avr. 2001 — déc. 2011',
      note: 'Vice-Premier ministre chargé de la Justice'
    },
    {
      name: 'Laurent Esso',
      slug: 'laurent-esso',
      startDate: '2011-12-09',
      period: 'déc. 2011 — aujourd\'hui',
      note: 'Retour à la Justice après le SGPR'
    }
  ],

  // ============================================================
  // COMMUNICATION
  // ============================================================
  communication: [
    {
      name: 'Augustin Kontchou Kouomegni',
      slug: 'augustin-kontchou-kouomegni',
      startDate: '1990-12-07',
      endDate: '1992-04-09',
      period: 'déc. 1990 — avr. 1992',
      note: 'Premier passage au ministère de la Communication'
    },
    {
      name: 'René Ze Nguélé',
      slug: 'rene-ze-nguele',
      startDate: '1997-12-07',
      endDate: '2000-03-18',
      period: 'déc. 1997 — mars 2000',
      note: 'Période de transition'
    },
    {
      name: 'Jacques Fame Ndongo',
      slug: 'jacques-fame-ndongo',
      startDate: '2000-03-18',
      endDate: '2004-12-08',
      period: 'mars 2000 — déc. 2004',
      note: 'Avant son passage à l\'Enseignement supérieur'
    },
    {
      name: 'Ebénézer Njoh Mouelle',
      slug: 'ebenezer-njoh-mouelle',
      startDate: '2004-12-08',
      endDate: '2006-09-22',
      period: 'déc. 2004 — sept. 2006',
      note: 'Homme de médias'
    },
    {
      name: 'Jean-Pierre Biyiti Bi Essam',
      slug: 'jean-pierre-biyiti-bi-essam',
      startDate: '2007-09-07',
      endDate: '2011-12-09',
      period: 'sept. 2007 — déc. 2011',
      note: 'Technocrate de la communication'
    },
    {
      name: 'Issa Tchiroma Bakary',
      slug: 'issa-tchiroma-bakary',
      startDate: '2011-12-09',
      endDate: '2019-01-04',
      period: 'déc. 2011 — janv. 2019',
      note: 'Porte-parole historique du gouvernement'
    },
    {
      name: 'René Emmanuel Sadi',
      slug: 'rene-emmanuel-sadi',
      startDate: '2019-01-04',
      period: 'janv. 2019 — aujourd\'hui',
      note: 'Porte-parole actuel du gouvernement'
    }
  ],

  // ============================================================
  // SPORTS
  // ============================================================
  sports: [
    {
      name: 'Augustin Edzoa',
      slug: 'augustin-edzoa',
      startDate: '2004-12-08',
      endDate: '2007-09-07',
      period: 'déc. 2004 — sept. 2007',
      note: 'Homme politique influent'
    },
    {
      name: 'Pierre Ismaël Bidoung Mkpatt',
      slug: 'pierre-ismael-bidoung-mkpatt',
      startDate: '2015-10-02',
      endDate: '2019-01-04',
      period: 'oct. 2015 — janv. 2019',
      note: 'Avant son passage à la Culture'
    },
    {
      name: 'Narcisse Mouelle Kombi',
      slug: 'narcisse-mouelle-kombi',
      startDate: '2019-01-04',
      period: 'janv. 2019 — aujourd\'hui',
      note: 'Ancien ministre de la Culture'
    }
  ],

  // ============================================================
  // ARTS ET CULTURE
  // ============================================================
  'arts-culture': [
    {
      name: 'Augustin Kontchou Kouomegni',
      slug: 'augustin-kontchou-kouomegni',
      startDate: '1990-12-07',
      endDate: '1992-04-09',
      period: 'déc. 1990 — avr. 1992',
      note: 'Ministre de l\'Information et de la Culture'
    },
    {
      name: 'Ferdinand Léopold Oyono',
      slug: 'ferdinand-leopold-oyono',
      startDate: '2004-12-08',
      endDate: '2006-09-22',
      period: 'déc. 2004 — sept. 2006',
      note: 'Écrivain de renommée mondiale'
    },
    {
      name: 'Ama Tutu Muna',
      slug: 'ama-tutu-muna',
      startDate: '2007-09-07',
      endDate: '2015-10-02',
      period: 'sept. 2007 — oct. 2015',
      note: 'Ministre de la Culture pendant 8 ans'
    },
    {
      name: 'Narcisse Mouelle Kombi',
      slug: 'narcisse-mouelle-kombi',
      startDate: '2015-10-02',
      endDate: '2019-01-04',
      period: 'oct. 2015 — janv. 2019',
      note: 'Premier portefeuille culturel avant les Sports'
    },
    {
      name: 'Pierre Ismaël Bidoung Mkpatt',
      slug: 'pierre-ismael-bidoung-mkpatt',
      startDate: '2019-01-04',
      period: 'janv. 2019 — aujourd\'hui',
      note: 'Ancien ministre des Sports'
    }
  ],

  // ============================================================
  // ÉCONOMIE / PLANIFICATION (MINEPAT)
  // ============================================================
  'economy-planning': [
    {
      name: 'Louis Paul Motaze',
      slug: 'louis-paul-motaze',
      startDate: '2007-09-07',
      endDate: '2018-03-02',
      period: 'sept. 2007 — mars 2018',
      note: 'Ancien SG des services du Premier ministre'
    },
    {
      name: 'Alamine Ousmane Mey',
      slug: 'alamine-ousmane-mey',
      startDate: '2018-03-02',
      period: 'mars 2018 — aujourd\'hui',
      note: 'Ancien ministre des Finances'
    }
  ],

  // ============================================================
  // TRANSPORTS
  // ============================================================
  transport: [
    {
      name: 'Dakole Daïssala',
      slug: 'dakole-daissala',
      startDate: '2004-12-08',
      endDate: '2007-09-07',
      period: 'déc. 2004 — sept. 2007',
      note: 'Homme politique du Nord'
    },
    {
      name: 'Edgar Alain Mebe Ngo\'o',
      slug: 'edgar-alain-mebe-ngoo',
      startDate: '2015-10-02',
      endDate: '2019-01-04',
      period: 'oct. 2015 — janv. 2019',
      note: 'Ancien ministre de la Défense'
    },
    {
      name: 'Jean Ernest Masséna Ngallé Bibehe',
      slug: 'jean-ernest-massena-ngalle-bibehe',
      startDate: '2019-01-04',
      period: 'janv. 2019 — aujourd\'hui',
      note: 'Ministre des Transports actuel'
    }
  ],

  // ============================================================
  // TRAVAUX PUBLICS
  // ============================================================
  'travaux-publics': [
    {
      name: 'Bernard Messengue Avom',
      slug: 'bernard-messengue-avom',
      startDate: '2004-12-08',
      endDate: '2018-03-02',
      period: 'déc. 2004 — mars 2018',
      note: 'Longévité au ministère des Travaux publics'
    },
    {
      name: 'Emmanuel Nganou Djoumessi',
      slug: 'emmanuel-nganou-djoumessi',
      startDate: '2018-03-02',
      period: 'mars 2018 — aujourd\'hui',
      note: 'Ancien ministre de l\'Économie'
    }
  ],

  // ============================================================
  // ENSEIGNEMENT SUPÉRIEUR
  // ============================================================
  'higher-education': [
    {
      name: 'Jacques Fame Ndongo',
      slug: 'jacques-fame-ndongo',
      startDate: '2004-12-08',
      period: 'déc. 2004 — aujourd\'hui',
      note: 'Plus de 20 ans au portefeuille de l\'Enseignement supérieur'
    }
  ],

  // ============================================================
  // COMMERCE
  // ============================================================
  trade: [
    {
      name: 'Luc Magloire Mbarga Atangana',
      slug: 'luc-magloire-mbarga-atangana',
      startDate: '2004-12-08',
      period: 'déc. 2004 — aujourd\'hui',
      note: 'Plus de 20 ans au ministère du Commerce'
    }
  ],

  // ============================================================
  // SANTÉ PUBLIQUE
  // ============================================================
  'sante-publique': [
    {
      name: 'Urbain Olanguena Awono',
      slug: 'urbain-olanguena-awono',
      startDate: '2004-12-08',
      endDate: '2007-09-07',
      period: 'déc. 2004 — sept. 2007',
      note: 'Période de réforme du système de santé'
    },
    {
      name: 'André Mama Fouda',
      slug: 'andre-mama-fouda',
      startDate: '2007-09-07',
      endDate: '2019-01-04',
      period: 'sept. 2007 — janv. 2019',
      note: 'Longévité au ministère de la Santé'
    },
    {
      name: 'Malachie Manaouda',
      slug: 'malachie-manaouda',
      startDate: '2019-01-04',
      period: 'janv. 2019 — aujourd\'hui',
      note: 'Pilote de la réponse au COVID-19'
    }
  ],

  // ============================================================
  // ENVIRONNEMENT
  // ============================================================
  environnement: [
    {
      name: 'Pierre Helé',
      slug: 'pierre-hele',
      startDate: '2004-12-08',
      period: 'déc. 2004 — aujourd\'hui',
      note: 'Plus de 20 ans à l\'Environnement'
    }
  ],

  // ============================================================
  // POSTES ET TÉLÉCOMMUNICATIONS
  // ============================================================
  'postes-telecoms': [
    {
      name: 'Bello Bouba Maïgari',
      slug: 'bello-bouba-maigari',
      startDate: '2004-12-08',
      endDate: '2011-12-09',
      period: 'déc. 2004 — déc. 2011',
      note: 'Ministre d\'État aux Postes et Télécoms'
    },
    {
      name: 'Minette Libom Li Likeng',
      slug: 'minette-libom-li-likeng',
      startDate: '2019-01-04',
      period: 'janv. 2019 — aujourd\'hui',
      note: 'Ancienne DG des Douanes'
    }
  ],

  // ============================================================
  // TOURISME ET LOISIRS
  // ============================================================
  'tourisme-loisirs': [
    {
      name: 'Bello Bouba Maïgari',
      slug: 'bello-bouba-maigari',
      startDate: '2011-12-09',
      period: 'déc. 2011 — aujourd\'hui',
      note: 'Ancien Premier ministre'
    }
  ]
};
