# Cahier des charges — Articles, Section Accueil & Fil En continu
## Cameroon Tribune — Amélioration fonctionnelle

> **Version** : 1.0 — 21 juin 2026  
> **Périmètre** : react-dashboard-journal-numerique (administration) · next-journal-numerique (pages publiques) · Strapi CT (schéma)  
> **Objectif** : Clarifier et implémenter la distinction "Mise en avant / À la une", corriger le fil En continu, créer sa page dédiée, et mettre à jour le plan de recette.

---

## 1. État actuel et problèmes identifiés

### 1.1 Confusion "Mise en avant" vs "À la une"

**Situation actuelle :**
- Le champ `isFeatured` dans Strapi CT est utilisé à la fois pour :
  - Désigner le **hero** de la page d'accueil (article principal en grand format)
  - Afficher le badge "À la une" sur les articles et dans la section éditoriale
- Cette double responsabilité crée une confusion : cocher "À la une" dans l'admin **remplace** le hero ET affiche le badge, sans distinction possible.

**Comportement actuel du Home.tsx :**
```
featuredPool = articles where isFeatured = true
heroArticle  = pickEditorialHeroArticle(featuredPool)  ← 1 article en hero
uneArticles  = featuredPool SANS heroArticle            ← les autres "À la une"
```

**Problème :** Un rédacteur ne peut pas mettre un article "À la une" sans risquer qu'il devienne le hero principal. Et un article mis "en avant" porte systématiquement le badge "À la une".

### 1.2 ArticleForm dans react-dashboard-journal-numerique

**Situation actuelle :**
- Le champ `isFeatured` est présent dans le formulaire sous le libellé **"À la une"** (ligne 439 de ArticleForm.tsx).
- Il n'existe **aucun champ distinct** pour "Mise en avant" (hero).
- Un rédacteur ne peut donc pas choisir séparément entre :
  - "Je veux que cet article soit le héros de la page d'accueil"
  - "Je veux que cet article porte le badge À la une"

### 1.3 Section "En continu"

**Situation actuelle :**
- `recentArticles = articles.slice(0, 4)` → les 4 derniers articles du flux général.
- Pas d'horodatage précis (heure de publication), pas de format brève.
- Le bouton "Tout voir" pointe vers `/politique` — incorrect.
- Aucune page dédiée `/en-continu` n'existe.
- Pas d'auto-refresh.

**Ce qui est attendu :**  
Un vrai fil d'actualité live, comme un fil AFP ou un live blog : classement chronologique inverse strict, horodatage heure:minute, formats courts, mise à jour fréquente, page dédiée.

### 1.4 Plan de recette — redondances

Tests 14-17 testent chacun une rubrique séparément alors qu'il s'agit du même mécanisme. À consolider en un seul test.

---

## 2. Définitions fonctionnelles

### 2.1 "Mise en avant" (`isHighlight`)

> Un article **mis en avant** est sélectionné par les rédacteurs pour occuper la **position hero** de la page d'accueil (grand format, image pleine largeur, titre en grand).

