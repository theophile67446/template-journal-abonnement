# Documentation API — Cameroon Tribune Numérique

**Référence** : CT-DOC-DEV-003  
**Version** : 1.0  
**Date** : Mai 2026  
**Backend** : Strapi v5.46.0 — REST API

---

## Table des matières

1. [Vue d'ensemble](#1-vue-densemble)
2. [Authentification](#2-authentification)
3. [Conventions REST](#3-conventions-rest)
4. [Paramètres communs](#4-paramètres-communs)
5. [Endpoints — Articles](#5-endpoints--articles)
6. [Endpoints — Rubriques & Catégories](#6-endpoints--rubriques--catégories)
7. [Endpoints — Kiosque Numérique](#7-endpoints--kiosque-numérique)
8. [Endpoints — Gouvernement](#8-endpoints--gouvernement)
9. [Endpoints — Personnalités & Fact-Check](#9-endpoints--personnalités--fact-check)
10. [Endpoints — Multimédia](#10-endpoints--multimédia)
11. [Endpoints — Emplois & Appels d'offres](#11-endpoints--emplois--appels-doffres)
12. [Endpoints — Breaking News](#12-endpoints--breaking-news)
13. [Endpoints — Abonnements](#13-endpoints--abonnements)
14. [Endpoints — Pages institutionnelles](#14-endpoints--pages-institutionnelles)
15. [Endpoints — Auteurs](#15-endpoints--auteurs)
16. [Gestion des médias (Upload)](#16-gestion-des-médias-upload)
17. [Codes d'erreur](#17-codes-derreur)
18. [Exemples cURL complets](#18-exemples-curl-complets)

---

## 1. Vue d'ensemble

### Base URL

| Environnement | URL |
|---|---|
| Production (interne Docker) | `http://strapi-journal-numerique:1337` |
| Production (externe HTTPS) | `https://srv1603650.hstgr.cloud:1338` |
| Développement local | `http://localhost:1337` |

> **Note** : Le frontend Next.js utilise deux variables d'environnement distinctes :  
> - `STRAPI_URL` → URL Docker interne (Server Components, SSR)  
> - `NEXT_PUBLIC_STRAPI_URL` → URL HTTPS publique (Client Components, navigateur)

### Version Strapi

Strapi **v5** utilise `documentId` (UUID string) comme identifiant public au lieu de l'integer `id`. Tous les appels API doivent utiliser `documentId` pour les opérations de lecture/mise à jour/suppression.

```
Exemple : /api/articles/abc123xyz789 (documentId)
          /api/articles/42            (id — NE PAS utiliser en v5)
```

### Limites par défaut

| Paramètre | Valeur |
|---|---|
| Limite par défaut | 25 résultats |
| Limite maximale | 100 résultats |
| `withCount` | `true` (inclus dans toutes les réponses paginées) |

---

## 2. Authentification

### 2.1 Endpoints d'authentification

L'authentification est gérée par le plugin **Users & Permissions** de Strapi.

#### Connexion

```
POST /api/auth/local
```

**Corps de la requête :**
```json
{
  "identifier": "user@example.com",
  "password": "motdepasse"
}
```

**Réponse 200 :**
```json
{
  "jwt": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "documentId": "abc123xyz789",
    "username": "jean.dupont",
    "email": "user@example.com",
    "provider": "local",
    "confirmed": true,
    "blocked": false,
    "createdAt": "2026-01-15T10:00:00.000Z",
    "updatedAt": "2026-05-01T08:30:00.000Z"
  }
}
```

**Réponse 400 (identifiants invalides) :**
```json
{
  "data": null,
  "error": {
    "status": 400,
    "name": "ValidationError",
    "message": "Invalid identifier or password"
  }
}
```

#### Inscription

```
POST /api/auth/local/register
```

**Corps de la requête :**
```json
{
  "username": "jean.dupont",
  "email": "user@example.com",
  "password": "motdepasse"
}
```

**Réponse 200 :** Identique à `/api/auth/local`

#### Profil utilisateur connecté

```
GET /api/users/me
Authorization: Bearer {jwt}
```

**Réponse 200 :**
```json
{
  "id": 1,
  "documentId": "abc123xyz789",
  "username": "jean.dupont",
  "email": "user@example.com",
  "confirmed": true,
  "blocked": false
}
```

### 2.2 Utilisation du JWT

Le token JWT doit être inclus dans le header `Authorization` pour tous les endpoints protégés :

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 2.3 Permissions par défaut

| Rôle | Description |
|---|---|
| `Public` | Accès en lecture aux contenus publiés sans JWT |
| `Authenticated` | Accès étendu selon les permissions configurées dans l'admin Strapi |

> **Important** : Les articles `isPremium: true` nécessitent une vérification de l'abonnement actif via l'API Abonnement, **pas** via les permissions Strapi. La logique paywall est implémentée côté frontend Next.js.

---

## 3. Conventions REST

### Structure des endpoints

Strapi v5 génère automatiquement 5 endpoints pour chaque content type :

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/{pluriel}` | Liste paginée |
| `POST` | `/api/{pluriel}` | Créer un enregistrement |
| `GET` | `/api/{pluriel}/{documentId}` | Lire un enregistrement |
| `PUT` | `/api/{pluriel}/{documentId}` | Mettre à jour |
| `DELETE` | `/api/{pluriel}/{documentId}` | Supprimer |

### Noms des collections

| Content Type | Endpoint pluriel |
|---|---|
| article | `/api/articles` |
| author | `/api/authors` |
| category | `/api/categories` |
| rubric | `/api/rubrics` |
| breaking-news | `/api/breaking-newses` |
| kiosque-edition | `/api/kiosque-editions` |
| government-personality | `/api/government-personalities` |
| government-mandate | `/api/government-mandates` |
| government-function | `/api/government-functions` |
| government-event | `/api/government-events` |
| personality | `/api/personalities` |
| fact-check | `/api/fact-checks` |
| multimedia-item | `/api/multimedia-items` |
| job | `/api/jobs` |
| tender | `/api/tenders` |
| ad-package | `/api/ad-packages` |
| subscription-plan | `/api/subscription-plans` |
| promo-code | `/api/promo-codes` |
| institutional-page | `/api/institutional-pages` |
| global | `/api/globals` |
| about | `/api/abouts` |

### Structure de réponse

**Liste :**
```json
{
  "data": [
    {
      "id": 1,
      "documentId": "abc123xyz789",
      "title": "...",
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z",
      "publishedAt": "2026-01-01T00:00:00.000Z",
      "locale": null
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "pageSize": 25,
      "pageCount": 4,
      "total": 87
    }
  }
}
```

**Enregistrement unique :**
```json
{
  "data": {
    "id": 1,
    "documentId": "abc123xyz789",
    "title": "...",
    "createdAt": "...",
    "updatedAt": "...",
    "publishedAt": "..."
  },
  "meta": {}
}
```

---

## 4. Paramètres communs

### 4.1 Pagination

```
GET /api/articles?pagination[page]=2&pagination[pageSize]=10
GET /api/articles?pagination[start]=20&pagination[limit]=10
```

| Paramètre | Type | Défaut | Description |
|---|---|---|---|
| `pagination[page]` | integer | 1 | Numéro de page |
| `pagination[pageSize]` | integer | 25 | Résultats par page (max 100) |
| `pagination[start]` | integer | 0 | Offset (mode offset) |
| `pagination[limit]` | integer | 25 | Limite (mode offset, max 100) |

### 4.2 Filtres

```
GET /api/articles?filters[isPremium][$eq]=true
GET /api/articles?filters[category][slug][$eq]=politique
GET /api/articles?filters[publishedAt][$gte]=2026-01-01T00:00:00.000Z
GET /api/articles?filters[$or][0][isPremium][$eq]=false&filters[$or][1][isPremium][$null]=true
```

**Opérateurs disponibles :**

| Opérateur | Description |
|---|---|
| `$eq` | Égal |
| `$ne` | Différent |
| `$lt` | Inférieur à |
| `$lte` | Inférieur ou égal |
| `$gt` | Supérieur à |
| `$gte` | Supérieur ou égal |
| `$in` | Dans la liste |
| `$notIn` | Pas dans la liste |
| `$contains` | Contient (LIKE %val%) |
| `$notContains` | Ne contient pas |
| `$startsWith` | Commence par |
| `$endsWith` | Finit par |
| `$null` | Est null |
| `$notNull` | N'est pas null |
| `$between` | Entre deux valeurs |

### 4.3 Population (relations)

```
GET /api/articles?populate=author
GET /api/articles?populate=author,category,rubric
GET /api/articles?populate[author][fields][0]=name&populate[author][fields][1]=avatar
GET /api/articles?populate=*
```

> **Note** : `populate=*` peuple toutes les relations de premier niveau. Ne pas utiliser en production pour des raisons de performances.

### 4.4 Sélection de champs

```
GET /api/articles?fields[0]=title&fields[1]=slug&fields[2]=isPremium
```

### 4.5 Tri

```
GET /api/articles?sort=publishedAt:desc
GET /api/articles?sort[0]=publishedAt:desc&sort[1]=title:asc
```

### 4.6 Combinaison de paramètres

```
GET /api/articles
  ?filters[category][slug][$eq]=economie
  &filters[isPremium][$eq]=false
  &sort=publishedAt:desc
  &pagination[page]=1
  &pagination[pageSize]=12
  &fields[0]=title&fields[1]=slug&fields[2]=excerpt&fields[3]=publishedAt
  &populate[author][fields][0]=name
  &populate[coverImage][fields][0]=url
```

### 4.7 Filtre de publication

Par défaut, Strapi ne retourne que les contenus avec `publishedAt !== null`. Pour les brouillons (admin uniquement) :

```
GET /api/articles?publicationState=preview
Authorization: Bearer {admin-jwt}
```

---

## 5. Endpoints — Articles

### 5.1 Liste des articles

```
GET /api/articles
```

**Paramètres utiles :**

```
# Articles d'une rubrique
GET /api/articles?filters[rubric][slug][$eq]=actualite&sort=publishedAt:desc&pagination[pageSize]=20

# Articles gratuits uniquement
GET /api/articles?filters[isPremium][$eq]=false&sort=publishedAt:desc

# Articles à la une
GET /api/articles?filters[isFeatured][$eq]=true&sort=publishedAt:desc&pagination[pageSize]=5

# Recherche full-text sur le titre
GET /api/articles?filters[title][$containsi]=cameroun&sort=publishedAt:desc
```

**Exemple de réponse (liste) :**
```json
{
  "data": [
    {
      "id": 42,
      "documentId": "qr9st2uv5wx8",
      "title": "Signature d'accords commerciaux au Salon de Paris",
      "slug": "signature-accords-commerciaux-salon-paris",
      "excerpt": "Le Cameroun a signé plusieurs accords...",
      "isPremium": false,
      "isFeatured": true,
      "viewCount": 1245,
      "publishedAt": "2026-05-20T08:00:00.000Z",
      "author": {
        "id": 3,
        "documentId": "au1th0r456789",
        "name": "Marie Fotso"
      },
      "category": {
        "id": 2,
        "documentId": "ca7te9go0ry12",
        "name": "Économie",
        "slug": "economie"
      },
      "coverImage": {
        "id": 88,
        "url": "/uploads/signature_accords_abc123.jpg",
        "alternativeText": "Signature des accords"
      }
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "pageSize": 25,
      "pageCount": 4,
      "total": 87
    }
  }
}
```

### 5.2 Article par documentId

```
GET /api/articles/{documentId}?populate=author,category,rubric,coverImage,tags
```

### 5.3 Article par slug (filtre)

```
GET /api/articles?filters[slug][$eq]=signature-accords-commerciaux&populate=author,category,rubric,coverImage&pagination[limit]=1
```

**Réponse 200 :**
```json
{
  "data": [
    {
      "id": 42,
      "documentId": "qr9st2uv5wx8",
      "title": "Signature d'accords commerciaux au Salon de Paris",
      "slug": "signature-accords-commerciaux-salon-paris",
      "content": "<p>Contenu HTML complet de l'article...</p>",
      "excerpt": "Le Cameroun a signé plusieurs accords...",
      "isPremium": false,
      "isFeatured": true,
      "viewCount": 1245,
      "readingTime": 5,
      "publishedAt": "2026-05-20T08:00:00.000Z",
      "author": {
        "id": 3,
        "documentId": "au1th0r456789",
        "name": "Marie Fotso",
        "bio": "Correspondante économique...",
        "avatar": { "url": "/uploads/marie_fotso.jpg" }
      },
      "category": {
        "id": 2,
        "documentId": "ca7te9go0ry12",
        "name": "Économie",
        "slug": "economie",
        "color": "#F5A623"
      },
      "rubric": {
        "id": 1,
        "documentId": "ru8br1c234567",
        "name": "Actualité",
        "slug": "actualite"
      },
      "coverImage": {
        "id": 88,
        "url": "/uploads/signature_accords_abc123.jpg",
        "width": 1200,
        "height": 630,
        "alternativeText": "Signature des accords"
      }
    }
  ],
  "meta": { "pagination": { "page": 1, "pageSize": 1, "pageCount": 1, "total": 1 } }
}
```

### 5.4 Articles similaires

```
GET /api/articles
  ?filters[category][documentId][$eq]={categoryDocumentId}
  &filters[documentId][$ne]={articleDocumentId}
  &filters[publishedAt][$notNull]=true
  &sort=publishedAt:desc
  &pagination[limit]=4
  &fields[0]=title&fields[1]=slug&fields[2]=excerpt&fields[3]=isPremium
  &populate[coverImage][fields][0]=url
```

### 5.5 Compteur de vues (mise à jour)

```
PUT /api/articles/{documentId}
Authorization: Bearer {jwt}
Content-Type: application/json

{
  "data": {
    "viewCount": 1246
  }
}
```

---

## 6. Endpoints — Rubriques & Catégories

### 6.1 Liste des rubriques

```
GET /api/rubrics?sort=order:asc&populate[categories][fields][0]=name&populate[categories][fields][1]=slug
```

**Réponse :**
```json
{
  "data": [
    {
      "id": 1,
      "documentId": "ru8br1c234567",
      "name": "Actualité",
      "slug": "actualite",
      "description": "Toute l'actualité nationale et internationale",
      "order": 1,
      "categories": [
        { "id": 2, "documentId": "ca7...", "name": "Économie", "slug": "economie" },
        { "id": 3, "documentId": "ca8...", "name": "Politique", "slug": "politique" }
      ]
    }
  ],
  "meta": { "pagination": { "page": 1, "pageSize": 25, "pageCount": 1, "total": 6 } }
}
```

### 6.2 Liste des catégories

```
GET /api/categories?sort=name:asc&populate[rubric][fields][0]=name&populate[rubric][fields][1]=slug
```

### 6.3 Rubrique par slug avec articles récents

```
GET /api/rubrics?filters[slug][$eq]=actualite&populate[articles][sort]=publishedAt:desc&populate[articles][pagination][limit]=10&pagination[limit]=1
```

### 6.4 Catégorie par slug

```
GET /api/categories?filters[slug][$eq]=economie&populate=rubric&pagination[limit]=1
```

---

## 7. Endpoints — Kiosque Numérique

### 7.1 Liste des éditions

```
GET /api/kiosque-editions?sort=publicationDate:desc&pagination[pageSize]=12
```

**Champs disponibles :**
- `title` — Titre de l'édition
- `editionNumber` — Numéro d'édition
- `publicationDate` — Date de publication
- `coverImage` — Image de couverture (relation)
- `pdfFile` — Fichier PDF (relation)
- `price` — Prix en FCFA
- `isAvailableOnline` — Disponible en ligne

**Exemple de réponse :**
```json
{
  "data": [
    {
      "id": 150,
      "documentId": "ki0sq1ue234567",
      "title": "Cameroon Tribune N°12450",
      "editionNumber": 12450,
      "publicationDate": "2026-05-20",
      "price": 300,
      "isAvailableOnline": true,
      "coverImage": {
        "id": 201,
        "url": "/uploads/ct_20260520_cover.jpg",
        "width": 800,
        "height": 1131
      },
      "pdfFile": {
        "id": 202,
        "url": "/uploads/ct_20260520.pdf",
        "size": 4.5
      }
    }
  ],
  "meta": { "pagination": { "page": 1, "pageSize": 12, "pageCount": 10, "total": 120 } }
}
```

### 7.2 Édition du jour (dernière publiée)

```
GET /api/kiosque-editions?sort=publicationDate:desc&pagination[limit]=1&populate=coverImage,pdfFile
```

### 7.3 Accès au PDF (lecture en ligne)

L'URL du PDF est dans le champ `pdfFile.url`. L'accès est conditionné côté frontend :
- Abonné actif → affichage du PDF viewer
- Non-abonné → aperçu 3 pages + mur payant

```
GET /api/kiosque-editions/{documentId}?populate=coverImage,pdfFile
Authorization: Bearer {jwt}  # Optionnel — accès conditionné frontend
```

### 7.4 Archives par année/mois

```
GET /api/kiosque-editions
  ?filters[publicationDate][$gte]=2026-01-01
  &filters[publicationDate][$lte]=2026-01-31
  &sort=publicationDate:desc
  &populate[coverImage][fields][0]=url
  &fields[0]=title&fields[1]=editionNumber&fields[2]=publicationDate&fields[3]=price
```

---

## 8. Endpoints — Gouvernement

### 8.1 Personnalités gouvernementales

```
GET /api/government-personalities?populate=photo,currentMandates&sort=name:asc
```

**Champs :**
- `name` — Nom complet
- `firstName` — Prénom
- `title` — Titre (M., Mme, Dr., etc.)
- `biography` — Biographie (texte riche)
- `photo` — Photo officielle (relation media)
- `currentMandates` — Mandats en cours (relation)

### 8.2 Personnalité par slug

```
GET /api/government-personalities
  ?filters[slug][$eq]=paul-atanga-nji
  &populate[photo][fields][0]=url
  &populate[currentMandates][populate][function][fields][0]=title
  &populate[currentMandates][populate][function][fields][1]=ministry
  &pagination[limit]=1
```

**Réponse :**
```json
{
  "data": [
    {
      "id": 5,
      "documentId": "gp0ers5on6789",
      "name": "Paul Atanga Nji",
      "firstName": "Paul",
      "title": "M.",
      "biography": "<p>Né en 1960...</p>",
      "photo": { "url": "/uploads/paul_atanga_nji.jpg" },
      "currentMandates": [
        {
          "id": 12,
          "documentId": "mn1da2te345678",
          "startDate": "2019-09-06",
          "endDate": null,
          "isActive": true,
          "function": {
            "id": 3,
            "title": "Ministre",
            "ministry": "Administration Territoriale"
          }
        }
      ]
    }
  ]
}
```

### 8.3 Mandats gouvernementaux

```
GET /api/government-mandates
  ?filters[isActive][$eq]=true
  &populate[personality][fields][0]=name&populate[personality][fields][1]=slug&populate[personality][fields][2]=photo
  &populate[function][fields][0]=title&populate[function][fields][1]=ministry
  &sort=function.ministry:asc
```

### 8.4 Fonctions gouvernementales

```
GET /api/government-functions?sort=ministry:asc&fields[0]=title&fields[1]=ministry&fields[2]=level
```

### 8.5 Événements gouvernementaux

```
GET /api/government-events
  ?filters[date][$gte]=2026-05-01
  &sort=date:asc
  &populate[personality][fields][0]=name
  &populate[personality][fields][1]=slug
```

---

## 9. Endpoints — Personnalités & Fact-Check

### 9.1 Personnalités (hors gouvernement)

```
GET /api/personalities?sort=name:asc&populate=photo&pagination[pageSize]=24
```

**Catégories de personnalités :**
- `sport` — Sportifs
- `culture` — Artistes et créateurs
- `civil-society` — Société civile
- `business` — Entrepreneurs
- `academic` — Académiciens

```
GET /api/personalities?filters[category][$eq]=sport&sort=name:asc&populate[photo][fields][0]=url
```

### 9.2 Personnalité par slug

```
GET /api/personalities?filters[slug][$eq]=samuel-eto-o&populate=photo&pagination[limit]=1
```

### 9.3 Fact-Check — Liste

```
GET /api/fact-checks?sort=publishedAt:desc&pagination[pageSize]=12&populate=relatedArticle,author
```

**Verdicts disponibles :**
- `vrai` — Information vraie
- `faux` — Information fausse
- `trompeur` — Information trompeuse
- `non-verifie` — Non vérifié
- `contexte` — Nécessite du contexte

```
GET /api/fact-checks?filters[verdict][$eq]=faux&sort=publishedAt:desc&populate=author
```

### 9.4 Fact-Check par slug

```
GET /api/fact-checks?filters[slug][$eq]=mon-slug&populate=author,relatedArticle&pagination[limit]=1
```

---

## 10. Endpoints — Multimédia

### 10.1 Liste des médias

```
GET /api/multimedia-items?sort=publishedAt:desc&populate=thumbnail,mediaFile&pagination[pageSize]=12
```

**Types de médias :**
- `video` — Vidéo
- `audio` — Podcast / Radio
- `photo-gallery` — Galerie photos
- `infographic` — Infographie

```
GET /api/multimedia-items?filters[type][$eq]=video&sort=publishedAt:desc&populate=thumbnail
```

### 10.2 Média par documentId

```
GET /api/multimedia-items/{documentId}?populate=thumbnail,mediaFile,relatedArticles
```

### 10.3 Galerie photos d'un article

```
GET /api/multimedia-items
  ?filters[type][$eq]=photo-gallery
  &filters[relatedArticles][documentId][$eq]={articleDocumentId}
  &populate[mediaFile][fields][0]=url&populate[mediaFile][fields][1]=alternativeText
  &pagination[limit]=1
```

---

## 11. Endpoints — Emplois & Appels d'offres

### 11.1 Offres d'emploi

```
GET /api/jobs
  ?filters[deadline][$gte]=2026-05-25
  &sort=publishedAt:desc
  &populate[company][fields][0]=name&populate[company][fields][1]=logo
  &pagination[pageSize]=20
```

**Champs clés :**
- `title` — Intitulé du poste
- `location` — Lieu (ville)
- `contractType` — `cdi`, `cdd`, `stage`, `freelance`, `bénévolat`
- `sector` — Secteur d'activité
- `deadline` — Date limite de candidature
- `salary` — Fourchette salariale (optionnel)
- `description` — Description du poste (texte riche)
- `requirements` — Prérequis

### 11.2 Offre d'emploi par documentId

```
GET /api/jobs/{documentId}?populate=company
```

### 11.3 Appels d'offres (tenders)

```
GET /api/tenders
  ?filters[deadline][$gte]=2026-05-25
  &sort=publishedAt:desc
  &pagination[pageSize]=20
  &fields[0]=title&fields[1]=reference&fields[2]=deadline&fields[3]=sector&fields[4]=location
```

**Champs clés :**
- `title` — Intitulé de l'appel d'offres
- `reference` — Référence officielle
- `issuingAuthority` — Maître d'ouvrage
- `sector` — Secteur (travaux, services, fournitures, TIC)
- `deadline` — Date limite de soumission
- `estimatedBudget` — Budget estimé (optionnel)
- `documentUrl` — Lien vers le dossier

---

## 12. Endpoints — Breaking News

### 12.1 Breaking news actives

```
GET /api/breaking-newses
  ?filters[isActive][$eq]=true
  &filters[$or][0][expiresAt][$null]=true
  &filters[$or][1][expiresAt][$gte]=2026-05-25T00:00:00.000Z
  &sort=createdAt:desc
  &pagination[limit]=5
```

**Champs :**
- `text` — Texte du bandeau défilant
- `url` — Lien vers l'article associé (optionnel)
- `isActive` — Actif/inactif
- `expiresAt` — Date d'expiration automatique

### 12.2 Créer un breaking news (admin)

```
POST /api/breaking-newses
Authorization: Bearer {admin-jwt}
Content-Type: application/json

{
  "data": {
    "text": "Texte du breaking news",
    "url": "/articles/mon-article-slug",
    "isActive": true,
    "expiresAt": "2026-05-25T23:59:00.000Z"
  }
}
```

---

## 13. Endpoints — Abonnements

### 13.1 Plans d'abonnement

```
GET /api/subscription-plans?filters[isActive][$eq]=true&sort=price:asc
```

**Champs :**
- `name` — Nom du plan (Mensuel, Annuel, Étudiant)
- `price` — Prix en FCFA
- `duration` — Durée en jours
- `features` — Liste des fonctionnalités (JSON)
- `isActive` — Plan disponible à la vente
- `isFeatured` — Plan mis en avant
- `stripePriceId` — ID prix Stripe (si paiement en ligne)

**Exemple de réponse :**
```json
{
  "data": [
    {
      "id": 1,
      "documentId": "sp0la1n234567",
      "name": "Abonnement Mensuel",
      "price": 5000,
      "duration": 30,
      "features": ["Accès illimité aux articles premium", "Kiosque numérique complet", "Archives 12 mois"],
      "isActive": true,
      "isFeatured": false
    },
    {
      "id": 2,
      "documentId": "sp0la2n345678",
      "name": "Abonnement Annuel",
      "price": 45000,
      "duration": 365,
      "features": ["Accès illimité aux articles premium", "Kiosque numérique complet", "Archives illimitées", "2 mois offerts"],
      "isActive": true,
      "isFeatured": true
    }
  ]
}
```

### 13.2 Vérification de code promo

```
GET /api/promo-codes?filters[code][$eq]=PROMO2026&filters[isActive][$eq]=true&pagination[limit]=1
```

**Réponse valide :**
```json
{
  "data": [
    {
      "id": 5,
      "documentId": "pc0om5o678901",
      "code": "PROMO2026",
      "discountType": "percentage",
      "discountValue": 20,
      "maxUses": 100,
      "currentUses": 45,
      "expiresAt": "2026-12-31T23:59:59.000Z",
      "isActive": true
    }
  ]
}
```

**Logique de validation côté frontend :**
1. `data.length > 0` → code existe
2. `currentUses < maxUses` → quota non atteint
3. `expiresAt > now` → non expiré
4. Calcul de la réduction : `price * (1 - discountValue/100)` si `discountType === 'percentage'`

---

## 14. Endpoints — Pages institutionnelles

### 14.1 Liste des pages

```
GET /api/institutional-pages?fields[0]=title&fields[1]=slug&sort=order:asc
```

### 14.2 Page par slug

```
GET /api/institutional-pages?filters[slug][$eq]=mentions-legales&pagination[limit]=1
```

**Champs :**
- `title` — Titre de la page
- `slug` — Identifiant URL
- `content` — Contenu (texte riche HTML)
- `order` — Ordre dans le menu footer
- `isPublished` — Publiée/non publiée

### 14.3 Données globales du site

```
GET /api/globals?populate[logo][fields][0]=url&populate[favicon][fields][0]=url
```

**Champs Global :**
- `siteName` — Nom du site
- `siteDescription` — Description (SEO)
- `logo` — Logo principal
- `favicon` — Icône navigateur
- `contactEmail` — Email de contact
- `socialLinks` — Réseaux sociaux (JSON)

### 14.4 Page À propos

```
GET /api/abouts?populate=teamMembers,teamMembers.photo&pagination[limit]=1
```

---

## 15. Endpoints — Auteurs

### 15.1 Liste des auteurs

```
GET /api/authors?sort=name:asc&populate[avatar][fields][0]=url&fields[0]=name&fields[1]=slug&fields[2]=title
```

### 15.2 Auteur par slug

```
GET /api/authors?filters[slug][$eq]=marie-fotso&populate=avatar&pagination[limit]=1
```

### 15.3 Articles d'un auteur

```
GET /api/articles
  ?filters[author][slug][$eq]=marie-fotso
  &sort=publishedAt:desc
  &pagination[pageSize]=12
  &fields[0]=title&fields[1]=slug&fields[2]=excerpt&fields[3]=publishedAt&fields[4]=isPremium
  &populate[coverImage][fields][0]=url
  &populate[category][fields][0]=name&populate[category][fields][1]=slug
```

---

## 16. Gestion des médias (Upload)

### 16.1 Upload d'un fichier (admin)

```
POST /api/upload
Authorization: Bearer {admin-jwt}
Content-Type: multipart/form-data

files: [fichier binaire]
```

**Réponse :**
```json
[
  {
    "id": 205,
    "documentId": "up0lo5ad678901",
    "name": "mon-image.jpg",
    "alternativeText": null,
    "caption": null,
    "width": 1200,
    "height": 630,
    "formats": {
      "thumbnail": { "url": "/uploads/thumbnail_mon-image.jpg", "width": 245, "height": 130 },
      "small": { "url": "/uploads/small_mon-image.jpg", "width": 500, "height": 264 },
      "medium": { "url": "/uploads/medium_mon-image.jpg", "width": 750, "height": 397 },
      "large": { "url": "/uploads/large_mon-image.jpg", "width": 1000, "height": 530 }
    },
    "hash": "mon_image_abc123",
    "ext": ".jpg",
    "mime": "image/jpeg",
    "size": 245.67,
    "url": "/uploads/mon-image.jpg",
    "provider": "local",
    "createdAt": "2026-05-20T10:00:00.000Z"
  }
]
```

### 16.2 Construction de l'URL de média

Les URLs de médias Strapi sont relatives. Construction de l'URL complète :

```typescript
// utils/media.ts
const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'https://srv1603650.hstgr.cloud:1338';

export function getStrapiMediaUrl(url: string | null | undefined): string {
  if (!url) return '/images/placeholder.jpg';
  if (url.startsWith('http')) return url;
  return `${STRAPI_URL}${url}`;
}

// Usage
const imageUrl = getStrapiMediaUrl(article.coverImage?.url);
```

### 16.3 Formats d'images automatiques

Strapi génère automatiquement 4 formats lors de l'upload d'une image :

| Format | Largeur max | Usage recommandé |
|---|---|---|
| `thumbnail` | 245px | Miniatures, avatars |
| `small` | 500px | Cartes mobile |
| `medium` | 750px | Contenu article |
| `large` | 1000px | Hero images |
| Original | Variable | PDF, documents |

---

## 17. Codes d'erreur

### 17.1 Codes HTTP standard

| Code | Signification | Cause fréquente |
|---|---|---|
| `200` | Succès | — |
| `201` | Créé | POST réussi |
| `400` | Requête invalide | Corps malformé, validation échouée |
| `401` | Non authentifié | JWT manquant ou expiré |
| `403` | Accès refusé | Permissions insuffisantes |
| `404` | Introuvable | documentId inexistant |
| `429` | Trop de requêtes | Rate limiting atteint |
| `500` | Erreur serveur | Erreur interne Strapi |

### 17.2 Structure d'erreur Strapi v5

```json
{
  "data": null,
  "error": {
    "status": 403,
    "name": "ForbiddenError",
    "message": "Forbidden",
    "details": {}
  }
}
```

### 17.3 Erreurs de validation

```json
{
  "data": null,
  "error": {
    "status": 400,
    "name": "ValidationError",
    "message": "title must be at least 5 characters",
    "details": {
      "errors": [
        {
          "path": ["title"],
          "message": "title must be at least 5 characters",
          "name": "ValidationError"
        }
      ]
    }
  }
}
```

---

## 18. Exemples cURL complets

### Récupérer les 5 articles à la une

```bash
curl -s "https://srv1603650.hstgr.cloud:1338/api/articles\
?filters[isFeatured][\$eq]=true\
&sort=publishedAt:desc\
&pagination[limit]=5\
&fields[0]=title&fields[1]=slug&fields[2]=excerpt&fields[3]=isPremium&fields[4]=publishedAt\
&populate[coverImage][fields][0]=url\
&populate[author][fields][0]=name\
&populate[category][fields][0]=name&populate[category][fields][1]=slug" \
| jq '.data[] | {title: .title, slug: .slug, isPremium: .isPremium}'
```

### Récupérer un article par slug

```bash
curl -s "https://srv1603650.hstgr.cloud:1338/api/articles\
?filters[slug][\$eq]=mon-article-slug\
&populate=author,category,rubric,coverImage\
&pagination[limit]=1" \
| jq '.data[0]'
```

### Récupérer la dernière édition du kiosque

```bash
curl -s "https://srv1603650.hstgr.cloud:1338/api/kiosque-editions\
?sort=publicationDate:desc\
&pagination[limit]=1\
&populate[coverImage][fields][0]=url\
&populate[pdfFile][fields][0]=url&populate[pdfFile][fields][1]=size" \
| jq '.data[0]'
```

### Se connecter et récupérer le profil

```bash
# Connexion
TOKEN=$(curl -s -X POST "https://srv1603650.hstgr.cloud:1338/api/auth/local" \
  -H "Content-Type: application/json" \
  -d '{"identifier":"user@example.com","password":"motdepasse"}' \
  | jq -r '.jwt')

# Profil
curl -s "https://srv1603650.hstgr.cloud:1338/api/users/me" \
  -H "Authorization: Bearer $TOKEN" | jq .
```

### Plans d'abonnement actifs

```bash
curl -s "https://srv1603650.hstgr.cloud:1338/api/subscription-plans\
?filters[isActive][\$eq]=true\
&sort=price:asc" | jq '.data[] | {name: .name, price: .price, duration: .duration}'
```

---

*Référence* : CT-DOC-DEV-003 | *Dernière mise à jour* : Mai 2026 | *Backend* : Strapi v5.46.0
