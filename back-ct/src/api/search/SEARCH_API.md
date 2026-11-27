# 🔍 API Recherche Consolidée — Cameroon Tribune

**Endpoint** : `GET /api/search`

## Utilisation

Effectue une recherche consolidée sur articles, emplois, personnalités et éditions kiosque.

### Paramètres

| Paramètre | Type | Requis | Défaut | Description |
|-----------|------|--------|--------|-------------|
| `q` | string | **OUI** | — | Terme de recherche (min 2 caractères) |
| `limit` | number | non | 20 | Nombre max de résultats par type (max 100) |

### Exemple de requête

```bash
GET /api/search?q=cameroon&limit=30
GET /api/search?q=emploi finance
```

### Réponse (200 OK)

```json
{
  "articles": [
    {
      "id": "abc123",
      "documentId": "doc-abc123",
      "title": "Cameroon Tribune annonce...",
      "subtitle": "Chapô de l'article",
      "slug": "cameroon-tribune-annonce",
      "publishedAt": "2026-05-29T10:00:00Z",
      "isPremium": false,
      "views": "5200",
      "author": {
        "id": "auth-001",
        "name": "Jean Francis Belibi"
      },
      "rubric": {
        "id": "rub-001",
        "title": "Politique",
        "slug": "politique",
        "color": "#066833"
      },
      "image": {
        "id": "img-001",
        "url": "https://...",
        "name": "cover.jpg"
      }
    }
  ],
  "jobs": [
    {
      "id": "job-001",
      "documentId": "job-doc-001",
      "jobCode": "JOB-2026-042",
      "title": "Développeur Full Stack",
      "company": "Tech Company",
      "location": "Douala",
      "type": "CDI",
      "publishDate": "2026-05-28"
    }
  ],
  "personalities": [
    {
      "id": "pers-001",
      "documentId": "pers-doc-001",
      "name": "Paul Biya",
      "function": "Président de la République",
      "sector": "Gouvernement",
      "slug": "paul-biya",
      "views": 15000,
      "avatar": {
        "id": "img-002",
        "url": "https://..."
      }
    }
  ],
  "editions": [
    {
      "id": "ed-001",
      "documentId": "ed-doc-001",
      "num": "15423",
      "publication": "Cameroon Tribune",
      "releaseDate": "2026-05-29",
      "coverImage": {
        "id": "img-003",
        "url": "https://..."
      }
    }
  ],
  "query": "cameroon"
}
```

## Logique de recherche

### Articles
- Filtre sur : `title`, `subtitle`, `description` (case-insensitive)
- Exclut : articles non publiés
- Limit : jusqu'à `maxLimit` (défaut 20)

### Emplois
- Filtre sur : `title`, `company`, `sector`
- Exclut : offres marquées `isActive = false`
- Limit : jusqu'à `maxLimit / 2`

### Personnalités
- Filtre sur : `name`, `function`, `sector`
- Exclut : personnalités marquées `isActive = false`
- Limit : jusqu'à `maxLimit / 2`

### Éditions kiosque
- Filtre sur : `num` (numéro), `publication` (titre)
- Limit : jusqu'à `maxLimit / 2`

## Cas d'utilisation dans le frontend

### Option 1 : Requête côté client (React Hook)

```typescript
// lib/hooks.ts
export function useSearch(query: string) {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults(null);
      return;
    }

    setLoading(true);
    fetch(`${process.env.NEXT_PUBLIC_STRAPI_URL}/api/search?q=${encodeURIComponent(query)}`)
      .then(r => r.json())
      .then(data => setResults(data))
      .finally(() => setLoading(false));
  }, [query]);

  return { results, loading };
}
```

### Option 2 : Route API Next.js (SSR)

```typescript
// app/api/search/route.ts
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");

  if (!q || q.length < 2) {
    return Response.json({ articles: [], jobs: [], personalities: [], editions: [] });
  }

  const response = await fetch(
    `${process.env.STRAPI_URL}/api/search?q=${encodeURIComponent(q)}`,
    { next: { revalidate: 60 } }
  );
  return response;
}
```

## Permissions

- **Public** : Oui (aucune authentification requise)
- **Authentifiées** : Oui

## Erreurs possibles

| Code | Message | Cause |
|------|---------|-------|
| 200 | OK | Succès |
| 400 | Query required | `q` manquant ou vide |
| 500 | Search failed | Erreur serveur |

## Performance

- Résultats limités à 100 max pour éviter surcharge
- Indexation : dépend de la config MySQL
- Cache : peut être ajouté au niveau Nginx/CDN
- Réponse typique : < 100ms (pour 50 articles)

## Évolutions futures

- [ ] Pagination (offset/limit par type)
- [ ] Boost de pertinence (titre vs subtitle)
- [ ] Facettes (filtrer après recherche)
- [ ] Full-text search (ElasticSearch)
- [ ] Suggestions autocomplete
- [ ] Recherche dans commentaires
