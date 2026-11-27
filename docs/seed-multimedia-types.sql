-- ============================================================
-- SEED MULTIMÉDIA — Podcasts, Galeries, Infographies, Lives
-- Sources : CRTV, Canal2 International, STV, Wikimedia Commons
-- Généré le 18 juin 2026
-- ============================================================

SET NAMES utf8mb4;

INSERT INTO multimedia_items
  (document_id, slug, title, type, category, media_url, thumbnail,
   duration, description, tags, published_date,
   views, is_featured, is_premium, is_active, source_label,
   created_at, updated_at, published_at, created_by_id, updated_by_id)
VALUES

-- ════════════════════════════════════════════════════════════
-- PODCASTS — Émissions radio CRTV postées sur YouTube
-- ════════════════════════════════════════════════════════════

('mm-pod-001',
 'crtv-cameroon-calling-radio-28-2025',
 'Cameroon Calling — Émission radio CRTV du dimanche',
 'podcast', 'Société',
 'https://www.youtube.com/watch?v=bmjjP-lwzj8',
 NULL, NULL,
 '"Cameroon Calling", l\'émission phare du réseau radio de la CRTV en langue anglaise. Au programme : actualité nationale, société, culture et témoignages des diasporas camerounaises.',
 '["CRTV","radio","Cameroon Calling","anglophone","société","diaspora"]',
 '2025-01-28', 1850, 1, 0, 1, 'CRTV Radio',
 NOW(), NOW(), NOW(), 1, 1),

('mm-pod-002',
 'crtv-cameroon-calling-radio-sunday',
 'Cameroon Calling — Émission dominicale CRTV Radio Network',
 'podcast', 'Société',
 'https://www.youtube.com/watch?v=Jbrhugmo8gI',
 NULL, NULL,
 'Autre édition de "Cameroon Calling" sur le réseau radio national CRTV. Une émission bilingue qui fait le tour de l\'actualité camerounaise et donne la parole aux auditeurs.',
 '["CRTV","radio","Cameroon Calling","bilingue","actualité","société"]',
 '2025-02-09', 1420, 0, 0, 1, 'CRTV Radio',
 NOW(), NOW(), NOW(), 1, 1),

('mm-pod-003',
 'crtv-bambou-developpement-cameroun-radio',
 'CRTV Radio — Le bambou au service du développement au Cameroun',
 'podcast', 'Économie',
 'https://www.youtube.com/watch?v=TZR5De_IZzc',
 NULL, NULL,
 'Reportage radio de la CRTV sur l\'utilisation du bambou comme ressource de développement durable au Cameroun. Filière en plein essor, potentiel économique et environnemental.',
 '["CRTV","radio","bambou","développement","économie verte","environnement"]',
 '2024-11-15', 980, 0, 0, 1, 'CRTV Radio',
 NOW(), NOW(), NOW(), 1, 1),

('mm-pod-004',
 'stv-cartes-sur-table-presidentielle-21-sept-2025',
 'Cartes sur Table — Présidentielle : quelle opposition face au RDPC ?',
 'podcast', 'Politique',
 'https://www.youtube.com/watch?v=VKoX-CkFa0U',
 NULL, NULL,
 'Canal Presse du 21 septembre 2025 sur Canal 2 International. Débat de fond sur la présidentielle 2025 : quelles forces d\'opposition face au RDPC ? Analyse des enjeux et des stratégies.',
 '["Canal2","présidentielle","RDPC","opposition","débat","politique","2025"]',
 '2025-09-21', 6700, 1, 0, 1, 'Canal 2 International',
 NOW(), NOW(), NOW(), 1, 1),

