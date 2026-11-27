# Migration landing abonnement (`/subscription` CT → `/abonnement`)

**Prompt** : PROMPT 6.1 — Audit page Subscription CT à migrer  
**Date** : 2026-05-27  
**Contrainte** : lecture seule (audit produit, pas d’implémentation)

---

## Synthèse exécutive

| Zone | État actuel CT (`/subscription`) | État abonnement | Cible |
|------|----------------------------------|-----------------|-------|
| Landing commerciale | **Complète** (`Subscription.tsx`, step 1) — design premium, contenu marketing | **Absente** — `app/page.tsx` = `LoginPage` uniquement | **`/abonnement`** (PROMPT 6.2) |
| Tunnel achat / paiement | **Mock** (steps 2–5 : compte fictif, paiement simulé, `grantEditionAccess` localStorage) | **Fonctionnel** (`/inscription`, `/connexion`, `/espace-abonne/paiement/abonnement/[offerId]`, `/espace-abonne/paiement/[editionId]`) | Tunnel abonnement existant |
| Tarifs affichés | **strapi-journal-numerique** `subscription-plans` (5 formules × 3 durées) | **strapi-abonnement-numerique** `subscription-offers` (2 offres seed : 6 et 12 mois) | **Prix facturés = strapi-abonnement-numerique** ; grille marketing CT = vitrine si diverge |
| Éditions hero / unitaire | **strapi-abonnement-numerique** `editions` (via `useEditions` + proxy CT) | Strapi `editions` | Inchangé — déjà aligné |
| Liens CT | Mix `/subscription` (interne) et `buildSubscriptionUrl()` → `/abonnement` (404 aujourd’hui) | Route `/abonnement` à créer | PROMPT 6.3 : redirect 308 + liens unifiés |

**Décision produit** : la page CT `/subscription` ne doit plus être le point d’entrée commercial. La landing vit sur le portail abonnement ; CT redirige ou pointe vers `{ABONNEMENT_URL}/abonnement`.

---

## Inventaire `Subscription.tsx` — sections et destinataires

Légende **Destinataire** : où la section doit vivre après migration.  
Légende **Données** : source API / contenu au runtime.

