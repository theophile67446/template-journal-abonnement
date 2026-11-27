# Feuille de route — Organisations B2B & comptes entreprise

**Projet :** Abonnement Cameroun Tribune  
**Version :** 1.0  
**Date :** 23 mai 2026  
**Statut :** Spécification d’implémentation (à valider avant développement)

---

## 1. Objectifs

1. Introduire un **référentiel Organisation** (entreprises, institutions, ONG) partagé entre les abonnés.
2. Permettre la **sélection ou création inline** d’une organisation à la création / modification d’un abonné (sans quitter la page).
3. Faire évoluer le modèle vers un **abonnement organisation à sièges**, compatible avec le **système de paiement actuel** (`RenewalIntent` → `PaymentTransaction` → `Subscription` → `Invoice`).
4. Ajouter des **rôles au sein de l’organisation** (admin organisation, facturation, membre), distincts des **admins plateforme** Tribune.
5. S’intégrer au code existant (`lib/renewal-strategy.ts`, `lib/reader-access.ts`, `lib/payment-providers.ts`, admin RBAC) sans rupture pour les abonnés personnels.

---

## 2. État actuel (baseline)

### 2.1 Modèle abonné

| Champ | Rôle aujourd’hui |
|-------|------------------|
| `category` | Segment commercial (`personnel`, `entreprise`, `institution`, …) — configurable dans les paramètres |
| `company` | **Texte libre** — pas de liste, pas de normalisation |
| `accountType` (session) | Toujours `subscriber` pour tous |
| `subscription` / `expiry` | Champs dénormalisés sur l’abonné (affichage) |

**Limite :** deux abonnés de la même société peuvent avoir des noms d’entreprise différents ; aucune vue « par entreprise » fiable.

### 2.2 Chaîne de paiement actuelle (à préserver)

```mermaid
sequenceDiagram
  participant U as Abonné / Admin
  participant App as Next.js
  participant Strapi as Strapi Cloud
  participant PSP as Orange / MTN / Carte

  U->>App: Choisir offre (SubscriptionOffer)
  App->>App: resolveRenewalStrategy (stack / new / blocked)
  App->>Strapi: RenewalIntent (pending)
  U->>App: Paiement (OM / MoMo / carte)
  App->>PSP: Init transaction
  PSP-->>App: Callback / statut
  App->>Strapi: PaymentTransaction (paid)
  App->>Strapi: Subscription (actif / en_attente)
  App->>Strapi: Invoice (Payée / En attente)
  App->>U: Accès lecteur (reader-access)
```

**Entités clés (TypeScript / `lib/data.ts`) :**

| Entité | Rôle |
|--------|------|
| `SubscriptionOffer` | Catalogue tarifaire (durée, prix) |
| `RenewalIntent` | Intention de paiement (dates, montant, `renewalMode`, `subscriberId`) |
| `PaymentTransaction` | Trace PSP (référence, statut, `renewalIntentId`) |
| `Subscription` | Période d’accès (`subscriberId`, dates, statut) |
| `Invoice` | Facture (`subscriberId`, `subscriptionId`) |

**Règles métier existantes (`lib/renewal-strategy.ts`) :**

- Empilement des périodes (**stack**) : nouvel abonnement commence le lendemain de la fin de l’actif.
- Renouvellement abonné : fenêtre (ex. 60 jours avant échéance).
- Admin peut forcer un démarrage immédiat (`forceImmediate`).
- Blocage si suspendu ou renouvellement déjà en attente.

**Accès lecteur (`lib/reader-access.ts`) :**

- Vérification abonnement actif + période couvrant la date de l’édition.
- Pas de notion d’organisation aujourd’hui.

### 2.3 Admin plateforme vs client

- **RBAC admin** (`lib/rbac.ts`) : Super Admin, Support, Marketing, etc. — **uniquement** back-office Tribune.
- Aucun **admin organisation** côté espace abonné.

---

## 3. Principes d’architecture cible

### 3.1 Séparation des concepts

