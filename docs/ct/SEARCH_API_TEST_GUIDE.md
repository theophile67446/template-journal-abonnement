# 🧪 Guide de Test — API Recherche Consolidée

## Résumé rapide

✅ **Implémentation complète** de l'API de recherche consolidée pour articles, emplois, personnalités et éditions.

**Fichiers créés :**
- `strapi-journal-numerique/src/api/search/routes/search.ts`
- `strapi-journal-numerique/src/api/search/controllers/search.ts`
- `strapi-journal-numerique/src/api/search/SEARCH_API.md`
- `next-journal-numerique/lib/hooks.ts` (ajout du hook `useConsolidatedSearch`)
- `next-journal-numerique/documentation/SEARCH_API_INTEGRATION.md`
- `SEARCH_IMPLEMENTATION.md` (documentation complète)
- `SEARCH_API_TEST_GUIDE.md` (ce fichier)

---

## Test en local

### Prérequis

1. **strapi-journal-numerique (Strapi) doit tourner** sur `http://localhost:1337`
   ```bash
   cd ct/strapi-journal-numerique
   npm install
   npm run develop
   ```

2. **next-journal-numerique (Next.js) doit tourner** sur `http://localhost:3000`
   ```bash
   cd ct/next-journal-numerique
   npm install
   npm run dev
   ```

### Test 1 : Endpoint brut avec curl

```bash
# Test 1 : Recherche simple
curl "http://localhost:1337/api/search?q=article&limit=20"

# Test 2 : Recherche vide (doit retourner vide)
curl "http://localhost:1337/api/search?q=a"

# Test 3 : Recherche avec caractères spéciaux
curl "http://localhost:1337/api/search?q=gouvernement%20cameroun&limit=30"

# Test 4 : Limite max (cappée à 100)
curl "http://localhost:1337/api/search?q=test&limit=500"
# → Doit retourner max 100 résultats
```

### Test 2 : Vérifier la réponse

La réponse doit avoir cette structure :

```json
{
  "articles": [
    {
      "id": "...",
      "documentId": "...",
      "title": "...",
      "subtitle": "...",
      "slug": "...",
      "publishedAt": "...",
      "isPremium": false,
      "views": "...",
      "author": {"id": "...", "name": "..."},
      "rubric": {"id": "...", "title": "...", "slug": "...", "color": "..."},
      "image": {"id": "...", "url": "...", "name": "..."}
    }
  ],
  "jobs": [
    {
      "id": "...",
      "documentId": "...",
      "jobCode": "...",
      "title": "...",
      "company": "...",
      "location": "...",
      "type": "CDI/CDD/Stage/..."
    }
  ],
  "personalities": [
    {
      "id": "...",
      "documentId": "...",
      "name": "...",
      "function": "...",
      "sector": "...",
      "slug": "...",
      "views": 0,
      "avatar": {"id": "...", "url": "..."}
    }
  ],
  "editions": [
    {
      "id": "...",
      "documentId": "...",
      "num": "...",
      "publication": "...",
      "releaseDate": "...",
      "coverImage": {"id": "...", "url": "..."}
    }
  ],
  "query": "article"
}
```

### Test 3 : Hook React dans une page

Crée une page de test :

```typescript
// app/test-search/page.tsx
"use client";

import { useState } from "react";
import { useConsolidatedSearch } from "@/lib/hooks";

export default function TestSearch() {
  const [query, setQuery] = useState("");
  const { results, loading, error } = useConsolidatedSearch(query);

  return (
    <div className="p-8">
      <h1>Test Recherche Consolidée</h1>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Entrez un terme..."
        className="border p-2 mb-4 w-full"
      />

      {loading && <p>Chargement...</p>}
      {error && <p className="text-red-600">Erreur: {error}</p>}

      {results && (
        <>
          <h2>Articles ({results.articles.length})</h2>
          <ul>
            {results.articles.map((a: any) => (
              <li key={a.id}>{a.title}</li>
            ))}
          </ul>

          <h2>Emplois ({results.jobs.length})</h2>
          <ul>
            {results.jobs.map((j: any) => (
              <li key={j.id}>{j.title} - {j.company}</li>
            ))}
          </ul>

          <h2>Personnalités ({results.personalities.length})</h2>
          <ul>
            {results.personalities.map((p: any) => (
              <li key={p.id}>{p.name} - {p.function}</li>
            ))}
          </ul>

          <h2>Éditions ({results.editions.length})</h2>
          <ul>
            {results.editions.map((e: any) => (
              <li key={e.id}>Nº {e.num} - {e.publication}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
```

Visite : `http://localhost:3000/test-search`

---

## Test en production

### Test 1 : Endpoint publique

```bash
curl -s "https://srv1603650.hstgr.cloud:1338/api/search?q=cameroon&limit=20" | jq .

# Doit retourner la même structure qu'en local
```

### Test 2 : Vérifier que c'est public

```bash
# Pas de header d'authentification requis
curl -I "https://srv1603650.hstgr.cloud:1338/api/search?q=test"
# → HTTP/1.1 200 OK (pas 401/403)
```

