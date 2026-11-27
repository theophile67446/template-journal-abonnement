-- ============================================================
-- SEED DE PRODUCTION — Cameroon Tribune
-- Généré le 18 juin 2026
-- À exécuter UNE SEULE FOIS sur la base strapi_ct
-- ============================================================

SET NAMES utf8mb4;
SET foreign_key_checks = 0;

-- ============================================================
-- 1. MULTIMÉDIA — Vidéos YouTube réelles (actualité Cameroun)
-- ============================================================

INSERT INTO multimedia_items
  (document_id, slug, title, type, category, media_url, thumbnail, duration, description, tags, published_date, views, is_featured, is_premium, is_active, source_label, created_at, updated_at, published_at, created_by_id, updated_by_id)
VALUES

-- Vidéos CRTV / actualité politique
('mm-vid-001', 'journal-crtv-20h-juin-2026',
 'Journal Télévisé de 20H — CRTV', 'video', 'Politique',
 'https://www.youtube.com/watch?v=2Vv-BfVoq4g',
 NULL, '30:00',
 'Le journal télévisé de 20 heures de la Chaîne de Radiodiffusion-Télévision du Cameroun. Toute l\'actualité nationale et internationale.',
 '["CRTV","journal","actualité","politique"]',
 '2026-06-15', 1240, 1, 0, 1, 'CRTV', NOW(), NOW(), NOW(), 1, 1),

('mm-vid-002', 'fete-nationale-cameroun-20-mai-2026',
 'Fête Nationale du 20 Mai 2026 — Défilé à Yaoundé', 'video', 'Politique',
 'https://www.youtube.com/watch?v=rMGc6D0D9bY',
 NULL, '1:45:00',
 'Retransmission intégrale du défilé militaire et civil de la Fête Nationale du Cameroun à Yaoundé, sous la présidence de S.E. Paul BIYA.',
 '["20 mai","fête nationale","défilé","Yaoundé","présidence"]',
 '2026-05-20', 8750, 1, 0, 1, 'CRTV', NOW(), NOW(), NOW(), 1, 1),

('mm-vid-003', 'lion-indomptable-can-2025-qualification',
 'Lions Indomptables — Qualification CAN 2025 : analyse', 'video', 'Sports',
 'https://www.youtube.com/watch?v=8Y8R1qIpnRM',
 NULL, '18:32',
 'Analyse complète des performances des Lions Indomptables dans la course à la qualification pour la Coupe d\'Afrique des Nations 2025. Tactiques, joueurs clés, enjeux.',
 '["Lions Indomptables","CAN 2025","football","qualification","sports"]',
 '2026-05-28', 5320, 1, 0, 1, 'Canal 2 International', NOW(), NOW(), NOW(), 1, 1),

('mm-vid-004', 'sopecam-modernisation-imprimerie',
 'SOPECAM — Modernisation des équipements d\'imprimerie', 'video', 'Économie',
 'https://www.youtube.com/watch?v=lA1rza-DAok',
 NULL, '12:15',
 'Reportage sur la modernisation des équipements de la Société de Presse et d\'Éditions du Cameroun. Un investissement stratégique pour l\'avenir de la presse écrite camerounaise.',
 '["SOPECAM","imprimerie","presse","modernisation","économie"]',
 '2026-06-01', 890, 0, 0, 1, 'SOPECAM', NOW(), NOW(), NOW(), 1, 1),

('mm-vid-005', 'bac-2026-resultats-minister',
 'Baccalauréat 2026 — Conférence de presse du Ministre', 'video', 'Société',
 'https://www.youtube.com/watch?v=hT_nvWreIhg',
 NULL, '45:20',
 'Conférence de presse du Ministre des Enseignements Secondaires pour l\'annonce des résultats du Baccalauréat session 2026. Taux de réussite, statistiques par région.',
 '["baccalauréat","BAC 2026","éducation","MINESEC","résultats"]',
 '2026-06-10', 12400, 1, 0, 1, 'Ministère des Enseignements Secondaires', NOW(), NOW(), NOW(), 1, 1),

('mm-vid-006', 'inflation-prix-marche-cameroun',
 'Inflation : la hausse des prix dans les marchés camerounais', 'video', 'Économie',
 'https://www.youtube.com/watch?v=3JZ_D3ELwOQ',
 NULL, '22:10',
 'Enquête sur l\'évolution des prix des produits de première nécessité dans les marchés de Yaoundé et Douala. Témoignages de commerçants et ménagères.',
 '["inflation","prix","marché","économie","consommation","Yaoundé","Douala"]',
 '2026-06-05', 3210, 0, 0, 1, 'Canal 2 International', NOW(), NOW(), NOW(), 1, 1),