| # | Section UI (CT) | Lignes / repère | Destinataire Phase 6 | Données | Notes |
|---|-----------------|-----------------|----------------------|---------|-------|
| 0 | **Header CT** | `<Header />` global | **Hors scope landing abonnement** — CT garde son header ; landing abonnement = layout public dédié (nav CT + connexion) | — | Ne pas réutiliser `Header.tsx` CT tel quel sur abonnement |
| 1 | **Hero** — badge, H1, accroche, 2 CTAs | step 1, `py-24` dark | `components/landing/LandingHero.tsx` sur `/abonnement` | **Statique** (copy Subscription.tsx) + **édition du jour** : `GET /api/editions` (strapi-abonnement-numerique) | CTA « Découvrir les offres » → ancre `#forfaits` ; CTA « Édition du jour » → tunnel achat unitaire abonnement |
| 2 | **Social proof** — avatars + « +15k » | hero, sous CTAs | `LandingHero` ou `LandingSocialProof.tsx` | **Mock** (pravatar.cc) — pas de compteur réel | Pas de section « témoignages » textuels dans Subscription.tsx ; enrichir en 6.2 si besoin produit |
| 3 | **Visuel édition du jour** | hero colonne droite | `LandingHero` (carte cover) | **strapi-abonnement-numerique** `editions` — 1ère édition publiée tri `date:desc` | Déjà branché côté CT via `useEditions` → même fetch server-side abonnement |
| 4 | **Grille forfaits** — 4 plans + carte unitaire | `#plans` | `components/landing/LandingPlans.tsx` — ancre **`#forfaits`** (paywall CT utilise `#forfaits`) | **Cartes** : métadonnées marketing depuis **strapi-journal-numerique** `subscription-plans` (nom, tagline, highlights, icône, `popular`) ; **prix affichés pour offres achetables** : **strapi-abonnement-numerique** `subscription-offers` (`priceNum`, `durationMonths`) | Écart modèle : CT = 1 plan × 3 durées ; Strapi = 1 enregistrement par durée. Mapper par `code` + `durationMonths` ou simplifier l’UI sur les offres Strapi actives uniquement |
| 5 | **Why choose us** — 3 piliers | step 1 | `LandingValueProps.tsx` | **Statique** (tableau hardcodé) | Reprendre textes CT |
| 6 | **Bandeau sécurité / moyens de paiement** | sous value props | `LandingTrustBar.tsx` | **Statique** (VISA, OM, MTN, CB) ; méthodes réelles = config Strapi `payment-methods` au paiement | Affichage marketing seulement |
| 7 | **FAQ** — 3 questions accordion | step 1 | `LandingFaq.tsx` | **Statique** — constante `FAQ_ITEMS` | Adapter réponse paiement : renvoyer vers tunnel abonnement réel, pas « ce tunnel » |
| 8 | **Bandeau réassurance tunnel** (3 cartes) | affiché steps 2–4 | **Optionnel** sur landing ou **supprimé** | Statique | Spécifique au tunnel multi-étapes CT ; le tunnel abonnement a sa propre UX |
| 9 | **Footer CT** | `<Footer />` | `components/landing/LandingFooter.tsx` | Liens : CT (`NEXT_PUBLIC_CT_URL`), contact, légal, réseaux, apps | Reprendre structure `Footer.tsx` CT adaptée au domaine abonnement |
| 10 | **Step 2 — Config offre** (durée, équipe, récap) | tunnel | `/espace-abonne/paiement/abonnement/[offerId]` | **strapi-abonnement-numerique** offer + sièges org | Ne pas migrer la page ; CTA plan → `offerId` Strapi |
| 11 | **Step 2 — Achat unitaire** (édition) | tunnel | `/espace-abonne/paiement/[editionId]` ou kiosque public + login | **strapi-abonnement-numerique** `editions.price` | Query CT `?unit=true&edition=` → redirect abonnement avec params (6.3) |
| 12 | **Step 3 — Compte** (register/login mock) | tunnel | `/inscription` ou `/connexion?returnUrl=` | Auth réelle `ct-session` | `returnUrl` = page paiement cible |
| 13 | **Step 4 — Paiement mock** (promo, OM/MTN/CB/PayPal) | tunnel | Pages paiement existantes abonnement | **Promos** : à brancher sur strapi-abonnement-numerique si existant ; sinon hors scope | `usePromoCodes` CT = strapi-journal-numerique uniquement — ne pas utiliser pour facturation |
| 14 | **Step 5 — Succès + redirect kiosque** | tunnel | Flux post-paiement abonnement | Strapi subscriptions / transactions | Mock CT : `grantEditionAccess` localStorage — **à abandonner** |

**Validation PROMPT 6.1** : chaque bloc identifiable de `Subscription.tsx` a un destinataire (landing section, tunnel abonnement existant, ou abandon mock).

---

## Témoignages, FAQ, footer

### Témoignages

- **Subscription.tsx** : **aucune section témoignages** (citations clients, carousel, notes).
- Contenu proche : **social proof** hero (avatars fictifs + « +15k lecteurs »).
- **Recommandation 6.2** : migrer le social proof tel quel ; ajouter une section témoignages seulement si le produit fournit du contenu réel (sinon omettre pour éviter le mock).

### FAQ

Source : constante `FAQ_ITEMS` dans `Subscription.tsx` :

| Question | Réponse actuelle | Ajustement landing |
|----------|------------------|-------------------|
| À quel moment accéder au PDF ? | Dès validation paiement → kiosque | OK — aligné tunnel réel |
| Acheter un seul numéro ? | Oui, sans engagement | CTA vers paiement édition |
| Moyens de paiement ? | OM, MTN, CB, PayPal « dans ce tunnel » | Reformuler : « sur la plateforme abonnement » ; liste depuis config paiement Strapi |

### Footer