('mm-pod-005',
 'stv-7hebdo-21-septembre-2025',
 '7HEBDO — Revue de la semaine sur STV du 21 Septembre 2025',
 'podcast', 'Société',
 'https://www.youtube.com/watch?v=-B_HTZxOWqw',
 NULL, NULL,
 '7HEBDO du 21 septembre 2025 sur STV, présenté par Leila Reine NGANZEU. Revue des faits marquants de la semaine au Cameroun et dans le monde.',
 '["STV","7HEBDO","revue de presse","semaine","société","magazine"]',
 '2025-09-21', 2340, 0, 0, 1, 'STV Cameroon',
 NOW(), NOW(), NOW(), 1, 1),

('mm-pod-006',
 'stv-nuit-sport-01-octobre-2025',
 'La Nuit du Sport — STV du 1er Octobre 2025',
 'podcast', 'Sports',
 'https://www.youtube.com/watch?v=UTbHIAlMCgc',
 NULL, NULL,
 'La Nuit du Sport du 1er octobre 2025 sur STV, présentée par Makéda Lydie GNOTUOM. Bilan sportif de la semaine : football, athlétisme, basketball et résultats des Lions Indomptables.',
 '["STV","sport","Lions Indomptables","football","basketball","résultats"]',
 '2025-10-01', 3120, 1, 0, 1, 'STV Cameroon',
 NOW(), NOW(), NOW(), 1, 1),

-- ════════════════════════════════════════════════════════════
-- GALERIES — Photos d'institutions et événements camerounais
-- ════════════════════════════════════════════════════════════

('mm-gal-001',
 'galerie-palais-presidentiel-yaounde',
 'En images : Le Palais de l\'Unité à Yaoundé',
 'gallery', 'Politique',
 'https://upload.wikimedia.org/wikipedia/commons/b/b3/YaoundeUnityPalace.png',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/YaoundeUnityPalace.png/640px-YaoundeUnityPalace.png',
 NULL,
 'Galerie photographique du Palais de l\'Unité de Yaoundé, siège de la Présidence de la République du Cameroun. Un monument emblématique au cœur de la capitale politique.',
 '["Palais de l\'Unité","Yaoundé","présidence","Cameroun","architecture","institution"]',
 '2025-01-01', 4200, 1, 0, 1, 'Présidence de la République',
 NOW(), NOW(), NOW(), 1, 1),

('mm-gal-002',
 'galerie-stade-omnisports-paul-biya-yaounde',
 'En images : Le Stade Omnisports Paul Biya de Yaoundé',
 'gallery', 'Sports',
 'https://upload.wikimedia.org/wikipedia/commons/e/e8/Stade_Omnisports_Paul_Biya%2C_Yaound%C3%A9%2C_Cameroun.jpg',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/Stade_Omnisports_Paul_Biya%2C_Yaound%C3%A9%2C_Cameroun.jpg/640px-Stade_Omnisports_Paul_Biya%2C_Yaound%C3%A9%2C_Cameroun.jpg',
 NULL,
 'Galerie du Stade Omnisports Paul Biya de Yaoundé, principal stade de football du Cameroun. Capacité de 60 000 places, hôte de la CAN 2021 et des matchs des Lions Indomptables.',
 '["stade","Paul Biya","Yaoundé","football","Lions Indomptables","infrastructure","sports"]',
 '2025-01-01', 5800, 1, 0, 1, 'Fédération Camerounaise de Football',
 NOW(), NOW(), NOW(), 1, 1),

('mm-gal-003',
 'galerie-drapeau-cameroun-histoire',
 'En images : Le drapeau du Cameroun, symbole de la nation',
 'gallery', 'Société',
 'https://upload.wikimedia.org/wikipedia/commons/4/4f/Flag_of_Cameroon.svg',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Flag_of_Cameroon.svg/640px-Flag_of_Cameroon.svg.png',
 NULL,
 'Histoire et symbolisme du drapeau national du Cameroun. Vert pour les forêts du Sud, rouge pour l\'unité et le sang versé, jaune pour les savanes du Nord, avec l\'étoile de l\'unité au centre.',
 '["drapeau","Cameroun","histoire","nation","symbole","indépendance"]',
 '2025-01-01', 3100, 0, 0, 1, 'Cameroon Tribune',
 NOW(), NOW(), NOW(), 1, 1),

