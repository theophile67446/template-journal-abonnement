# Cahier des Charges — Aperçu Kiosque Mode Démo
## Lecture Limitée d'Éditions + Paramètre Admin

**Version :** 1.0  
**Date :** 2026-06-29  
**Projets impactés :** `next-journal-numerique`, `abonnement`, `ct/react-dashboard-journal-numerique`, `strapi-abonnement-numerique`

---

## 1. Contexte et Objectif

### 1.1 Situation actuelle

La page kiosque (`/kiosque`) de **next-journal-numerique** permet à tout visiteur (connecté ou non) d'ouvrir un aperçu d'une édition via le composant `KiosqueReader` (fichier : `ct/next-journal-numerique/components/KiosqueReader.tsx`).

**Comportement actuel du `KiosqueReader` :**
- Page 1 : affiche l'image de couverture réelle (`edition.coverUrl`) récupérée depuis Strapi strapi-abonnement-numerique.
- Pages > 1 : affiche un **skeleton statique** (maquette HTML avec rectangles gris simulant du contenu). Ce n'est pas du vrai contenu.
- Verrou (`isLocked`) : actif dès la page 2 si l'utilisateur n'est pas abonné, affichant un overlay "Accès restreint".

**Problème :** L'aperçu ne montre aucune vraie page de l'édition. Un visiteur ne peut pas juger la qualité du contenu. L'expérience est trompeuse (skeleton ≠ contenu réel) et non incitative à l'abonnement.

### 1.2 Objectif de cette évolution

1. **next-journal-numerique / KiosqueReader** : Afficher les vraies images de pages (stockées dans Cloudflare R2) jusqu'à un nombre de pages configurable (mode démo), puis bloquer avec l'overlay d'incitation à l'abonnement.