| Concept | Usage |
|---------|--------|
| **Catégorie abonné** | Segment marketing / notifications / filtres — **inchangé** |
| **Organisation** | Entité contractuelle (SARL, ministère, ONG) |
| **Membre** | Abonné lié à une organisation avec un **rôle organisation** |
| **Abonnement organisation** | Contrat + **sièges** ; les membres héritent l’accès |
| **Abonnement individuel** | Comportement actuel (1 abonné = 1 chaîne paiement) |

### 3.2 Règle d’or paiement

> **Tout paiement passe toujours par `RenewalIntent` + `PaymentTransaction`.**  
> On n’invente pas un second tunnel : on **étend** les entités existantes avec `organizationId` et `billingScope`.

### 3.3 Compatibilité ascendante

- Abonnés sans organisation : flux **identique** à aujourd’hui.
- Champ `company` : conservé en **cache d’affichage** (rempli depuis le nom de l’organisation) le temps des migrations.
- Offres existantes : réutilisables ; option future `billingType: individual | organization`.

---

## 4. Modèle de données Strapi (cible)

### 4.1 Collection `organization`

| Champ | Type | Description |
|-------|------|-------------|
| `documentId` | UID | Identifiant Strapi v5 |
| `name` | string | Nom affiché (raison sociale courte) |
| `legalName` | string? | Dénomination complète |
| `category` | enum | `entreprise` \| `institution` \| `organisation_internationale` |
| `email` | email? | Contact principal |
| `phone` | string? | |
| `address` | text? | |
| `taxId` | string? | NIF / RCCM (optionnel) |
| `notes` | text? | Interne admin |
| `isActive` | boolean | |
| `deletedAt` | datetime? | Corbeille (aligné éditions / abonnés) |

### 4.2 Extension `subscriber`

| Champ | Type | Description |
|-------|------|-------------|
| `organization` | relation manyToOne → organization? | **Nouveau** |
| `organizationRole` | enum? | `member` \| `org_admin` \| `billing` (Phase 3) |
| `company` | string | Dénormalisé = `organization.name` si lié |

**Règles :**

- Si `category` ∈ {`entreprise`, `institution`, `organisation_internationale`} → `organization` **recommandée obligatoire** (validation admin).
- Si `category` = `personnel` → `organization` null.

### 4.3 Extension abonnements & paiement (Phases 2+)

| Collection | Extensions |
|------------|------------|
| `subscription` | `organizationId?`, `seatAllocationId?`, `billingScope`: `individual` \| `organization` |
| `renewal-intent` | `organizationId?`, `seatCount?`, `initiatedBySubscriberId?` |
| `payment-transaction` | `organizationId?` (facultatif, copie pour reporting) |
| `invoice` | `organizationId?`, `billingName` (nom org sur PDF) |
| `subscription-offer` (optionnel) | `maxSeats?`, `billingType?`, `pricePerSeat?` |

### 4.4 Entité `organization-seat` (Phase 2 — option granulaire)

| Champ | Description |
|-------|-------------|
| `organizationId` | |
| `subscriberId` | Membre assigné |
| `subscriptionId` | Abonnement org parent |
| `status` | `active` \| `revoked` \| `pending_invite` |
| `assignedAt` | |

Alternative plus simple Phase 2 : compter les membres actifs liés à l’org + abonnement org actif, sans table siège dédiée (MVP sièges).

---

## 5. Phases d’implémentation

---

### Phase 1 — Référentiel Organisation (MVP métier)

**Durée indicative :** 1–2 sprints  
**Valeur :** liste d’entreprises, sélection / création inline, factures et recherche cohérentes.

#### 5.1.1 Backend / Strapi

- [ ] Créer le content-type `organization` (champs §4.1).
- [ ] Ajouter relation `subscriber.organization` + migration données.
- [ ] Permissions API token : CRUD organizations pour routes serveur.

#### 5.1.2 API Next.js

| Route | Méthode | Rôle |
|-------|---------|------|
| `/api/admin/organizations` | GET | Liste + recherche (admin) |
| `/api/admin/organizations` | POST | Création rapide (admin) |
| `/api/admin/organizations/[id]` | GET, PUT | Fiche / mise à jour |
| `/api/admin/organizations/[id]/trash` | POST | Soft delete (aligné corbeille) |
| `/api/admin/organizations/[id]/restore` | POST | Restauration |

