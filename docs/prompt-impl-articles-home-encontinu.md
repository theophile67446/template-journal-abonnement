# PROMPT D'IMPLÉMENTATION — Articles Hero, Section À la une & Fil En continu
## Cameroon Tribune — react-dashboard-journal-numerique + next-journal-numerique + Strapi CT

> **Version** : 1.0 — 21 juin 2026  
> **Référence** : `cahier-des-charges-articles-home-encontinu.md`  
> **Périmètre** : Strapi CT (schéma) · react-dashboard-journal-numerique (ArticleForm) · next-journal-numerique (Home, En continu)  
> **Exécution** : 4 sous-prompts séquentiels indépendants (A1→A4). Valider chaque étape avant de passer à la suivante.

---

## CONTEXTE IMPÉRATIF À LIRE EN PREMIER

### Architecture (rappel)

```
VPS : srv1603650.hstgr.cloud
├── Strapi CT          port interne 1337, nginx :1338
│   └── Sources        /opt/ct/strapi-journal-numerique-src/src/  (docker cp + restart)
├── react-dashboard-journal-numerique     port :446, image Docker react-dashboard-journal-numerique:latest
│   └── Source build   /opt/ct-build/react-dashboard-journal-numerique-src/
└── next-journal-numerique           port :444, image Docker next-journal-numerique:latest
    └── Source build   /opt/ct/next-journal-numerique-src/
```

### Règles absolues

1. **Ne jamais toucher** aux autres services Docker (strapi, nextjs, patnuc…).
2. **NEXT_PUBLIC_*** toujours passés en `--build-arg` au rebuild next-journal-numerique.
3. **Strapi CT** : modifier `src/` ET `dist/` puis redémarrer le conteneur.
4. **Ne pas casser** les fonctionnalités existantes : `isFeatured` (À la une), `isBreaking`, `isPremium`, `isSponsored` continuent d'exister et de fonctionner.

### État actuel des fichiers clés

| Fichier | Situation à date |
|---|---|
| `strapi-journal-numerique/src/api/article/content-types/article/schema.json` | Champs booléens : `isFeatured`, `isBreaking`, `isPremium`, `isSponsored`, `isArchived`. **`isHighlight` ABSENT.** |
| `react-dashboard-journal-numerique/components/pages/ArticleForm.tsx` | Toggle "À la une" = `isFeatured`. Aucun toggle "Mise en avant". |
| `next-journal-numerique/lib/mockArticles.ts` | Interface `ArticleData` : `isFeatured?`, `isBreaking?`. **`isHighlight` ABSENT.** |
| `next-journal-numerique/lib/article.ts` ligne 79 | `isFeatured: !!item.isFeatured` mappé. **`isHighlight` non mappé.** |
| `next-journal-numerique/src-pages/Home.tsx` ligne 83 | `heroArticle = pickEditorialHeroArticle(featuredPool)` où `featuredPool = articles.filter(a => a.isFeatured)`. |
| `next-journal-numerique/src-pages/Home.tsx` ligne 92 | `recentArticles = articles.slice(0, 4)` — 4 articles, format date uniquement, sans heure. |
| `next-journal-numerique/src-pages/Home.tsx` ligne 286 | `<Link href="/politique">` — bug confirmé, doit pointer vers `/en-continu`. |
| `next-journal-numerique/app/en-continu/` | **N'EXISTE PAS.** Page à créer. |

### Définitions fonctionnelles (rappel cahier des charges)

| Champ | Libellé admin | Effet front |
|---|---|---|
| `isHighlight` (NOUVEAU) | **"Mise en avant (Hero)"** | Article occupant le bloc hero de la page d'accueil. Un seul actif. Fallback = dernier article. |
| `isFeatured` (EXISTANT) | **"À la une"** (inchangé) | Badge "À la une" + section sélection éditoriale. Plusieurs simultanés. |

---

## SOUS-PROMPT A1 — Schéma Strapi CT : ajout `isHighlight`

**Objectif** : Ajouter le champ `isHighlight` dans le content type `article` de Strapi CT.

### A1.1 — Modifier le schema.json

**Fichier** : `/app/src/api/article/content-types/article/schema.json` (dans le conteneur `ct-strapi-journal-numerique-1`)

Localiser le bloc des attributs booléens existants et ajouter `isHighlight` **après** `isFeatured` :

