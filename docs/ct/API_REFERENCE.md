# 🔗 Référence API — Cameroon Tribune

## URLs de base

| Environnement | Frontend | Backend | Admin |
|----------------|----------|---------|-------|
| **Local dev** | http://localhost:3000 | http://localhost:1337 | http://localhost:3001 (react-dashboard-journal-numerique) |
| **Production** | https://srv1603650.hstgr.cloud:444 | https://srv1603650.hstgr.cloud:1338 | https://srv1603650.hstgr.cloud:446 |

---

## 🔍 API Recherche (NOUVEAU)

### Endpoint public

```
GET /api/search
```

### Paramètres

| Param | Type | Requis | Défaut | Max |
|-------|------|--------|--------|-----|
| `q` | string | OUI | — | — |
| `limit` | number | non | 20 | 100 |

### Exemple

```bash
# Local
curl "http://localhost:1337/api/search?q=cameroon&limit=30"

# Production  
curl "https://srv1603650.hstgr.cloud:1338/api/search?q=cameroon&limit=30"
```

### Réponse

```json
{
  "articles": [ { "id", "title", "slug", "author", "rubric", "image" } ],
  "jobs": [ { "id", "jobCode", "title", "company", "location", "type" } ],
  "personalities": [ { "id", "name", "function", "sector", "slug", "views" } ],
  "editions": [ { "id", "num", "publication", "releaseDate" } ],
  "query": "cameroon"
}
```

---

## 📰 Articles

```
GET  /api/articles
     /api/articles?filters[status][$eq]=published
     /api/articles/[slug]
     /api/articles?populate=*

POST /api/articles (admin only)
PUT  /api/articles/[id] (admin only)
```

---

## 💼 Emplois

```
GET  /api/jobs
     /api/jobs?filters[isActive][$ne]=false
     /api/jobs?filters[type][$eq]=CDI
     /api/jobs/[id]

POST /api/jobs (admin only)
```

---

## 👤 Personnalités

```
GET  /api/personalities
     /api/personalities?filters[isActive][$ne]=false
     /api/personalities?sort=views:desc
     /api/personalities/[slug]

POST /api/personalities (admin only)
```

---

## 📚 Éditions kiosque

```
GET  /api/kiosque-editions
     /api/kiosque-editions?filters[publication][$eq]=Cameroon Tribune
     /api/kiosque-editions/[id]

POST /api/kiosque-editions (admin only)
```

---

## 💬 Commentaires

```
GET  /api/comments
     /api/comments?filters[article][$eq]=[article_id]
     /api/comments?sort=likes:desc

POST /api/comments (public)
PUT  /api/comments/[id] (admin only)
```

---

## 🏛️ Gouvernement

### Fonctions

```
GET /api/government-functions
    /api/government-functions/[id]
```

### Mandats

```
GET /api/government-mandates
    /api/government-mandates?filters[personality][$eq]=[id]
    /api/government-mandates?filters[function][$eq]=[id]
```

### Événements

```
GET /api/government-events
    /api/government-events?sort=date:desc
    /api/government-events?filters[type][$eq]=Nomination
```

### Personnalités gouvernement

```
GET /api/government-personalities
    /api/government-personalities?filters[isActive][$ne]=false
```

---

## ✅ Fact-checks

```
GET  /api/fact-checks
     /api/fact-checks?filters[verdict][$eq]=VRAI
     /api/fact-checks/[id]

POST /api/fact-checks (admin only)
```

Verdicts possibles: `VRAI`, `FAUX`, `TROMPEUR`, `INCOMPLET`, `IMPOSSIBLE_A_VERIFIER`

---

## 📺 Multimédia

```
GET  /api/multimedia-items
     /api/multimedia-items?filters[type][$eq]=Video
     /api/multimedia-items?filters[type][$eq]=Podcast
     /api/multimedia-items/[id]

POST /api/multimedia-items (admin only)
```

Types: `Video`, `Podcast`, `Galerie`, `Infographie`

---

## 📢 Publicités

### Espaces (Packages)

```
GET  /api/ad-packages
     /api/ad-packages?filters[isActive][$ne]=false
     /api/ad-packages/[id]

POST /api/ad-packages (admin only)
```

### Réservations

```
GET  /api/ad-reservations
     /api/ad-reservations?filters[status][$eq]=active
     /api/ad-reservations?filters[ad_space][$eq]=[id]

POST /api/ad-reservations (admin only)
```

**Statuts** : `pending`, `confirmed`, `active`, `completed`, `cancelled`

### Annonceurs

```
GET  /api/advertisers
     /api/advertisers/[id]

POST /api/advertisers (admin only)
```

---

## 📧 Newsletter

### Abonnés

```
GET  /api/newsletter-subscribers
     /api/newsletter-subscribers?filters[isActive][$ne]=false

POST /api/newsletter-subscribers (public - inscription)
PUT  /api/newsletter-subscribers/[id] (unsubscribe)
```

---