- [ ] `lib/api.ts` : `apiOrganizations`, `mapOrganization`, `toStrapiOrganization`.
- [ ] `fetchAppData` : charger `organizations[]` dans `AppDataState`.

#### 5.1.3 Frontend admin

- [ ] Page **Admin → Organisations** (liste, recherche, fiche).
- [ ] Composant **`OrganizationCombobox`** :
  - recherche async ;
  - affichage nom + catégorie ;
  - bouton **« + Créer une organisation »** → modal (nom, catégorie, email, téléphone) → POST → sélection auto.
- [ ] Intégrer dans `AdminSubscriberForm` et `AdminSubscriberDetails` :
  - visible si catégorie institutionnelle ;
  - remplace le champ texte `company` (lecture seule ou auto-rempli).
- [ ] Import Excel abonnés : colonne `organization` (nom ou ID) + création org si absente (option).

#### 5.1.4 Inscription abonné (`SignupPage`)

- [ ] Si catégorie entreprise : combobox organisations **ou** création minimale (nom seul) — selon paramètre plateforme `subscriberRegistrationOrganizationRequired`.

#### 5.1.5 Migration

- [ ] Script admin : regrouper `subscriber.company` non vide → propositions de fusion.
- [ ] Rapport doublons (« Total », « TOTAL CAMEROUN »).

#### 5.1.6 Paiement (Phase 1)

- **Aucun changement** du tunnel paiement.
- [ ] Copier `organization.name` dans `Invoice` / PDF client (`lib/invoice-pdf.ts`) si `organizationId` présent.

#### 5.1.7 Critères d’acceptation Phase 1

- Un admin crée un abonné entreprise en sélectionnant une org existante en &lt; 3 clics.
- Création d’org sans quitter le formulaire abonné.
- Liste des organisations consultable et recherchable.
- Abonnés personnels inchangés.

---

### Phase 2 — Abonnement organisation & sièges

**Durée indicative :** 2–3 sprints  
**Valeur :** un contrat, N lecteurs ; facturation groupée.

#### 5.2.1 Modèle métier

- **Contrat organisation** = 1 `Subscription` avec `billingScope: organization` et `organizationId`.
- **`seatCount`** sur l’offre ou sur l’abonnement (ex. offre « Entreprise 10 postes »).
- **`seatsUsed`** = nombre de membres actifs liés à l’org (ou via `organization-seat`).

#### 5.2.2 Extension `resolveRenewalStrategy`

Nouveau fichier ou extension : `lib/organization-renewal-strategy.ts`

| Contexte | Comportement |
|----------|--------------|
| Paiement **individuel** | Logique actuelle (`subscriberId`) |
| Paiement **organisation** | Ancre = dernier abonnement **org** actif ; stack sur `organizationId` |
| Membre sans abonnement perso | Accès via abonnement org actif + siège assigné |

Paramètres supplémentaires :

```typescript
interface ResolveRenewalParams {
  // existants…
  organizationId?: string | null;
  billingScope?: "individual" | "organization";
  seatCount?: number;
}
```

#### 5.2.3 Chaîne paiement (intégration détaillée)

```mermaid
flowchart LR
  A[Admin / org_admin choisit offre] --> B{ billingScope }
  B -->|individual| C[RenewalIntent.subscriberId]
  B -->|organization| D[RenewalIntent.organizationId + seatCount]
  C --> E[resolveRenewalStrategy]
  D --> F[resolveOrganizationRenewalStrategy]
  E --> G[PaymentTransaction]
  F --> G
  G --> H[Subscription]
  H --> I[Invoice avec organizationId]
```

**Modifications :**

| Composant | Changement |
|-----------|------------|
| `RenewalIntent` | `organizationId?`, `seatCount?`, `billingScope` |
| `toStrapiRenewalIntent` | Sérialiser nouveaux champs |
| Page paiement abonnement | Choix « Personnel » vs « Mon organisation » si membre d’une org |
| Admin création abonnement | Option « Facturer l’organisation » sur fiche org |
| `apiRenewalIntents.start` | Accepter `organizationId` |
| Activation post-paiement | Créer **1** `Subscription` org ; ne pas dupliquer par membre |
| `checkSubscriberReaderAccess` | OR : abonnement perso actif **OU** siège org actif |