```json
"isFeatured":  { "type": "boolean", "default": false },
"isHighlight": { "type": "boolean", "default": false },
"isBreaking":  { "type": "boolean", "default": false },
```

**Commandes sur le VPS** :
```bash
# 1. Copier le schema local modifié dans le conteneur
docker cp /tmp/article-schema.json ct-strapi-journal-numerique-1:/app/src/api/article/content-types/article/schema.json
docker cp /tmp/article-schema.json ct-strapi-journal-numerique-1:/app/dist/src/api/article/content-types/article/schema.json

# 2. Redémarrer Strapi
docker restart ct-strapi-journal-numerique-1
sleep 30

# 3. Vérifier que la colonne est créée
docker exec ct-mysql-1 mysql -u strapi_ct -p'PASS' strapi_ct \
  -e "SHOW COLUMNS FROM articles LIKE 'is_highlight';" 2>/dev/null
# Attendu : une ligne avec Field=is_highlight, Type=tinyint(1)
```

### A1.2 — Mettre à jour le schéma local (strapi-journal-numerique)

Dans le fichier local `c:\app\cameroun tribune\ct\strapi-journal-numerique\src\api\article\content-types\article\schema.json`, ajouter le champ `isHighlight` au même endroit.

### Checklist validation A1

- [ ] `SHOW COLUMNS FROM articles LIKE 'is_highlight'` retourne une ligne
- [ ] `GET /api/articles?fields=isHighlight&pagination[limit]=1` retourne `"isHighlight": false`
- [ ] Strapi CT a redémarré sans erreur (`Strapi started successfully`)
- [ ] Aucune autre table n'a été altérée

---

## SOUS-PROMPT A2 — ArticleForm dans react-dashboard-journal-numerique

**Objectif** : Ajouter le toggle "Mise en avant (Hero)" dans le formulaire article, distinct de "À la une".

### A2.1 — Modifier `ArticleForm.tsx`

**Fichier** : `c:\app\cameroun tribune\ct\react-dashboard-journal-numerique\components\pages\ArticleForm.tsx`

#### Étape 1 : Ajouter l'état `isHighlight`

Trouver le bloc d'états booléens (vers ligne 153) et ajouter :

```ts
// Existant :
const [isFeatured, setIsFeatured]   = useState(article?.isFeatured   ?? false);
// Ajouter juste avant :
const [isHighlight, setIsHighlight] = useState(article?.isHighlight ?? false);
```

#### Étape 2 : Inclure `isHighlight` dans l'interface du composant

Trouver l'interface `ArticleFormProps` ou le type de `article` (vers ligne 42-50) et ajouter :

```ts
isHighlight?: boolean;
```

#### Étape 3 : Inclure dans le payload de sauvegarde

Trouver la ligne où `isFeatured` est inclus dans le payload `handleSave` (vers ligne 284) et ajouter :

```ts
isPremium, isBreaking, isFeatured, isHighlight, isSponsored, sponsoredBadgeActive, isArchived,
```

#### Étape 4 : Ajouter le toggle dans la section "Options éditoriales"

Trouver le tableau de toggles dans la section "Options éditoriales" (vers ligne 439) :

```ts
// AVANT (existant) :
{ label: "À la une", value: isFeatured, onChange: setIsFeatured, disabled: false },

// APRÈS (remplacer par) :
{ label: "Mise en avant (Hero)", value: isHighlight, onChange: handleHighlightToggle, disabled: false },
{ label: "À la une",             value: isFeatured,  onChange: setIsFeatured,         disabled: false },
```

#### Étape 5 : Créer la fonction `handleHighlightToggle` avec avertissement

Ajouter avant la fonction `handleSave` :

