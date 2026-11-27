# User Stories – Cameroon Tribune Plateforme Abonnements

## 1. Administration (Back-office)

### Super Admin
- En tant que Super Admin, je veux créer, modifier et supprimer des éditions pour gérer le contenu publié.
- En tant que Super Admin, je veux gérer les rôles et permissions des autres administrateurs.
- En tant que Super Admin, je veux consulter les logs et l’historique des actions sensibles.

### Éditeur
- En tant qu’Éditeur, je veux ajouter une nouvelle édition PDF avec métadonnées et preview.
- En tant qu’Éditeur, je veux modifier les informations d’une édition existante.
- En tant qu’Éditeur, je veux filtrer et rechercher les éditions par type, date, statut.

### Support Client
- En tant que Support, je veux créer ou modifier un abonné pour assister les utilisateurs.
- En tant que Support, je veux réinitialiser le mot de passe d’un abonné.
- En tant que Support, je veux débloquer un compte ou supprimer un appareil.

### Marketing
- En tant que Marketing, je veux segmenter les abonnés pour des campagnes ciblées.
- En tant que Marketing, je veux envoyer des emails promotionnels ou transactionnels.

## 2. Utilisateur final (Front-office)

### Abonné personnel
- En tant qu’abonné, je veux m’authentifier par email/mot de passe pour accéder à mon espace.
- En tant qu’abonné, je veux consulter mon tableau de bord (statut, abonnements, notifications).
- En tant qu’abonné, je veux accéder au kiosque numérique et lire les éditions PDF auxquelles j’ai droit.
- En tant qu’abonné, je veux gérer mon profil et mes appareils connectés.
- En tant qu’abonné, je veux recevoir des rappels avant expiration de mon abonnement.

### Abonné institutionnel
- En tant qu’abonné institutionnel, je veux gérer plusieurs utilisateurs sous un même compte (phase 2+).

## 3. Parcours utilisateurs clés (Checklist)

- [ ] Connexion sécurisée (JWT, refresh token)
- [ ] Création/gestion d’une édition (admin)
- [ ] Import/gestion des abonnés (admin/support)
- [ ] Attribution/renouvellement d’abonnement (admin/support)
- [ ] Accès au kiosque et lecture PDF (abonné)
- [ ] Gestion des appareils (abonné/support)
- [ ] Notifications et emails transactionnels (tous)
- [ ] Logs et audit (admin)

## 4. Découpage Todo Développement (MVP)

### Backend (Strapi + PostgreSQL)
- [ ] Scaffold collections et relations (users, subscribers, offers, subscriptions, editions, devices, payments, invoices, notifications, logs, support)
- [ ] Configurer plugins (email, cron, GCS provider, sécurité)
- [ ] Développer endpoints personnalisés (auth, PDF, appareils, support)
- [ ] Sécuriser les accès (RBAC, JWT, rate limiting)

### Frontend (Next.js + Tailwind CSS)
- [ ] Scaffold projet Next.js 14 + Tailwind + TypeScript
- [ ] Authentification sécurisée (cookie httpOnly)
- [ ] Pages principales : login, dashboard, kiosque, liseuse PDF, profil, gestion appareils
- [ ] Intégration API Strapi (SWR, axios)
- [ ] Responsive design mobile-first

### Intégration & Tests
- [ ] Intégration Google Cloud Storage (PDF)
- [ ] Tests fonctionnels (mobile/desktop)
- [ ] Déploiement Vercel (front) + Google Cloud (back)
- [ ] Documentation technique et utilisateur

---

> Cette synthèse servira de base pour le suivi du projet et la validation des étapes. Prêt à passer au scaffold technique (backend et frontend) ?