## 💳 Abonnements

### Plans

```
GET  /api/subscription-plans
     /api/subscription-plans?filters[isActive][$ne]=false
     /api/subscription-plans/[id]

POST /api/subscription-plans (admin only)
```

### Codes promo

```
GET  /api/promo-codes
     /api/promo-codes?filters[isActive][$ne]=false

POST /api/promo-codes (admin only)
```

**Types** : `PERCENT`, `FIXED`, `FREE_TRIAL`, `GIFT`

---

## 🏢 Pages institutionnelles

```
GET  /api/institutional-pages
     /api/institutional-pages?filters[slug][$eq]=about
     /api/institutional-pages/[id]

POST /api/institutional-pages (admin only)
```

Slugs prédéfinis:
- `about` — À propos
- `contact` — Contact
- `privacy` — Politique de confidentialité
- `cookies` — Politique des cookies
- `cgu` — Conditions générales
- `legal` — Mentions légales

---

## 🛒 Appels d'offres (Tenders)

```
GET  /api/tenders
     /api/tenders?filters[status][$eq]=open
     /api/tenders/[id]

POST /api/tenders (admin only)
```

---

## 📋 Annonces légales

```
GET  /api/legal-notices
     /api/legal-notices?filters[type][$eq]=[type_id]
     /api/legal-notices/[id]

POST /api/legal-notices (admin only)
```

### Types d'annonces

```
GET /api/legal-notice-types
```

---

## 🔧 Configuration globale

```
GET /api/global
    /api/global?populate=*
```

Contient : logo, favicon, favicon social, settings globaux.

---

## 🔐 Authentification

### Login (Admin)

```
POST /api/auth/local
{
  "identifier": "email@example.com",
  "password": "password"
}

Response:
{
  "jwt": "eyJhbGc...",
  "user": { "id", "email", "username", "confirmed" }
}
```

### Logout

```
POST /api/auth/logout
Authorization: Bearer [jwt]
```

### Me

```
GET /api/users/me
Authorization: Bearer [jwt]
```

---

## 📤 Upload Media

```
POST /api/upload
Content-Type: multipart/form-data
Authorization: Bearer [jwt]

Files: [file]
```

---

## 🔐 Permissions

### Articles
- `api::article.article.find` — Lire articles (public)
- `api::article.article.findOne` — Lire article (public)
- `api::article.article.create` — Créer (admin)
- `api::article.article.update` — Éditer (admin)
- `api::article.article.delete` — Supprimer (admin)

### Recherche
- `api::search.search.find` — Recherche (public)

### Réservations pub
- `api::ad-reservation.ad-reservation.find` — Lire (public)
- `api::ad-reservation.ad-reservation.findOne` — Lire (public)
- `api::ad-reservation.ad-reservation.create` — Créer (admin)

---

## 🏗️ Architecture

```
Internet
  ↓ HTTPS
Nginx (reverse proxy)
  ├─ :444 → next-journal-numerique (next-journal-numerique)
  ├─ :445 → admin-journal-numerique (old admin)
  ├─ :446 → react-dashboard-journal-numerique (new admin)
  └─ :1338 → strapi-journal-numerique (strapi-journal-numerique API)
       ↓ HTTP (internal)
    MySQL 8.0
```

---

## 📊 Rate Limiting

Aucun rate limiting implémenté actuellement.  
À ajouter si besoin : Nginx `limit_req` ou Strapi plugin.

---

## 🔍 Recherche (Bonus)

### React Hook

```typescript
import { useConsolidatedSearch } from "@/lib/hooks";

const { results, loading, error } = useConsolidatedSearch("cameroon");

// results.articles
// results.jobs
// results.personalities
// results.editions
```

---

## 📱 Endpoints publiques (sans auth)

✅ Tous les `GET` sauf admin routes  
✅ `/api/search`  
✅ `/api/comments` POST (créer commentaire)  
✅ `/api/newsletter-subscribers` POST (s'inscrire)

🔐 `/api/articles` POST/PUT/DELETE (admin)  
🔐 Toutes routes admin  
🔐 Upload media

---

## 🆘 Dépannage

### Erreur 401 Unauthorized
- Ajouter header : `Authorization: Bearer [jwt]`
- Ou utiliser endpoint public

### Erreur 404 Not Found
- Vérifier l'URL et les paramètres
- Strapi sensible à la casse en certains cas

### Erreur 500 Server Error
- Vérifier les logs Strapi : `docker logs strapi-journal-numerique`
- Vérifier la BDD : `docker logs mysql`

### Slow requests
- Vérifier `populate` (peut être lourd)
- Ajouter pagination : `?pagination[pageSize]=10`

---

## 📚 Ressources

- Strapi v5 Docs : https://docs.strapi.io/developer-docs/latest/
- Next.js 15 Docs : https://nextjs.org/docs
- Postman Collection : [À créer et importer dans Postman]

---

**Last Updated** : 2026-05-29  
**Maintained by** : Tech Team CT  