```ts
const [highlightWarning, setHighlightWarning] = useState<string | null>(null);

async function handleHighlightToggle(next: boolean) {
  if (!next) { setIsHighlight(false); return; }
  // Vérifier si un autre article est déjà mis en avant
  try {
    const res = await fetch(
      `/api/strapi/collection-types/api::article.article?filters[isHighlight][$eq]=true&fields[0]=title&pagination[limit]=1`
    );
    const data = await res.json();
    const existing = data?.results?.[0];
    if (existing && existing.documentId !== article?.documentId) {
      setHighlightWarning(
        `L'article "${existing.title}" est actuellement mis en avant. En activant cette option, il sera retiré de la mise en avant.`
      );
    }
  } catch { /* ignorer */ }
  setIsHighlight(true);
}
```

#### Étape 6 : Afficher l'avertissement dans le JSX

Après le toggle "Mise en avant", ajouter :

```tsx
{highlightWarning && isHighlight && (
  <div className="mt-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-700 font-medium">
    ⚠️ {highlightWarning}
  </div>
)}
```

### A2.2 — Mettre à jour `ArticlesTable.tsx`

**Fichier** : `c:\app\cameroun tribune\ct\react-dashboard-journal-numerique\components\pages\ArticlesTable.tsx`

Trouver où les badges "À la une", "Premium", "Breaking" sont affichés dans la liste et ajouter le badge Hero :

```tsx
{/* Badge Mise en avant */}
{item.isHighlight && (
  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-amber-400 text-amber-900 text-[9px] font-black rounded uppercase tracking-wider">
    ⭐ Hero
  </span>
)}
{/* Badge À la une — existant */}
{item.isFeatured && (
  <span className="inline-flex items-center ...">🏷 Une</span>
)}
```

### A2.3 — Rebuild et déploiement react-dashboard-journal-numerique

```bash
cd /opt/ct-build && docker build \
  -f react-dashboard-journal-numerique-src/Dockerfile \
  -t react-dashboard-journal-numerique:latest \
  --no-cache \
  ./react-dashboard-journal-numerique-src 2>&1 | tail -5

cd /opt/ct && docker compose up -d react-dashboard-journal-numerique --force-recreate
```

### Checklist validation A2

- [ ] Le toggle "Mise en avant (Hero)" apparaît **au-dessus** de "À la une" dans la section Options éditoriales
- [ ] Activer "Mise en avant" sur un article alors qu'un autre est déjà en avant → avertissement affiché
- [ ] `isHighlight` est bien inclus dans le payload envoyé à Strapi (vérifier dans les logs Strapi)
- [ ] Le badge ⭐ Hero apparaît dans la liste des articles pour les articles avec `isHighlight=true`
- [ ] Les autres toggles (Premium, Breaking, À la une) fonctionnent toujours normalement

---

## SOUS-PROMPT A3 — next-journal-numerique : Logique hero + Section En continu

**Objectif** :
1. Modifier la sélection du hero pour utiliser `isHighlight` au lieu de `isFeatured`
2. Reformater la section "En continu" avec horodatage heure:minute
3. Changer le lien "Tout voir" vers `/en-continu`
4. Ajouter l'auto-refresh 60s

### A3.1 — Mettre à jour l'interface `ArticleData`

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\lib\mockArticles.ts`

Ajouter le champ dans l'interface :

```ts
export interface ArticleData {
  // ... champs existants ...
  isFeatured?: boolean;
  isHighlight?: boolean;   // ← AJOUTER
  isBreaking?: boolean;
  isArchived?: boolean;
  // ...
  publishedAt?: string;    // ← AJOUTER (timestamp ISO pour l'heure exacte)
}
```

### A3.2 — Mettre à jour le mapper dans `lib/article.ts`

Trouver le bloc de mapping booléen (ligne ~79) et ajouter :

```ts
isFeatured:  !!item.isFeatured,
isHighlight: !!item.isHighlight,   // ← AJOUTER
isBreaking:  !!item.isBreaking,
isArchived:  !!item.isArchived,
// ...
publishedAt: item.publishedDate ?? item.publishedAt ?? null,  // ← AJOUTER
```

### A3.3 — Mettre à jour `Home.tsx`

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\src-pages\Home.tsx`

#### Modification 1 : Import du router pour auto-refresh

Ajouter dans les imports :
```ts
import { useRouter } from "next/navigation";
```

#### Modification 2 : Nouveau sélecteur du hero (remplacer les lignes ~79-92)

**AVANT** :
```ts
const featuredPool: ArticleData[] = useMemo(() => {
  const base = initialFeaturedArticles && initialFeaturedArticles.length > 0
    ? initialFeaturedArticles
    : articles.filter((a) => a.isFeatured);
  return sortFeaturedArticlesForHome(base);
}, [initialFeaturedArticles, articles]);
const heroArticle = pickEditorialHeroArticle(featuredPool, articles);
const uneArticles = heroArticle
  ? featuredPool.filter((a) => a.slug !== heroArticle.slug)
  : featuredPool;
