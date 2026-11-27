-- ============================================================
-- SEED P1 — Contact, Archives, Newsletter
-- Cameroon Tribune — 21 juin 2026
-- À exécuter UNE SEULE FOIS après redémarrage Strapi CT
-- ============================================================

SET NAMES utf8mb4;
SET foreign_key_checks = 0;

-- ── Thématiques newsletter ────────────────────────────────────
INSERT INTO newsletter_topics
  (document_id, topic_id, label, description, color, sort_order, is_active, created_at, updated_at, published_at)
VALUES
  ('nt-gen', 'generalites', 'Actualités générales', 'Le tour de l''info du jour',   '#1D2939', 0, 1, NOW(), NOW(), NOW()),
  ('nt-pol', 'politique',   'Politique',            'Gouvernement, institutions, élections', '#0A8A43', 1, 1, NOW(), NOW(), NOW()),
  ('nt-eco', 'economie',    'Économie',             'Marchés, entreprises, finances', '#0D6DAE', 2, 1, NOW(), NOW(), NOW()),
  ('nt-spt', 'sports',      'Sports',               'Football, athlétisme, Lions indomptables', '#F21F26', 3, 1, NOW(), NOW(), NOW()),
  ('nt-cul', 'culture',     'Culture',              'Arts, patrimoine, cinéma, littérature', '#E8C21A', 4, 1, NOW(), NOW(), NOW()),
  ('nt-soc', 'societe',     'Société',              'Éducation, santé, environnement', '#7C3AED', 5, 1, NOW(), NOW(), NOW()),
  ('nt-int', 'international','International',       'Afrique et monde en bref',       '#EA580C', 6, 1, NOW(), NOW(), NOW());

-- ── Services de contact ───────────────────────────────────────
INSERT INTO contact_services
  (document_id, name, description, email, phone, hours, icon, color, sort_order, is_active, created_at, updated_at, published_at)
VALUES
  ('cs-red',  'Rédaction',          'Proposer un sujet, signaler une information, envoyer un communiqué de presse',
   'redaction@cameroon-tribune.cm',  '+237 222 30 43 47', 'Lun-Ven : 7h30 - 17h00', 'Newspaper',   '#066833', 0, 1, NOW(), NOW(), NOW()),
  ('cs-pub',  'Régie Publicitaire', 'Espaces publicitaires print et digital, tarifs et insertions',
   'publicite@cameroon-tribune.cm',  '+237 222 30 43 62', 'Lun-Ven : 8h00 - 16h30', 'Megaphone',   '#1FA9E1', 1, 1, NOW(), NOW(), NOW()),
  ('cs-abo',  'Abonnements',        'Souscrire, renouveler ou gérer votre abonnement numérique ou papier',
   'abonnements@cameroon-tribune.cm','+237 222 30 43 58', 'Lun-Ven : 8h00 - 16h00', 'CreditCard',  '#0A8A43', 2, 1, NOW(), NOW(), NOW()),
  ('cs-dg',   'Direction Générale', 'Partenariats institutionnels, courrier officiel',
   'dg@sopecam.cm',                  '+237 222 30 40 01', 'Sur rendez-vous',          'Briefcase',   '#1D2939', 3, 1, NOW(), NOW(), NOW()),
  ('cs-tech', 'Support Technique',  'Problèmes d''accès numérique, application mobile, newsletter',
   'support@cameroon-tribune.cm',    NULL,                'Lun-Ven : 8h00 - 17h00',  'Headphones',  '#6366F1', 4, 1, NOW(), NOW(), NOW());

-- ── FAQ ───────────────────────────────────────────────────────
INSERT INTO faqs
  (document_id, question, answer, category, sort_order, is_active, created_at, updated_at, published_at)
VALUES
  ('faq-01', 'Comment s''abonner à la version numérique ?',
   'Rendez-vous sur notre portail d''abonnement et choisissez votre formule. L''accès est immédiat après validation du paiement.',
   'abonnement', 0, 1, NOW(), NOW(), NOW()),

  ('faq-02', 'Puis-je acheter un seul numéro sans abonnement ?',
   'Oui, vous pouvez acheter n''importe quelle édition à l''unité depuis le Kiosque numérique, à partir de 400 FCFA.',
   'abonnement', 1, 1, NOW(), NOW(), NOW()),

  ('faq-03', 'Quels moyens de paiement acceptez-vous ?',
   'Nous acceptons Orange Money, MTN Mobile Money et les cartes bancaires (Visa, Mastercard).',
   'abonnement', 2, 1, NOW(), NOW(), NOW()),

  ('faq-04', 'Comment signaler une erreur dans un article ?',
   'Envoyez un email à redaction@cameroon-tribune.cm en indiquant le titre de l''article et la nature de l''inexactitude. Notre équipe traitera votre signalement sous 48h.',
   'general', 0, 1, NOW(), NOW(), NOW()),

  ('faq-05', 'La newsletter est-elle gratuite ?',
   'Oui, la newsletter Cameroon Tribune est entièrement gratuite. Il vous suffit de vous inscrire avec votre adresse email.',
   'general', 1, 1, NOW(), NOW(), NOW()),

  ('faq-06', 'Comment me désabonner de la newsletter ?',
   'Cliquez sur le lien "Se désabonner" en bas de chaque email, ou rendez-vous sur la page /newsletter et utilisez le formulaire de désabonnement.',
   'general', 2, 1, NOW(), NOW(), NOW()),

  ('faq-07', 'Puis-je accéder aux archives depuis l''application mobile ?',
   'Le portail Archives est disponible sur le site web. L''application mobile donne accès aux éditions numériques via votre abonnement actif.',
   'numerique', 0, 1, NOW(), NOW(), NOW()),

  ('faq-08', 'Comment soumettre un publi-rédactionnel ?',
   'Contactez notre Régie Publicitaire par email à publicite@cameroon-tribune.cm pour obtenir nos tarifs et conditions.',
   'publicite', 0, 1, NOW(), NOW(), NOW());

SET foreign_key_checks = 1;

-- Vérification
SELECT 'newsletter_topics'  AS tbl, COUNT(*) n FROM newsletter_topics
UNION SELECT 'contact_services', COUNT(*) FROM contact_services
UNION SELECT 'faqs',             COUNT(*) FROM faqs;
