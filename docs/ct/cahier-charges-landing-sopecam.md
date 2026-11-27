# Cahier des charges — Landing SOPECAM « Abonnement Cameroon Tribune »

| Attribut | Valeur |
|----------|--------|
| **Référence** | `CT-DOC-PROMOTE-001` |
| **Version** | 1.0.0 |
| **Date** | 2026-05-27 |
| **Statut** | 📋 Spécification — prêt pour implémentation (PROMPT 0.1) |
| **Périmètre** | `next-journal-numerique` · `strapi-abonnement-numerique` · `abonnement` |
| **Document lié** | `prompts-landing-sopecam-abonnement.md` (plan d'exécution prompt par prompt) |

---

## Table des matières

1. [Objectifs & hors périmètre](#1-objectifs--hors-périmètre)
2. [Parcours utilisateur](#2-parcours-utilisateur)
3. [Politique page orpheline `/promote`](#3-politique-page-orpheline-promote)
4. [Charte visuelle & conversion](#4-charte-visuelle--conversion)
5. [Architecture technique](#5-architecture-technique)
6. [Modèle de données `subscription-lead`](#6-modèle-de-données-subscription-lead)
7. [Catalogue produits & règles CTA](#7-catalogue-produits--règles-cta)
8. [Emails (mailer strapi-abonnement-numerique)](#8-emails-mailer-strapi-abonnement-numerique)
9. [Sécurité & confidentialité](#9-sécurité--confidentialité)
10. [Admin abonnement](#10-admin-abonnement)
11. [Plan de tests & critères d'acceptation](#11-plan-de-tests--critères-dacceptation)
12. [Annexes](#12-annexes)

---

## 1. Objectifs & hors périmètre

### 1.1 Objectifs

Mettre en ligne une landing **belle**, **fidèle** au document officiel « OFFRE TARIFAIRE SOPECAM NUMERIQUE », **orientée conversion** :

| Objectif | Description |
|----------|-------------|
| **Exposer l'offre** | Présentation SOPECAM, produits presse, chiffres, prestations, grilles tarifaires pub Meta et abonnement numérique — contenu **verbatim** |
| **Convertir** | Inciter au **clic** sur une offre puis à l'**envoi d'une demande de souscription** (≤ 3 clics) |
| **Persister** | Enregistrer chaque demande dans la BD **strapi-abonnement-numerique** (Strapi) |
| **Notifier** | Email interne à `mimb.nout@gmail.com` + accusé de réception au demandeur |
| **Traiter** | Permettre à l'équipe commerciale de gérer les demandes dans l'admin **abonnement** |

### 1.2 Double contrainte produit

| Pilier | Règle |
|--------|--------|
| **Contenu exact** | Textes, titres de sections, listes, chiffres, colonnes et montants conformes au document source — **aucune reformulation** des tarifs ou libellés officiels |
| **Conversion** | CTA visibles sur chaque offre tarifaire ; hero avec scroll vers abonnement ; modal formulaire ; section abonnement visuellement prioritaire |
| **Style exact** | Hiérarchie typographique, tableaux, stats grid, bloc contact — cf. [§4](#4-charte-visuelle--conversion) et Annexe D du fichier prompts |
| **Beau & pro** | Rendu institutionnel premium (SOPECAM / CT), pas une page blog ni l'admin Strapi |

### 1.3 Hors périmètre (v1)

| Exclu | Raison |
|-------|--------|
| Paiement en ligne | Demande manuelle ; activation par conseiller |
| Création automatique de compte abonné | Lead avant inscription |
| Lien depuis Home, Header, Footer, sitemap | Page orpheline — URL directe uniquement |
| Indexation SEO | `noindex, nofollow` volontaire |
| Appel HTTP `/api/email/*` depuis le front | Emails via mailer Strapi uniquement |
| Envoi SMTP depuis next-journal-numerique ou app abonnement | Idem |
| Modification des tarifs côté admin | Contenu statique dans le code (v1) |
| Champs formulaire au-delà de nom, email, téléphone | v2 si besoin |

### 1.4 Stack & projets

| Couche | Projet | Chemin | Rôle |
|--------|--------|--------|------|
| Landing publique | **next-journal-numerique** | `ct/next-journal-numerique/` | Page `/promote`, formulaire, proxy API |
| Persistance + emails | **strapi-abonnement-numerique** | `strapi-abonnement-numerique/` | Strapi — entité `subscription-lead`, route submit, mailer |
| Admin commercial | **abonnement** | `abonnement/` | Liste / traitement manuel des demandes |

**Références code existantes (réutiliser, ne pas dupliquer)** :

| Besoin | Fichier existant |
|--------|------------------|
| Landing CT avec Header (à **ne pas** copier) | `ct/next-journal-numerique/app/welcome/page.tsx` |
| Layout racine sans Header global | `ct/next-journal-numerique/app/layout.tsx` — Header/Footer ajoutés par page, pas par root |
| Mailer transactionnel | `strapi-abonnement-numerique/src/utils/mailer.ts` — `sendTransactionalEmail` |
| Pattern email post-insertion | `strapi-abonnement-numerique/src/api/organization-invite/services/organization-invite.ts` |
| Proxy Strapi abonnement (server) | `ct/next-journal-numerique/lib/strapi.ts` — `fetchAbonnementAPI` |
| Admin liste | `abonnement/app/admin/abonnements/page.tsx` (pattern table + filtres) |

---

## 2. Parcours utilisateur

### 2.1 Flux principal

```mermaid
flowchart TD
  A[URL directe /promote] --> B[Hero: logo + titres + CTA scroll]
  B --> C[Lecture sections document SOPECAM]
  C --> D{Clic CTA offre}
  D -->|Souscrire / Demander| E[Modal formulaire + récap produit]
  E --> F[Saisie nom, email, téléphone]
  F --> G[Envoyer ma demande]
  G --> H[POST next-journal-numerique API]
  H --> I[POST strapi-abonnement-numerique submit]
  I --> J[(subscription-lead BD)]
  J --> K[mailer: admin + client]
  G --> L[Écran succès modal]
  K --> M[Accusé email demandeur]
  K --> N[Notification mimb.nout@gmail.com]
```

### 2.2 Parcours en ≤ 3 clics (critère conversion)

| Étape | Action utilisateur | Clic # |
|-------|-------------------|--------|
| 1 | Arrivée sur `/promote` (URL partagée) | — |
| 2 | Clic **« Souscrire »** (ou « Demander cette offre ») sur une ligne tarifaire | 1 |
| 3 | Remplissage formulaire + **« Envoyer ma demande de souscription »** | 2 |

*(Le scroll hero « Voir les offres d'abonnement » ne compte pas comme clic conversion — navigation uniquement.)*

### 2.3 États UI

| État | Comportement |
|------|--------------|
| Idle | Page document + CTA par ligne produit |
| Produit sélectionné | Ligne surlignée ; sticky bar mobile optionnelle |
| Modal ouverte | Récap produit + 3 champs ; focus trap |
| Submitting | Bouton désactivé + loader |
| Succès | Message + rappel email ; fermeture modal |
| Erreur API | Message générique ; lead non créé — retry possible |

### 2.4 Ordre des sections à l'écran

**Strictement** l'ordre du document SOPECAM (pas de réordonnancement) :

1. Hero (additif : logo, titres, accroche 1 phrase, CTA scroll)
2. Présentation
3. Nos produits presse *(informatif)*
4. Notre présence digitale en chiffres
5. Nos prestations *(CTA cartes)*
6. Grille tarifaire publicitaire Meta *(CTA par ligne)*
7. **Tarifaire abonnement numérique** *(zone conversion n°1 — `#tarifaire-abonnement`)*
8. Contact

---

## 3. Politique page orpheline `/promote`

### 3.1 Règles

| Règle | Détail |
|-------|--------|
| **URL publique** | `https://{domaine-ct}/promote` (prod : `:444/promote`) |
| **Accès** | URL directe, QR code, email commercial, réseaux sociaux — **pas** via navigation site CT |
| **Layout** | `app/promote/layout.tsx` dédié — **sans** `Header` / `Footer` CT |
| **SEO** | `metadata.robots = { index: false, follow: false }` |
| **Sitemap** | `/promote` **absent** de `sitemap.ts` |
| **Redirects** | Aucun redirect automatique depuis `/`, `/welcome`, `/abonnement` |

### 3.2 Fichiers interdits pour liens entrants

Ne **jamais** ajouter `href="/promote"` ou équivalent dans :

- `ct/next-journal-numerique/components/Header.tsx`
- `ct/next-journal-numerique/components/Footer.tsx`
- `ct/next-journal-numerique/src-pages/Home.tsx`
- `ct/next-journal-numerique/lib/institutionalPages.tsx`
- `ct/next-journal-numerique/lib/landing/landing-links.ts`
- `ct/next-journal-numerique/app/welcome/page.tsx`
- `ct/next-journal-numerique/app/abonnement/page.tsx`

### 3.3 Non-régression (grep obligatoire avant merge)

```bash
# Depuis ct/next-journal-numerique — doit retourner 0 hors app/promote/ et documentation
rg '/promote' --glob '!app/promote/**' --glob '!documentation/**'
```

Documenter le résultat dans `sopecam-landing-isolation-checklist.md` (PROMPT 2.4).

---

## 4. Charte visuelle & conversion

### 4.1 Identité

| Élément | Valeur |
|---------|--------|
| Titre page (`h1`) | `Abonnement Cameroon Tribune` |
| Sous-titre document | `OFFRE TARIFAIRE SOPECAM NUMERIQUE` |
| Logo | Logo Cameroon Tribune (même asset que le site) |
| Couleur primaire CTA | `#066833` / hover `#0A8A43` |
| Texte principal | `#1D2939` / `#475467` |
| Fond page | `#ffffff` ou `#fafafa` |
| Conteneur | `max-width: 900px`, centré |
| Police | Sans-serif (Inter — variable root layout) ; titres sections en majuscules |

### 4.2 Composants document (Annexe D)

| Composant | Spécification |
|-----------|---------------|
| `h2` section | MAJUSCULES, 1.5–2em, bordure basse fine, marge 32px+ |
| Paragraphes | Interligne ~1.5 |
| Listes presse / prestations | `<ul>` ; icônes Lucide optionnelles |
| Stats grid | Cartes `#f5f5f5`, chiffres **gras**, grid responsive |
| Tableaux | `<th>` fond `#e0e0e0`, bordures fines, montants `text-right`, scroll horizontal mobile |
| Contact | Bloc encadré, fond contrasté léger |

### 4.3 Couche conversion (additifs autorisés)

| Élément | Texte / comportement |
|---------|---------------------|
| Accroche hero | 1 phrase max, ex. « Choisissez votre offre et envoyez votre demande — notre équipe vous accompagne. » |
| CTA hero | « Voir les offres d'abonnement » → scroll `#tarifaire-abonnement` |
| Sous-titre section abonnement | 1 phrase incitative, ex. « Choisissez votre formule et cliquez sur Souscrire » |
| CTA abonnement | **Souscrire** |
| CTA pub / prestation | **Demander cette offre** |
| Submit formulaire | **Envoyer ma demande de souscription** |
| Section abonnement | Fond `#f0fff4/40` ou bordure gauche vert 4px |
| Colonne table | **Action** — n'efface aucune colonne tarifaire existante |

### 4.4 Interdits design

- Hero sombre type `/welcome`
- Tableaux sans bouton action sur les lignes produits
- Reformulation des montants ou libellés tarifaires
- Popups multiples ou interstitiels

---

## 5. Architecture technique

### 5.1 Diagramme

```
[Navigateur]
    │ GET /promote
    ▼
[next-journal-numerique Next.js]
    │ app/promote/*  (layout orphelin)
    │ POST /api/promote/subscription-lead  (Route Handler server)
    ▼
[strapi-abonnement-numerique Strapi]
    │ POST /api/subscription-leads/submit  (auth: false, rate limit)
    │ → validate + catalog whitelist
    │ → insert subscription-lead
    │ → subscription-lead-email.ts → sendTransactionalEmail × 2
    ▼
[(MySQL subscription_leads)]

[abonnement admin]
    │ GET/PATCH subscription-leads (token admin)
    ▼
[/admin/demandes-sopecam]
```

### 5.2 Routes API

| Méthode | Route | Projet | Auth | Rôle |
|---------|-------|--------|------|------|
| `GET` | `/promote` | next-journal-numerique | Public | Page landing |
| `POST` | `/api/promote/subscription-lead` | next-journal-numerique | Public | Proxy + validation zod |
| `POST` | `/api/subscription-leads/submit` | strapi-abonnement-numerique | Public | Insert + emails |
| `GET` | `/api/subscription-leads` | strapi-abonnement-numerique | Admin token | Liste paginée |
| `PATCH` | `/api/subscription-leads/:id/status` | strapi-abonnement-numerique | Admin token | Màj statut + notes |

### 5.3 Payload submit

```json
{
  "fullName": "Jean Dupont",
  "email": "jean@example.com",
  "phone": "+237699000000",
  "productCode": "ABO-PREMIUM-ANNUEL",
  "productLabel": "Pack Premium — annuel",
  "productCategory": "abonnement",
  "priceLabel": "100 000 FCFA HT"
}
```

Réponse succès : `{ "ok": true, "referenceId": "<documentId>" }`

### 5.4 Variables d'environnement

| Variable | Projet | Usage |
|----------|--------|-------|
| `ABONNEMENT_API_URL` / `STRAPI_ABONNEMENT_NUMERIQUE_URL` | next-journal-numerique (server) | URL Strapi abonnement |
| `ABONNEMENT_API_TOKEN` | next-journal-numerique (server) | Optionnel — route submit publique |
| `SMTP_*`, `MAILERSEND_*`, `RESEND_*` | strapi-abonnement-numerique | Mailer (via `platform-setting` en priorité) |
| `ABONNEMENT_ADMIN_URL` | strapi-abonnement-numerique | Lien CTA email admin |
| `SOPECAM_LEAD_NOTIFY_EMAIL` | strapi-abonnement-numerique | Override v2 ; v1 hardcodé `mimb.nout@gmail.com` |

---

## 6. Modèle de données `subscription-lead`

### 6.1 Content-type Strapi

| UID | `api::subscription-lead.subscription-lead` |
| Collection | `subscription_leads` |
| draftAndPublish | `false` |

### 6.2 Champs

| Champ | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `fullName` | string | oui | — | Nom complet demandeur |
| `email` | email | oui | — | |
| `phone` | string | oui | — | Min 8 caractères (validation API) |
| `productCode` | string | oui | — | Doit exister dans catalogue serveur |
| `productLabel` | string | oui | — | Libellé affiché |
| `productCategory` | enum | oui | — | `pub_meta`, `abonnement`, `prestation`, `offre_speciale` |
| `priceLabel` | string | non | — | Ex. « 4 500 FCFA HT » ou « À négocier » |
| `status` | enum | oui | `pending` | `pending`, `contacted`, `converted`, `rejected` |
| `source` | string | oui | `promote-landing` | |
| `adminNotes` | text | non | — | Saisie admin |
| `ipHash` | string | non | — | SHA256 tronqué IP (anti-spam) |
| `userAgent` | string | non | — | |
| `submittedAt` | datetime | oui | now | |

### 6.3 Permissions

| Rôle | create | read | update | delete |
|------|--------|------|--------|--------|
| Public REST | ❌ | ❌ | ❌ | ❌ |
| Route custom submit | ✅ | — | — | — |
| Admin / API token | — | ✅ | ✅ | ❌ (audit trail) |

---

## 7. Catalogue produits & règles CTA

### 7.1 Source de vérité

Deux fichiers miroirs (sync manuelle v1) :

| Fichier | Projet |
|---------|--------|
| `src/config/sopecam-product-catalog.ts` | strapi-abonnement-numerique (whitelist API) |
| `lib/sopecam-offer/content.ts` | next-journal-numerique (affichage) |

Catalogue complet : **Annexe A** de `prompts-landing-sopecam-abonnement.md`.

### 7.2 Règles CTA par catégorie

| Catégorie | Sélectionnable | CTA | Exemples |
|-----------|----------------|-----|----------|
| `presse_info` | Non | — | Cameroon Tribune, CBT, Insider, Nyanga, WSL |
| `prestation` | Oui | Demander cette offre | Couverture média, pub digitale, … |
| `pub_meta` | Oui | Demander cette offre | Bandeau, visuel, vidéo, … |
| `abonnement` | Oui | **Souscrire** | Nyanga, Pack3T, Pack2M, Premium |
| `offre_speciale` | Oui | Demander cette offre | Tarifs « À négocier » |

### 7.3 Note documentaire (affichage sous tableaux pub)

> *Les frais techniques sont dus uniquement si la création du contenu est assurée par la SOPECAM.*

Texte exact — ne pas paraphraser.

---

## 8. Emails (mailer strapi-abonnement-numerique)

### 8.1 Principe

**Un seul canal d'envoi** : import direct de `sendTransactionalEmail` depuis `strapi-abonnement-numerique/src/utils/mailer.ts` dans le service `subscription-lead-email.ts`.

**Interdit** :
- `abonnement/lib/welcome-email.ts` (client HTTP)
- Routes `/api/email/subscriber-notification` appelées depuis la landing
- Nodemailer ou autre SMTP hors mailer central

### 8.2 Configuration provider

`getMailConfig()` lit en priorité `api::platform-setting.platform-setting` :

| Provider | Champs DB / env |
|----------|-----------------|
| gmail | `gmailUser`, `gmailPassword` / `SMTP_EMAIL`, `SMTP_PASSWORD` |
| mailersend | `mailersendApiKey`, sender email/name |
| resend | `resendApiKey`, sender email/name |

Layout HTML : header vert `#0f4d34`, titre doré « CAMEROON TRIBUNE », footer SOPECAM — **fourni par le mailer**, ne pas recréer.

### 8.3 Email 1 — Notification interne

| Attribut | Valeur |
|----------|--------|
| **Destinataire** | `mimb.nout@gmail.com` (hardcodé v1 — `sopecam-leads.ts`) |
| **Sujet** | `[Promote] Nouvelle demande — {{productLabel}}` |
| **Heading** | `Nouvelle demande de souscription` |
| **Body** | Nom, email, téléphone, produit, catégorie, prix, date, `referenceId` |
| **CTA optionnel** | « Voir dans l'admin » → `{ABONNEMENT_ADMIN_URL}/admin/demandes-sopecam` |

### 8.4 Email 2 — Accusé client

| Attribut | Valeur |
|----------|--------|
| **Destinataire** | `lead.email` |
| **toName** | `lead.fullName` |
| **Sujet** | `Accusé de réception — Demande d'abonnement Cameroon Tribune` |
| **Heading** | `Demande enregistrée` |

**Variables body** :

| Variable | Source |
|----------|--------|
| `{{fullName}}` | `lead.fullName` |
| `{{productLabel}}` | `lead.productLabel` |
| `{{priceLabel}}` | `lead.priceLabel` |
| `{{submittedDate}}` | `lead.submittedAt` format `fr-FR` |

Texte type : voir Annexe B du fichier prompts.

### 8.5 Gestion erreurs email

| Cas | Comportement |
|-----|--------------|
| Insert lead OK, email échoue | Lead **conservé** ; `strapi.log.warn` ; réponse API **201** au client |
| Insert échoue | **400/429** ; pas d'email |
| Provider non configuré | Log erreur ; même règle — lead prioritaire |

Pattern : `organization-invite.ts` (try/catch email, pas de rollback métier).

---

## 9. Sécurité & confidentialité

| Mesure | Détail |
|--------|--------|
| **Rate limit** | 5 requêtes / 15 min / IP sur submit (Map mémoire, pattern sponsored collect) |
| **Honeypot** | Champ caché `companyWebsite` — rejet silencieux si rempli |
| **Whitelist produit** | `productCode` validé contre catalogue serveur |
| **Validation** | Email format, phone min length, champs required |
| **Secrets** | Aucun token Strapi exposé au navigateur |
| **IP** | Stockée hashée (`ipHash`), pas en clair si possible |
| **RGPD** | Données contact pour traitement demande commerciale ; rétention selon politique SOPECAM (admin) |
| **noindex** | Pas d'indexation moteurs |

---

## 10. Admin abonnement

### 10.1 Page cible

| URL | ` /admin/demandes-sopecam` |
| Composant | `AdminSubscriptionLeads.tsx` |
| Sidebar | Entrée « Demandes SOPECAM » |

### 10.2 Fonctionnalités v1

| Fonction | Description |
|----------|-------------|
| Liste | Date, nom, email, téléphone, produit, prix, statut |
| Filtres | Statut (défaut `pending`), recherche nom/email |
| Détail | Fiche `documentId` — toutes les infos lead |
| Actions | Changer statut ; notes admin (`adminNotes`) |
| Suppression | ❌ v1 (audit trail) |

### 10.3 Statuts workflow manuel

```
pending → contacted → converted
                   ↘ rejected
```

---

## 11. Plan de tests & critères d'acceptation

### 11.1 Critères de done global

- [ ] `/promote` accessible par URL, sans Header/Footer CT
- [ ] Aucun lien site vers `/promote`
- [ ] Contenu + montants **100 % conformes** document SOPECAM
- [ ] Style conforme Annexe D
- [ ] Parcours ≤ 3 clics jusqu'à envoi formulaire
- [ ] Lead en BD + 2 emails via mailer
- [ ] Admin liste et màj statut OK

### 11.2 Scénarios recette (extrait — détail dans `sopecam-landing-test-report.md`)

| ID | Scénario |
|----|----------|
| SL-01 | Page sans Header/Footer |
| SL-01b | Grep isolation `/promote` |
| SL-01c | robots noindex |
| SL-02 | Contenu verbatim |
| SL-04 | Section abonnement + boutons Souscrire |
| SL-05 | Modal + récap produit |
| SL-06 | Parcours ≤ 3 clics |
| SL-08 | Lead en BD |
| SL-09 | Email admin |
| SL-10 | Accusé client |
| SL-12 | Admin statut |

---

## 12. Annexes

### Annexe A — Catalogue produits

Voir `prompts-landing-sopecam-abonnement.md` § Annexe A (codes `ABO-*`, `PUB-*`, `PREST-*`).

### Annexe B — Email accusé client

Voir `prompts-landing-sopecam-abonnement.md` § Annexe B.

### Annexe C — Mise en forme HTML/CSS

Voir `prompts-landing-sopecam-abonnement.md` § Annexe D.

### Annexe D — Constantes figées

| Constante | Valeur |
|-----------|--------|
| `SOPECAM_LEAD_NOTIFY_EMAIL` | `mimb.nout@gmail.com` |
| `source` | `promote-landing` |
| Devise | Francs CFA HT |

---

*Fin du cahier des charges — `CT-DOC-PROMOTE-001` v1.0.0*  
*Prochaine étape : PROMPT 0.2 — audit baseline (`sopecam-landing-audit-baseline.md`)*