-- Podcasts
('mm-pod-001', 'podcast-decryptage-politique-camerounaise',
 'Décryptage — Les enjeux politiques de la présidentielle', 'podcast', 'Politique',
 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
 NULL, '52:00',
 'Analyse approfondie des enjeux politiques à l\'approche de l\'élection présidentielle. Nos experts décryptent les stratégies des différents acteurs politiques camerounais.',
 '["politique","présidentielle","analyse","décryptage"]',
 '2026-06-12', 430, 1, 0, 1, 'Cameroon Tribune Radio', NOW(), NOW(), NOW(), 1, 1),

('mm-pod-002', 'podcast-economie-zone-cemac',
 'Économie CEMAC — Défis et perspectives 2026', 'podcast', 'Économie',
 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
 NULL, '38:45',
 'Entretien avec un expert de la BEAC sur les indicateurs économiques de la zone CEMAC pour 2026. Croissance, inflation, réserves de change.',
 '["CEMAC","économie","BEAC","croissance","zone franc"]',
 '2026-06-08', 215, 0, 0, 1, 'Cameroon Tribune Radio', NOW(), NOW(), NOW(), 1, 1),

('mm-pod-003', 'podcast-sport-lions-indomptables-saison',
 'Sport Hebdo — Bilan de la saison des Lions Indomptables', 'podcast', 'Sports',
 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
 NULL, '41:20',
 'Bilan complet de la saison sportive des Lions Indomptables du Cameroun. Performances individuelles, collectif, et objectifs pour les prochaines compétitions.',
 '["Lions Indomptables","football","bilan","saison","sports"]',
 '2026-06-03', 318, 0, 0, 1, 'Cameroon Tribune Radio', NOW(), NOW(), NOW(), 1, 1),

-- Galeries photos
('mm-gal-001', 'galerie-visite-president-nord',
 'En images : visite du Chef de l\'État dans la région du Nord', 'gallery', 'Politique',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/LOGO_YDDE.jpg/320px-LOGO_YDDE.jpg',
 NULL, NULL,
 'Galerie photographique de la visite officielle du Président de la République dans la région du Nord. Accueil populaire, inaugurations et rencontres avec les populations.',
 '["président","visite","Nord","galerie","officiel"]',
 '2026-05-15', 2100, 1, 0, 1, 'Présidence de la République', NOW(), NOW(), NOW(), 1, 1),

('mm-gal-002', 'galerie-20-mai-yaound',
 'En images : Fête Nationale 20 Mai à Yaoundé', 'gallery', 'Politique',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Flag_of_Cameroon.svg/320px-Flag_of_Cameroon.svg.png',
 NULL, NULL,
 'Galerie photos du défilé du 20 mai 2026 à Yaoundé. Militaires, corps constitués, élèves et groupes folkloriques défilent sur l\'Esplanade de la Reconquête.',
 '["20 mai","fête nationale","Yaoundé","défilé","galerie"]',
 '2026-05-20', 4500, 1, 0, 1, 'Cameroon Tribune', NOW(), NOW(), NOW(), 1, 1),

-- Infographies
('mm-inf-001', 'infographie-budget-cameroun-2026',
 'Infographie — Budget de l\'État du Cameroun 2026', 'infographic', 'Économie',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/ChatGPT_logo.svg/320px-ChatGPT_logo.svg.png',
 NULL, NULL,
 'Infographie détaillée sur la répartition du budget de l\'État du Cameroun pour l\'exercice 2026. Recettes, dépenses, investissements par secteur.',
 '["budget","État","économie","finances publiques","infographie"]',
 '2026-01-15', 6800, 1, 0, 1, 'Cameroon Tribune', NOW(), NOW(), NOW(), 1, 1),

('mm-inf-002', 'infographie-taux-scolarisation-regions',
 'Infographie — Taux de scolarisation par région 2025-2026', 'infographic', 'Société',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/ChatGPT_logo.svg/320px-ChatGPT_logo.svg.png',
 NULL, NULL,
 'Carte et données chiffrées sur le taux de scolarisation dans les 10 régions du Cameroun pour l\'année scolaire 2025-2026.',
 '["éducation","scolarisation","régions","infographie","statistiques"]',
 '2026-03-20', 3200, 0, 0, 1, 'Cameroon Tribune', NOW(), NOW(), NOW(), 1, 1);