const remainingArticles = heroArticle ? articles.filter(a => a.slug !== heroArticle.slug) : articles;
const secondaryArticles = remainingArticles.slice(0, 3);
const recentArticles = articles.slice(0, 4);
```

**APRÈS** :
```ts
const router = useRouter();

// Hero : article explicitement mis en avant, ou dernier article publié par défaut
const heroArticle = useMemo(() => {
  const highlighted = articles.find((a) => a.isHighlight && !a.isArchived);
  return highlighted ?? articles[0] ?? null;
}, [articles]);

// À la une : articles isFeatured, en excluant le hero pour éviter la duplication visuelle
const uneArticles = useMemo(() => {
  return articles
    .filter((a) => a.isFeatured && a.slug !== heroArticle?.slug)
    .slice(0, 8);
}, [articles, heroArticle]);

const remainingArticles = useMemo(() =>
  heroArticle ? articles.filter(a => a.slug !== heroArticle.slug) : articles,
  [articles, heroArticle]
);
const secondaryArticles = remainingArticles.slice(0, 3);

// En continu : articles récents, isBreaking en priorité, avec timestamp précis
const enContinuArticles = useMemo(() => {
  const breaking = articles.filter(a => a.isBreaking && !a.isArchived);
  const regular  = articles.filter(a => !a.isBreaking && !a.isArchived);
  return [...breaking, ...regular]
    .filter((a, i, arr) => arr.findIndex(x => x.slug === a.slug) === i) // déduplique
    .slice(0, 8);
}, [articles]);

// Auto-refresh : rafraîchit les données toutes les 60 secondes
useEffect(() => {
  const id = setInterval(() => router.refresh(), 60_000);
  return () => clearInterval(id);
}, [router]);
```

#### Modification 3 : Section "En continu" — nouveau format avec heure

**Localiser** la section "En continu" (autour de la ligne 280) et **remplacer** le contenu :

**AVANT** (le lien erroné et le format date uniquement) :
```tsx
<Link href="/politique" className="text-xs font-bold text-[#0A8A43] hover:underline flex items-center gap-1">
  Tout voir <ChevronRight className="w-3 h-3" />