- CT : `components/Footer.tsx` — bandeau services (abonnement, publicité, kiosque), colonnes rubriques, contact, légal, réseaux, apps stores.
- Abonnement : pas de footer riche public aujourd’hui (`LoginPage` = bloc info minimal).
- **Cible 6.2** : footer dédié landing avec liens vers site CT, `/connexion`, `/inscription`, pages légales abonnement, contact, réseaux.

---

## Mapping sources de données

### Plans / tarifs

| Champ UI | strapi-journal-numerique `subscription-plans` | strapi-abonnement-numerique `subscription-offers` | Rôle |
|----------|------------------------------|---------------------------------------|------|
| `name`, `tagline`, `description` | ✓ | `name`, `description` (court) | Marketing : **priorité strapi-journal-numerique** pour richesse |
| `highlights[]`, `icon`, `color`, `popular` | ✓ | ✗ | **Vitrine strapi-journal-numerique** uniquement |
| `pricing.monthly/semester/annual` | ✓ | ✗ (une ligne = une durée) | **Affichage** : dériver depuis offres Strapi ; **ne pas** afficher un prix CT si aucune offre Strapi correspondante |
| `price` / `priceNum` facturé | ✗ (non utilisé au paiement CT mock) | ✓ **`priceNum`** | **Source de vérité checkout** |
| `durationMonths` | via grille CT | ✓ | Clé de jointure marketing ↔ offre réelle |
| `billingType`, sièges (`team` / `corporate`) | `type`, `maxUsers` | `billingType`, `defaultSeatCount`, `pricePerSeat`, `maxSeats` | Offres org : tunnel `/espace-abonne/paiement/abonnement/[offerId]` (déjà géré) |
| `active` | implicite (liste seed) | ✓ `active` | Filtrer offres landing |

**Écart prix connu (seed)** :

| Produit | strapi-journal-numerique (référence marketing) | strapi-abonnement-numerique (facturable) |
|---------|-------------------------------|------------------------------|
| Journal PDF 6 mois | `pricingSemester` = **26 250** | Offre id 1 = **26 250** ✓ |
| Journal PDF 12 mois | `pricingAnnual` = **52 500** | Offre id 2 = **52 500** ✓ |
| Offre Numérique, Intégrale, Team, Corporate | 5 plans complets | **Aucune offre Strapi** seed | Créer offres Strapi ou masquer cartes sans offre active |

**Règle** : au clic « S’abonner », l’`offerId` Strapi et le `priceNum` affiché doivent provenir de **strapi-abonnement-numerique**. Les montants strapi-journal-numerique servent de **fallback vitrine** uniquement si explicitement synchronisés et marqués « indicatif » — par défaut, **ne pas** montrer un prix non facturable.

### Éditions

| Usage | API | Hook / fetch CT | Cible abonnement |
|-------|-----|-----------------|------------------|
| Hero + achat unitaire | `GET /editions` (strapi-abonnement-numerique) | `useEditions` → `apiAbonnement` | Server Component `loadCollection` editions publiées |
| Prix unitaire | `edition.price` (défaut 400) | idem | Idem — **400 FCFA** cohérent avec copy CT |

### Articles premium (teasers)

- **Absent** de `Subscription.tsx` step 1.
- **Ajout PROMPT 6.2** : 3–6 articles `isPremium=true` depuis **strapi-journal-numerique** `/articles` (server-side).

### Codes promo

- CT : `usePromoCodes` → **strapi-journal-numerique** `/promo-codes`.
- Tunnel abonnement réel : vérifier campagnes / promos **strapi-abonnement-numerique** (`campaigns` seed).
- **Ne pas** réutiliser les promos strapi-journal-numerique pour le paiement sans synchronisation explicite.

---

## CTAs — mapping comportement