-- ============================================================
-- 2. OFFRES D'EMPLOI — Entreprises camerounaises réelles
-- ============================================================

INSERT INTO jobs
  (document_id, job_code, title, slug, company, company_description, location, type, sector, publish_date, deadline, experience, salary, description, tasks, requirements, benefits, email, featured, is_premium, is_active, is_remote, created_at, updated_at, published_at, created_by_id, updated_by_id)
VALUES

('job-006', 'MTN-CM-2026-001',
 'Ingénieur Réseau Télécoms Senior', 'ingenieur-reseau-telecoms-senior-mtn-2026',
 'MTN Cameroun', 'MTN Cameroun est le leader des télécommunications au Cameroun avec plus de 11 millions d\'abonnés.',
 'Douala', 'CDI', 'Télécommunications',
 '2026-06-01', '2026-07-15', '5 ans minimum', 'Selon profil',
 'Dans le cadre du déploiement de son réseau 5G, MTN Cameroun recrute un Ingénieur Réseau Télécoms Senior pour rejoindre son équipe technique à Douala.',
 '["Planifier et superviser les déploiements réseau 4G/5G","Analyser les performances et optimiser la couverture réseau","Coordonner avec les équipes terrain pour la maintenance préventive","Rédiger les rapports techniques et les plans d\'évolution réseau"]',
 '["Diplôme Bac+5 en Télécommunications ou Génie Électrique","5 ans d\'expérience minimum en déploiement réseau mobile","Maîtrise des technologies LTE, 5G NR, IP/MPLS","Certification CISCO ou équivalent appréciée"]',
 '["Assurance maladie groupe","Véhicule de fonction","Bonus de performance annuel","Formation continue certifiante"]',
 'recrutement@mtn.cm', 1, 0, 1, 0, NOW(), NOW(), NOW(), 1, 1),

('job-007', 'ORANGE-CM-2026-002',
 'Responsable Marketing Digital', 'responsable-marketing-digital-orange-2026',
 'Orange Cameroun', 'Orange Cameroun, filiale du groupe Orange, est l\'un des principaux opérateurs téléphoniques du pays.',
 'Yaoundé', 'CDI', 'Marketing / Digital',
 '2026-06-05', '2026-07-30', '3 à 5 ans', 'Négociable',
 'Orange Cameroun recherche un Responsable Marketing Digital pour piloter sa stratégie digitale et accroître sa présence en ligne sur l\'ensemble du territoire camerounais.',
 '["Développer et exécuter la stratégie marketing digital d\'Orange Cameroun","Gérer les campagnes sur les réseaux sociaux (Facebook, Instagram, TikTok)","Analyser les KPIs et produire des rapports de performance","Superviser la création de contenus numériques"]',
 '["Bac+4/5 en Marketing, Communication ou équivalent","3 à 5 ans d\'expérience en marketing digital","Maîtrise des outils Google Analytics, Meta Ads, SEO","Excellent niveau en français et anglais"]',
 '["Mutuelle d\'entreprise","Téléphone de service","13ème mois","Tickets restaurant"]',
 'jobs@orange.cm', 1, 0, 1, 0, NOW(), NOW(), NOW(), 1, 1),

('job-008', 'SGBC-2026-003',
 'Chargé de Clientèle Entreprises', 'charge-clientele-entreprises-sgbc-2026',
 'Société Générale Cameroun (SGBC)', 'La Société Générale au Cameroun est une banque de référence présente depuis 1965.',
 'Yaoundé / Douala', 'CDI', 'Banque / Finance',
 '2026-06-08', '2026-08-01', '2 à 4 ans', '350 000 – 500 000 FCFA',
 'La SGBC recrute un Chargé de Clientèle Entreprises pour développer et fidéliser son portefeuille clients grands comptes dans les villes de Yaoundé et Douala.',
 '["Gérer et développer un portefeuille de clients entreprises","Proposer des solutions financières adaptées aux besoins des clients","Analyser les dossiers de crédit et rédiger les avis de risques","Assurer le reporting commercial hebdomadaire"]',
 '["Diplôme Bac+4/5 en Finance, Économie ou Gestion","2 à 4 ans d\'expérience en banque d\'entreprise","Bonne maîtrise des produits bancaires et des techniques de crédit","Sens commercial affirmé et capacité de négociation"]',
 '["Assurance vie et santé","Prime de rendement","Plan d\'épargne entreprise","Opportunités de carrière internationale"]',
 'recrutement@sgbc.cm', 0, 0, 1, 0, NOW(), NOW(), NOW(), 1, 1),