('mm-gal-004',
 'galerie-can-2025-lions-indomptables-maroc',
 'En images : Les Lions Indomptables à la CAN 2025 au Maroc',
 'gallery', 'Sports',
 'https://upload.wikimedia.org/wikipedia/commons/4/4f/Flag_of_Cameroon.svg',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Flag_of_Cameroon.svg/640px-Flag_of_Cameroon.svg.png',
 NULL,
 'Galerie photos du parcours des Lions Indomptables du Cameroun à la Coupe d\'Afrique des Nations 2025 organisée au Maroc. Matchs, entraînements, célébrations et moments forts.',
 '["CAN 2025","Lions Indomptables","Maroc","football","FECAFOOT","sports","Cameroun"]',
 '2026-01-10', 9800, 1, 0, 1, 'FECAFOOT',
 NOW(), NOW(), NOW(), 1, 1),

-- ════════════════════════════════════════════════════════════
-- INFOGRAPHIES — Données chiffrées et cartes institutionnelles
-- ════════════════════════════════════════════════════════════

('mm-inf-001',
 'infographie-carte-cameroun-10-regions',
 'Infographie — La carte du Cameroun et ses 10 régions',
 'infographic', 'Société',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Cameroon_Regions_Named.png/640px-Cameroon_Regions_Named.png',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Cameroon_Regions_Named.png/320px-Cameroon_Regions_Named.png',
 NULL,
 'Carte officielle du Cameroun présentant ses 10 régions administratives, leurs chefs-lieux, superficies et principales caractéristiques géographiques. Un outil de référence pour comprendre l\'organisation territoriale du pays.',
 '["carte","Cameroun","régions","administration","géographie","territoire","infographie"]',
 '2025-01-01', 7200, 1, 0, 1, 'Cameroon Tribune',
 NOW(), NOW(), NOW(), 1, 1),

('mm-inf-002',
 'infographie-budget-cameroun-2026-8816-milliards',
 'Infographie — Budget 2026 : 8 816,4 milliards FCFA',
 'infographic', 'Économie',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Flag_of_Cameroon.svg/480px-Flag_of_Cameroon.svg.png',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Flag_of_Cameroon.svg/320px-Flag_of_Cameroon.svg.png',
 NULL,
 'Infographie sur le Budget 2026 du Cameroun arrêté à 8 816,4 milliards FCFA par le Ministère des Finances (MINFI). Répartition par secteur : infrastructures, santé, éducation, défense, dette.',
 '["budget","2026","MINFI","finances publiques","économie","investissement","infographie"]',
 '2025-12-01', 8900, 1, 0, 1, 'MINFI / Cameroon Tribune',
 NOW(), NOW(), NOW(), 1, 1),

('mm-inf-003',
 'infographie-population-cameroun-recensement',
 'Infographie — Population du Cameroun : données clés 2025',
 'infographic', 'Société',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Cameroon_Regions_Named.png/480px-Cameroon_Regions_Named.png',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Cameroon_Regions_Named.png/320px-Cameroon_Regions_Named.png',
 NULL,
 'Données démographiques clés du Cameroun issues du recensement 2025 de l\'Institut National de la Statistique (INS) : population totale, répartition urbaine/rurale, densité par région, pyramide des âges.',
 '["population","recensement","INS","démographie","Cameroun","statistiques","infographie"]',
 '2025-06-01', 5400, 0, 0, 1, 'INS Cameroun / Cameroon Tribune',
 NOW(), NOW(), NOW(), 1, 1),

-- ════════════════════════════════════════════════════════════
-- LIVES — Matchs et événements en direct / replay
-- ════════════════════════════════════════════════════════════