| CTA Subscription.tsx | Comportement actuel CT | Cible abonnement |
|----------------------|------------------------|------------------|
| « Découvrir les offres » | `#plans` | `{ABONNEMENT_URL}/abonnement#forfaits` |
| « Acheter l’édition du jour (400 FCFA) » | step 2 mock unitaire | `{ABONNEMENT_URL}/espace-abonne/paiement/{editionId}` ou `/connexion?returnUrl=...` si non connecté |
| « Sélectionner » (plan) | step 2 mock abonnement | `/inscription?returnUrl=/espace-abonne/paiement/abonnement/{offerId}` ou paiement direct si session |
| « Créer un compte » / login step 3 | mock → step 4 | `/inscription` / `/connexion` |
| « Valider paiement » | mock + localStorage | Page paiement abonnement existante |
| « Mon compte » succès | `buildAccountUrl()` | `/espace-abonne` ✓ déjà correct |
| « Accéder au kiosque » | redirect abonnement kiosque | `/espace-abonne/kiosque` ✓ |

**Liens CT à migrer (grep)** — remplacer `/subscription` par `buildSubscriptionUrl()` ou redirect (PROMPT 6.3) :

- `Header.tsx`, `Footer.tsx`, `PremiumPaywall.tsx`, `Article.tsx`, `Rubrique.tsx`, `Kiosque.tsx`, `Home2.tsx`, `Contact.tsx`, `PersonalityDetail.tsx`, `Personalities.tsx`, `UserAccount.tsx`.

**Ancre paywall** : `PremiumPaywall` / `PremiumLoginModal` utilisent `buildSubscriptionUrl()#forfaits` — la landing doit exposer `id="forfaits"` (pas `#plans`).

---

## Tunnel multi-étapes CT — à ne pas porter

Le composant `Subscription.tsx` (~1180 lignes) mélange landing (step 1) et tunnel (steps 2–5). Après migration :

| Step CT | Statut | Remplacement |
|---------|--------|--------------|
| 1 Landing | **Migrer** vers `/abonnement` | Composants `components/landing/*` |
| 2 Configuration | **Mock** | Paiement abonnement / édition |
| 3 Compte | **Mock** (pas d’API auth) | `/inscription`, `/connexion` |
| 4 Paiement | **Mock** (`setTimeout`, faux `transactionId`) | `/espace-abonne/paiement/*` |
| 5 Succès | **Mock** + `grantEditionAccess` | Retour passerelle paiement réelle |

**Fichiers CT post-6.3** : `app/subscription/page.tsx` → redirect 308 ; `src-pages/Subscription.tsx` → archive / `_deprecated` (optionnel).

---

## Schéma cible (flux utilisateur)

```mermaid
flowchart LR
  CT[next-journal-numerique paywall / header / footer] -->|buildSubscriptionUrl| LAND["/abonnement landing"]
  LAND -->|S'abonner| SIGN["/inscription ou /connexion"]
  SIGN --> PAY["/espace-abonne/paiement/abonnement/offerId"]
  LAND -->|Edition unitaire| PAYE["/espace-abonne/paiement/editionId"]
  PAY --> KIOSQUE["/espace-abonne/kiosque"]
  PAYE --> KIOSQUE
```

---

## Actions suivantes (prompts 6.2 → 6.3)

| Priorité | Action | Prompt |
|----------|--------|--------|
| P0 | Créer `abonnement/app/abonnement/page.tsx` + `components/landing/*` | 6.2 |
| P0 | Fetch server `subscription-offers` + `editions` ; teasers articles premium strapi-journal-numerique | 6.2 |
| P0 | Aligner ancres `#forfaits` ; metadata SEO | 6.2 |
| P1 | Enrichir seed Strapi (offres Numérique / Intégrale / Team) ou réduire grille aux 2 offres actuelles | Produit + strapi-abonnement-numerique |
| P1 | Redirect 308 `next-journal-numerique/subscription` + grep liens | 6.3 |
| P2 | Section témoignages réels (si contenu éditorial) | 6.2 optionnel |

---

## Validation PROMPT 6.1

- [x] Chaque section `Subscription.tsx` a un destinataire (tableau § Inventaire)
- [x] Source de vérité prix identifiée : **`strapi-abonnement-numerique.subscription-offers.priceNum`** pour tout checkout ; **strapi-journal-numerique.subscription-plans** = contenu marketing et vitrine non facturante si diverge