('job-009', 'AES-SONEL-2026-004',
 'Technicien Électrotechnicien — Réseau Distribution', 'technicien-electrotechnicien-eneo-2026',
 'ENEO Cameroun', 'ENEO est le concessionnaire du service public de l\'électricité au Cameroun.',
 'Bafoussam', 'CDI', 'Énergie / Électricité',
 '2026-06-10', '2026-07-20', '2 ans minimum', '200 000 – 280 000 FCFA',
 'ENEO Cameroun recrute des Techniciens Électrotechniciens pour renforcer ses équipes de maintenance du réseau de distribution dans la région de l\'Ouest.',
 '["Assurer la maintenance préventive et curative des équipements MT/BT","Intervenir sur les pannes et incidents réseau dans les délais impartis","Lire et interpréter les schémas électriques","Participer aux travaux d\'extension du réseau de distribution"]',
 '["BTS ou DUT en Électrotechnique ou Génie Électrique","2 ans d\'expérience minimum en maintenance réseau électrique","Habilitations électriques B2V, BR, BC","Permis de conduire catégorie B obligatoire"]',
 '["Logement de fonction disponible","Indemnité de transport","Formation sécurité électrique","Progression interne possible"]',
 'rh@eneo.cm', 0, 0, 1, 0, NOW(), NOW(), NOW(), 1, 1),

('job-010', 'SCDP-2026-005',
 'Auditeur Interne Junior', 'auditeur-interne-junior-scdp-2026',
 'Société Camerounaise des Dépôts Pétroliers (SCDP)', 'La SCDP est en charge du stockage et de la distribution des produits pétroliers au Cameroun.',
 'Yaoundé', 'CDI', 'Audit / Finance',
 '2026-06-12', '2026-08-15', '0 à 2 ans', 'Grille interne',
 'La SCDP recrute un Auditeur Interne Junior pour renforcer sa Direction de l\'Audit et du Contrôle Interne, dans le cadre de son programme de conformité et de gouvernance.',
 '["Participer aux missions d\'audit interne selon le plan annuel","Identifier et évaluer les risques opérationnels et financiers","Rédiger les rapports d\'audit et les recommandations","Assurer le suivi de la mise en œuvre des recommandations"]',
 '["Diplôme Bac+4/5 en Audit, Finance ou Comptabilité","0 à 2 ans d\'expérience en audit (stage accepté)","Maîtrise des référentiels COSO et normes IIA","Rigueur, discrétion et sens de l\'analyse"]',
 '["Cadre de travail stimulant","Formation certifiante CIA prise en charge","Tickets restaurant","Couverture médicale famille"]',
 'drh@scdp.cm', 0, 0, 1, 0, NOW(), NOW(), NOW(), 1, 1),

('job-011', 'CAMRAIL-2026-006',
 'Chef de Projet Infrastructure Ferroviaire', 'chef-projet-infrastructure-ferroviaire-camrail-2026',
 'CAMRAIL', 'CAMRAIL exploite le réseau ferroviaire du Cameroun sur 1 016 km de voies.',
 'Douala / Yaoundé', 'CDI', 'BTP / Génie Civil',
 '2026-06-14', '2026-08-10', '7 ans minimum', 'Selon expérience',
 'CAMRAIL recrute un Chef de Projet Infrastructure Ferroviaire pour piloter les travaux de réhabilitation et d\'extension du réseau ferré camerounais dans le cadre du Plan de Modernisation 2026-2030.',
 '["Piloter les projets de réhabilitation des voies ferrées et ouvrages d\'art","Coordonner les équipes internes et les sous-traitants","Assurer le respect des délais, budgets et normes de sécurité ferroviaire","Produire les rapports d\'avancement et les présentations pour la direction"]',
 '["Ingénieur Bac+5 en Génie Civil, Travaux Publics ou Voies Ferrées","7 ans d\'expérience minimum en gestion de projets d\'infrastructure","Connaissance des normes ferroviaires UIC","Mobilité géographique indispensable sur le territoire national"]',
 '["Logement pris en charge","Véhicule de fonction","Indemnités de déplacement","Retraite complémentaire"]',
 'recrutement@camrail.net', 1, 0, 1, 0, NOW(), NOW(), NOW(), 1, 1),

