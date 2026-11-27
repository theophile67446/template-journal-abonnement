# 🔍 Intégration Recherche Consolidée — next-journal-numerique

## Vue d'ensemble

Une nouvelle API de recherche consolidée a été implémentée dans Strapi (`/api/search`) pour rechercher simultanément :
- **Articles** (titre, sous-titre, description)
- **Emplois** (titre, entreprise, secteur)
- **Personnalités** (nom, fonction, secteur)
- **Éditions kiosque** (numéro, publication)

## Hook React disponible

### `useConsolidatedSearch(query: string)`

Hook qui appelle l'API backend et retourne les résultats consolidés.

#### Utilisation

```typescript
import { useConsolidatedSearch } from "@/lib/hooks";

export default function MySearchComponent() {
  const [query, setQuery] = useState("");
  const { results, loading, error } = useConsolidatedSearch(query);

  return (
    <div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Rechercher..."
      />

      {loading && <p>Chargement...</p>}
      {error && <p>Erreur: {error}</p>}

      {results && (
        <>
          <h2>Articles ({results.articles.length})</h2>
          {results.articles.map((a) => (
            <div key={a.id}>
              <h3>{a.title}</h3>
              <p>{a.subtitle}</p>
            </div>
          ))}

          <h2>Emplois ({results.jobs.length})</h2>
          {results.jobs.map((j) => (
            <div key={j.id}>
              <h3>{j.title}</h3>
              <p>{j.company}</p>
            </div>
          ))}

          <h2>Personnalités ({results.personalities.length})</h2>
          {results.personalities.map((p) => (
            <div key={p.id}>
              <h3>{p.name}</h3>
              <p>{p.function}</p>
            </div>
          ))}

          <h2>Éditions ({results.editions.length})</h2>
          {results.editions.map((e) => (
            <div key={e.id}>
              <p>Nº {e.num} - {e.publication}</p>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
```

## Statut actuel

### Page de recherche existante (`/recherche`)

La page `src-pages/Search.tsx` implémente déjà une recherche sophistiquée :
- ✅ Filtres multiples (rubrique, période, type, auteur)
- ✅ Vue liste/grille
- ✅ Pagination côté client
- ✅ Résultats personnalités, emplois, éditions
- ⚠️ **Limitation** : charge TOUTES les données en mémoire via `useArticles()`, `useJobs()`, etc.

### Approche actuelle (client-side)

```typescript
// Charge tout en mémoire
const { data: rawArticles } = useArticles({ limit: 200 });
const { data: jobsData } = useJobs();
const { data: personalitiesData } = usePersonalitiesCT();
const { data: editionsData } = useEditions();

// Filtre ensuite côté client
const filteredResults = useMemo(() => {
  return rawArticles.filter(...).sort(...);
}, [rawArticles, filters]);
```

### Approche optimisée (backend)

```typescript
// Optionnel : utiliser l'API consolidée à la place
const { results, loading } = useConsolidatedSearch(query);
// Le backend retourne seulement ce qui correspond
```

## Options de refactoring

### Option 1 : Garder search.tsx tel quel (recommandé court terme)
- ✅ Pas de changement à la page existante
- ✅ Fonctionne déjà bien
- ⚠️ Charge beaucoup de données pour une petite requête

### Option 2 : Remplacer par l'API consolidée (recommandé long terme)
```typescript
// src-pages/Search.tsx
const { results, loading } = useConsolidatedSearch(query);

// Affiche directement sans tous les filtres client-side complexes
// Peut ajouter pagination backend au besoin
```

### Option 3 : Hybrid (meilleur)
```typescript
// Utilise l'API consolidée pour suggestions/dropdown
// Garde search.tsx pour la page complète avec filtres avancés
```

## Endpoint Strapi

**GET** `/api/search?q=terme&limit=30`

Voir `strapi-journal-numerique/src/api/search/SEARCH_API.md` pour la documentation complète.

## Points importants

1. **Recherche minimum 2 caractères** : `q` doit avoir au moins 2 chars
2. **Limite max 100** : le paramètre `limit` est cappé à 100 pour perf
3. **Distribution automatique** : emplois et persos reçoivent `limit/2` chacun
4. **Case-insensitive** : la recherche ignore la casse
5. **Public** : aucune authentification requise

## Prochaines étapes

- [ ] Optionnellement refactoriser search.tsx pour utiliser l'API
- [ ] Ajouter pagination backend (offset/limit par type)
- [ ] Ajouter boost de pertinence (titre vs description)
- [ ] Autocomplete dropdown dans le header
- [ ] Caching CDN (`Cache-Control: public, max-age=60`)