2. **abonnement** : Exposer un endpoint API sans authentification obligatoire permettant de servir les images de pages en mode démo (jusqu'au plafond configuré), distinct de l'endpoint abonné qui requiert une session.

3. **ct/react-dashboard-journal-numerique** : Créer une page « Paramètres » permettant aux administrateurs de configurer des paramètres globaux de la plateforme, à commencer par le **nombre de pages kiosque accessibles en mode démo**.

4. **strapi-abonnement-numerique / Strapi** : Stocker ce paramètre de manière persistante et l'exposer via une API.

### 1.3 Valeur métier

- Convertir les visiteurs non-abonnés en montrant du vrai contenu éditorial.
- Permettre à l'équipe éditoriale d'ajuster la générosité de l'aperçu sans redéploiement.
- Poser les bases d'un système de paramètres admin extensible.

---

## 2. Description Fonctionnelle

### 2.1 Comportement cible — KiosqueReader (next-journal-numerique)

**Règle principale :**
```
Si page_courante <= DEMO_PAGE_LIMIT  → afficher la vraie image de la page
Si page_courante > DEMO_PAGE_LIMIT   → afficher l'overlay "Accès restreint"
Exception : si isSubscribed = true   → toutes les pages débloquées (redirige vers lecteur abonné)
```

**DEMO_PAGE_LIMIT :**
- Valeur par défaut : **5**
- Plafond technique maximum : **5** (non modifiable côté client, validé côté serveur)
- Configurable par les admins dans react-dashboard-journal-numerique (cf. §2.3)
- Chargé dynamiquement au démarrage du composant via API

**Flux utilisateur :**
1. Visiteur clique sur "Aperçu" d'une édition → `KiosqueReader` s'ouvre
2. Le composant charge la configuration démo (`DEMO_PAGE_LIMIT`) depuis une API publique
3. Pages 1 à `DEMO_PAGE_LIMIT` : images réelles chargées depuis `/api/reader/demo/editions/{id}/pages/{n}/image`
4. Page `DEMO_PAGE_LIMIT + 1` → overlay "Accès restreint" s'affiche avec CTA abonnement/achat unitaire
5. Si `isSubscribed = true` : bouton "Lire l'édition complète" redirige vers `{ABONNEMENT_BASE_URL}/espace-abonne/lecture/{id}` (le vrai lecteur abonné)

**Indicateur visuel dans le reader :**
- Barre de progression dans le footer indiquant : "Page X / Y — Aperçu gratuit : X/5 pages"
- Pages démo restantes visibles dans la barre de navigation inférieure

### 2.2 Endpoint API Demo Images (abonnement)

**Endpoint :** `GET /api/reader/demo/editions/[id]/pages/[page]/image`

**Authentification :** Aucune session requise (public)

**Logique :**
1. Valider que `page` est un entier positif
2. Récupérer `DEMO_PAGE_LIMIT` depuis le paramètre global (cache mémoire, TTL 5 min)
3. **Si `page > DEMO_PAGE_LIMIT`** → retourner `403 Forbidden` avec body `{ error: "demo_limit_exceeded", limit: N }`
4. **Si `page <= DEMO_PAGE_LIMIT`** :
   a. Charger l'édition depuis Strapi : vérifier qu'elle existe et n'est pas supprimée (`deletedAt` null)
   b. Vérifier que l'édition est publiée (`publicationStatus === "published"`)
   c. Chercher l'image dans R2 : clé `editions/{editionId}/page-{page}.png`
   d. Si R2 hit → proxy l'image avec headers :
      - `Content-Type: image/png`
      - `Cache-Control: public, max-age=3600` (1h, pas immutable car limites peuvent changer)
      - `X-Demo-Page: true`
      - `X-Demo-Remaining: {DEMO_PAGE_LIMIT - page}`
   e. Si R2 miss → retourner `404` (ne pas déclencher la conversion, qui nécessite une session)

**Endpoint config :** `GET /api/reader/demo/config`

**Authentification :** Aucune

**Retour :**
```json
{
  "demoPageLimit": 5,
  "maxDemoPageLimit": 5
}
```

**Fichiers à créer dans abonnement :**
- `app/api/reader/demo/editions/[id]/pages/[page]/image/route.ts`
- `app/api/reader/demo/config/route.ts`

### 2.3 Page Paramètres — react-dashboard-journal-numerique

**URL :** `/admin/parametres`

**Entrée dans la sidebar :** Section "Plateforme" (après les items existants), item "Paramètres" avec icône `Settings`.

**Structure de la page :**

```
Paramètres généraux
│
├── Section : Kiosque numérique
│   └── Paramètre : Pages en mode démo
│       ├── Label : "Nombre de pages accessibles en aperçu kiosque"
│       ├── Description : "Les visiteurs non-abonnés peuvent lire ce nombre de pages
│       │                  avant d'être invités à s'abonner. Maximum : 5 pages."
│       ├── Input : nombre entier, min=1, max=5, défaut=5
│       └── Bouton : "Enregistrer"
│
└── (extensible — autres sections futures)
```

**Comportement :**
- Charge la valeur actuelle depuis l'API à l'ouverture de la page
- Validation côté client : entier entre 1 et 5
- Validation côté serveur : même contrainte
- Sauvegarde via `PUT /api/admin/settings` (API react-dashboard-journal-numerique → strapi-abonnement-numerique Strapi)
- Toast de succès/erreur après sauvegarde
- La valeur est prise en compte immédiatement (pas de redéploiement)

### 2.4 Stockage du Paramètre — strapi-abonnement-numerique

**Option choisie : Collection Strapi `platform-setting`**

Modèle Strapi (`strapi-abonnement-numerique/src/api/platform-setting/`) :

```json
{
  "kind": "collectionType",
  "collectionName": "platform_settings",
  "attributes": {
    "key": { "type": "string", "required": true, "unique": true, "maxLength": 128 },
    "value": { "type": "string", "required": true },
    "type": { "type": "enumeration", "enum": ["string", "integer", "boolean", "json"], "default": "string" },
    "label": { "type": "string" },
    "description": { "type": "text" },
    "minValue": { "type": "integer" },
    "maxValue": { "type": "integer" }
  }
}
```

**Entrée initiale (seed) :**
```json
{
  "key": "kiosk_demo_page_limit",
  "value": "5",
  "type": "integer",
  "label": "Pages kiosque mode démo",
  "description": "Nombre de pages accessibles sans abonnement dans l'aperçu kiosque",
  "minValue": 1,
  "maxValue": 5
}
```

**Routes Strapi :**
- `GET /api/platform-settings?filters[key][$eq]=kiosk_demo_page_limit` → lecture publique (auth false)
- `PUT /api/platform-settings/{id}` → écriture (auth: API token)

---

## 3. Architecture Technique

### 3.1 Vue d'ensemble des flux

```
┌─────────────────────────────────────────────────────────────────┐
│                     VISITEUR (next-journal-numerique)                         │
│                                                                 │
│  /kiosque → clique "Aperçu" → KiosqueReader s'ouvre            │
│                │                                                │
│                ├─ [1] GET /api/reader/demo/config               │
│                │        └─→ { demoPageLimit: 5 }               │
│                │                                                │
│                ├─ [2] Affiche page 1 (coverUrl existant)       │
│                │                                                │
│                └─ [3] Navigate page 2..N                       │
│                         GET /api/reader/demo/editions/{id}/     │
│                              pages/{n}/image                    │
│                         └─→ Image PNG depuis R2 (si n ≤ 5)    │
│                         └─→ 403 (si n > 5) → overlay lock     │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                   ADMIN (react-dashboard-journal-numerique)                        │
│                                                                 │
│  /admin/parametres → saisit nouvelle valeur → Enregistrer      │
│                │                                                │
│                └─ PUT /api/admin/settings                       │
│                    (react-dashboard-journal-numerique API route)                   │
│                         │                                       │
│                         └─→ PUT {STRAPI_URL}/api/              │
│                              platform-settings/{id}             │
│                              (strapi-abonnement-numerique Strapi)           │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    abonnement (Next.js API)                     │
│                                                                 │
│  /api/reader/demo/config                                        │
│  └─ Lit platform-setting "kiosk_demo_page_limit" (cache 5min) │
│  └─ Retourne { demoPageLimit: N, maxDemoPageLimit: 5 }        │
│                                                                 │
│  /api/reader/demo/editions/[id]/pages/[page]/image             │
│  └─ Valide page ≤ demoPageLimit                               │
│  └─ Vérifie édition publiée (pas de deletedAt)               │
│  └─ Proxy image depuis R2                                      │
│  └─ 403 si page > limite                                       │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 Composants modifiés

| Fichier | Projet | Nature de la modification |
|---------|--------|--------------------------|
| `components/KiosqueReader.tsx` | next-journal-numerique | Remplace skeleton par vraies images, charge `demoPageLimit`, gère verrou dynamique |
| `app/api/reader/demo/config/route.ts` | abonnement | **NOUVEAU** — endpoint config démo public |
| `app/api/reader/demo/editions/[id]/pages/[page]/image/route.ts` | abonnement | **NOUVEAU** — endpoint images démo public |
| `lib/platform-settings.ts` | abonnement | **NOUVEAU** — helper lecture settings Strapi avec cache |
| `app/admin/parametres/page.tsx` | react-dashboard-journal-numerique | Remplacé par nouvelle page paramètres |
| `app/admin/parametres/ParametresClient.tsx` | react-dashboard-journal-numerique | **REÉCRIT** — UI formulaire settings |
| `app/api/admin/settings/route.ts` | react-dashboard-journal-numerique | **NOUVEAU** — proxy PUT vers Strapi |
| `components/AdminSidebar.tsx` | react-dashboard-journal-numerique | Ajout item "Paramètres" dans section Plateforme |
| `src/api/platform-setting/` | strapi-abonnement-numerique | **NOUVEAU** — collection Strapi + routes |

### 3.3 Détail : KiosqueReader modifié

**Nouveaux états :**
```typescript
const [demoConfig, setDemoConfig] = useState<{ demoPageLimit: number; maxDemoPageLimit: number } | null>(null);
const [demoConfigLoading, setDemoConfigLoading] = useState(true);
const [pageImageUrls, setPageImageUrls] = useState<Record<number, string>>({});
const [pageImageErrors, setPageImageErrors] = useState<Set<number>>(new Set());
```

**Chargement config au mount :**
```typescript
useEffect(() => {
  fetch(`${ABONNEMENT_BASE_URL}/api/reader/demo/config`)
    .then(r => r.json())
    .then(data => setDemoConfig(data))
    .catch(() => setDemoConfig({ demoPageLimit: 5, maxDemoPageLimit: 5 }))
    .finally(() => setDemoConfigLoading(false));
}, []);
```

**Logique de verrouillage mise à jour :**
```typescript
const DEMO_LIMIT = demoConfig?.demoPageLimit ?? 5;
const isLocked = !isSubscribed && currentPage > DEMO_LIMIT;
```

**URL image page :**
```typescript
// Page 1 : coverUrl existant (Strapi media, toujours disponible)
// Pages 2+ : endpoint démo
const getPageImageUrl = (page: number): string => {
  if (page === 1) return edition.coverUrl;
  return `${ABONNEMENT_BASE_URL}/api/reader/demo/editions/${edition.id}/pages/${page}/image`;
};
```

**Rendu page :**
- Page 1 : `<img src={edition.coverUrl} />` (inchangé)
- Pages 2 à DEMO_LIMIT : `<img src={getPageImageUrl(page)} onError={() => setPageImageErrors(prev => new Set(prev).add(page))} />`
- En cas d'erreur image (R2 miss) : afficher le skeleton existant avec message "Image en cours de traitement"
- Pages > DEMO_LIMIT : overlay verrou (inchangé)

**Barre de navigation mise à jour :**
```
← | Page 3 / 24 | → | [████░░░░░░] Aperçu : 3/5 pages gratuites
```

### 3.4 Détail : endpoint démo images (abonnement)

**Fichier :** `abonnement/app/api/reader/demo/editions/[id]/pages/[page]/image/route.ts`

```typescript
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; page: string }> }
) {
  const { id: editionId, page: pageStr } = await params;

  // 1. Valider le numéro de page
  const page = parseInt(pageStr, 10);
  if (isNaN(page) || page < 1) {
    return NextResponse.json({ error: "invalid_page" }, { status: 400 });
  }

  // 2. Récupérer la limite démo (avec cache 5 min)
  const limit = await getDemoPageLimit(); // max 5, plancher 1

  // 3. Vérifier le plafond
  if (page > limit) {
    return NextResponse.json(
      { error: "demo_limit_exceeded", limit },
      { status: 403 }
    );
  }

  // 4. Vérifier que l'édition existe et est publiée
  const edition = await fetchEditionRecord(editionId, {
    fields: ["documentId", "deletedAt", "publicationStatus"],
  });
  if (!edition) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (edition.deletedAt) return NextResponse.json({ error: "deleted" }, { status: 410 });
  if (edition.publicationStatus !== "published") {
    return NextResponse.json({ error: "not_published" }, { status: 403 });
  }

  // 5. Chercher l'image dans R2
  const r2Key = `editions/${editionId}/page-${page}.png`;
  const image = await getR2Object(r2Key);
  if (!image) return NextResponse.json({ error: "page_not_ready" }, { status: 404 });

  // 6. Proxy l'image
  return new NextResponse(image.body, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=3600",
      "X-Demo-Page": "true",
      "X-Demo-Remaining": String(limit - page),
    },
  });
}
```

**Helper `getDemoPageLimit` :**
```typescript
// lib/platform-settings.ts
let demoLimitCache: { value: number; fetchedAt: number } | null = null;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const MAX_DEMO_LIMIT = 5;