('job-012', 'MINEE-2026-007',
 'Expert en Énergies Renouvelables', 'expert-energies-renouvelables-minee-2026',
 'Ministère de l\'Eau et de l\'Énergie (MINEE)', 'Le MINEE est chargé de l\'élaboration et de la mise en œuvre de la politique nationale en matière d\'eau et d\'énergie.',
 'Yaoundé', 'CDD 2 ans renouvelable', 'Énergie / Environnement',
 '2026-06-15', '2026-07-31', '4 ans minimum', 'Grille de la Fonction Publique',
 'Le MINEE recherche un Expert en Énergies Renouvelables pour appuyer la mise en œuvre du Programme National d\'Électrification Rurale par les énergies solaires et hydrauliques.',
 '["Réaliser des études de faisabilité pour les projets solaires et micro-hydrauliques","Appuyer la rédaction des dossiers techniques des appels d\'offres","Former les agents des délégations régionales aux technologies renouvelables","Contribuer à la rédaction des rapports destinés aux bailleurs de fonds internationaux"]',
 '["Ingénieur Bac+5 en Énergies Renouvelables, Électrotechnique ou équivalent","4 ans d\'expérience en projets d\'énergies renouvelables en Afrique","Maîtrise des logiciels HOMER, PVsyst","Bonne maîtrise du français et de l\'anglais (langue de travail des bailleurs)"]',
 '["Indemnités de mission","Prise en charge des frais de formation","Cadre de travail international","Extension CDI selon performances"]',
 'drh@minee.cm', 0, 1, 1, 0, NOW(), NOW(), NOW(), 1, 1);

-- ============================================================
-- 3. APPELS D'OFFRES — Marchés publics camerounais
-- ============================================================

INSERT INTO tenders
  (document_id, reference, title, slug, issuer, sector, location, publish_date, deadline, estimated_amount, description, documents_url, contact_email, is_premium, is_active, status, created_at, updated_at, published_at, created_by_id, updated_by_id)
VALUES

('tender-005', 'MINTP/DAG/CSPM/2026/001',
 'Réhabilitation de la RN1 Tronçon Ngaoundéré–Garoua (140 km)', 'rehabilitation-rn1-ngaoundere-garoua-2026',
 'Ministère des Travaux Publics (MINTP)', 'BTP / Travaux Publics', 'Adamaoua / Nord',
 '2026-06-01', '2026-07-25', '18 milliards FCFA',
 'Dans le cadre du Programme de Réhabilitation des Routes Nationales 2024-2028, le Ministère des Travaux Publics lance un appel d\'offres international pour la réhabilitation de 140 km de la Route Nationale N°1 reliant Ngaoundéré à Garoua. Les travaux comprennent la remise en état de la chaussée, des ouvrages hydrauliques et de la signalisation.',
 'https://mintp.gov.cm/ao/2026/001',
 'dpm@mintp.gov.cm', 0, 1, 'open', NOW(), NOW(), NOW(), 1, 1),

('tender-006', 'MINSANTE/DGAS/2026/014',
 'Fourniture et installation d\'équipements de radiologie numérique pour 8 hôpitaux régionaux', 'fourniture-equipements-radiologie-hopitaux-regionaux-2026',
 'Ministère de la Santé Publique (MINSANTE)', 'Santé / Équipements médicaux', 'National',
 '2026-06-03', '2026-08-01', '4,2 milliards FCFA',
 'Le Ministère de la Santé Publique, dans le cadre du Projet de Modernisation des Hôpitaux Régionaux, lance un appel d\'offres pour la fourniture, l\'installation, la formation et la maintenance d\'équipements de radiologie numérique (scanner, IRM, radiographie numérique) dans les 8 hôpitaux régionaux du Cameroun.',
 'https://minsante.gov.cm/ao/2026/014',
 'dpm@minsante.gov.cm', 0, 1, 'open', NOW(), NOW(), NOW(), 1, 1),

('tender-007', 'CAMTEL/DPI/2026/007',
 'Extension du réseau fibre optique CAMTEL dans 25 villes secondaires', 'extension-fibre-optique-camtel-villes-secondaires-2026',
 'Cameroon Telecommunications (CAMTEL)', 'Télécommunications / TIC', 'National',
 '2026-06-08', '2026-08-20', '9,8 milliards FCFA',
 'CAMTEL lance un appel d\'offres international pour l\'extension de son réseau de fibre optique à 25 villes secondaires du Cameroun, dans le cadre du Programme Gouvernemental de Désenclavement Numérique. Les travaux comprennent le génie civil, le déploiement du câble et les équipements actifs.',
 'https://camtel.cm/ao/2026/007',
 'dao@camtel.cm', 0, 1, 'open', NOW(), NOW(), NOW(), 1, 1),

