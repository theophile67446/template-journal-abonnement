Prompts — Intégration Articles Sponsorisés (CT-DOC-SPONSOR-001)

> **Fichier** : `ct/documentation/prompts-articles-sponsorises.md`  
> **CDC de référence** : `ct/documentation/cahier-charges-articles-sponsorises.md` (v1.1.0)  
> **Objectif** : prompts structurés et exécutables un par un pour implémenter le système complet d'articles sponsorisés — entités Strapi, cycle de vie, tracking, dashboard admin, affichage front.  
> **Règle d'usage** : exécuter **un seul prompt à la fois**. Ne passer au suivant qu'après validation du livrable.

---

## Guide d'utilisation

| Principe | Application |
|---|---|
| **Un prompt = une micro-tâche** | Ne pas fusionner deux prompts |
| **Lire avant d'agir** | Chaque prompt liste les fichiers à lire obligatoirement |
| **CDC en source de vérité** | En cas de doute, se référer au §M correspondant du CDC |
| **Ne pas inventer** | Si un champ ou endpoint n'existe pas, le signaler |
| **Minimiser le scope** | Pas de refactor hors périmètre du prompt |
| **Valider** | Chaque prompt a une checklist à cocher avant de continuer |
| **Commits** | Un commit par prompt validé (message en français, impératif) |

### Template de chaque prompt

```
RÔLE → CONTEXTE → RÉFÉRENCES → TÂCHE → CONTRAINTES → LIVRABLE → VALIDATION
```

### Projets concernés

| Alias | Chemin | Rôle |
|---|---|---|
| **strapi-journal-numerique** | `ct/strapi-journal-numerique/` | CMS Strapi v5 (:1338) — entités, services, crons |
| **react-dashboard-journal-numerique** | `ct/react-dashboard-journal-numerique/` | Admin rédaction (Next.js 15) — dashboard, formulaires |
| **next-journal-numerique** | `ct/next-journal-numerique/` | Site public CT — badges, tracking, affichage |

### Feature flags à activer par phase

| Variable | Projet | Activer à partir de |
|---|---|---|
| `SPONSORED_ARTICLES_ENABLED` | tous | PROMPT 6.1 (dashboard visible) |
| `SPONSORED_LIFECYCLE_CRON_ENABLED` | strapi-journal-numerique | PROMPT 3.1 (cron activé) |
| `SPONSORED_ANALYTICS_RATE_LIMIT` | strapi-journal-numerique | PROMPT 4.1 (default: 60) |
| `SPONSORED_EXPORT_MAX_ROWS` | react-dashboard-journal-numerique | PROMPT 8.1 (default: 10000) |

### Entités existantes à réutiliser (ne pas dupliquer)

| Entité | UID Strapi | Usage |
|---|---|---|
| Annonceur | `api::advertiser.advertiser` | Relation obligatoire dans `sponsored-campaign` |
| Forfait pub | `api::ad-package.ad-package` | Grille tarifaire (§6.6.1 du CDC) |
| Article | `api::article.article` | Cible du sponsoring |

---

## Phase 0 — Fondations & conventions (M0)

### PROMPT 0.1 — Auditer l'existant et préparer les fondations

**RÔLE**  
Tu es un développeur senior. Tu analyses le code existant sans le modifier.

**CONTEXTE**  
Avant d'implémenter quoi que ce soit, il faut dresser un état précis de ce qui existe déjà dans les 3 projets en lien avec le sponsoring : champs legacy `isSponsored`, entité `advertiser`, entité `ad-package`, formulaire `ArticleForm`. Cela permettra de ne pas dupliquer et de préparer les migrations.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/strapi-journal-numerique/src/api/article/content-types/article/schema.json`
- `ct/strapi-journal-numerique/src/api/advertiser/content-types/advertiser/schema.json`
- `ct/strapi-journal-numerique/src/api/ad-package/content-types/ad-package/schema.json` (si existant)
- `ct/react-dashboard-journal-numerique/components/pages/ArticleForm.tsx` (switch isSponsored actuel)
- `ct/next-journal-numerique/components/` (grep "isSponsored" ou "Sponsorisé")
- `ct/documentation/cahier-charges-articles-sponsorises.md` §2 (État existant)

**TÂCHE**  
Produire un rapport d'audit :
1. Lister les champs `isSponsored`, `isFeatured`, `isArchived`, `views` dans `article/schema.json` avec leurs types exacts
2. Vérifier si `api::ad-package.ad-package` existe — lister ses champs si oui
3. Lister les champs de `advertiser/schema.json`
4. Identifier où `isSponsored` est utilisé dans `ArticleForm.tsx` et dans `next-journal-numerique`
5. Dresser la liste des écarts E1→E9 du CDC §2.2 avec leur statut réel

**CONTRAINTES**  
- Lecture seule, aucune modification.
- Citer les chemins et numéros de ligne réels.

**LIVRABLE**  
Document `ct/documentation/sponsored-audit-baseline.md`

**VALIDATION**
- [ ] Champs legacy `article` listés avec types
- [ ] `ad-package` : existence confirmée ou infirmée
- [ ] Usages de `isSponsored` dans next-journal-numerique et admin identifiés
- [ ] Écarts E1→E9 documentés avec statut réel

---

### PROMPT 0.2 — Configurer les feature flags et variables d'environnement

**RÔLE**  
Tu es un développeur DevOps/fullstack.