export async function getDemoPageLimit(): Promise<number> {
  const now = Date.now();
  if (demoLimitCache && now - demoLimitCache.fetchedAt < CACHE_TTL) {
    return demoLimitCache.value;
  }

  try {
    const res = await fetch(
      `${process.env.STRAPI_URL}/api/platform-settings?filters[key][$eq]=kiosk_demo_page_limit&fields[0]=value`,
      { headers: { Authorization: `Bearer ${process.env.STRAPI_API_TOKEN}` }, cache: "no-store" }
    );
    if (!res.ok) throw new Error("fetch failed");
    const json = await res.json();
    const raw = parseInt(json.data?.[0]?.value ?? "5", 10);
    const value = Math.min(MAX_DEMO_LIMIT, Math.max(1, isNaN(raw) ? 5 : raw));
    demoLimitCache = { value, fetchedAt: now };
    return value;
  } catch {
    return demoLimitCache?.value ?? 5;
  }
}
```

### 3.5 Détail : Page Paramètres (react-dashboard-journal-numerique)

**Fichier :** `ct/react-dashboard-journal-numerique/app/admin/parametres/ParametresClient.tsx`

**Structure UI :**
```
┌──────────────────────────────────────────────────────────┐
│  Paramètres de la plateforme                             │
│  Configurez les comportements globaux de Cameroon Tribune │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│  📰 Kiosque numérique                                    │
│  ─────────────────────────────────────────────────────   │
│                                                          │
│  Pages accessibles en mode démo                         │
│  Les visiteurs non-abonnés peuvent consulter ce          │
│  nombre de pages avant d'être invités à s'abonner.      │
│  Valeur entre 1 et 5 pages.                              │
│                                                          │
│  [  5  ▼]   pages     [Enregistrer]                     │
│                                                          │
│  ℹ️  Modification prise en compte immédiatement.         │
└──────────────────────────────────────────────────────────┘
```

**Appel API sauvegarde :**
```typescript
// react-dashboard-journal-numerique: app/api/admin/settings/route.ts
export async function PUT(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const body = await req.json();
  const { key, value } = body;

  // Valider la clé et la valeur
  if (key === "kiosk_demo_page_limit") {
    const num = parseInt(value, 10);
    if (isNaN(num) || num < 1 || num > 5) {
      return NextResponse.json({ error: "Valeur invalide (1–5)" }, { status: 400 });
    }
  }

  // Trouver l'ID Strapi du setting
  const findRes = await strapiRestGet(
    session.strapiToken,
    `/api/platform-settings?filters[key][$eq]=${encodeURIComponent(key)}&fields[0]=documentId`
  );
  const findJson = await findRes.json();
  const documentId = findJson.data?.[0]?.documentId;
  if (!documentId) return NextResponse.json({ error: "Paramètre inconnu" }, { status: 404 });

  // Mettre à jour
  const updateRes = await strapiRestFetch(
    session.strapiToken,
    `/api/platform-settings/${documentId}`,
    { method: "PUT", body: JSON.stringify({ data: { value: String(value) } }) }
  );

  if (!updateRes.ok) {
    return NextResponse.json({ error: "Erreur de mise à jour" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, key, value });
}
```

### 3.6 Détail : Collection Strapi `platform-setting` (strapi-abonnement-numerique)

**Arborescence à créer :**
```
strapi-abonnement-numerique/src/api/platform-setting/
├── content-types/
│   └── platform-setting/
│       ├── schema.json
│       └── lifecycles.ts        (validation valeur selon type + contraintes min/max)
├── controllers/
│   └── platform-setting.ts     (CRUD standard)
├── routes/
│   └── platform-setting.ts     (GET public auth:false, PUT avec auth token)
└── services/
    └── platform-setting.ts     (CRUD standard)
```

**Schema :**
```json
{
  "kind": "collectionType",
  "collectionName": "platform_settings",
  "info": {
    "singularName": "platform-setting",
    "pluralName": "platform-settings",
    "displayName": "Paramètre Plateforme"
  },
  "options": { "draftAndPublish": false },
  "attributes": {
    "key":         { "type": "string", "required": true, "unique": true, "maxLength": 128 },
    "value":       { "type": "string", "required": true },
    "type":        { "type": "enumeration", "enum": ["string", "integer", "boolean", "json"], "default": "string" },
    "label":       { "type": "string" },
    "description": { "type": "text" },
    "minValue":    { "type": "integer" },
    "maxValue":    { "type": "integer" }
  }
}
```

**Route config :**
```typescript
// routes/platform-setting.ts
export default {
  routes: [
    {
      method: "GET",
      path: "/platform-settings",
      handler: "platform-setting.find",
      config: { auth: false, policies: [], middlewares: [] },
    },
    {
      method: "GET",
      path: "/platform-settings/:id",
      handler: "platform-setting.findOne",
      config: { auth: false, policies: [], middlewares: [] },
    },
    {
      method: "PUT",
      path: "/platform-settings/:id",
      handler: "platform-setting.update",
      config: {
        auth: false,
        policies: [],
        middlewares: [],
        // Vérifié manuellement via API token dans le contrôleur
      },
    },
  ],
};
```

**Lifecycle de validation :**
```typescript
// lifecycles.ts
export default {
  async beforeUpdate(event: any) {
    const { data } = event.params;
    if (!data.value) return;

    // Récupérer le setting existant pour avoir type/min/max
    const existing = await strapi.db
      .query("api::platform-setting.platform-setting")
      .findOne({ where: event.params.where });

    if (!existing) return;

    if (existing.type === "integer") {
      const num = parseInt(data.value, 10);
      if (isNaN(num)) throw new Error(`Valeur invalide pour ${existing.key} : doit être un entier`);
      if (existing.minValue != null && num < existing.minValue)
        throw new Error(`${existing.key} : minimum ${existing.minValue}`);
      if (existing.maxValue != null && num > existing.maxValue)
        throw new Error(`${existing.key} : maximum ${existing.maxValue}`);
    }
  },
};
```

**Script de seed initial :**
```javascript
// scripts/seed-platform-settings.js
const settings = [
  {
    key: "kiosk_demo_page_limit",
    value: "5",
    type: "integer",
    label: "Pages kiosque mode démo",
    description: "Nombre de pages accessibles sans abonnement dans l'aperçu kiosque",
    minValue: 1,
    maxValue: 5,
  },
];
// À insérer via Strapi admin ou migration
```

---

## 4. Règles de Gestion et Contraintes

### 4.1 Plafonnement côté serveur (non négociable)

La limite maximale de **5 pages** est appliquée à **trois niveaux** :
1. **Validation lifecycle Strapi** (`beforeUpdate`) : rejette toute valeur > 5
2. **Helper `getDemoPageLimit()`** (abonnement) : `Math.min(MAX_DEMO_LIMIT, ...)` avant de servir l'image
3. **Route API settings** (react-dashboard-journal-numerique) : rejette toute valeur > 5 avant d'appeler Strapi

Même si un bug contournait les niveaux 1 et 3, le niveau 2 garantit que jamais plus de 5 pages ne sont servies en mode démo.

### 4.2 Pas de conversion à la demande en mode démo

L'endpoint démo ne déclenche **pas** la conversion PDF → images. Si les images ne sont pas encore disponibles dans R2 (conversion non effectuée par un abonné ou par le cron), l'endpoint retourne `404` et le `KiosqueReader` affiche le skeleton. La conversion reste réservée au flux abonné (`/api/reader/editions/{id}/pages/{n}/image`).

### 4.3 Cache des images démo

- `Cache-Control: public, max-age=3600` (1 heure) — différent des images abonné (`immutable`) car les limites peuvent changer
- Le cache de `getDemoPageLimit()` est en mémoire Node.js avec TTL 5 min. Chaque instance Next.js a son propre cache (acceptable avec 1 instance)

### 4.4 Sécurité

- L'endpoint démo ne vérifie aucune session → pas de fuite de données abonné
- Il ne sert que des éditions `publicationStatus === "published"` → pas d'accès aux brouillons
- Le plafond est validé côté serveur → impossible de contourner côté client
- L'API Settings (react-dashboard-journal-numerique) requiert une session admin valide

### 4.5 Cas limites

| Situation | Comportement attendu |
|-----------|---------------------|
| Image R2 non générée (édition trop récente) | Retourne 404 → skeleton dans le reader avec message "En traitement" |
| `demoPageLimit = 1` | Seule la couverture (page 1) est accessible. Verrou dès page 2. |
| `demoPageLimit = 5` et édition de 3 pages | Toutes les pages accessibles (3 ≤ 5) → pas de verrou |
| Edition supprimée (`deletedAt` non null) | Retourne 410 Gone |
| Edition en brouillon | Retourne 403 |
| Requête page 0 ou négative | Retourne 400 |
| Strapi indisponible (config) | Fallback sur valeur 5 (valeur par défaut) |

---

## 5. Impacts et Dépendances

### 5.1 Dépendances entre projets

```
strapi-abonnement-numerique ──────────────────────────── fournit :
  Collection platform-setting (API Strapi)    ├─ GET /api/platform-settings (public)
                                              └─ PUT /api/platform-settings/:id (token)
         ▼                                            ▼
abonnement ──── consomme strapi-abonnement-numerique et R2        ct/react-dashboard-journal-numerique
  Expose :                                            ├─ lit config via GET
  - /api/reader/demo/config          ◄────────────────┤  (chargement page paramètres)
  - /api/reader/demo/editions/…      ◄────  next-journal-numerique  └─ écrit config via PUT
         ▼                                            (via app/api/admin/settings)
next-journal-numerique ───── consomme abonnement
  KiosqueReader charge :
  - /api/reader/demo/config (demoPageLimit)
  - /api/reader/demo/editions/{id}/pages/{n}/image
```

### 5.2 Variables d'environnement

Aucune nouvelle variable d'environnement n'est nécessaire. Les variables existantes sont réutilisées :

| Variable | Projet | Usage |
|----------|--------|-------|
| `STRAPI_URL` | abonnement | Appel strapi-abonnement-numerique pour platform-settings |
| `STRAPI_API_TOKEN` | abonnement | Auth token pour lecture platform-settings |
| `NEXT_PUBLIC_ABONNEMENT_URL` / `ABONNEMENT_BASE_URL` | next-journal-numerique | Base URL pour appel /api/reader/demo/config et images |
| `STRAPI_JOURNAL_NUMERIQUE_API_TOKEN` | react-dashboard-journal-numerique | Auth pour PUT platform-settings via proxy |

### 5.3 Impact sur les performances

- L'endpoint démo image est public → peut être mis en cache par un CDN si déployé derrière (actuellement nginx)
- Cache mémoire `getDemoPageLimit()` : TTL 5 min, ~100 octets en RAM → négligeable
- Images R2 déjà générées → pas de surcoût de calcul (pas de re-conversion)

---

## 6. Plan d'Implémentation

### Phase 1 — strapi-abonnement-numerique : Collection platform-setting (½ journée)

1. Créer `src/api/platform-setting/` avec schema, controller, routes, service
2. Créer le lifecycle de validation (`beforeUpdate`)
3. Déployer et insérer manuellement l'entrée `kiosk_demo_page_limit = 5` via Strapi Admin
4. Tester : `GET /api/platform-settings?filters[key][$eq]=kiosk_demo_page_limit` → retourne `{ value: "5" }`
5. Tester : `PUT /api/platform-settings/{id}` avec value=6 → rejected (lifecycle)

### Phase 2 — abonnement : Endpoints démo (½ journée)

1. Créer `lib/platform-settings.ts` avec `getDemoPageLimit()`
2. Créer `app/api/reader/demo/config/route.ts`
3. Créer `app/api/reader/demo/editions/[id]/pages/[page]/image/route.ts`
4. Tester :
   - `GET /api/reader/demo/config` → `{ demoPageLimit: 5, maxDemoPageLimit: 5 }`
   - `GET /api/reader/demo/editions/{id}/pages/1/image` → image PNG
   - `GET /api/reader/demo/editions/{id}/pages/6/image` → 403
   - `GET /api/reader/demo/editions/{id}/pages/2/image` (édition brouillon) → 403

### Phase 3 — react-dashboard-journal-numerique : Page Paramètres (½ journée)

1. Créer `app/api/admin/settings/route.ts` (GET + PUT proxy)
2. Réécrire `app/admin/parametres/ParametresClient.tsx`
3. Ajouter item "Paramètres" dans `components/AdminSidebar.tsx`
4. Tester : modifier la valeur → vérifier changement répercuté dans `GET /api/reader/demo/config`

### Phase 4 — next-journal-numerique : KiosqueReader (1 journée)

1. Modifier `components/KiosqueReader.tsx` :
   - Ajouter chargement `demoConfig` au mount
   - Remplacer skeleton par vraies images (`getPageImageUrl`)
   - Mettre à jour la logique `isLocked`
   - Mettre à jour la barre de progression (indicateur "X/5 pages gratuites")
   - Gérer les états d'erreur image (R2 miss → skeleton)
2. Tester en navigation non-connectée :
   - Pages 1–5 : vraies images affichées
   - Page 6 : overlay "Accès restreint"
3. Tester en navigation connectée abonné :
   - Toutes les pages débloquées → bouton "Lire l'édition complète"

### Phase 5 — Déploiement et validation (½ journée)

1. Déployer strapi-abonnement-numerique → Strapi redémarre avec nouvelle collection
2. Seed `kiosk_demo_page_limit` en production
3. Déployer abonnement (nouvelles routes)
4. Déployer react-dashboard-journal-numerique (page paramètres)
5. Déployer next-journal-numerique (KiosqueReader)
6. Validation E2E complète

---

## 7. Tests de Recette

### 7.1 Tests fonctionnels — KiosqueReader

| # | Scénario | Étapes | Résultat attendu |
|---|----------|--------|-----------------|
| T1 | Aperçu non-connecté | Ouvrir une édition en mode aperçu sans être connecté | Pages 1–5 affichent les vraies images |
| T2 | Verrou page 6 | Naviguer jusqu'à la page 6 en mode démo | Overlay "Accès restreint" affiché, navigation bloquée |
| T3 | Indicateur démo | Observer le footer du reader en pages 1–5 | "Aperçu : X/5 pages gratuites" affiché |
| T4 | Image manquante | Ouvrir édition dont R2 n'a pas encore converti | Skeleton + message "En traitement" (pas d'erreur 500) |
| T5 | Connecté non-abonné | Ouvrir aperçu connecté sans abonnement | Même comportement que T1 |
| T6 | Connecté abonné | Ouvrir aperçu connecté abonné | Toutes les pages accessibles + bouton "Lire l'édition complète" |
| T7 | Édition courte | Ouvrir édition de 3 pages (< 5) | Toutes les 3 pages accessibles, pas d'overlay |

### 7.2 Tests fonctionnels — Admin Paramètres

| # | Scénario | Étapes | Résultat attendu |
|---|----------|--------|-----------------|
| T8 | Affichage valeur actuelle | Ouvrir /admin/parametres | Valeur actuelle (5) affichée dans le champ |
| T9 | Modifier à 3 | Saisir 3, cliquer Enregistrer | Toast "Paramètre enregistré" + vérifier en ouvrant le reader (3 pages max) |
| T10 | Saisir 0 | Tenter d'enregistrer 0 | Erreur validation : "Valeur entre 1 et 5" |
| T11 | Saisir 6 | Tenter d'enregistrer 6 | Erreur validation : "Valeur entre 1 et 5" |
| T12 | Remise à 5 | Remettre à 5 | Fonctionne, reader montre à nouveau 5 pages |

### 7.3 Tests API

| # | Endpoint | Paramètres | Code attendu | Body attendu |
|---|----------|-----------|-------------|-------------|
| T13 | GET /api/reader/demo/config | — | 200 | `{ demoPageLimit: 5 }` |
| T14 | GET /api/reader/demo/editions/{id}/pages/1/image | édition publiée | 200 | Image PNG |
| T15 | GET /api/reader/demo/editions/{id}/pages/5/image | édition publiée | 200 | Image PNG |
| T16 | GET /api/reader/demo/editions/{id}/pages/6/image | édition publiée | 403 | `{ error: "demo_limit_exceeded" }` |
| T17 | GET /api/reader/demo/editions/{id}/pages/1/image | édition brouillon | 403 | `{ error: "not_published" }` |
| T18 | GET /api/reader/demo/editions/{id}/pages/1/image | édition supprimée | 410 | `{ error: "deleted" }` |
| T19 | GET /api/reader/demo/editions/{id}/pages/0/image | — | 400 | `{ error: "invalid_page" }` |

---

## 8. Extensibilité Future

La page Paramètres est conçue pour accueillir d'autres paramètres sans refactoring :

**Exemples de futurs paramètres (non implémentés dans cette version) :**
- `article_free_preview_paragraphs` — Nombre de paragraphes d'articles premium accessibles sans abonnement
- `newsletter_max_recipients_per_campaign` — Limite d'envoi
- `breaking_news_max_display` — Nombre de breaking news affichés simultanément
- `search_results_per_page` — Résultats par page sur la recherche

**Pattern d'extension :**
1. Insérer une nouvelle entrée dans la collection `platform-setting` Strapi
2. Ajouter une section dans `ParametresClient.tsx`
3. Consommer le paramètre via `getDemoPageLimit()` (ou helper similaire) dans le projet concerné

---

## 9. Glossaire

| Terme | Définition |
|-------|-----------|
| **Mode démo** | Accès limité aux premières N pages d'une édition, sans authentification |
| **KiosqueReader** | Composant modal next-journal-numerique affichant l'aperçu d'une édition (`ct/next-journal-numerique/components/KiosqueReader.tsx`) |
| **DEMO_PAGE_LIMIT** | Nombre maximum de pages accessibles en mode démo. Par défaut : 5. Plafond absolu : 5. |
| **R2** | Cloudflare R2 — stockage objet où sont stockées les images de pages converties depuis les PDFs |
| **platform-setting** | Nouvelle collection Strapi strapi-abonnement-numerique stockant les paramètres globaux de la plateforme |
| **Skeleton** | Placeholder visuel (rectangles gris) simulant du contenu en cours de chargement |
| **Lecteur abonné** | Lecteur complet dans le projet `abonnement` (`/espace-abonne/lecture/{id}`) — distinct du KiosqueReader |
| **isSubscribed** | Booléen passé au KiosqueReader indiquant si l'utilisateur a un accès valide (abonné ou achat unitaire) |