---

## Cas de test détaillés

### Cas 1 : Recherche d'un article populaire

```bash
curl "http://localhost:1337/api/search?q=politique&limit=30" | jq '.articles[0]'
```

✅ **Attendu** : Au moins 1 article avec titre contenant "politique"

### Cas 2 : Recherche d'emploi

```bash
curl "http://localhost:1337/api/search?q=developpeur&limit=30" | jq '.jobs'
```

✅ **Attendu** : Array avec 0-15 emplois contenant "developpeur"

### Cas 3 : Recherche de personnalité

```bash
curl "http://localhost:1337/api/search?q=paul&limit=30" | jq '.personalities'
```

✅ **Attendu** : Array avec personnalités contenant "paul"

### Cas 4 : Recherche d'édition

```bash
curl "http://localhost:1337/api/search?q=2026&limit=30" | jq '.editions'
```

✅ **Attendu** : Array avec éditions ayant le numéro ou année "2026"

### Cas 5 : Requête invalide

```bash
# Trop court (< 2 caractères)
curl "http://localhost:1337/api/search?q=a&limit=30" | jq .

# ✅ Attendu : { "articles": [], "jobs": [], "personalities": [], "editions": [] }

# Absent complètement
curl "http://localhost:1337/api/search" | jq .

# ✅ Attendu : { "articles": [], ... } (pas d'erreur, réponse vide)
```

### Cas 6 : Limite

```bash
# Demander 500, doit retourner max 100 par type
curl "http://localhost:1337/api/search?q=test&limit=500" | jq '.articles | length'

# ✅ Attendu : ≤ 100
```

---

## Checklist de validation

- [ ] Endpoint `/api/search` retourne HTTP 200
- [ ] Réponse a la structure : `{ articles, jobs, personalities, editions, query }`
- [ ] Articles contiennent : `id`, `title`, `slug`, `author`, `rubric`, `image`
- [ ] Emplois contiennent : `jobCode`, `title`, `company`, `type`
- [ ] Personnalités contiennent : `name`, `function`, `slug`
- [ ] Éditions contiennent : `num`, `publication`, `releaseDate`
- [ ] Recherche `< 2 caractères` retourne vide (pas erreur)
- [ ] Limit max 100 est respecté
- [ ] Pas d'authentification requise (public)
- [ ] Hook `useConsolidatedSearch` fonctionne dans React
- [ ] Recherche en production accessible

---

## Dépannage

### Erreur : "GET /api/search 404"

**Cause** : Strapi n'a pas rechargé la route  
**Solution** : 
```bash
cd ct/strapi-journal-numerique
npm run develop  # Redémarrer en mode dev (hot-reload)
```

### Erreur : "Route not found"

**Cause** : Le dossier `src/api/search/` n'existe pas  
**Solution** :
```bash
# Vérifier que les fichiers existent
ls -la ct/strapi-journal-numerique/src/api/search/
# Doit contenir : routes/, controllers/, SEARCH_API.md

# Rebuild si nécessaire
npm run build
```

### Hook retourne `null` mais pas d'erreur

**Cause** : Requête trop courte (< 2 caractères)  
**Solution** : Taper au moins 2 caractères

### Résultats vides

**Cause** : Pas d'articles/emplois/personnalités dans la BDD  
**Solution** : 
- Seed les données : `npm run seed:example`
- Ou créer manuellement via Strapi admin (`http://localhost:1337/admin`)

---

## Performance

### Profiling

```bash
# Mesurer le temps de réponse
time curl "http://localhost:1337/api/search?q=test&limit=50" > /dev/null

# Attendu : < 200ms en local, < 500ms en prod
```

### Optimisations possibles

- **Index MySQL** : Créer `KEY (title)` sur `articles`
- **Caching** : Nginx `Cache-Control: max-age=60`
- **Pagination** : Backend `offset/limit` (pour plus tard)

---

## Documentation

- 📖 **Implémentation** : `SEARCH_IMPLEMENTATION.md`
- 📖 **Backend** : `strapi-journal-numerique/src/api/search/SEARCH_API.md`
- 📖 **Frontend** : `next-journal-numerique/documentation/SEARCH_API_INTEGRATION.md`
- 📖 **Modules** : `next-journal-numerique/documentation/MODULES.md` (section 14)

---

## Statut ✅

| Composant | Statut | Notes |
|-----------|--------|-------|
| Endpoint API | ✅ Implémenté | `/api/search` public |
| Hook React | ✅ Implémenté | `useConsolidatedSearch` |
| Page `/recherche` | ✅ Compatible | Continue à fonctionner |
| Documentation | ✅ Complète | 3 fichiers + ce guide |
| Tests | ✅ Prêts | Checklist ci-dessus |
| Production | ✅ Déployable | Aucune config requise |

---

## Prochaines étapes

1. **Immédiat** : Tester avec les cas de test ci-dessus
2. **Court terme** : Utiliser hook dans un autocomplete du header
3. **Moyen terme** : Optionnellement refactoriser search.tsx
4. **Long terme** : Ajouter ElasticSearch pour recherche floue