**CONTEXTE**  
Le système doit être déployable avec les features désactivées par défaut. Les feature flags permettent d'activer progressivement chaque partie sans risquer de casser la prod existante.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/strapi-journal-numerique/.env.example` (si existant)
- `ct/react-dashboard-journal-numerique/.env.example` (si existant)
- `ct/next-journal-numerique/.env.example` (si existant)
- `ct/DEPLOY.md` (variables d'env de prod)
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M0 + Annexe C

**TÂCHE**  
1. Ajouter dans chaque `.env.example` les variables de l'Annexe C du CDC avec valeur par défaut `false` ou `0`
2. Créer `ct/strapi-journal-numerique/src/config/sponsored-flags.ts` :
```ts
export const SPONSORED_ARTICLES_ENABLED = process.env.SPONSORED_ARTICLES_ENABLED === "true";
export const SPONSORED_LIFECYCLE_CRON_ENABLED = process.env.SPONSORED_LIFECYCLE_CRON_ENABLED === "true";
export const SPONSORED_ANALYTICS_RATE_LIMIT = parseInt(process.env.SPONSORED_ANALYTICS_RATE_LIMIT ?? "60", 10);
```
3. Créer `ct/react-dashboard-journal-numerique/lib/sponsoredFlags.ts` avec `SPONSORED_ARTICLES_ENABLED`
4. Créer `ct/next-journal-numerique/lib/sponsoredFlags.ts` avec `SPONSORED_ARTICLES_ENABLED`

**CONTRAINTES**
- Ne pas activer les flags (laisser `false` par défaut).
- Ne pas modifier les `.env` réels — uniquement les `.env.example`.

**LIVRABLE**  
`.env.example` mis à jour (3 projets) + 3 fichiers flags

**VALIDATION**
- [ ] Variables présentes dans les 3 `.env.example`
- [ ] `sponsored-flags.ts` créé dans strapi-journal-numerique
- [ ] `sponsoredFlags.ts` créé dans react-dashboard-journal-numerique et next-journal-numerique
- [ ] Valeurs par défaut = `false`

---

## Phase 1 — Données Strapi — entités core (M1)

### PROMPT 1.1 — Créer le content-type `sponsored-campaign`

**RÔLE**  
Tu es un développeur Strapi v5.

**CONTEXTE**  
`sponsored-campaign` est l'entité centrale du système. Elle lie un article à un annonceur, porte le modèle de diffusion, les dates et le prix. Elle doit respecter Strapi v5 (draftAndPublish selon besoin, pas de champs Strapi-only).

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M1.1 (schéma complet)
- `ct/strapi-journal-numerique/src/api/article/content-types/article/schema.json` (cible relation)
- `ct/strapi-journal-numerique/src/api/advertiser/content-types/advertiser/schema.json` (cible relation)
- `ct/strapi-journal-numerique/src/api/ad-package/content-types/ad-package/schema.json` (si existant)
- Livrable PROMPT 0.1 (audit baseline)

**TÂCHE**  
Créer la structure de fichiers Strapi pour `sponsored-campaign` :

```
strapi-journal-numerique/src/api/sponsored-campaign/
├── content-types/sponsored-campaign/schema.json   ← schéma §M1.1 du CDC
├── controllers/sponsored-campaign.ts              ← CRUD standard Strapi
├── routes/sponsored-campaign.ts                   ← routes standard
└── services/sponsored-campaign.ts                 ← service de base (validation à venir M2)
```

Schéma minimal requis (reprendre §M1.1 du CDC, inclure `priceAmount`, `priceCurrency`, `adPackage`) :
- Relations : `article` (oneToOne, required), `advertiser` (manyToOne, required), `adPackage` (manyToOne)
- Enums : `sponsorshipModel` (4 valeurs), `status` (6 valeurs)
- Datetime : `startAt` (required), `endAt`, `boostEndsAt`
- Booléens : `isPermanentBadge`
- Nombres : `boostDays` (integer), `priceAmount` (decimal)
- Strings : `priceCurrency` (default XAF), `contractReference`, `commercialPackage`, `createdByAdmin`
- Text : `notes`
- `draftAndPublish: false`

**CONTRAINTES**
- Utiliser la structure de fichiers Strapi v5 (pas v4).
- `draftAndPublish: false` — pas de publish state sur les campagnes.
- Ne pas créer les routes custom lifecycle (PROMPT 3.x).
- Si `ad-package` n'existe pas encore : créer aussi `strapi-journal-numerique/src/api/ad-package/content-types/ad-package/schema.json` avec les champs de la §6.6.1 du CDC.

**LIVRABLE**  
`strapi-journal-numerique/src/api/sponsored-campaign/` (4 fichiers)

**VALIDATION**
- [ ] `schema.json` contient tous les champs §M1.1 + `priceAmount` + `priceCurrency` + `adPackage`
- [ ] Relations `article`, `advertiser`, `adPackage` correctement définies
- [ ] `draftAndPublish: false`
- [ ] Strapi démarre sans erreur après ajout

---

### PROMPT 1.2 — Créer les content-types analytics et log

**RÔLE**  
Tu es un développeur Strapi v5.

**CONTEXTE**  
Les 3 entités de suivi (`sponsored-analytics-event`, `sponsored-analytics-daily`, `sponsored-lifecycle-log`) doivent être immuables ou append-only selon les règles T-01 et R-02 du CDC. Elles portent toute la mémoire statistique du système.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M1.3, §M1.4, §M1.5
- Livrable PROMPT 1.1 (`sponsored-campaign` UID)

**TÂCHE**  
Créer les 3 structures Strapi :

**`sponsored-analytics-event`** (§M1.3) :
- `campaign` relation manyToOne (required)
- `articleDocumentId`, `advertiserDocumentId` (string, dénormalisés)
- `eventType` enum : `page_view | outbound_click | read_progress | read_complete`
- `eventAt` datetime, `sessionId` string, `payload` json
- Index DB recommandés (en commentaire dans schema.json)

**`sponsored-analytics-daily`** (§M1.4) :
- `campaign` relation, `date` date
- `pageViews`, `uniqueSessions`, `outboundClicks`, `readCompleteCount`, `conversionCount` (integer)
- `avgDwellSeconds` (float), `ctr` (float)
- `topReferrers` json, `isFrozen` boolean

**`sponsored-lifecycle-log`** (§M1.5) :
- `campaign` relation, `action` string, `previousStatus` string, `newStatus` string
- `metadata` json, `executedAt` datetime

**CONTRAINTES**
- `draftAndPublish: false` sur les 3 content-types.
- Pas de DELETE autorisé sur `sponsored-analytics-event` (à documenter dans les routes).
- Ajouter un commentaire en tête de chaque `schema.json` rappelant la règle T-01 ou R-02.

**LIVRABLE**  
3 dossiers `strapi-journal-numerique/src/api/sponsored-analytics-event/`, `sponsored-analytics-daily/`, `sponsored-lifecycle-log/`

**VALIDATION**
- [ ] Les 3 schémas créés avec tous les champs §M1.3, §M1.4, §M1.5
- [ ] `topReferrers`, `ctr`, `conversionCount` présents dans `sponsored-analytics-daily`
- [ ] Strapi démarre sans erreur
- [ ] CRUD Strapi admin natif accessible pour les 3 collections

---

### PROMPT 1.3 — Étendre le schéma `article` et `advertiser`

**RÔLE**  
Tu es un développeur Strapi v5.

**CONTEXTE**  
L'article doit porter les nouveaux champs de pilotage sponsoring (`sponsoredBadgeActive`, `featuredUntil`, `outboundLinks`) sans supprimer les champs existants. L'annonceur doit exposer une relation inverse vers ses campagnes.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/strapi-journal-numerique/src/api/article/content-types/article/schema.json`
- `ct/strapi-journal-numerique/src/api/advertiser/content-types/advertiser/schema.json`
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M1.2 + Annexe A

**TÂCHE**  
**Dans `article/schema.json`** — ajouter (sans supprimer) :
```json
"sponsoredCampaign":    relation oneToOne inverse de sponsored-campaign.article
"sponsoredBadgeActive": boolean, default false
"featuredUntil":        datetime, nullable
"outboundLinks":        json  (liste [{url, label, trackId}])
```

**Dans `advertiser/schema.json`** — ajouter :
```json
"sponsoredCampaigns": relation oneToMany → sponsored-campaign
```

**CONTRAINTES**
- Ne supprimer aucun champ existant (`isSponsored` reste jusqu'à migration complète).
- Conserver la compatibilité avec les pages et composants existants qui utilisent `article`.
- Si une relation inverse crée une circularité Strapi, utiliser une relation `morphTo` ou documenter le contournement.

**LIVRABLE**  
`article/schema.json` + `advertiser/schema.json` mis à jour

**VALIDATION**
- [ ] `sponsoredBadgeActive`, `featuredUntil`, `outboundLinks` présents dans `article`
- [ ] `isSponsored` toujours présent (migration legacy différée)
- [ ] Strapi démarre sans erreur
- [ ] Formulaire article Strapi admin natif affiche les nouveaux champs

---

### PROMPT 1.4 — Créer le content-type `sponsored-reboost`

**RÔLE**  
Tu es un développeur Strapi v5.

**CONTEXTE**  
Le re-boost (M10) permet de réactiver temporairement la mise en avant d'un article evergreen. L'entité `sponsored-reboost` trace chaque re-boost avec sa durée et son déclencheur.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M10.1
- Livrable PROMPT 1.1 (`sponsored-campaign` UID)

**TÂCHE**  
Créer `strapi-journal-numerique/src/api/sponsored-reboost/` :

```json
{
  "campaign":      relation manyToOne → sponsored-campaign (required),
  "startedAt":     datetime (required),
  "durationHours": integer (required),
  "endsAt":        datetime (required),
  "triggeredBy":   string (email admin)
}
```

**CONTRAINTES**
- `draftAndPublish: false`.
- Routes standard + route custom `POST /:campaignId/reboost` (stub — implémentation PROMPT 10.x).

**LIVRABLE**  
`strapi-journal-numerique/src/api/sponsored-reboost/`

**VALIDATION**
- [ ] Schéma créé avec les 5 champs
- [ ] Strapi démarre sans erreur
- [ ] Collection visible dans l'admin Strapi natif

---

## Phase 2 — Logique métier & règles forfaits (M2)

### PROMPT 2.1 — Créer le service `lifecycle-rules` (4 modèles)

**RÔLE**  
Tu es un développeur TypeScript/Strapi.

**CONTEXTE**  
Le service `lifecycle-rules` encapsule toute la logique des 4 modèles de diffusion. Il est utilisé par le cron (M3), le dashboard admin (M6) et les tests unitaires. Il doit être pur et sans effet de bord — les mutations DB sont déléguées à l'appelant.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M2 (toutes les sous-sections)
- §6.2 → §6.5 (machines à états des 4 modèles)
- §M2.3 (matrice d'effets fin de campagne)
- Livrable PROMPT 1.1 (types UID)

**TÂCHE**  
Créer `strapi-journal-numerique/src/api/sponsored-campaign/services/lifecycle-rules.ts` :

```ts
// Méthodes à implémenter (signatures du CDC §M2.1) :
validateCampaignPayload(data: Partial<SponsoredCampaign>): ValidationResult
computeBoostEndsAt(campaign: SponsoredCampaign): Date | null
applyCampaignStart(campaign, article): CampaignMutation   // retourne mutations à appliquer
applyBoostEnd(campaign, article): CampaignMutation
applyCampaignEnd(campaign, article): CampaignMutation     // selon modèle §M2.3
getPublicVisibility(campaign, article): VisibilityResult  // { listed, badge, featured, directUrl }
```

Implémenter la **matrice d'effets §M2.3** :
- `evergreen` fin : badge ON, featured OFF, published
- `featured_window` fin : badge OFF, featured OFF, published
- `auto_archive` fin : badge OFF, isArchived=true, published
- `full_unpublish` fin : badge OFF, unpublished (draft)

**CONTRAINTES**
- Fonctions pures — aucun appel `strapi.entityService` dans ce fichier.
- Types TypeScript stricts (pas de `any`).
- Couvrir les 4 modèles × 3 transitions (start, boost end, campaign end) = 12 cas.

**LIVRABLE**  
`strapi-journal-numerique/src/api/sponsored-campaign/services/lifecycle-rules.ts`

**VALIDATION**
- [ ] Les 6 méthodes implémentées
- [ ] Matrice §M2.3 couvre les 4 modèles
- [ ] `validateCampaignPayload` rejette `featured_window` sans `endAt`
- [ ] `validateCampaignPayload` force `isPermanentBadge=true` pour `evergreen`
- [ ] Aucun import Strapi runtime dans le fichier (testable en isolation)

---

### PROMPT 2.2 — Valider la contrainte "un seul actif par article"

**RÔLE**  
Tu es un développeur Strapi v5.

**CONTEXTE**  
Un article ne peut avoir qu'une seule campagne active à la fois. Cette contrainte doit être vérifiée au niveau du service Strapi, pas seulement en UI.

**RÉFÉRENCES**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M1.1 (contraintes DB)
- Livrable PROMPT 2.1 (lifecycle-rules)
- `ct/strapi-journal-numerique/src/api/sponsored-campaign/services/sponsored-campaign.ts`

**TÂCHE**  
Dans `strapi-journal-numerique/src/api/sponsored-campaign/services/sponsored-campaign.ts`, ajouter :

```ts
async function assertNoActiveCampaign(articleId: string, excludeId?: string): Promise<void>
// Recherche campagnes WHERE article=articleId AND status IN [scheduled, active, boost_ended]
// Si trouvée (et ≠ excludeId) → throw ConflictError
```

Hooker cette validation dans `beforeCreate` et `beforeUpdate` du lifecycle Strapi.

**CONTRAINTES**
- Utiliser `strapi.entityService.findMany` (Strapi v5 style).
- Message d'erreur clair : "Cet article a déjà une campagne active : {campaignId}".
- Ne pas dupliquer dans le contrôleur — uniquement dans le service.

**LIVRABLE**  
`strapi-journal-numerique/src/api/sponsored-campaign/services/sponsored-campaign.ts` mis à jour

**VALIDATION**
- [ ] Tentative de créer 2 campagnes actives sur le même article → erreur 409
- [ ] Campagne en status `completed` ne bloque pas une nouvelle campagne
- [ ] Message d'erreur retourné dans la réponse API

---

## Phase 3 — Moteur lifecycle / cron (M3)

### PROMPT 3.1 — Créer le lifecycle runner

**RÔLE**  
Tu es un développeur TypeScript/Strapi.

**CONTEXTE**  
Le lifecycle runner est le moteur qui applique les transitions d'état à toutes les campagnes actives selon leurs dates. Il doit être idempotent (relançable sans double application) et logguer chaque transition dans `sponsored-lifecycle-log`.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M3.1 (pseudo-algo)
- §M3.2 (idempotence)
- Livrable PROMPT 2.1 (lifecycle-rules — fonctions à appeler)
- Livrable PROMPT 1.2 (`sponsored-lifecycle-log` UID)

**TÂCHE**  
Créer `strapi-journal-numerique/src/api/sponsored-campaign/services/lifecycle-runner.ts` :

```ts
export async function runLifecycleTick(strapi: Core.Strapi): Promise<LifecycleResult>
```

Algorithme (§M3.1 du CDC) :
1. Charger toutes les campagnes `status IN [scheduled, active, boost_ended]` avec `article` populé
2. Pour chaque campagne :
   - `now >= startAt && status == scheduled` → `applyCampaignStart()` → persister mutations
   - `boostEndsAt && now >= boostEndsAt && article.isFeatured` → `applyBoostEnd()` → persister
   - `endAt && now >= endAt && status NOT IN [completed, cancelled]` → `applyCampaignEnd()` → persister
3. Pour chaque transition : créer entrée `sponsored-lifecycle-log`
4. Retourner `{ processed, transitions, errors }`

**CONTRAINTES**
- Idempotence : vérifier l'état courant avant mutation (§M3.2).
- Ne pas appeler `lifecycle-runner` depuis `lifecycle-rules` (séparation claire).
- Chaque mutation DB dans un try/catch individuel — une erreur sur une campagne ne bloque pas les autres.
- Logguer avec `strapi.log.info/warn/error`.

**LIVRABLE**  
`strapi-journal-numerique/src/api/sponsored-campaign/services/lifecycle-runner.ts`

**VALIDATION**
- [ ] Campagne `scheduled` passée en `active` si `startAt` atteint
- [ ] `boost_ended` déclenché si `boostEndsAt` atteint et `isFeatured=true` sur l'article
- [ ] Log créé dans `sponsored-lifecycle-log` à chaque transition
- [ ] Relance 2× → pas de double transition (idempotence)

---

### PROMPT 3.2 — Enregistrer le cron dans Strapi

**RÔLE**  
Tu es un développeur Strapi v5.

**CONTEXTE**  
Le cron doit être enregistré dans `strapi-journal-numerique/src/index.ts` et activable via feature flag. Il tourne toutes les 15 minutes.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/strapi-journal-numerique/src/index.ts` (état actuel — vérifier si cron existant)
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M3.1 + §T-04
- Livrable PROMPT 3.1 (lifecycle-runner)
- Livrable PROMPT 0.2 (feature flags)

**TÂCHE**  
Dans `strapi-journal-numerique/src/index.ts`, dans le hook `register` ou `bootstrap` :

```ts
if (SPONSORED_LIFECYCLE_CRON_ENABLED) {
  strapi.cron.add({
    "sponsored-lifecycle-tick": {
      task: async ({ strapi }) => runLifecycleTick(strapi),
      options: { rule: "*/15 * * * *" },
    },
  });
}
```

Créer aussi `strapi-journal-numerique/src/api/sponsored-campaign/controllers/lifecycle.ts` :
- `POST /api/sponsored-campaigns/run-lifecycle` (trigger manuel, token admin)

**CONTRAINTES**
- Cron désactivable sans redémarrage Strapi via feature flag.
- La route manuelle doit exiger un token admin (middleware `auth`).
- Ne pas modifier d'autres crons existants dans `src/index.ts`.

**LIVRABLE**  
`strapi-journal-numerique/src/index.ts` mis à jour + `controllers/lifecycle.ts` + `routes/custom-lifecycle.ts`

**VALIDATION**
- [ ] Cron enregistré et actif si `SPONSORED_LIFECYCLE_CRON_ENABLED=true`
- [ ] `POST /api/sponsored-campaigns/run-lifecycle` accessible avec token admin
- [ ] Flag `false` → aucun cron enregistré
- [ ] Strapi démarre sans erreur (flag true ou false)

---

## Phase 4 — Tracking événementiel (M4)

### PROMPT 4.1 — Créer l'API de collecte d'événements

**RÔLE**  
Tu es un développeur TypeScript/Strapi.

**CONTEXTE**  
L'endpoint de collecte est appelé par le next-journal-numerique via `navigator.sendBeacon`. Il doit être public (sans auth), mais protégé par rate limiting et validation de la campagne.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M4.1 (endpoints + payload)
- §M4.3 (immuabilité R-02)
- §M11.2 (sécurité collect)
- Livrable PROMPT 1.2 (`sponsored-analytics-event` schéma)

**TÂCHE**  
Créer `strapi-journal-numerique/src/api/sponsored-analytics-event/controllers/collect.ts` :

```ts
// POST /api/sponsored-analytics/collect
// Public, pas d'auth
// Payload : { campaignId, eventType, sessionId, payload? }
```

Logique :
1. Valider payload (champs requis, eventType valide)
2. Vérifier que `campaign.status IN [active, boost_ended]` ET article published → sinon 403
3. Rate limit : max `SPONSORED_ANALYTICS_RATE_LIMIT` events/min/sessionId (via cache mémoire simple ou Redis si dispo)
4. Créer `sponsored-analytics-event` (dénormaliser `articleDocumentId` + `advertiserDocumentId`)
5. Retourner `{ ok: true }` — jamais de données privées

**CONTRAINTES**
- Jamais de données annonceur ou stats dans la réponse.
- Si campagne `completed` : retourner 200 silencieux (ne pas collecter, ne pas révéler le statut).
- `articleDocumentId` et `advertiserDocumentId` dénormalisés à l'insertion (R-02 : si article supprimé, events restent intègres).
- CORS : origines autorisées = `NEXT_PUBLIC_FRONT_URL` uniquement.

**LIVRABLE**  
`strapi-journal-numerique/src/api/sponsored-analytics-event/controllers/collect.ts` + route `POST /api/sponsored-analytics/collect`

**VALIDATION**
- [ ] Campagne active → event créé → 200 `{ok: true}`
- [ ] Campagne `completed` → 200 silencieux, pas d'event créé
- [ ] Rate limit déclenché au 61ᵉ event/min/session → 429
- [ ] `articleDocumentId` bien dénormalisé dans l'event
- [ ] Réponse ne contient jamais de données annonceur

---

### PROMPT 4.2 — Implémenter le tracking dans next-journal-numerique

**RÔLE**  
Tu es un développeur React/TypeScript.

**CONTEXTE**  
Le next-journal-numerique doit envoyer des événements analytics sur les pages d'articles sponsorisés sans bloquer le rendu. On utilise `navigator.sendBeacon` avec fallback `fetch keepalive`.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M4.2 (événements + déclencheurs)
- `ct/next-journal-numerique/src-pages/Article.tsx` (page article à instrumenter)
- `ct/next-journal-numerique/components/ArticleBody.tsx` (si existant — clics liens sortants)
- Livrable PROMPT 4.1 (endpoint + payload)

**TÂCHE**  
Créer `ct/next-journal-numerique/lib/sponsoredTracking.ts` :

```ts
export function trackEvent(
  campaignId: string,
  eventType: "page_view" | "outbound_click" | "read_progress" | "read_complete",
  payload?: { url?: string; progressPct?: number; dwellSeconds?: number }
): void
// sendBeacon → fallback fetch keepalive
// sessionId = UUID v4 stocké sessionStorage
```

Créer `ct/next-journal-numerique/components/SponsoredArticleTracker.tsx` (Client Component) :
- `useEffect` → `page_view` au montage (1× par session via sessionStorage)
- `IntersectionObserver` ou `onScroll` → `read_progress` à 25/50/75 %
- `read_complete` à ≥ 90 % ou temps ≥ `readTime` estimé
- Delegation clic `<a href>` externe → `outbound_click`

Intégrer dans `Article.tsx` si `article.sponsorshipCampaign?.status === "active"`.

**CONTRAINTES**
- N'envoyer des events **que si** l'article est sponsorisé et la campagne active.
- Ne pas importer dans les pages non-sponsorisées.
- Protéger avec `SPONSORED_ARTICLES_ENABLED` flag.
- sessionId : UUID v4 anonyme, jamais d'infos identifiantes.

**LIVRABLE**  
`next-journal-numerique/lib/sponsoredTracking.ts` + `next-journal-numerique/components/SponsoredArticleTracker.tsx`

**VALIDATION**
- [ ] `page_view` envoyé une seule fois par session sur un article sponsorisé actif
- [ ] `read_progress` à 25/50/75 % (vérifier dans Network tab)
- [ ] Clic lien externe → `outbound_click` envoyé
- [ ] Article non-sponsorisé → aucun event (vérifier Network tab)

---

## Phase 5 — Agrégats & cache (M5)

### PROMPT 5.1 — Créer le job de rollup journalier

**RÔLE**  
Tu es un développeur TypeScript/Strapi.

**CONTEXTE**  
Le dashboard ne doit pas recalculer l'historique complet à chaque ouverture. Un job rollup crée un agrégat par campagne par jour, figé le lendemain (`isFrozen`). Le jour courant reste toujours live.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M5.1 (algo rollup)
- §M5.2 (lecture temps réel jour J)
- §M1.4 (champs `sponsored-analytics-daily` — inclure `ctr`, `topReferrers`, `conversionCount`)
- Livrable PROMPT 1.2 (schémas analytics)

**TÂCHE**  
Créer `strapi-journal-numerique/src/api/sponsored-analytics-daily/services/rollup.ts` :

```ts
export async function runDailyRollup(strapi: Core.Strapi, date?: string): Promise<RollupResult>
// date = "YYYY-MM-DD" (default: hier)
```

Algorithme :
1. Pour chaque campaign active : vérifier si `daily(date)` existe et `isFrozen=true` → skip
2. Agréger `sponsored-analytics-event` WHERE `eventAt::date = date` et `campaign = campaignId`
3. Calculer : `pageViews`, `uniqueSessions` (COUNT DISTINCT sessionId), `outboundClicks`, `avgDwellSeconds`, `readCompleteCount`
4. Calculer `ctr = outboundClicks / pageViews * 100` (0 si pageViews = 0)
5. Calculer `topReferrers` : top 5 `payload.referrer` par count
6. Calculer `conversionCount` : COUNT events WHERE eventType='outbound_click' AND payload.trackId='primary'
7. Upsert `sponsored-analytics-daily` + `isFrozen = true`

Enregistrer le job dans `strapi-journal-numerique/src/index.ts` : `0 5 * * *` (00:05 UTC, après le rollup-lifecycle).

**CONTRAINTES**
- Idempotent : relançable sans créer de doublons (`isFrozen` = protection).
- Performances : batch par campaign, pas un seul `findMany` global.

**LIVRABLE**  
`strapi-journal-numerique/src/api/sponsored-analytics-daily/services/rollup.ts` + cron enregistré

**VALIDATION**
- [ ] Rollup crée bien un record `sponsored-analytics-daily` par (campaign, date)
- [ ] `isFrozen=true` après premier run
- [ ] Deuxième run sur même date → skip (idempotent)
- [ ] `ctr`, `topReferrers`, `conversionCount` calculés correctement

---

### PROMPT 5.2 — Créer les services de lecture dashboard

**RÔLE**  
Tu es un développeur TypeScript/Strapi.

**CONTEXTE**  
Le dashboard admin a besoin de lire les stats d'une campagne ou d'un annonceur de façon performante, en fusionnant les agrégats historiques avec les events du jour courant.

**RÉFÉRENCES**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M5.3 (services lecture)
- §M5.4 (alertes proactives : CTR faible, no traffic)
- Livrable PROMPT 5.1 (schémas daily)

**TÂCHE**  
Créer `strapi-journal-numerique/src/api/sponsored-analytics-daily/services/stats-reader.ts` :

```ts
getCampaignStats(campaignId: string, from: string, to: string): Promise<CampaignStats>
// merge daily(from..yesterday) + live events(today)
// inclut: totalPageViews, totalClicks, avgCTR, totalConversions, topReferrers, expiringsSoon

getAdvertiserStats(advertiserId: string, from: string, to: string): Promise<AdvertiserStats>
// sum sur toutes les campaigns de l'annonceur
// classement campagnes par CTR

getCampaignBenchmark(campaignId: string): Promise<BenchmarkResult>
// compare la campagne aux médianes des campagnes du même sponsorshipModel
// { pageViews: { campaign, median, percentile }, ctr: { campaign, median } }
```

**Alertes proactives** : dans `getCampaignStats`, ajouter :
- Si CTR < 0.5 % pendant 3 jours consécutifs → créer log `low_ctr_alert`
- Si 0 `page_view` depuis 24h sur campagne active → créer log `no_traffic_alert`
- Retourner `alerts: string[]` dans le résultat

**CONTRAINTES**
- Pas de calcul full-history côté application — utiliser les agrégats `sponsored-analytics-daily`.
- `getCampaignBenchmark` ne doit pas exposer les données des autres campagnes dans la réponse.

**LIVRABLE**  
`strapi-journal-numerique/src/api/sponsored-analytics-daily/services/stats-reader.ts`

**VALIDATION**
- [ ] `getCampaignStats` retourne des chiffres cohérents (daily + today live)
- [ ] `getAdvertiserStats` sum correctement les campagnes
- [ ] `getCampaignBenchmark` retourne percentile sans exposer données tiers
- [ ] Alerte `low_ctr_alert` créée si CTR < 0.5 % / 3j

---

## Phase 6 — Dashboard admin (M6)

### PROMPT 6.1 — Ajouter le menu "Articles sponsorisés" dans la sidebar

**RÔLE**  
Tu es un développeur React/TypeScript (Next.js 15).

**CONTEXTE**  
Le menu "Articles sponsorisés" doit apparaître dans la sidebar admin uniquement si `SPONSORED_ARTICLES_ENABLED=true`. Il regroupe les 5 sous-pages définies dans §M6.1 du CDC.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/react-dashboard-journal-numerique/components/AdminSidebar.tsx`
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M6.1 (entrées menu)
- Livrable PROMPT 0.2 (`SPONSORED_ARTICLES_ENABLED` flag)

**TÂCHE**  
Dans `AdminSidebar.tsx`, ajouter une section **Régie & Sponsoring** (ou sous-section Éditorial) :

| Label | Route |
|---|---|
| Tableau de bord | `/admin/articles-sponsorises` |
| Campagnes | `/admin/articles-sponsorises/campagnes` |
| Statistiques | `/admin/articles-sponsorises/statistiques` |
| Exports | `/admin/articles-sponsorises/exports` |

Conditionnel : `{SPONSORED_ARTICLES_ENABLED && <SponsoredMenu />}`

**CONTRAINTES**
- Ne pas afficher si `SPONSORED_ARTICLES_ENABLED=false`.
- Icônes Lucide React uniquement.
- Cohérence visuelle avec les autres sections de la sidebar.

**LIVRABLE**  
`AdminSidebar.tsx` mis à jour

**VALIDATION**
- [ ] Menu visible avec `SPONSORED_ARTICLES_ENABLED=true`
- [ ] Menu absent avec flag `false`
- [ ] Les 4 liens de navigation fonctionnent (pages stub OK)

---

### PROMPT 6.2 — Dashboard KPI (page d'accueil module)

**RÔLE**  
Tu es un développeur React/TypeScript (Next.js 15 App Router).

**CONTEXTE**  
La page d'accueil du module doit afficher 10 widgets KPI (§M6.3 du CDC étendu v1.1.0) : campagnes actives, vues, clics, CTR moyen, conversions, top articles, top annonceurs, top sources de trafic, expirations/alertes, revenus période.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M6.3 (widgets étendus v1.1.0)
- `ct/react-dashboard-journal-numerique/components/pages/ArticleForm.tsx` (pattern UI de référence)
- Livrable PROMPT 5.2 (services stats)
- Livrable PROMPT 6.1 (menu sidebar)

**TÂCHE**  
Créer les fichiers :
```
react-dashboard-journal-numerique/app/admin/articles-sponsorises/page.tsx        ← Server Component
react-dashboard-journal-numerique/components/pages/sponsored/DashboardKPI.tsx    ← Client Component
react-dashboard-journal-numerique/components/pages/sponsored/KpiCard.tsx         ← widget atomique
react-dashboard-journal-numerique/components/pages/sponsored/AlertsBanner.tsx    ← alertes proactives
```

Widgets à implémenter (§M6.3) :

| Widget | Données |
|---|---|
| Campagnes actives | count by status (pills colorées) |
| Vues 30j | sum pageViews |
| Clics sortants 30j | sum outboundClicks |
| CTR moyen 30j | avg(ctr) |
| Conversions 30j | sum conversionCount |
| Top 5 articles | par pageViews |
| Top 5 annonceurs | par vues + CTR moyen |
| Top 5 sources de trafic | merge topReferrers 30j |
| Expirations et alertes | endAt < J+7 + alertes low_ctr + no_traffic |
| Revenus période | sum priceAmount WHERE status active/completed |

**CONTRAINTES**
- Server Component pour le fetch initial ; Client Component pour les interactions (filtre période).
- Sélecteur période : 7j / 30j / 90j (défaut 30j).
- Données via proxy `react-dashboard-journal-numerique/app/api/sponsored/` (ne pas appeler Strapi directement depuis front).
- Skeleton loading pendant le fetch.

**LIVRABLE**  
4 fichiers créés

**VALIDATION**
- [ ] Page `/admin/articles-sponsorises` s'affiche sans erreur
- [ ] Les 10 widgets sont présents
- [ ] Sélecteur période fonctionnel (re-fetch)
- [ ] Skeleton visible pendant le chargement
- [ ] AlertsBanner affiche les alertes `low_ctr` et `no_traffic`

---

### PROMPT 6.3 — Liste des campagnes avec filtres

**RÔLE**  
Tu es un développeur React/TypeScript.

**CONTEXTE**  
La page liste des campagnes doit être filtrable et afficher les informations clés de chaque campagne, incluant le montant contractuel et le modèle de forfait.

**RÉFÉRENCES**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M6.7 (filtres requis)
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/MultimediaClient.tsx` (pattern liste de référence)
- Livrable PROMPT 6.1

**TÂCHE**  
Créer :
```
react-dashboard-journal-numerique/app/admin/articles-sponsorises/campagnes/page.tsx
react-dashboard-journal-numerique/components/pages/sponsored/CampaignsList.tsx
react-dashboard-journal-numerique/components/pages/sponsored/CampaignStatusBadge.tsx
```

Colonnes de la liste :
| Colonne | Contenu |
|---|---|
| Article | Titre + lien édition |
| Annonceur | Nom |
| Modèle | Badge coloré (evergreen=vert, featured=bleu, archive=orange, unpublish=rouge) |
| Dates | startAt → endAt (ou ∞ pour evergreen) |
| Statut | Pill : draft / scheduled / active / boost_ended / completed / cancelled |
| Montant HT | priceAmount XAF |
| Actions | Voir détail · Annuler |

Filtres : annonceur (select), modèle (select), statut (multi-select), période (dates).

**CONTRAINTES**
- Pagination serveur (pageSize=25).
- Lien "Voir détail" → `/admin/articles-sponsorises/campagnes/[id]`.
- Montant HT affiché uniquement si `priceAmount > 0`.

**LIVRABLE**  
3 fichiers créés

**VALIDATION**
- [ ] Liste filtrée par annonceur fonctionne
- [ ] Liste filtrée par statut (multi) fonctionne
- [ ] Montant HT visible sur les campagnes avec `priceAmount`
- [ ] Pagination fonctionnelle

---

### PROMPT 6.4 — Wizard de création de campagne (5 étapes)

**RÔLE**  
Tu es un développeur React/TypeScript.

**CONTEXTE**  
Le wizard guide l'admin en 5 étapes : article → annonceur → modèle (avec prix) → dates/boost → récap. À l'étape 3, le prix suggéré est pré-rempli depuis la grille tarifaire (Annexe G du CDC).

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M6.4 (étapes étendues v1.1.0)
- §6.6 (grille tarifaire + règles)
- §6.6.1 (forfaits `adPackage`)
- `ct/react-dashboard-journal-numerique/components/MediaTypeSelector.tsx` (pattern sélecteur avec cartes illustrées)

**TÂCHE**  
Créer :
```
react-dashboard-journal-numerique/app/admin/articles-sponsorises/campagnes/nouveau/page.tsx
react-dashboard-journal-numerique/components/pages/sponsored/CampaignWizard.tsx   ← orchestrateur
react-dashboard-journal-numerique/components/pages/sponsored/WizardStep1Article.tsx
react-dashboard-journal-numerique/components/pages/sponsored/WizardStep2Advertiser.tsx
react-dashboard-journal-numerique/components/pages/sponsored/WizardStep3Model.tsx   ← cartes + prix suggéré
react-dashboard-journal-numerique/components/pages/sponsored/WizardStep4Dates.tsx   ← champs dynamiques selon modèle
react-dashboard-journal-numerique/components/pages/sponsored/WizardStep5Recap.tsx   ← récap + montant
```

**Étape 3** — 4 cartes de modèle illustrées :
- Afficher les forfaits `adPackage` disponibles pour le modèle sélectionné
- Pré-remplir `boostDays` + `endAt` calculé + `priceAmount` depuis le forfait

**Étape 4** — champs dynamiques :
- `evergreen` : boostDays + startAt (endAt masqué)
- `featured_window` / `auto_archive` / `full_unpublish` : startAt + endAt + boostDays
- Champ **Montant contractuel HT** (XAF, pré-rempli grille, modifiable)
- Champ **Référence contrat** (string)

**CONTRAINTES**
- État du wizard dans `useState` local du `CampaignWizard` (pas de global store).
- Validation à chaque étape avant d'autoriser l'"Étape suivante".
- Submit final → POST `sponsored-campaign` via proxy admin.

**LIVRABLE**  
7 fichiers créés

**VALIDATION**
- [ ] 5 étapes fonctionnelles avec navigation Précédent/Suivant
- [ ] Étape 3 affiche le prix suggéré selon le modèle + forfait choisis
- [ ] Étape 4 affiche des champs différents selon le modèle
- [ ] `priceAmount` sauvegardé dans la campagne créée
- [ ] Validation : annonceur obligatoire bloque à l'étape 2

---

### PROMPT 6.5 — Fiche campagne avec onglets et benchmark

**RÔLE**  
Tu es un développeur React/TypeScript.

**CONTEXTE**  
La fiche campagne est la page de détail. Elle contient 4 onglets : Résumé, Statistiques (avec benchmark), Historique lifecycle, Re-boost. Les stats incluent CTR, sources de trafic et comparaison avec la médiane des campagnes du même modèle.

**RÉFÉRENCES**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M6.5 (étendu v1.1.0)
- Livrable PROMPT 5.2 (`getCampaignStats` + `getCampaignBenchmark`)
- Livrable PROMPT 6.3 (badges statut)

**TÂCHE**  
Créer :
```
react-dashboard-journal-numerique/app/admin/articles-sponsorises/campagnes/[id]/page.tsx
react-dashboard-journal-numerique/components/pages/sponsored/CampaignDetail.tsx
react-dashboard-journal-numerique/components/pages/sponsored/StatsTab.tsx          ← graphique + benchmark + sources
react-dashboard-journal-numerique/components/pages/sponsored/LifecycleTab.tsx      ← logs
react-dashboard-journal-numerique/components/pages/sponsored/CommercialBlock.tsx   ← montant + modèle + contrat
```

**Onglet Statistiques** :
- Graphique linéaire vues/clics/CTR (périodes 30j/90j/365j)
- Bloc benchmark : position percentile de la campagne vs médiane du modèle
- Tableau top 5 sources de trafic sur la période
- Tableau 100 derniers events bruts

**Bloc Informations commerciales** (onglet Résumé) :
- Montant HT · Devise · Modèle de forfait · Référence contrat · Forfait lié (`adPackage.name`)
- Bouton "Modifier montant" → modal inline

**CONTRAINTES**
- Pas de librairie de graphes externe — tableau chiffré acceptable en v1 si graphe trop complexe.
- Benchmark : afficher percentile sous forme de jauge simple (0–100 %).
- Montant modifiable sans recréer toute la campagne.

**LIVRABLE**  
5 fichiers créés

**VALIDATION**
- [ ] 4 onglets fonctionnels
- [ ] Graphique (ou tableau) vues/clics sur 30j affiché
- [ ] Benchmark percentile visible
- [ ] Top 5 sources de trafic affiché
- [ ] Bloc commercial : montant + modèle + référence
- [ ] Bouton "Modifier montant" sauvegarde sans rechargement complet

---

### PROMPT 6.6 — Modifier ArticleForm pour intégrer le sponsoring

**RÔLE**  
Tu es un développeur React/TypeScript.

**CONTEXTE**  
Le switch `isSponsored` actuel dans `ArticleForm.tsx` doit être remplacé par un bloc contextuel : si l'article n'a pas de campagne → lien vers le wizard ; si l'article a une campagne → badge statut + lien fiche.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/react-dashboard-journal-numerique/components/pages/ArticleForm.tsx`
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M6.6
- Livrable PROMPT 1.3 (`sponsoredCampaign` relation dans article)

**TÂCHE**  
Dans `ArticleForm.tsx`, remplacer le switch `isSponsored` par une Metabox "Sponsoring" :

```
SI article.sponsoredCampaign = null :
  → Message "Pas de campagne sponsoring"
  → Bouton "Configurer le sponsoring" → /admin/articles-sponsorises/campagnes/nouveau?articleId={id}

SI article.sponsoredCampaign existe :
  → Badge statut campagne (couleur selon status)
  → Dates de campagne
  → Lien "Voir la fiche campagne" → /admin/articles-sponsorises/campagnes/{campaignId}
  → switch sponsoredBadgeActive (override manuel, info-bulle explication)
```

**CONTRAINTES**
- Ne pas supprimer `isSponsored` du schéma (migration différée).
- Si `SPONSORED_ARTICLES_ENABLED=false`, afficher l'ancien switch `isSponsored` (compatibilité).
- `sponsoredBadgeActive` override est non recommandé → afficher un avertissement ambre.

**LIVRABLE**  
`ArticleForm.tsx` mis à jour

**VALIDATION**
- [ ] Article sans campagne → bouton "Configurer" visible
- [ ] Article avec campagne active → badge + lien fiche
- [ ] `SPONSORED_ARTICLES_ENABLED=false` → ancien switch visible
- [ ] Avertissement ambre si `sponsoredBadgeActive` différent de la valeur calculée par la campagne

---

## Phase 7 — Vue annonceur (M7)

### PROMPT 7.1 — Créer le dashboard annonceur filtré

**RÔLE**  
Tu es un développeur React/TypeScript.

**CONTEXTE**  
Un contact annonceur connecté avec le rôle `annonceur_viewer` ne doit voir que ses propres campagnes et stats. La page est identique au dashboard admin mais filtrée par `advertiserDocumentId`.

**RÉFÉRENCES**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M7
- Livrables Phase 6 (dashboard + liste campagnes)
- Livrable PROMPT 11.x (rôles — à implémenter après)

**TÂCHE**  
Créer `react-dashboard-journal-numerique/app/admin/articles-sponsorises/annonceur/page.tsx` :
- Réutiliser les composants de M6 avec prop `advertiserId` filtrant toutes les requêtes
- Masquer les colonnes/widgets qui exposent des données d'autres annonceurs
- Masquer le champ `priceAmount` si rôle = `annonceur_viewer` (montant confidentiel)
- Masquer le bouton "Annuler campagne"

**CONTRAINTES**
- Filtre `advertiserId` appliqué **côté serveur** (pas seulement UI).
- L'annonceur A ne peut jamais voir les données de l'annonceur B.
- Export CSV limité aux campagnes de l'annonceur connecté.

**LIVRABLE**  
`react-dashboard-journal-numerique/app/admin/articles-sponsorises/annonceur/page.tsx`

**VALIDATION**
- [ ] Annonceur A ne voit que ses campagnes
- [ ] `priceAmount` masqué pour `annonceur_viewer`
- [ ] Tentative d'accéder à `/campagnes/{id}` d'un autre annonceur → 403

---

## Phase 8 — Exports CSV/PDF (M8)

### PROMPT 8.1 — Créer les routes d'export CSV

**RÔLE**  
Tu es un développeur Next.js (API Routes).

**CONTEXTE**  
Les exports CSV sont les plus demandés par la régie. Ils doivent inclure les nouvelles colonnes CTR/conversions et être encodés UTF-8 BOM pour Excel FR.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M8.1 + §M8.2 + §M8.2b
- Livrable PROMPT 5.1 (agrégats daily avec ctr, conversionCount, topReferrers)

**TÂCHE**  
Créer dans `react-dashboard-journal-numerique/app/api/sponsored/exports/` :

```
campaign/[id]/route.ts       → CSV campagne (colonnes §M8.2)
advertiser/[id]/route.ts     → CSV annonceur (colonnes §M8.2b)
global/route.ts              → CSV global (query params from/to)
```

**CSV campagne** (§M8.2) : `date, pageViews, uniqueSessions, outboundClicks, ctr, conversionCount, avgDwellSeconds, readCompleteCount, topReferrer1, topReferrer2, campaignStatus`

**CSV annonceur** (§M8.2b) : `campaignId, articleTitle, sponsorshipModel, startAt, endAt, priceAmountXAF, totalPageViews, totalOutboundClicks, avgCTR, totalConversions, campaignStatus`

**CONTRAINTES**
- UTF-8 BOM : `﻿` en début de fichier.
- Query params `from` + `to` + `includeCompleted=true` (R-06 : exports incluent campagnes terminées).
- Header `Content-Disposition: attachment; filename="campagne-{id}-{date}.csv"`.
- Protégé par session admin (middleware auth).
- `SPONSORED_EXPORT_MAX_ROWS` limite le nombre de lignes.

**LIVRABLE**  
3 routes API export CSV

**VALIDATION**
- [ ] CSV campagne téléchargeable avec colonnes `ctr` et `conversionCount`
- [ ] CSV annonceur inclut `priceAmountXAF`
- [ ] UTF-8 BOM → ouverture correcte dans Excel FR
- [ ] Campagne `completed` incluse dans les exports (R-06)
- [ ] Route non accessible sans session admin

---

### PROMPT 8.2 — Créer le template PDF avec bloc commercial

**RÔLE**  
Tu es un développeur Next.js/React.

**CONTEXTE**  
Le PDF est le document remis aux annonceurs. Il doit inclure un bloc commercial avec montant HT, référence contrat et modèle de forfait (§M8.3 du CDC v1.1.0).

**RÉFÉRENCES**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M8.3 (template étendu v1.1.0)
- Livrable PROMPT 8.1 (données disponibles)

**TÂCHE**  
Créer `react-dashboard-journal-numerique/app/api/sponsored/exports/campaign/[id]/pdf/route.ts` :

Structure PDF :
1. En-tête Cameroon Tribune + logo
2. Bloc annonceur + **Montant HT** + devise + référence contrat
3. Titre article + période + modèle de forfait
4. Résumé commercial : boostDays, tarif contractuel, `adPackage.name`
5. Tableau stats par semaine (pageViews, clics, CTR, conversions)
6. Top 3 sources de trafic
7. Pied de page : date génération + admin + "Données confidentielles - usage interne annonceur"

**Lib recommandée** : `@react-pdf/renderer` (si non installé, utiliser `pdfkit` ou `jsPDF`).

**CONTRAINTES**
- Taille < 5 Mo pour 1 an de daily stats.
- Charte graphique CT : couleurs institution.
- Protégé par session admin.

**LIVRABLE**  
Route `campaign/[id]/pdf/route.ts` + template React PDF

**VALIDATION**
- [ ] PDF généré avec bloc commercial (montant + modèle + référence)
- [ ] Top 3 sources de trafic présent
- [ ] Mention confidentialité en pied de page
- [ ] Taille < 5 Mo pour 365j de données

---

### PROMPT 8.3 — Page Centre d'exports dans l'admin

**RÔLE**  
Tu es un développeur React/TypeScript.

**CONTEXTE**  
La page exports doit permettre à l'admin de déclencher les exports CSV et PDF avec sélection de la période, sans passer par la fiche campagne.

**RÉFÉRENCES**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M6.2 (routes dashboard)
- Livrables PROMPT 8.1 + 8.2

**TÂCHE**  
Créer `react-dashboard-journal-numerique/app/admin/articles-sponsorises/exports/page.tsx` :
- Sélecteur annonceur (ou "Tous")
- Sélecteur campagne (filtré selon annonceur)
- Sélecteur période (from/to)
- Boutons : "Télécharger CSV campagne", "Télécharger PDF campagne", "Télécharger CSV annonceur"
- Bouton global : "Exporter tout (CSV global)"
- Indicateur spinner pendant génération

**CONTRAINTES**
- Appels aux routes `/api/sponsored/exports/...` via `fetch` avec `window.open` ou `<a download>`.
- Désactiver les boutons si aucune campagne sélectionnée.

**LIVRABLE**  
`react-dashboard-journal-numerique/app/admin/articles-sponsorises/exports/page.tsx`

**VALIDATION**
- [ ] Export CSV campagne déclenché avec bonne période
- [ ] Export PDF campagne généré
- [ ] Filtre annonceur restreint les campagnes disponibles

---

## Phase 9 — Front public (M9)

### PROMPT 9.1 — Créer le composant `SponsoredBadge` et intégrer dans les listes

**RÔLE**  
Tu es un développeur React/TypeScript (next-journal-numerique).

**CONTEXTE**  
Le badge sponsorisé doit être affiché uniquement si `sponsoredBadgeActive === true` (et non `isSponsored` legacy). Il doit être un composant unifié réutilisable dans toutes les listes d'articles.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M9.1 + §M9.2
- `ct/next-journal-numerique/components/` (grep "Sponsorisé" ou "isSponsored")
- `ct/next-journal-numerique/src-pages/Home.tsx`
- `ct/next-journal-numerique/src-pages/Article.tsx`

**TÂCHE**  
Créer `ct/next-journal-numerique/components/SponsoredBadge.tsx` :
```tsx
interface Props {
  advertiserName?: string;  // tooltip optionnel
  className?: string;
}
```
- Label : **« Sponsorisé »**
- Tooltip optionnel avec nom de l'annonceur (configurable)
- Style discret mais visible (fond ambre clair, texte ambre foncé)

Remplacer dans `Home.tsx`, `Article.tsx` et autres composants :
- `isSponsored && <OldBadge />` → `sponsoredBadgeActive && <SponsoredBadge />`

**CONTRAINTES**
- Ne pas supprimer la logique legacy `isSponsored` si `SPONSORED_ARTICLES_ENABLED=false`.
- Conditionnel : si flag actif → nouveau badge ; sinon → comportement inchangé.

**LIVRABLE**  
`next-journal-numerique/components/SponsoredBadge.tsx` + intégration dans 2+ composants

**VALIDATION**
- [ ] Badge affiché si `sponsoredBadgeActive=true`
- [ ] Badge absent si `sponsoredBadgeActive=false` (même si `isSponsored=true` legacy)
- [ ] Flag `false` → comportement inchangé (ancien badge)

---

### PROMPT 9.2 — Implémenter les règles de visibilité par modèle

**RÔLE**  
Tu es un développeur Next.js/TypeScript (next-journal-numerique).

**CONTEXTE**  
Chaque modèle a des règles de visibilité différentes (§M9.3 du CDC) : modèle 3 absent des listes mais URL directe OK, modèle 4 → 404. Les filtres Strapi doivent exclure les articles archivés des listes.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M9.3 + §M9.4
- `ct/next-journal-numerique/lib/strapi.ts` (fonctions `getArticles`, `getFeaturedArticles`)
- `ct/next-journal-numerique/app/article/[slug]/page.tsx`

**TÂCHE**  
1. Dans `next-journal-numerique/lib/strapi.ts`, ajouter filtre `isArchived=false` sur toutes les requêtes de liste
2. Dans `app/article/[slug]/page.tsx` :
   - Si article `isArchived=true` (modèle 3) : afficher bannière "Contenu archivé" + robots `noindex`
   - Si article unpublished (modèle 4 completed) : `notFound()`
3. Dans `getFeaturedArticles()` : filtrer `isFeatured=true AND isArchived=false`

**CONTRAINTES**
- Les events analytics du modèle 4 restent intacts en base (R-02) — la page 404 est uniquement front.
- `isArchived=true` → accessible par URL directe, mais absent des listes (§M9.3 modèle 3).
- `metadata.robots = "noindex"` sur les pages archivées.

**LIVRABLE**  
`next-journal-numerique/lib/strapi.ts` + `app/article/[slug]/page.tsx` mis à jour

**VALIDATION**
- [ ] Article `isArchived=true` : présent dans Strapi, absent des listes front, URL directe OK
- [ ] Article unpublished (modèle 4) : 404 sur next-journal-numerique
- [ ] `getFeaturedArticles()` n'inclut pas les articles archivés
- [ ] `noindex` sur les pages archivées

---

## Phase 10 — Re-boost evergreen (M10)

### PROMPT 10.1 — Implémenter l'action re-boost dans l'admin

**RÔLE**  
Tu es un développeur TypeScript (Strapi + Next.js).

**CONTEXTE**  
Le re-boost permet à l'admin de remettre en avant un article evergreen pour 24h/48h/72h/custom. Il crée un `sponsored-reboost`, met `isFeatured=true` sur l'article et planifie la fin via le lifecycle runner.

**RÉFÉRENCES**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M10
- Livrable PROMPT 3.1 (lifecycle-runner — gère `featuredUntil`)
- Livrable PROMPT 6.5 (fiche campagne — onglet Re-boost)
- Livrable PROMPT 1.4 (`sponsored-reboost` schéma)

**TÂCHE**  
**strapi-journal-numerique** — créer route `POST /api/sponsored-campaigns/:id/reboost` :
```ts
// Body: { durationHours: 24 | 48 | 72 | number }
// 1. Vérifier campagne sponsorshipModel=evergreen ET status=active|boost_ended
// 2. Créer sponsored-reboost
// 3. article.isFeatured = true, article.featuredUntil = now + durationHours
// 4. Créer lifecycle-log: action=reboost_started
```

**Custom-strapi-journal-numerique** — dans onglet Re-boost de la fiche campagne :
- Sélecteur durée : 24h / 48h / 72h / Personnalisé
- Bouton "Activer le re-boost"
- Historique re-boosts (liste `sponsored-reboost`)

**CONTRAINTES**
- Re-boost uniquement si `sponsorshipModel = evergreen`.
- Le lifecycle-runner (PROMPT 3.1) gère la fin automatique via `featuredUntil`.
- Le badge permanent (`isPermanentBadge`) n'est **pas** affecté par la fin du re-boost.

**LIVRABLE**  
Route Strapi `reboost` + onglet Re-boost dans fiche campagne

**VALIDATION**
- [ ] Re-boost crée `sponsored-reboost` + met `isFeatured=true`
- [ ] `featuredUntil` calculé correctement
- [ ] Lifecycle-runner désactive featured à l'expiration du re-boost sans toucher le badge
- [ ] Tentative re-boost sur campagne `featured_window` → erreur 400

---

## Phase 11 — Permissions & sécurité (M11)

### PROMPT 11.1 — Configurer les rôles et permissions Strapi

**RÔLE**  
Tu es un développeur Strapi v5 / sécurité.

**CONTEXTE**  
Le système doit exposer les bonnes permissions à chaque rôle (§M11.1). Les rôles `regie` et `super_admin` ont accès complet ; `redacteur` en lecture seule ; `annonceur_viewer` filtré par son advertiserId.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §M11
- `ct/strapi-journal-numerique/src/` (vérifier si un système de rôles existe déjà)

**TÂCHE**  
1. Documenter les routes API à sécuriser (liste dans §Annexe B du CDC)
2. Ajouter middlewares d'autorisation sur :
   - `GET/POST /api/sponsored-campaigns` → auth required, rôle `regie` ou `super_admin`
   - `GET /api/sponsored/exports/*` → rôle `regie` ou `super_admin` (pas `annonceur_viewer`)
   - `POST /api/sponsored-analytics/collect` → public MAIS rate-limited
3. Créer `strapi-journal-numerique/src/middlewares/sponsored-auth.ts` : vérifier rôle dans token JWT Strapi

**CONTRAINTES**
- La route `collect` reste publique (pas d'auth) — protégée par rate limit uniquement.
- CORS sur `collect` : origines = `NEXT_PUBLIC_FRONT_URL` seulement.

**LIVRABLE**  
`strapi-journal-numerique/src/middlewares/sponsored-auth.ts` + middlewares appliqués aux routes

**VALIDATION**
- [ ] Route export refusée sans rôle `regie`
- [ ] Route `collect` accessible sans auth
- [ ] CORS `collect` : requête depuis domaine CT → 200 ; autre domaine → 403

---

## Phase 12 — Tests & recette (M12)

### PROMPT 12.1 — Rédiger et exécuter le plan de tests complet

**RÔLE**  
Tu es un testeur QA.

**CONTEXTE**  
Avant déploiement, valider les 4 modèles de diffusion, le tracking, les exports et les règles de visibilité front. Le plan de tests du CDC §9 est la base, à compléter avec les cas ajoutés en v1.1.0 (prix, CTR, benchmark).

**RÉFÉRENCES**
- `ct/documentation/cahier-charges-articles-sponsorises.md` §9 (plan de tests)
- Tous les livrables des phases 1–11
- `ct/documentation/sponsored-audit-baseline.md` (livrable 0.1)

**TÂCHE**  
Créer `ct/documentation/sponsored-test-report.md` avec les sections :

1. **Tests modèle Evergreen** (SP-M1-01 à SP-M1-04 + re-boost)
2. **Tests modèle Featured window** (SP-M2-01 + SP-M2-02)
3. **Tests modèle Auto archive** (SP-M3-01 + SP-M3-02)
4. **Tests modèle Full unpublish** (SP-M4-01 à SP-M4-03)
5. **Tests tracking** : page_view / read_progress / outbound_click / rate limit
6. **Tests prix** : wizard pré-remplit prix, `priceAmount` sauvegardé, export CSV contient montant
7. **Tests stats** : CTR calculé, topReferrers présents, benchmark percentile
8. **Tests exports** : CSV UTF-8 BOM, PDF avec bloc commercial, filtre annonceur
9. **Tests permissions** : rôles et visibilité croisée annonceurs
10. **Tests non-fonctionnels** (SP-NF-01 à SP-NF-03)

**CONTRAINTES**
- Tester sur environnement local avec `SPONSORED_ARTICLES_ENABLED=true`.
- Documenter le message d'erreur exact en cas d'échec.

**LIVRABLE**  
`ct/documentation/sponsored-test-report.md` (checklist complète)

**VALIDATION**
- [ ] Les 4 modèles testés de bout en bout
- [ ] Tracking vérifié dans l'onglet Network du navigateur
- [ ] Prix sauvegardé et visible dans l'export CSV
- [ ] PDF généré avec bloc commercial complet
- [ ] `npm run build` (react-dashboard-journal-numerique) passe sans erreur après toutes les phases

---

### PROMPT 12.2 — Commit, push et déploiement

**RÔLE**  
Tu es un développeur DevOps.

**CONTEXTE**  
Après validation complète des tests, déployer les 3 projets modifiés (strapi-journal-numerique, react-dashboard-journal-numerique, next-journal-numerique) et activer les feature flags en production.

**RÉFÉRENCES**
- `ct/DEPLOY.md`
- Serveur : `srv1603650.hstgr.cloud`
- Livrable PROMPT 12.1 (tests validés)

**TÂCHE**  
Pour chaque projet modifié :

1. `npm run build` — vérifier zéro erreur
2. `git add` absolument tout les fichier
3. `git commit` avec message structuré : `feat(sponsored): [module] description`
4. `git push origin main`
5. Sur le VPS :
   - `strapi-journal-numerique` : `docker compose up -d strapi-journal-numerique` (migrations Strapi auto au démarrage)
   - `react-dashboard-journal-numerique` : rebuild Docker avec `NEXT_PUBLIC_STRAPI_URL` + `SPONSORED_ARTICLES_ENABLED=true`
   - `next-journal-numerique` : rebuild Docker avec `SPONSORED_ARTICLES_ENABLED=true`
6. Activer les feature flags dans les `.env` de prod :
   ```
   SPONSORED_ARTICLES_ENABLED=true
   SPONSORED_LIFECYCLE_CRON_ENABLED=true
   ```

**CONTRAINTES**
- Activer `SPONSORED_LIFECYCLE_CRON_ENABLED` **après** vérification que les campagnes de test sont en statut correct.
- Ne pas pousser si un `npm run build` échoue.

**LIVRABLE**  
Les 3 projets déployés + feature flags activés

**VALIDATION**
- [ ] `npm run build` passe sur les 3 projets
- [ ] Menu "Articles sponsorisés" visible en prod
- [ ] Création d'une campagne test en production réussie
- [ ] Cron lifecycle actif (vérifier logs Strapi)
- [ ] Page `/admin/articles-sponsorises` accessible : `https://srv1603650.hstgr.cloud:446/admin/articles-sponsorises`

---

## Annexe A — Ordre d'exécution recommandé

```
0.1 → 0.2
→ 1.1 → 1.2 → 1.3 → 1.4           (entités Strapi)
→ 2.1 → 2.2                        (logique métier)
→ 3.1 → 3.2                        (lifecycle cron)
→ 4.1 → 4.2                        (tracking)
→ 5.1 → 5.2                        (agrégats + stats)
→ 6.1 → 6.2 → 6.3 → 6.4 → 6.5 → 6.6  (dashboard admin)
→ 7.1                               (vue annonceur)
→ 8.1 → 8.2 → 8.3                  (exports)
→ 9.1 → 9.2                        (front public)
→ 10.1                              (re-boost)
→ 11.1                              (permissions)
→ 12.1 → 12.2                      (tests + déploiement)
```

**Chemin critique (MVP)** : Phase 0 → Phase 1 → Phase 2 → Phase 3 → Phase 9 → Phase 4 → Phase 6 (liste + wizard) → Phase 5 + exports CSV.

**Sprints recommandés (§8.2 du CDC) :**

| Sprint | Prompts | Durée |
|---|---|---|
| S1 | 0.1, 0.2, 1.1, 1.2, 1.3, 1.4, 11.1 | 1 semaine |
| S2 | 2.1, 2.2, 3.1, 3.2 | 1 semaine |
| S3 | 4.1, 4.2, 9.1, 9.2 | 1 semaine |
| S4 | 5.1, 5.2, 6.1, 6.2, 6.3 | 1,5 semaine |
| S5 | 6.4, 6.5, 6.6, 8.1, 8.2, 8.3, 7.1, 10.1 | 1 semaine |
| S6 | 12.1, 12.2 | 0,5 semaine |

---

## Annexe B — Entités Strapi à créer

| Content-type | UID | draftAndPublish | Priorité |
|---|---|---|---|
| `sponsored-campaign` | `api::sponsored-campaign.sponsored-campaign` | false | P0 |
| `sponsored-analytics-event` | `api::sponsored-analytics-event.sponsored-analytics-event` | false | P0 |
| `sponsored-analytics-daily` | `api::sponsored-analytics-daily.sponsored-analytics-daily` | false | P1 |
| `sponsored-lifecycle-log` | `api::sponsored-lifecycle-log.sponsored-lifecycle-log` | false | P0 |
| `sponsored-reboost` | `api::sponsored-reboost.sponsored-reboost` | false | P2 |
| `ad-package` | `api::ad-package.ad-package` | false | P0 (grille tarifaire) |

---

## Annexe C — Composants à créer (react-dashboard-journal-numerique)

| Composant | Chemin | Usage |
|---|---|---|
| `DashboardKPI` | `components/pages/sponsored/` | Page accueil module |
| `KpiCard` | `components/pages/sponsored/` | Widget atomique |
| `AlertsBanner` | `components/pages/sponsored/` | Alertes CTR/trafic |
| `CampaignsList` | `components/pages/sponsored/` | Liste campagnes |
| `CampaignStatusBadge` | `components/pages/sponsored/` | Pill statut |
| `CampaignWizard` | `components/pages/sponsored/` | Wizard création |
| `WizardStep1-5` | `components/pages/sponsored/` | Étapes wizard |
| `CampaignDetail` | `components/pages/sponsored/` | Fiche campagne |
| `StatsTab` | `components/pages/sponsored/` | Onglet stats + benchmark |
| `LifecycleTab` | `components/pages/sponsored/` | Onglet logs |
| `CommercialBlock` | `components/pages/sponsored/` | Bloc montant + modèle |

---

## Annexe D — Fichiers Strapi strapi-journal-numerique à créer/modifier

| Fichier | Action | Prompt |
|---|---|---|
| `src/api/sponsored-campaign/content-types/*/schema.json` | Créer | 1.1 |
| `src/api/sponsored-analytics-event/content-types/*/schema.json` | Créer | 1.2 |
| `src/api/sponsored-analytics-daily/content-types/*/schema.json` | Créer | 1.2 |
| `src/api/sponsored-lifecycle-log/content-types/*/schema.json` | Créer | 1.2 |
| `src/api/sponsored-reboost/content-types/*/schema.json` | Créer | 1.4 |
| `src/api/article/content-types/article/schema.json` | Modifier | 1.3 |
| `src/api/advertiser/content-types/advertiser/schema.json` | Modifier | 1.3 |
| `src/api/sponsored-campaign/services/lifecycle-rules.ts` | Créer | 2.1 |
| `src/api/sponsored-campaign/services/lifecycle-runner.ts` | Créer | 3.1 |
| `src/api/sponsored-analytics-daily/services/rollup.ts` | Créer | 5.1 |
| `src/api/sponsored-analytics-daily/services/stats-reader.ts` | Créer | 5.2 |
| `src/index.ts` | Modifier (crons) | 3.2, 5.1 |

---

## Annexe E — Variables d'environnement (Annexe C du CDC)

| Variable | Défaut | Projet | Activer quand |
|---|---|---|---|
| `SPONSORED_ARTICLES_ENABLED` | `false` | tous | Phase 6 (dashboard visible) |
| `SPONSORED_LIFECYCLE_CRON_ENABLED` | `false` | strapi-journal-numerique | Phase 3 validée |
| `SPONSORED_ANALYTICS_RATE_LIMIT` | `60` | strapi-journal-numerique | Phase 4 |
| `SPONSORED_EXPORT_MAX_ROWS` | `10000` | react-dashboard-journal-numerique | Phase 8 |

---

## Annexe F — Points d'attention et risques

| # | Risque | Mitigation |
|---|---|---|
| R1 | Migration legacy `isSponsored` → `sponsoredBadgeActive` | Conserver les 2 champs en v1, migration en v2 |
| R2 | Campagnes test laissées en `active` → cron les fait avancer | Tester avec des dates futures, désactiver cron en QA |
| R3 | `cascade delete` article supprime les events analytics | Règle R-02 : interdire delete article si events > 0 (PROMPT 1.3) |
| R4 | `adPackage` UID inconnu si entité absente de Strapi | PROMPT 0.1 vérifie l'existence — PROMPT 1.1 crée si absent |
| R5 | CTR = 0 si pageViews = 0 → division par zéro | Garde dans rollup : `ctr = pageViews > 0 ? clicks/views*100 : 0` |
| R6 | PDF > 5 Mo sur 1 an de stats | Agréger par semaine au lieu de par jour dans le PDF |

---

*Fin des prompts `CT-DOC-SPONSOR-001` — v1.1.0 — 2026-06-11*