#### 5.2.4 Offres (`SubscriptionOffer`)

- [ ] Champs optionnels : `billingType`, `defaultSeatCount`, `pricePerSeat`, `maxSeats`.
- [ ] Admin offres : UI si `billingType === organization`.

#### 5.2.5 Facturation

- [ ] Facture émise au nom de l’**organisation** (adresse, NIF).
- [ ] `subscriberId` sur facture = payeur / contact (`billing` role) ou admin org.

#### 5.2.6 Critères d’acceptation Phase 2

- Paiement d’un pack 5 sièges crée 1 abonnement org + autorise 5 membres actifs.
- Le 6ᵉ membre est refusé ou déclenche upsell.
- Un membre sans abonnement perso lit le kiosque via l’org.
- Renouvellement org **stack** comme aujourd’hui (pas de perte de jours payés).

---

### Phase 3 — Rôles organisation & espace client

**Durée indicative :** 2 sprints  
**Valeur :** délégation côté client (invitations, équipe).

#### 5.3.1 Rôles

| Rôle | Code | Droits |
|------|------|--------|
| Membre | `member` | Lecture, appareils personnels |
| Admin organisation | `org_admin` | Inviter / désactiver membres, voir sièges, demander renouvellement |
| Facturation | `billing` | Voir / lancer paiements org, factures |

**Exclus :** éditions, paramètres plateforme, autres organisations.

#### 5.3.2 Session & garde-fous

- [ ] Étendre `SessionPayload` : `organizationId?`, `organizationRole?` (lecture seule depuis Strapi à chaque requête sensible).
- [ ] Middleware routes `/espace-abonne/organisation/*` : rôle minimum `org_admin` ou `billing`.

#### 5.3.3 Pages espace abonné

| Route | Contenu |
|-------|---------|
| `/espace-abonne/organisation` | Tableau de bord (sièges, échéance, membres) |
| `/espace-abonne/organisation/equipe` | Liste membres, invitation email |
| `/espace-abonne/organisation/facturation` | Factures org, bouton renouveler → tunnel paiement Phase 2 |

#### 5.3.4 Invitations

- [ ] `organization-invite` : token, email, expireAt, organizationId, role.
- [ ] Email template « invitation équipe ».
- [ ] Acceptation : rattache `subscriber.organization` + rôle.

#### 5.3.5 Paiement

- Seuls `org_admin` et `billing` peuvent lancer `RenewalIntent` avec `organizationId`.
- Membres : lecture seule sur facturation.

#### 5.3.6 Critères d’acceptation Phase 3

- Un `org_admin` invite un collègue ; après acceptation, le collègue accède au kiosque via siège org.
- Un membre simple ne voit pas les factures ni les invitations.

---

### Phase 4 — Options avancées

| Item | Statut | Description |
|------|--------|-------------|
| SSO / domaine email | ✅ | `emailDomains` sur organisation ; auto-rattachement à l'inscription (`resolveOrganizationSignupFields`) |
| SSO SAML | 🔶 | Champs `samlEnabled` + `samlMetadataUrl` (admin) ; intégration IdP complète = contact technique |
| Quotas appareils par org | ✅ | `organization.deviceLimit` ; pool partagé dans `device.register` / `device.status` |
| Reporting ARR par org | ✅ | Onglet Analytics « Organisations B2B » + export CSV |
| Contrat cadre multi-offres | ⏳ | Backlog : plusieurs abonnements org empilés |
| API export comptable | ✅ | `GET /api/admin/organizations/[id]/invoices-export` (CSV) |

---

## 6. Matrice d’impact sur le code existant