</Link>
```
→ **Remplacer** `/politique` par `/en-continu`.

**AVANT** (l'affichage des articles, vers ligne 291-313) :
```tsx
{recentArticles.length > 0 ? recentArticles.map((item, i) => (
  <StaggerItem key={i} variant="fadeUp" className="px-4 py-3 md:py-0 md:first:pl-0 md:last:pr-0">
    <Link href={`/article/${item.slug}`} className="group block">
      <div className="flex items-start gap-2">
        <div>
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[10px] font-bold text-[#667085] tracking-wider">{item.rubric}</span>
            {item.isPremium && <PremiumBadge />}
            ...
          </div>
          <p className="text-sm font-medium leading-snug group-hover:text-[#0A8A43] transition-colors text-[#1D2939]">
            {item.title}
          </p>
          <p className="text-[11px] text-[#667085] mt-1">{item.date}</p>
        </div>
      </div>
    </Link>
  </StaggerItem>
```

**APRÈS** — remplacer `recentArticles` par `enContinuArticles` et enrichir le format :
```tsx
{enContinuArticles.length > 0 ? enContinuArticles.map((item, i) => (
  <StaggerItem key={i} variant="fadeUp" className="px-4 py-3 md:py-0 md:first:pl-0 md:last:pr-0">
    <Link href={`/article/${item.slug}`} className="group block">
      <div className="flex items-start gap-2">
        <div className="w-full">
          {/* Heure de publication en rouge */}
          <time
            dateTime={item.publishedAt ?? ""}
            className="text-[10px] font-black text-[#F21F26] tabular-nums"
          >
            {item.publishedAt
              ? `${new Date(item.publishedAt).getHours().toString().padStart(2,"0")}h${new Date(item.publishedAt).getMinutes().toString().padStart(2,"0")}`
              : item.date}
          </time>
          <div className="flex items-center gap-1.5 mt-0.5 mb-0.5">
            <span className="text-[10px] font-bold text-[#667085] tracking-wider">{item.rubric}</span>
            {item.isBreaking && (
              <span className="px-1 py-0 bg-[#F21F26] text-white text-[8px] font-black rounded uppercase tracking-wider">
                FLASH
              </span>
            )}
            {item.isPremium && <PremiumBadge />}
            {shouldShowSponsoredBadge(item) && (
              <SponsoredBadge
                isSponsored={item.isSponsored}
                sponsoredBadgeActive={item.sponsoredBadgeActive}
              />
            )}
          </div>
          <p className="text-sm font-medium leading-snug group-hover:text-[#0A8A43] transition-colors text-[#1D2939]">
            {item.title}
          </p>
        </div>
      </div>
    </Link>
  </StaggerItem>
```

#### Modification 4 : Section "À la une" — masquer si vide

Trouver la condition d'affichage de la section "À la une" (vers ligne 207) :

**AVANT** :
```tsx
{uneArticles.length > 0 && (
```
→ Vérifier que cette condition existe déjà. Si oui, rien à faire. Si non, entourer la section avec cette condition.

### A3.4 — Copier les fichiers et rebuild next-journal-numerique

```bash
# Copier les fichiers modifiés
scp lib/mockArticles.ts    root@VPS:/opt/ct/next-journal-numerique-src/lib/mockArticles.ts
scp lib/article.ts         root@VPS:/opt/ct/next-journal-numerique-src/lib/article.ts
scp src-pages/Home.tsx     root@VPS:/opt/ct/next-journal-numerique-src/src-pages/Home.tsx

# Rebuild
cd /opt/ct && docker build \
  -f /opt/ct/next-journal-numerique-src/Dockerfile \
  -t next-journal-numerique:latest \
  --no-cache \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  --build-arg NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true \
  --build-arg NEXT_PUBLIC_BREAKING_WEBSOCKET_ENABLED=false \
  --build-arg NEXT_PUBLIC_BREAKING_LEGACY_ARTICLE_MERGE=false \
  /opt/ct/next-journal-numerique-src 2>&1 | tail -6

cd /opt/ct && docker compose up -d next-journal-numerique --force-recreate
```

### Checklist validation A3

- [ ] Un article avec `isHighlight=true` apparaît en position hero sur la page d'accueil
- [ ] Sans article `isHighlight`, le dernier article publié s'affiche en hero
- [ ] Un article `isHighlight=true` SANS `isFeatured` n'affiche PAS le badge "À la une"
- [ ] La section "À la une" affiche uniquement les articles `isFeatured=true`
- [ ] La section "En continu" affiche les heures en rouge (ex: `16h45`)
- [ ] Les articles `isBreaking=true` apparaissent avec le badge FLASH rouge
- [ ] Le lien "Tout voir" de "En continu" pointe vers `/en-continu` (PAS `/politique`)
- [ ] Après 60 secondes sans action, la page se rafraîchit automatiquement (vérifiable via les logs serveur)

---

## SOUS-PROMPT A4 — Nouvelle page `/en-continu`

**Objectif** : Créer la page dédiée au fil d'actualité en temps réel avec classement chronologique inverse, regroupement par jour, et pagination.

### A4.1 — Créer la page Next.js

**Fichier à créer** : `c:\app\cameroun tribune\ct\next-journal-numerique\app\en-continu\page.tsx`

```tsx
export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "En continu — Actualité en temps réel | Cameroon Tribune",
  description:
    "Suivez l'actualité camerounaise et internationale en temps réel avec le fil En continu de Cameroon Tribune. Mis à jour en permanence.",
};

import EnContinu from "@/src-pages/EnContinu";

export default function Page() {
  return <EnContinu />;
}
```

### A4.2 — Créer le composant `EnContinu.tsx`

**Fichier à créer** : `c:\app\cameroun tribune\ct\next-journal-numerique\src-pages\EnContinu.tsx`

```tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Zap, Clock, ChevronDown, RefreshCw } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { PremiumBadge } from "@/components/PremiumBadge"; // adapter au chemin réel
import type { ArticleData } from "@/lib/mockArticles";

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";
const PAGE_SIZE = 20;

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatHHMM(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return `${d.getHours().toString().padStart(2, "0")}h${d.getMinutes().toString().padStart(2, "0")}`;
}

function formatDayLabel(dateStr?: string | null): string {
  if (!dateStr) return "Non daté";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "Non daté";
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return "Aujourd'hui";
  if (d.toDateString() === yesterday.toDateString()) return "Hier";
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function getDayKey(dateStr?: string | null): string {
  if (!dateStr) return "unknown";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "unknown";
  return d.toDateString();
}

// ── Types ──────────────────────────────────────────────────────────────────────

interface RawArticle {
  id: number;
  documentId: string;
  slug: string;
  title: string;
  subtitle?: string;
  publishedDate?: string;
  rubric?: { title?: string; name?: string; slug?: string };
  isBreaking?: boolean;
  isPremium?: boolean;
}

// ── Fetch articles côté client ─────────────────────────────────────────────────

async function fetchArticles(page: number): Promise<{ data: RawArticle[]; total: number }> {
  const res = await fetch(
    `${STRAPI_URL}/api/articles` +
    `?filters[isArchived][$ne]=true` +
    `&sort[0]=publishedDate:desc` +
    `&pagination[page]=${page}` +
    `&pagination[pageSize]=${PAGE_SIZE}` +
    `&populate[0]=rubric` +
    `&fields[0]=slug&fields[1]=title&fields[2]=subtitle` +
    `&fields[3]=publishedDate&fields[4]=isBreaking&fields[5]=isPremium`
  );
  if (!res.ok) return { data: [], total: 0 };
  const json = await res.json();
  return {
    data:  json.data  ?? [],
    total: json.meta?.pagination?.total ?? 0,
  };
}

// ── Composant ──────────────────────────────────────────────────────────────────

export default function EnContinu() {
  const router = useRouter();
  const [articles,    setArticles]    = useState<RawArticle[]>([]);
  const [page,        setPage]        = useState(1);
  const [total,       setTotal]       = useState(0);
  const [loading,     setLoading]     = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  // Chargement initial
  useEffect(() => {
    setLoading(true);
    fetchArticles(1).then(({ data, total }) => {
      setArticles(data);
      setTotal(total);
      setPage(1);
      setLoading(false);
    });
  }, []);

  // Auto-refresh toutes les 60 secondes (page 1 seulement, en haut)
  useEffect(() => {
    const id = setInterval(async () => {
      const { data, total } = await fetchArticles(1);
      setArticles(prev => {
        // Fusionner en dédupliquant par documentId, nouveaux en tête
        const existingIds = new Set(prev.map(a => a.documentId));
        const newItems = data.filter(a => !existingIds.has(a.documentId));
        return [...newItems, ...prev];
      });
      setTotal(total);
      setLastRefresh(new Date());
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  // Charger plus
  const loadMore = useCallback(async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    const { data } = await fetchArticles(nextPage);
    setArticles(prev => [...prev, ...data]);
    setPage(nextPage);
    setLoadingMore(false);
  }, [page]);

  // Regrouper par jour
  const grouped = articles.reduce<Record<string, { label: string; items: RawArticle[] }>>((acc, a) => {
    const key   = getDayKey(a.publishedDate);
    const label = formatDayLabel(a.publishedDate);
    if (!acc[key]) acc[key] = { label, items: [] };
    acc[key].items.push(a);
    return acc;
  }, {});

  const hasMore = articles.length < total;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      {/* ── Hero de la page ── */}
      <section className="bg-white border-b border-gray-100 pt-8 pb-6">
        <div className="max-w-[800px] mx-auto px-4 lg:px-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-[#F21F26] rounded-full animate-pulse" />
              <h1 className="text-2xl font-black text-[#1D2939] uppercase tracking-wider">En continu</h1>
            </div>
            <div className="flex-1 h-px bg-gray-200" />
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
              <RefreshCw size={11} />
              <span>Mis à jour à {formatHHMM(lastRefresh.toISOString())}</span>
            </div>
          </div>
          <p className="text-sm text-gray-500">
            Actualité camerounaise et internationale en temps réel. Classement du plus récent au plus ancien.
          </p>
        </div>
      </section>

      {/* ── Fil d'articles ── */}
      <main className="max-w-[800px] mx-auto px-4 lg:px-8 py-8">
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse flex gap-4 py-4 border-b border-gray-100">
                <div className="w-10 h-4 bg-gray-200 rounded" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-200 rounded w-1/4" />
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(grouped).map(([key, { label, items }]) => (
              <div key={key}>
                {/* En-tête de jour */}
                <div className="flex items-center gap-3 mb-4 sticky top-[60px] bg-gray-50 py-2 z-10">
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-[#0A8A43]" />
                    <h2 className="text-[12px] font-black text-[#1D2939] uppercase tracking-widest capitalize">
                      {label}
                    </h2>
                  </div>
                  <div className="flex-1 h-px bg-gray-200" />
                  <span className="text-[11px] text-gray-400">{items.length} article{items.length > 1 ? "s" : ""}</span>
                </div>

                {/* Articles du jour */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  {items.map((article, i) => {
                    const rubricName = (article.rubric?.title || article.rubric?.name || "").toUpperCase();
                    return (
                      <Link
                        key={article.documentId}
                        href={`/article/${article.slug}`}
                        className={`group flex items-start gap-4 px-5 py-4 hover:bg-gray-50 transition-colors ${
                          i < items.length - 1 ? "border-b border-gray-50" : ""
                        }`}
                      >
                        {/* Heure */}
                        <time
                          dateTime={article.publishedDate ?? ""}
                          className="text-[12px] font-black text-[#F21F26] tabular-nums shrink-0 mt-0.5 w-10"
                        >
                          {formatHHMM(article.publishedDate)}
                        </time>

                        {/* Contenu */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            {rubricName && (
                              <span className="text-[10px] font-black text-[#667085] uppercase tracking-wider">
                                {rubricName}
                              </span>
                            )}
                            {article.isBreaking && (
                              <span className="px-1.5 py-0 bg-[#F21F26] text-white text-[8px] font-black rounded uppercase tracking-wider"
                                aria-label="Breaking news">
                                FLASH
                              </span>
                            )}
                            {article.isPremium && (
                              <span className="px-1.5 py-0 bg-amber-400 text-amber-900 text-[8px] font-black rounded uppercase tracking-wider">
                                PREMIUM
                              </span>
                            )}
                          </div>
                          <h3 className="text-[14px] font-semibold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors line-clamp-2">
                            {article.title}
                          </h3>
                          {article.subtitle && (
                            <p className="text-[12px] text-[#667085] mt-0.5 line-clamp-1">{article.subtitle}</p>
                          )}
                        </div>

                        {/* Icône */}
                        <Zap size={14} className="text-gray-300 group-hover:text-[#0A8A43] transition-colors shrink-0 mt-1" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Bouton Charger plus */}
            {hasMore && (
              <div className="text-center pt-4">
                <button
                  type="button"
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 px-8 py-3 bg-white border border-gray-200 text-[#1D2939] font-bold text-sm rounded-xl hover:border-[#0A8A43] hover:text-[#0A8A43] transition-colors disabled:opacity-50"
                >
                  {loadingMore ? (
                    <RefreshCw size={14} className="animate-spin" />
                  ) : (
                    <ChevronDown size={14} />
                  )}
                  {loadingMore ? "Chargement…" : `Charger ${PAGE_SIZE} articles de plus`}
                </button>
                <p className="text-[11px] text-gray-400 mt-2">
                  {articles.length} / {total} articles affichés
                </p>
              </div>
            )}

            {!hasMore && articles.length > 0 && (
              <p className="text-center text-[12px] text-gray-400 py-4">
                — Tous les articles ont été chargés —
              </p>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
```

> **Note** : Si `PremiumBadge` est importé, adapter le chemin réel. Sinon utiliser directement le span inline défini ci-dessus.

### A4.3 — Copier les fichiers et rebuild

```bash
# Créer le dossier sur le VPS
ssh root@VPS "mkdir -p /opt/ct/next-journal-numerique-src/app/en-continu"

# Copier les fichiers
scp app/en-continu/page.tsx      root@VPS:/opt/ct/next-journal-numerique-src/app/en-continu/page.tsx
scp src-pages/EnContinu.tsx      root@VPS:/opt/ct/next-journal-numerique-src/src-pages/EnContinu.tsx

# Rebuild next-journal-numerique (commande complète avec tous les build-args)
cd /opt/ct && docker build \
  -f /opt/ct/next-journal-numerique-src/Dockerfile \
  -t next-journal-numerique:latest \
  --no-cache \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  --build-arg NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true \
  --build-arg NEXT_PUBLIC_BREAKING_WEBSOCKET_ENABLED=false \
  --build-arg NEXT_PUBLIC_BREAKING_LEGACY_ARTICLE_MERGE=false \
  /opt/ct/next-journal-numerique-src 2>&1 | tail -6

cd /opt/ct && docker compose up -d next-journal-numerique --force-recreate
```

### Checklist validation A4

- [ ] `GET https://srv1603650.hstgr.cloud:444/en-continu` → HTTP 200
- [ ] La page affiche le titre "En continu — Actualité en temps réel"
- [ ] Les articles sont regroupés par jour ("Aujourd'hui", "Hier", etc.)
- [ ] Chaque article affiche l'heure en rouge (ex: `16h45`)
- [ ] Les articles `isBreaking=true` affichent le badge FLASH rouge
- [ ] Le bouton "Charger plus" charge les 20 suivants
- [ ] Le compteur "X / Y articles affichés" est correct
- [ ] Après 60 secondes, les nouveaux articles s'insèrent en tête sans rechargement complet
- [ ] La page est responsive mobile (colonne unique, heure + titre + rubrique)
- [ ] `<time dateTime="...">` est présent dans le HTML pour l'accessibilité

---

## CHECKLIST GLOBALE DE VALIDATION

### Intégration des 4 sous-prompts

| # | Test | Résultat |
|:---:|---|:---:|
| 1 | `SHOW COLUMNS FROM articles LIKE 'is_highlight'` → une ligne | ☐ |
| 2 | Strapi CT répond 200 sur `/api/articles?fields=isHighlight` | ☐ |
| 3 | Toggle "Mise en avant (Hero)" visible dans ArticleForm react-dashboard-journal-numerique | ☐ |
| 4 | Activer Mise en avant sur article A alors qu'article B est hero → avertissement | ☐ |
| 5 | Article A `isHighlight=true` → apparaît en hero sur page d'accueil | ☐ |
| 6 | Désactiver `isHighlight` de tous → le dernier article publié s'affiche en hero | ☐ |
| 7 | Article `isHighlight=true` sans `isFeatured` → PAS de badge "À la une" | ☐ |
| 8 | Article `isFeatured=true` sans `isHighlight` → badge "À la une" mais pas hero | ☐ |
| 9 | Section "En continu" affiche `16h45` en rouge avant chaque titre | ☐ |
| 10 | Badge FLASH rouge sur les `isBreaking=true` dans En continu | ☐ |
| 11 | Lien "Tout voir" pointe vers `/en-continu` | ☐ |
| 12 | Page `/en-continu` répond HTTP 200 | ☐ |
| 13 | Articles regroupés par jour sur `/en-continu` | ☐ |
| 14 | Pagination "Charger plus" fonctionne | ☐ |
| 15 | Auto-refresh 60s visible (log serveur ou nouveau article) | ☐ |

---

## NOTES TECHNIQUES CRITIQUES

### 1. Ne pas casser `pickEditorialHeroArticle`

La fonction `pickEditorialHeroArticle` dans `lib/sponsored-display.ts` est encore utilisée dans d'autres contextes possibles. Ne pas la supprimer — simplement ne plus l'appeler dans `Home.tsx`. La remplacer uniquement dans ce fichier.

### 2. `publishedDate` vs `publishedAt`

Dans Strapi CT, le champ de date de publication des articles est `publishedDate` (date de l'article éditorial), distinct de `publishedAt` (timestamp de publication Strapi). Pour l'horodatage précis dans le fil En continu, utiliser `publishedDate` si disponible, sinon `publishedAt` (toujours présent). Le mapper dans `article.ts` doit exposer ce timestamp ISO complet comme `publishedAt` dans `ArticleData`.

### 3. Auto-refresh : éviter les boucles infinies

Le `useEffect` d'auto-refresh doit avoir `[router]` en dépendances. `router` est stable entre les renders Next.js 14 — pas de risque de boucle. Ne PAS mettre `articles` en dépendances du `setInterval`.

### 4. Déduplication dans le fil En continu

Lors du rafraîchissement auto, les nouveaux articles sont insérés en tête. La déduplication par `documentId` est essentielle pour éviter les doublons si un article existant est mis à jour (son `publishedDate` change mais son `documentId` reste le même).

### 5. Fallback hero sans `isHighlight`

Sur la page d'accueil, si `articles[0]` est undefined (liste vide), tout le bloc hero doit se masquer gracieusement — ajouter une condition `{heroArticle && (` autour du JSX du hero.

---

*Prompt généré le 21 juin 2026 — Cameroon Tribune / SOPECAM*  
*Référence : `cahier-des-charges-articles-home-encontinu.md`*