**Règles :**
- Un seul article "mis en avant" est actif à la fois (le plus récent l'emporte si plusieurs sont cochés).
- Si aucun article n'est mis en avant : le hero affiche le tout dernier article publié.
- Un article "mis en avant" ne porte **pas** automatiquement le badge "À la une".
- Champ Strapi : **`isHighlight`** (nouveau champ booléen, `default: false`).

### 2.2 "À la une" (`isFeatured`)

> Un article **à la une** porte le **badge "À la une"** visible sur ses cartes et dans sa page, ET apparaît dans la section éditoriale **"Articles à la une — Sélection éditoriale"** de la page d'accueil.

**Règles :**
- Plusieurs articles peuvent être "à la une" simultanément.
- Un article "à la une" peut être ou non le hero (les deux sont indépendants).
- La section "À la une" affiche jusqu'à 6 articles `isFeatured=true`, triés par date de publication décroissante.
- Champ Strapi : **`isFeatured`** (existant — conserver).

### 2.3 Section "En continu"

> Le fil **En continu** est un fil d'actualité chronologique inverse affichant les articles publiés dans la journée ou les dernières 48h, avec horodatage précis (heure:minute).

**Critères d'inclusion :**
- Tout article publié, non archivé, non premium (les brèves doivent être lisibles par tous).
- Ou : articles marqués `isBreaking: true` en priorité.
- Triés par `publishedAt` décroissant (le plus récent en premier, toujours).

**Format d'affichage :**
```
16h45 · ÉCONOMIE
Titre court de la brève ou dépêche
```

**Auto-refresh :** Le composant se rafraîchit automatiquement toutes les **60 secondes** côté client (polling simple via `setInterval` + `router.refresh()` ou re-fetch du hook).

**Page dédiée `/en-continu` :**
- Liste paginée de tous les articles récents (par tranches de 20).
- Regroupés par jour (aujourd'hui, hier, avant-hier…).
- Même format heure:minute par article.
- Titre de la page : "En continu — Actualité en temps réel".

---

## 3. Schéma Strapi — modifications

### 3.1 Ajout du champ `isHighlight` dans `article`

Dans `/strapi-journal-numerique/src/api/article/content-types/article/schema.json`, ajouter l'attribut :

```json
"isHighlight": { "type": "boolean", "default": false }
```

> Ce champ est **distinct** de `isFeatured`. Le mapper dans la fonction `mapArticle` de `lib/hooks.ts` next-journal-numerique.

### 3.2 Aucun autre changement de schéma requis

Les champs `isFeatured`, `isBreaking`, `publishedAt` sont déjà présents et suffisent.

---

## 4. Administration (react-dashboard-journal-numerique) — ArticleForm

### 4.1 Nouveaux libellés et organisation de la section "Publication"

**Section actuelle** (libellé unique "À la une") :

```
[toggle] À la une
[toggle] Premium
[toggle] Sponsorisé
[toggle] Breaking News
```

**Section cible** (deux champs distincts avec explications) :

```
┌─────────────────────────────────────────────────────┐
│  MISE EN AVANT & BADGES                             │
├─────────────────────────────────────────────────────┤
│  [toggle] Mise en avant (Hero)                      │
│           Affiche l'article en grand en tête        │
│           de page d'accueil. Un seul actif à        │
│           la fois.                                  │
│                                                     │
│  [toggle] À la une                                  │
│           Badge "À la une" + apparition dans        │
│           la section sélection éditoriale.          │
│                                                     │
│  [toggle] Premium                                   │
│  [toggle] Sponsorisé                                │
│  [toggle] Breaking News                             │
└─────────────────────────────────────────────────────┘
```

**Comportement du toggle "Mise en avant" :**
- Quand activé : afficher un avertissement si un autre article est déjà mis en avant : *"Un autre article est déjà mis en avant. En activant cette option, il sera automatiquement retiré de la mise en avant."*
- L'API gère la désactivation de l'ancien article mis en avant lors de l'enregistrement (via une requête `PUT` supplémentaire côté react-dashboard-journal-numerique pour passer `isHighlight: false` sur l'article précédent, ou via un lifecycle hook Strapi).

**Implémentation côté ArticleForm.tsx :**
```ts
const [isHighlight, setIsHighlight] = useState(article?.isHighlight ?? false);

// Dans handleSave, inclure isHighlight dans le payload
payload.isHighlight = isHighlight;
```

### 4.2 Indicateur dans la liste des articles (ArticlesTable.tsx)

Ajouter dans les colonnes de la table une colonne (ou des badges dans la colonne Titre) :

| Badge | Condition | Couleur |
|---|---|---|
| ⭐ Hero | `isHighlight = true` | Étoile or |
| 🏷 Une | `isFeatured = true` | Vert |
| 💎 Premium | `isPremium = true` | Ambre |
| 📢 Breaking | `isBreaking = true` | Rouge |

---

## 5. next-journal-numerique — Logique de la page d'accueil

### 5.1 Nouveau sélecteur du hero

**Logique actuelle (à remplacer) :**
```ts
heroArticle = pickEditorialHeroArticle(featuredPool, articles)
// featuredPool = articles where isFeatured = true
```

**Nouvelle logique :**
```ts
// 1. Chercher un article explicitement mis en avant
heroArticle = articles.find(a => a.isHighlight) ?? articles[0];

// 2. La section "À la une" reste indépendante
uneArticles = articles.filter(a => a.isFeatured);
```

**Cas limites :**
- Si `isHighlight` est null/vide → le hero affiche le tout dernier article publié (`articles[0]`).
- Si l'article `isHighlight` est aussi `isFeatured` → il apparaît dans les DEUX sections (hero + badge "À la une" dans la section éditoriale).
- Si l'article `isHighlight` est archivé ou premium → fallback sur `articles[0]`.

### 5.2 Section "À la une — Sélection éditoriale"

**Comportement :**
- Affiche les articles où `isFeatured = true`, max 6, triés par `publishedAt` décroissant.
- L'article `isHighlight` est **exclu** de cette grille pour éviter la duplication visuelle (sauf si le rédacteur veut les deux).
- Si aucun article n'est "à la une" : la section se masque automatiquement (`uneArticles.length === 0 → null`).

### 5.3 Section "En continu" — refonte

**Données :**
```ts
// Chercher les 8 articles les plus récents (non archivés)
// En priorité les isBreaking=true, puis chronologique
const enContinuArticles = [
  ...articles.filter(a => a.isBreaking).slice(0, 3),
  ...articles.filter(a => !a.isBreaking).slice(0, 5),
].slice(0, 8);
// Dédupliqués et triés par publishedAt DESC
```

**Format d'affichage de chaque entrée :**
```tsx
<div className="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
  <span className="text-[11px] font-black text-[#F21F26] tabular-nums shrink-0 mt-0.5">
    {formatHHMM(article.publishedAt)}  {/* ex: 16h45 */}
  </span>
  <div>
    <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mr-1">
      {article.rubric}
    </span>
    {article.isBreaking && <span className="text-[9px] font-black bg-[#F21F26] text-white px-1 rounded mr-1">FLASH</span>}
    <p className="text-[13px] font-semibold text-[#1D2939] leading-snug hover:text-[#0A8A43]">
      {article.title}
    </p>
  </div>
</div>
```

**Auto-refresh :**
```tsx
useEffect(() => {
  const id = setInterval(() => {
    router.refresh(); // Next.js 14 : rafraîchit les server components sans rechargement complet
  }, 60_000); // toutes les 60 secondes
  return () => clearInterval(id);
}, [router]);
```

**Bouton "Tout voir" :**
```tsx
<Link href="/en-continu">  {/* plus /politique */}
  Tout voir <ChevronRight />
</Link>
```

---

## 6. Nouvelle page `/en-continu`

### 6.1 Route

Créer `/next-journal-numerique/app/en-continu/page.tsx` avec :
```ts
export const dynamic = "force-dynamic";
export const revalidate = 0;
```

### 6.2 Données

Appel SSR via `getArticlesForHome` ou un appel dédié :
```ts
// Fetcher côté serveur :
GET /api/articles?
  filters[isArchived][$ne]=true
  &sort[0]=publishedAt:desc
  &pagination[page]={page}
  &pagination[pageSize]=20
  &populate=author,rubric
```

### 6.3 Layout de la page

```
┌─────────────────────────────────────────────────────┐
│  HEADER                                             │
├─────────────────────────────────────────────────────┤
│  🔴 EN CONTINU — Actualité en temps réel            │
│  Mis à jour automatiquement                         │
├─────────────────────────────────────────────────────┤
│  📅 Aujourd'hui — 21 juin 2026                      │
│  ────────────────────────────────────────           │
│  16h45 · ÉCONOMIE  [FLASH]                          │
│  Titre de la brève ou de l'article                 │
│                                                     │
│  15h30 · POLITIQUE                                  │
│  Titre de l'article...                             │
│                                                     │
│  📅 Hier — 20 juin 2026                             │
│  ────────────────────────────────────────           │
│  23h12 · SPORTS                                     │
│  ...                                               │
├─────────────────────────────────────────────────────┤
│  [CHARGER PLUS]  (pagination)                       │
├─────────────────────────────────────────────────────┤
│  FOOTER                                             │
└─────────────────────────────────────────────────────┘
```

### 6.4 Regroupement par jour

```ts
function groupByDay(articles: ArticleData[]) {
  return articles.reduce<Record<string, ArticleData[]>>((acc, a) => {
    const day = new Date(a.publishedAt).toLocaleDateString("fr-FR", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
    if (!acc[day]) acc[day] = [];
    acc[day].push(a);
    return acc;
  }, {});
}
```

### 6.5 Auto-refresh côté client

Même mécanique que le widget home : `setInterval(router.refresh, 60_000)`.

### 6.6 SEO

```ts
export const metadata = {
  title: "En continu — Actualité en temps réel | Cameroon Tribune",
  description: "Suivez l'actualité camerounaise et internationale en temps réel avec le fil En continu de Cameroon Tribune.",
};
```

---

## 7. Mise à jour du plan de recette

### 7.1 Fusion des tests de rubriques redondants (tests 14-17)

**Avant (4 tests distincts) :**
| N° | Test | ... |
|---|---|---|
| 14 | Faire défiler jusqu'à la rubrique Politique | |
| 15 | Faire défiler jusqu'à la rubrique Économie | |
| 16 | Faire défiler jusqu'à la rubrique Société | |
| 17 | Faire défiler jusqu'à la rubrique Sports | |

**Après (1 test consolidé) :**
| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 14 | Faire défiler la page d'accueil jusqu'en bas | Les sections Politique, Économie, Société et Sports apparaissent chacune avec au moins un article | ☐ OK ☐ KO | Vérifier que chaque rubrique a bien ses articles |

### 7.2 Nouveaux tests à ajouter — Section 2 (Page d'accueil)

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 11 | Observer le bloc hero en haut de page | L'article **mis en avant** (`isHighlight=true`) occupe la position hero ; à défaut, le dernier article publié | ☐ OK ☐ KO | Test avec un article `isHighlight=true` actif |
| 11b | Désactiver le `isHighlight` de tous les articles | Le dernier article publié s'affiche en hero automatiquement | ☐ OK ☐ KO | Vérification du fallback |
| 12 | Observer la section "À la une" | Les articles avec `isFeatured=true` portent le badge "À la une" et apparaissent dans la section éditoriale | ☐ OK ☐ KO | Distinct du hero |
| 12b | Vérifier qu'un article `isHighlight=true` sans `isFeatured` ne porte PAS le badge "À la une" | Le hero ne porte pas le badge "À la une" sauf si les deux sont cochés | ☐ OK ☐ KO | Séparation des deux concepts |
| 13 | Observer la section "En continu" | Les articles s'affichent avec l'heure de publication (ex: 16h45) en rouge, du plus récent au plus ancien | ☐ OK ☐ KO | |
| 13b | Vérifier l'auto-refresh du fil En continu | Sans recharger la page, après 60 secondes, un nouvel article apparaît si publié entre-temps | ☐ OK ☐ KO | |
| 13c | Cliquer sur "Tout voir" du fil En continu | Redirige vers `/en-continu` (PAS vers `/politique`) | ☐ OK ☐ KO | |

### 7.3 Nouveaux tests — Page `/en-continu`

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| NEW-1 | Aller sur la page `/en-continu` | La page s'affiche avec le titre "En continu — Actualité en temps réel" | ☐ OK ☐ KO | |
| NEW-2 | Observer le classement des articles | Les articles sont classés du plus récent au plus ancien, avec l'heure de publication | ☐ OK ☐ KO | |
| NEW-3 | Observer le regroupement par jour | Les articles sont groupés sous "Aujourd'hui", "Hier", etc. | ☐ OK ☐ KO | |
| NEW-4 | Cliquer sur "Charger plus" | Les 20 articles suivants apparaissent | ☐ OK ☐ KO | |

### 7.4 Nouveaux tests — Administration articles

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| NEW-5 | Cocher **Mise en avant (Hero)** dans le formulaire article | L'article devient le hero de la page d'accueil | ☐ OK ☐ KO | |
| NEW-6 | Cocher **Mise en avant** sur un 2ᵉ article alors qu'un 1ᵉʳ est déjà mis en avant | L'avertissement s'affiche ; après confirmation, le 1ᵉʳ article perd sa mise en avant | ☐ OK ☐ KO | |
| NEW-7 | Cocher **Mise en avant** SANS cocher **À la une** | Le hero affiche l'article SANS badge "À la une" | ☐ OK ☐ KO | |
| NEW-8 | Cocher **À la une** SANS cocher **Mise en avant** | L'article porte le badge "À la une" mais n'est PAS le hero | ☐ OK ☐ KO | |
| NEW-9 | Dans la liste articles, vérifier les icônes | ⭐ (Hero), 🏷 (Une), 💎 (Premium), 📢 (Breaking) sont visibles selon les champs cochés | ☐ OK ☐ KO | |

---

## 8. Plan d'implémentation

### Phase 1 — Schéma Strapi (1h)
- [ ] Ajouter `"isHighlight": { "type": "boolean", "default": false }` dans `schema.json`
- [ ] Redémarrer Strapi CT
- [ ] Vérifier que la colonne `is_highlight` existe dans la table `articles`

### Phase 2 — Administration react-dashboard-journal-numerique (2-3h)
- [ ] **ArticleForm.tsx** : ajouter le toggle `isHighlight` avec libellé "Mise en avant (Hero)"
  - Ajouter l'état `isHighlight` dans useState
  - Ajouter le toggle dans la section Publication entre le hero "Mise en avant" et "À la une"
  - Inclure `isHighlight` dans le payload de sauvegarde
  - Afficher l'avertissement si un autre article est déjà mis en avant (call API vers `/api/articles?filters[isHighlight][$eq]=true&fields=title`)
- [ ] **ArticlesTable.tsx** : ajouter les badges visuels (⭐ Hero, 🏷 Une)
- [ ] Rebuild et déploiement react-dashboard-journal-numerique

### Phase 3 — next-journal-numerique : logique hero et section "À la une" (2h)
- [ ] **lib/hooks.ts** : ajouter `isHighlight` dans le mapper `mapArticle` / `ArticleData`
- [ ] **Home.tsx** : remplacer `pickEditorialHeroArticle(featuredPool)` par la nouvelle logique :
  ```ts
  const heroArticle = articles.find(a => a.isHighlight) ?? articles[0];
  const uneArticles = articles.filter(a => a.isFeatured && a.slug !== heroArticle?.slug);
  ```
- [ ] Masquer la section "À la une" si `uneArticles.length === 0`

### Phase 4 — Section "En continu" refonte (2h)
- [ ] **Home.tsx** :
  - Modifier `recentArticles` pour prioriser `isBreaking`, limiter à 8 articles max
  - Remplacer le format d'affichage par heure:minute rouge + rubrique + titre
  - Changer le lien "Tout voir" → `/en-continu`
  - Ajouter l'auto-refresh 60s via `useEffect`
- [ ] **formatHHMM helper** :
  ```ts
  function formatHHMM(dateStr: string): string {
    const d = new Date(dateStr);
    return `${d.getHours().toString().padStart(2, "0")}h${d.getMinutes().toString().padStart(2, "0")}`;
  }
  ```

### Phase 5 — Nouvelle page `/en-continu` (2h)
- [ ] Créer `app/en-continu/page.tsx` (Server Component avec `dynamic = "force-dynamic"`)
- [ ] Créer `src-pages/EnContinu.tsx` (Client Component)
  - Fetch paginé `/api/articles?sort=publishedAt:desc&pagination[pageSize]=20`
  - Regroupement par jour
  - Format heure:minute
  - Bouton "Charger plus" (pagination)
  - Auto-refresh 60s

### Phase 6 — Mise à jour plan de recette (30min)
- [ ] Fusionner tests 14-17 → 1 test
- [ ] Ajouter les tests NEW-1 à NEW-9
- [ ] Mettre à jour le tableau de bord du document

### Phase 7 — Rebuild et déploiement next-journal-numerique (30min)
- [ ] Copier les fichiers modifiés sur le VPS
- [ ] Rebuild avec `--no-cache` et tous les `--build-arg`
- [ ] Vérifier sur le site en production

---

## 9. Règles non fonctionnelles

### 9.1 Séparation stricte des deux concepts

| Concept | Champ Strapi | Libellé admin | Effet front |
|---|---|---|---|
| **Mise en avant** | `isHighlight` | "Mise en avant (Hero)" | Occupe la position hero de la page d'accueil |
| **À la une** | `isFeatured` | "À la une" | Badge visible + section sélection éditoriale |

Ces deux champs sont **totalement indépendants**. Un article peut être :
- Hero seul (mise en avant, sans badge)
- À la une seul (badge, pas hero)
- Les deux à la fois
- Ni l'un ni l'autre

### 9.2 Hero fallback

Si aucun article n'a `isHighlight=true`, le hero affiche le **dernier article publié** automatiquement. La page d'accueil ne doit jamais apparaître vide dans sa section hero.

### 9.3 Performance "En continu"

- L'auto-refresh n'appelle pas une nouvelle route API : il utilise `router.refresh()` de Next.js 14, qui ré-exécute les Server Components sans rechargement complet de page.
- En production, `revalidate: 0` sur la page home garantit des données fraîches à chaque requête.
- Si `router.refresh()` n'est pas disponible dans le contexte (composant sans router), utiliser `window.location.reload()` comme fallback (à éviter — préférer le premier).

### 9.4 Accessibilité du fil En continu

- L'horodatage doit utiliser la balise `<time dateTime={article.publishedAt}>16h45</time>` pour les lecteurs d'écran.
- Le badge FLASH (isBreaking) doit avoir un `aria-label="Breaking news"`.

---

*Document généré le 21 juin 2026 — Cameroon Tribune / SOPECAM*  
*À implémenter immédiatement après validation.*