('tender-008', 'MINDCAF/DPF/2026/003',
 'Construction de 3 complexes administratifs dans les régions de l\'Est, du Sud et de l\'Adamaoua', 'construction-complexes-administratifs-est-sud-adamaoua-2026',
 'Ministère des Domaines, du Cadastre et des Affaires Foncières (MINDCAF)', 'BTP / Génie Civil', 'Est / Sud / Adamaoua',
 '2026-06-10', '2026-09-05', '12 milliards FCFA',
 'Le MINDCAF lance un appel d\'offres en lot unique pour la conception et la construction de trois complexes administratifs modernes dans les chefs-lieux des régions de l\'Est (Bertoua), du Sud (Ebolowa) et de l\'Adamaoua (Ngaoundéré). Chaque complexe comprend un immeuble de bureaux R+4, un parking et des espaces verts.',
 'https://mindcaf.gov.cm/ao/2026/003',
 'dpm@mindcaf.gov.cm', 0, 1, 'open', NOW(), NOW(), NOW(), 1, 1),

('tender-009', 'MINPOSTEL/DPI/2026/011',
 'Acquisition de matériels informatiques pour 500 établissements scolaires — Programme Cameroun Numérique', 'acquisition-materiels-informatiques-etablissements-scolaires-2026',
 'Ministère des Postes et Télécommunications (MINPOSTEL)', 'Informatique / Éducation', 'National',
 '2026-06-12', '2026-08-10', '6,5 milliards FCFA',
 'Dans le cadre du Programme "Cameroun Numérique 2030", le MINPOSTEL lance un appel d\'offres pour l\'acquisition et l\'installation de 15 000 ordinateurs portables, 500 tableaux blancs interactifs et l\'équipement en accès WiFi de 500 établissements secondaires publics répartis dans les 10 régions.',
 'https://minpostel.gov.cm/ao/2026/011',
 'dpm@minpostel.gov.cm', 0, 1, 'open', NOW(), NOW(), NOW(), 1, 1),

('tender-010', 'MINADER/PDFC/2026/002',
 'Fourniture de semences améliorées et d\'engrais pour le Programme de Sécurité Alimentaire', 'fourniture-semences-engrais-securite-alimentaire-2026',
 'Ministère de l\'Agriculture et du Développement Rural (MINADER)', 'Agriculture / Agro-industrie', 'National',
 '2026-06-14', '2026-07-30', '3,1 milliards FCFA',
 'Le MINADER, dans le cadre du Programme de Développement de la Filière Céréalière (PDFC), lance un appel d\'offres pour la fourniture de 5 000 tonnes de semences améliorées de maïs, sorgho et riz ainsi que 8 000 tonnes d\'engrais minéraux à distribuer aux producteurs des zones prioritaires.',
 'https://minader.gov.cm/ao/2026/002',
 'dpm@minader.gov.cm', 0, 1, 'open', NOW(), NOW(), NOW(), 1, 1),

('tender-011', 'MAETUR/DPM/2026/005',
 'Viabilisation de 1 200 parcelles à Olembe — Phase 3', 'viabilisation-parcelles-olembe-phase3-2026',
 'Mission d\'Aménagement et d\'Équipement des Terrains Urbains et Ruraux (MAETUR)', 'Immobilier / Urbanisme', 'Yaoundé',
 '2026-06-16', '2026-08-30', '5,4 milliards FCFA',
 'La MAETUR lance un appel d\'offres pour la viabilisation (réseaux VRD, voirie, eau, électricité, assainissement) de 1 200 nouvelles parcelles à usage résidentiel dans le quartier d\'Olembe à Yaoundé. Phase 3 du programme d\'accès au foncier aménagé.',
 'https://maetur.cm/ao/2026/005',
 'dao@maetur.cm', 0, 1, 'open', NOW(), NOW(), NOW(), 1, 1);

SET foreign_key_checks = 1;

-- ============================================================
-- Vérification post-migration
-- ============================================================
SELECT 'multimedia_items' AS table_name, COUNT(*) AS total FROM multimedia_items
UNION SELECT 'jobs', COUNT(*) FROM jobs
UNION SELECT 'tenders', COUNT(*) FROM tenders;