('mm-live-001',
 'live-can-2025-cameroun-mozambique',
 '[Replay] CAN 2025 — Cameroun 2-1 Mozambique',
 'live', 'Sports',
 'https://www.youtube.com/watch?v=OATvT-sHX2M',
 NULL, NULL,
 'Replay intégral du match Cameroun 2-1 Mozambique lors de la phase de groupes de la Coupe d\'Afrique des Nations 2025 au Maroc. Les Lions Indomptables s\'imposent avec des buts de Vincent Aboubakar et Karl Toko Ekambi.',
 '["CAN 2025","Lions Indomptables","Mozambique","football","Maroc","live","replay"]',
 '2025-12-24', 45000, 1, 0, 1, 'Canal 2 International',
 NOW(), NOW(), NOW(), 1, 1),

('mm-live-002',
 'live-can-2025-cameroun-gabon',
 '[Live] CAN 2025 — Cameroun vs Gabon',
 'live', 'Sports',
 'https://www.youtube.com/watch?v=Su6STcTgs98',
 NULL, NULL,
 'Retransmission en direct du match Cameroun - Gabon lors de la CAN 2025 au Maroc. Rencontre très attendue entre les Lions Indomptables et les Panthères du Gabon pour la suprématie en Afrique centrale.',
 '["CAN 2025","Lions Indomptables","Gabon","derby","football","live","Maroc"]',
 '2025-12-27', 62000, 1, 0, 1, 'Canal 2 International',
 NOW(), NOW(), NOW(), 1, 1),

('mm-live-003',
 'live-can-2025-conference-presse-lions',
 '[Replay] CAN 2025 — Conférence de presse des Lions Indomptables',
 'live', 'Sports',
 'https://www.youtube.com/watch?v=jKLKc5159qU',
 NULL, NULL,
 'Replay de la conférence de presse officielle de la sélection nationale du Cameroun lors de la CAN 2025. Le sélectionneur et les joueurs s\'expriment sur la préparation, les objectifs et l\'état d\'esprit du groupe.',
 '["CAN 2025","Lions Indomptables","conférence de presse","sélection","FECAFOOT","live"]',
 '2025-12-22', 18000, 0, 0, 1, 'Canal 2 International',
 NOW(), NOW(), NOW(), 1, 1),

('mm-live-004',
 'live-can-2025-quart-finale-lions',
 '[Replay] CAN 2025 — Les Lions en quart de finale !',
 'live', 'Sports',
 'https://www.youtube.com/watch?v=QXzLBSZph0w',
 NULL, NULL,
 'Retour sur la qualification historique des Lions Indomptables pour les quarts de finale de la CAN 2025 au Maroc. Analyse, réactions et émotions d\'une soirée inoubliable pour le football camerounais.',
 '["CAN 2025","Lions Indomptables","quart de finale","Maroc","football","qualification","live"]',
 '2026-01-05', 38000, 1, 0, 1, 'Canal 2 International',
 NOW(), NOW(), NOW(), 1, 1),

('mm-live-005',
 'live-equinoxe-tv-direct-cameroun',
 '[Live] Équinoxe TV — Direct Cameroun',
 'live', 'Politique',
 'https://www.youtube.com/channel/UCXriNfPc0bkHIp0G9YTwYEw/live',
 NULL, NULL,
 'Flux en direct d\'Équinoxe TV, chaîne d\'information continue camerounaise. Actualités politiques, économiques et sociales en temps réel depuis Douala.',
 '["Équinoxe TV","direct","live","actualité","information continue","Douala"]',
 '2026-06-18', 5200, 1, 0, 1, 'Équinoxe TV',
 NOW(), NOW(), NOW(), 1, 1);

-- ── Vérification finale ───────────────────────────────────────────────────────
SELECT type, COUNT(*) as nb
FROM multimedia_items
GROUP BY type
ORDER BY FIELD(type,'video','podcast','gallery','infographic','live');