| Fichier / zone | Phase 1 | Phase 2 | Phase 3 |
|----------------|---------|---------|---------|
| `lib/data.ts` | `Organization`, étendre `Subscriber` | Étendre `RenewalIntent`, `Subscription`, `Invoice` | `OrganizationInvite`, rôles |
| `lib/api.ts` | `apiOrganizations` | Mapper champs org sur paiement | — |
| `contexts/AppContext.tsx` | `organizations` dans state | Helpers accès org | Session org |
| `lib/renewal-strategy.ts` | — | Wrapper org / individuel | — |
| `lib/reader-access.ts` | — | Héritage abonnement org | — |
| `lib/invoice-pdf.ts` | En-tête org | — | — |
| `components/pages/admin/AdminSubscriberForm.tsx` | Combobox | — | — |
| `app/.../paiement/abonnement/[offerId]/page.tsx` | — | Scope org | Restriction rôle |
| `lib/rbac.ts` | — | — | **Ne pas mélanger** avec org roles |
| `components/pages/admin/AdminTrash.tsx` | Corbeille org | — | — |

---

## 7. Sécurité & conformité

- **Isolation tenant :** un `org_admin` ne peut lire/modifier que **son** `organizationId` (vérification serveur sur chaque API).
- **Pas d’élévation :** impossible de s’attribuer `org_admin` sans admin plateforme ou invitation signée.
- **Paiement :** idempotence conservée sur `PaymentTransaction` ; logs `ActivityLog` avec `organizationId`.
- **RGPD :** fiche organisation = responsable de traitement contractuel ; export / suppression coordonnée (corbeille org → désactiver membres).

---

## 8. Plan de tests

### Phase 1
- CRUD organisation ; combobox ; création abonné lié ; migration `company` ; facture PDF avec nom org.

### Phase 2
- Paiement org MoMo / OM / carte (sandbox) ; stack renouvellement ; dépassement sièges ; accès lecteur membre sans abo perso ; abonné perso inchangé.

### Phase 3
- Invitation complète ; permissions par rôle ; tentative accès facturation par membre → 403.

### Non-régression
- Parcours paiement individuel existant (E2E manuel ou script).
- Import abonnés, corbeille abonné, devices, renewal window 60j.

---

## 9. Déploiement & migration

1. **Strapi Cloud :** publier content-types Phase 1 → redéployer schéma.
2. **Next.js :** déployer API + UI (script `deploy-nextjs-vps.ps1`).
3. **Migration données :** exécuter script fusion `company` → `organization` (fenêtre maintenance courte).
4. **Formation admin :** utiliser Organisations avant création masse d’abonnés entreprise.

---

## 10. Glossaire

| Terme | Définition |
|-------|------------|
| **Organisation** | Entité B2B (entreprise, institution) |
| **Catégorie** | Segment abonné (marketing) — ne pas confondre avec le rôle |
| **Siège** | Droit d’accès consommé par un membre sous contrat org |
| **RenewalIntent** | Intention de paiement avant activation abonnement |
| **Stack** | Enchaînement d’abonnements sans chevauchement |

---

## 11. Décisions à valider (product owner)

| # | Question | Recommandation |
|---|----------|----------------|
| 1 | Libellé UI : « Organisation » ou « Entreprise » ? | **Organisation** (couvre institution + ONG) |
| 2 | Org obligatoire pour catégorie entreprise ? | Oui en admin ; optionnel à l’inscription |
| 3 | Prix org : forfait global ou prix × sièges ? | Phase 2 : forfait sur offre avec `defaultSeatCount` |
| 4 | Qui paie par défaut ? | Rôle `billing` ou `org_admin` |
| 5 | Appareils : limite par personne ou par org ? | Phase 4 — garder limite individuelle en Phase 2 |

---

## 12. Références code actuelles

- Abonné : `lib/data.ts` → `Subscriber`, `DEFAULT_SUBSCRIBER_CATEGORIES`
- Paiement : `app/(user)/espace-abonne/paiement/abonnement/[offerId]/page.tsx`
- Renouvellement : `lib/renewal-strategy.ts`
- Accès lecteur : `lib/reader-access.ts`
- PSP : `lib/payment-providers.ts`
- API intents : `lib/api.ts` → `apiRenewalIntents`

---

*Document maintenu dans `docs/organizations-b2b-roadmap.md`. Toute implémentation doit référencer ce fichier et mettre à jour la checklist associée (todo projet).*
