# Spécification API Backend — Cameroon Tribune Numérique

**Référence** : CT-DOC-DEV-005  
**Version** : 1.0  
**Date** : Mai 2026  
**Backend** : Strapi v5.46.0 · MySQL 8.0 · Node.js 20 · Port 1337 (interne) / 1338 (externe HTTPS)

---

## Table des matières

1. [Architecture du backend](#1-architecture-du-backend)
2. [Sécurité & Middlewares](#2-sécurité--middlewares)
3. [Authentification & JWT](#3-authentification--jwt)
4. [Permissions par rôle](#4-permissions-par-rôle)
5. [Schémas des content types](#5-schémas-des-content-types)
6. [Payloads — Requêtes d'écriture](#6-payloads--requêtes-décriture)
7. [Réponses JSON — Exemples complets](#7-réponses-json--exemples-complets)
8. [Règles métier & Validations](#8-règles-métier--validations)
9. [Gestion des erreurs](#9-gestion-des-erreurs)
10. [Upload & Médias](#10-upload--médias)
11. [Configuration de l'API REST](#11-configuration-de-lapi-rest)
12. [Configuration base de données](#12-configuration-base-de-données)
13. [Matrice de permissions détaillée](#13-matrice-de-permissions-détaillée)

---

## 1. Architecture du backend

### 1.1 Stack

| Composant | Version | Rôle |
|---|---|---|
| Strapi | 5.46.0 | Framework CMS headless |
| Node.js | 20 LTS | Runtime |
| MySQL2 | 3.20.0 | Base de données production |
| SQLite | — | Base de données développement |
| CKEditor | GPL | Éditeur de texte riche |

### 1.2 Points d'entrée

| Environnement | URL | Usage |
|---|---|---|
| API publique externe | `https://srv1603650.hstgr.cloud:1338` | Frontend navigateur |
| API Docker interne | `http://strapi-journal-numerique:1337` | Next.js server-side |
| Admin panel | `https://srv1603650.hstgr.cloud:1338/admin` | Rédacteurs, administrateurs |
| Développement local | `http://localhost:1337` | — |

### 1.3 Structure du projet

```
strapi-journal-numerique/src/
├── api/                        # 21 content types
│   ├── article/
│   │   ├── content-types/article/schema.json
│   │   ├── controllers/article.ts  ← factory par défaut
│   │   ├── routes/article.ts       ← factory par défaut
│   │   └── services/article.ts     ← factory par défaut
│   └── ... (20 autres types)
├── extensions/                 # Vide — prêt pour extensions futures
└── index.ts                    # register() et bootstrap() vides

strapi-journal-numerique/config/
├── api.ts          # Limites REST (defaultLimit 25, maxLimit 100)
├── database.ts     # Connexion MySQL/SQLite
├── middlewares.ts  # Stack sécurité + CORS + CSP
├── plugins.ts      # CKEditor
└── server.ts       # Hôte 0.0.0.0, port 1337
```

> **Important** : Tous les contrôleurs et services utilisent les **factories par défaut** de Strapi. Aucune logique métier personnalisée n'est implémentée au niveau API. La logique paywall, le contrôle d'abonnement et les redirections d'authentification sont entièrement gérés **côté frontend Next.js**.

### 1.4 Contenus avec Draft & Publish

| Content type | Draft & Publish | Raison |
|---|---|---|
| **Article** | ✅ Activé | Workflow éditorial (brouillon → révision → publié) |
| Tous les autres | ❌ Désactivé | Données opérationnelles — publiées immédiatement |

---

## 2. Sécurité & Middlewares

### 2.1 Stack middleware (`config/middlewares.ts`)

```typescript
[
  'strapi::logger',      // Logs des requêtes HTTP
  'strapi::errors',      // Normalisation des erreurs
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'script-src':  ["'self'", 'https://cdn.ckeditor.com'],
          'connect-src': ["'self'", 'https://proxy-event.ckeditor.com'],
          'img-src':     ["'self'", 'data:', 'blob:', 'market-assets.strapi.io'],
          'media-src':   ["'self'", 'data:', 'blob:'],
        },
      },
    },
  },
  'strapi::cors',        // Contrôle des origines autorisées
  'strapi::poweredBy',   // Header X-Powered-By
  'strapi::query',       // Parsing query string
  'strapi::body',        // Parsing JSON/multipart
  'strapi::session',     // Sessions (admin uniquement)
  'strapi::favicon',
  'strapi::public',      // Fichiers statiques
]
```

### 2.2 CORS

Configuration dans `config/middlewares.ts`. En production, les origines autorisées sont :

```
https://srv1603650.hstgr.cloud:444    ← next-journal-numerique (editorial)
https://srv1603650.hstgr.cloud        ← Racine VPS
https://srv1603650.hstgr.cloud:443   ← Site abonnement
```

### 2.3 Content Security Policy

La CSP autorise :
- **`script-src`** : `'self'` + CDN CKEditor (éditeur admin)
- **`img-src`** : `'self'`, `data:`, `blob:` (aperçu images upload)
- Toutes autres sources de scripts : bloquées

### 2.4 Headers de sécurité Strapi par défaut

Strapi v5 applique automatiquement via `strapi::security` :

| Header | Valeur |
|---|---|
| `X-Frame-Options` | `SAMEORIGIN` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `no-referrer` |
| `X-DNS-Prefetch-Control` | `off` |
| `X-Download-Options` | `noopen` |

### 2.5 HTTPS / TLS

Terminaison TLS assurée par **Nginx** en amont. Strapi lui-même écoute en HTTP sur le port 1337, dans le réseau Docker privé `journal-numerique-net`. Le port 1338 sur le VPS est le port Nginx qui proxifie vers Strapi.

```
Client HTTPS:1338 → Nginx (TLS termination) → Strapi HTTP:1337
```

---

## 3. Authentification & JWT

### 3.1 Système

Strapi utilise son plugin intégré **Users & Permissions** avec JWT (JSON Web Token).

| Paramètre | Valeur |
|---|---|
| Algorithme | HS256 |
| Durée de validité | 30 jours (configurable) |
| Secret | Variable `JWT_SECRET` (`.env`) |
| Transmission | Header `Authorization: Bearer {token}` |

### 3.2 Flux d'authentification

```
POST /api/auth/local
  ↓
Strapi vérifie identifier + password
  ↓
Génère JWT signé avec JWT_SECRET
  ↓
Retourne { jwt, user }
  ↓
Client stocke le JWT (cookie HttpOnly ou localStorage)
  ↓
Chaque requête protégée : Authorization: Bearer {jwt}
  ↓
Strapi valide la signature + expiration
  ↓
Récupère l'utilisateur → vérifie ses permissions de rôle
```

### 3.3 Endpoints d'authentification

#### Connexion

```
POST /api/auth/local
Content-Type: application/json

{
  "identifier": "user@example.com",   // email ou username
  "password": "motdepasse"
}
```

**Réponse 200 :**
```json
{
  "jwt": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "documentId": "usr1doc2id3",
    "username": "jean.dupont",
    "email": "jean.dupont@example.com",
    "provider": "local",
    "confirmed": true,
    "blocked": false,
    "role": {
      "id": 1,
      "name": "Authenticated",
      "type": "authenticated"
    }
  }
}
```

**Réponse 400 :**
```json
{
  "data": null,
  "error": {
    "status": 400,
    "name": "ValidationError",
    "message": "Invalid identifier or password",
    "details": {}
  }
}
```

#### Inscription

```
POST /api/auth/local/register
Content-Type: application/json

{
  "username": "jean.dupont",
  "email": "jean.dupont@example.com",
  "password": "MotDeP@sse2026"
}
```

**Réponse 200 :** Identique à `/api/auth/local`

**Réponse 400 (email déjà utilisé) :**
```json
{
  "data": null,
  "error": {
    "status": 400,
    "name": "ApplicationError",
    "message": "Email is already taken"
  }
}
```

#### Profil utilisateur courant

```
GET /api/users/me
Authorization: Bearer {jwt}
```

**Réponse 200 :**
```json
{
  "id": 1,
  "documentId": "usr1doc2id3",
  "username": "jean.dupont",
  "email": "jean.dupont@example.com",
  "provider": "local",
  "confirmed": true,
  "blocked": false,
  "createdAt": "2026-01-15T08:00:00.000Z",
  "updatedAt": "2026-05-10T14:32:00.000Z"
}
```

**Réponse 401 (pas de JWT) :**
```json
{
  "data": null,
  "error": {
    "status": 401,
    "name": "UnauthorizedError",
    "message": "Missing or invalid credentials"
  }
}
```

#### Mot de passe oublié

```
POST /api/auth/forgot-password
Content-Type: application/json

{ "email": "user@example.com" }
```

**Réponse 200 :**
```json
{ "ok": true }
```

#### Réinitialisation mot de passe

```
POST /api/auth/reset-password
Content-Type: application/json

{
  "code": "token_recu_par_email",
  "password": "NouveauMotDePasse2026",
  "passwordConfirmation": "NouveauMotDePasse2026"
}
```

---

## 4. Permissions par rôle

### 4.1 Rôles Strapi

| Rôle | Identifiant | Description |
|---|---|---|
| **Public** | `public` | Requêtes sans authentification |
| **Authenticated** | `authenticated` | Utilisateurs connectés |
| **Admin** | *(panel)* | Accès complet via admin panel |

> Les permissions sont configurées dans l'admin Strapi : **Settings → Roles & Permissions**.

### 4.2 Rôle Public — Permissions recommandées

Le rôle **Public** peut lire les contenus publiés sans JWT.

| Content type | `find` | `findOne` | `create` | `update` | `delete` |
|---|---|---|---|---|---|
| Article | ✅ | ✅ | ❌ | ❌ | ❌ |
| Author | ✅ | ✅ | ❌ | ❌ | ❌ |
| Category | ✅ | ✅ | ❌ | ❌ | ❌ |
| Rubric | ✅ | ✅ | ❌ | ❌ | ❌ |
| Breaking News | ✅ | ✅ | ❌ | ❌ | ❌ |
| Kiosque Edition | ✅ | ✅ | ❌ | ❌ | ❌ |
| Government Personality | ✅ | ✅ | ❌ | ❌ | ❌ |
| Government Mandate | ✅ | ✅ | ❌ | ❌ | ❌ |
| Government Function | ✅ | ✅ | ❌ | ❌ | ❌ |
| Government Event | ✅ | ✅ | ❌ | ❌ | ❌ |
| Personality | ✅ | ✅ | ❌ | ❌ | ❌ |
| Fact Check | ✅ | ✅ | ❌ | ❌ | ❌ |
| Multimedia Item | ✅ | ✅ | ❌ | ❌ | ❌ |
| Job | ✅ | ✅ | ❌ | ❌ | ❌ |
| Tender | ✅ | ✅ | ❌ | ❌ | ❌ |
| Subscription Plan | ✅ | ✅ | ❌ | ❌ | ❌ |
| Institutional Page | ✅ | ✅ | ❌ | ❌ | ❌ |
| Global (single) | ✅ | — | ❌ | ❌ | ❌ |
| About (single) | ✅ | — | ❌ | ❌ | ❌ |
| Promo Code | ✅ | ❌ | ❌ | ❌ | ❌ |
| Ad Package | ✅ | ✅ | ❌ | ❌ | ❌ |

> **Note Promo Code** : `find` autorisé uniquement pour la recherche par `filters[code][$eq]=XXX`. Le `findOne` par documentId est bloqué pour éviter l'exposition d'informations.

### 4.3 Rôle Authenticated — Permissions supplémentaires

| Content type | Permissions supplémentaires |
|---|---|
| Article | Même que Public + possibilité future de `create` (si rédacteur) |
| Promo Code | `findOne` autorisé |
| Users/Me | `GET /api/users/me` |

### 4.4 Rôle Admin (panel uniquement)

L'admin Strapi dispose d'un accès complet à tous les content types via l'interface d'administration :
- CRUD complet sur tous les types
- Gestion des utilisateurs et rôles
- Configuration des permissions
- Upload de médias
- Gestion des workflows draft/publish (pour Article)

---

## 5. Schémas des content types

### 5.1 Article

```json
{
  "kind": "collectionType",
  "collectionName": "articles",
  "options": { "draftAndPublish": true },
  "attributes": {
    "title":         { "type": "string", "required": true },
    "slug":          { "type": "uid", "targetField": "title", "required": true },
    "subtitle":      { "type": "string" },
    "description":   { "type": "text", "maxLength": 280 },
    "cover":         { "type": "media", "allowedTypes": ["images","files","videos"] },
    "imageCaption":  { "type": "string" },
    "imageUrl":      { "type": "string" },
    "body":          { "type": "customField", "customField": "plugin::ckeditor5.CKEditor" },
    "author":        { "type": "relation", "relation": "manyToOne", "target": "api::author.author" },
    "category":      { "type": "relation", "relation": "manyToOne", "target": "api::category.category" },
    "rubric":        { "type": "relation", "relation": "manyToOne", "target": "api::rubric.rubric" },
    "subRubric":     { "type": "string" },
    "isPremium":     { "type": "boolean", "default": false },
    "isSponsored":   { "type": "boolean", "default": false },
    "isBreaking":    { "type": "boolean", "default": false },
    "isFeatured":    { "type": "boolean", "default": false },
    "readTime":      { "type": "integer" },
    "views":         { "type": "integer", "default": 0 },
    "tags":          { "type": "json" },
    "publishedDate": { "type": "datetime" },
    "blocks": {
      "type": "dynamiczone",
      "components": ["blocks.media", "blocks.quote", "blocks.rich-text", "blocks.slider"]
    }
  }
}
```

### 5.2 KiosqueEdition

```json
{
  "kind": "collectionType",
  "collectionName": "kiosque_editions",
  "options": { "draftAndPublish": false },
  "attributes": {
    "editionId":     { "type": "string", "required": true, "unique": true },
    "editionNumber": { "type": "integer", "required": true, "unique": true },
    "publication":   { "type": "string", "default": "Cameroon Tribune" },
    "publishDate":   { "type": "date" },
    "pages":         { "type": "integer", "default": 32 },
    "price":         { "type": "decimal", "default": 400 },
    "fileSize":      { "type": "decimal" },
    "isPremium":     { "type": "boolean", "default": true },
    "coverImage":    { "type": "media", "allowedTypes": ["images"] },
    "cover":         { "type": "media", "allowedTypes": ["images"] },
    "pdf":           { "type": "media", "allowedTypes": ["files"] }
  }
}
```

### 5.3 BreakingNews

```json
{
  "kind": "collectionType",
  "collectionName": "breaking_news_items",
  "options": { "draftAndPublish": false },
  "attributes": {
    "text":          { "type": "string", "required": true },
    "link":          { "type": "string" },
    "level":         { "type": "enumeration", "enum": ["minor","info","major","urgent"], "default": "info" },
    "isActive":      { "type": "boolean", "default": true },
    "order":         { "type": "integer", "default": 0 },
    "publishedDate": { "type": "datetime" }
  }
}
```

### 5.4 SubscriptionPlan

```json
{
  "kind": "collectionType",
  "collectionName": "subscription_plans",
  "options": { "draftAndPublish": false },
  "attributes": {
    "code":           { "type": "string", "required": true, "unique": true },
    "name":           { "type": "string", "required": true, "unique": true },
    "tagline":        { "type": "string" },
    "description":    { "type": "text" },
    "icon":           { "type": "string" },
    "color":          { "type": "string" },
    "bgLight":        { "type": "string" },
    "highlights":     { "type": "json" },
    "pricingUnit":    { "type": "decimal" },
    "pricingMonthly": { "type": "decimal" },
    "pricingSemester":{ "type": "decimal" },
    "pricingAnnual":  { "type": "decimal" },
    "type":           { "type": "enumeration", "enum": ["individual","team","corporate"], "default": "individual" },
    "maxUsers":       { "type": "integer", "default": 1 },
    "popular":        { "type": "boolean", "default": false },
    "order":          { "type": "integer", "default": 0 }
  }
}
```

### 5.5 PromoCode

```json
{
  "kind": "collectionType",
  "collectionName": "promo_codes",
  "options": { "draftAndPublish": false },
  "attributes": {
    "code":            { "type": "string", "required": true, "unique": true },
    "discountPercent": { "type": "decimal" },
    "description":     { "type": "text" },
    "isActive":        { "type": "boolean", "default": true },
    "scope":           { "type": "enumeration", "enum": ["all","first-period","annual-only"], "default": "all" },
    "validUntil":      { "type": "date" }
  }
}
```

### 5.6 Job

```json
{
  "kind": "collectionType",
  "collectionName": "jobs",
  "options": { "draftAndPublish": false },
  "attributes": {
    "jobCode":      { "type": "string", "required": true, "unique": true },
    "title":        { "type": "string", "required": true },
    "slug":         { "type": "uid", "targetField": "title" },
    "company":      { "type": "string", "required": true },
    "companyLogo":  { "type": "media", "allowedTypes": ["images"] },
    "location":     { "type": "string" },
    "type":         { "type": "enumeration", "enum": ["CDI","CDD","Stage","Consultant","Freelance"], "default": "CDI" },
    "sector":       { "type": "string" },
    "publishDate":  { "type": "date" },
    "deadline":     { "type": "date" },
    "experience":   { "type": "string" },
    "salary":       { "type": "string" },
    "description":  { "type": "richtext" },
    "tasks":        { "type": "richtext" },
    "requirements": { "type": "richtext" },
    "benefits":     { "type": "json" },
    "email":        { "type": "email" },
    "featured":     { "type": "boolean", "default": false },
    "isPremium":    { "type": "boolean", "default": false }
  }
}
```

### 5.7 Tender (Appels d'offres)

```json
{
  "kind": "collectionType",
  "collectionName": "tenders",
  "options": { "draftAndPublish": false },
  "attributes": {
    "reference":       { "type": "string", "required": true, "unique": true },
    "title":           { "type": "string", "required": true },
    "slug":            { "type": "uid", "targetField": "title" },
    "issuer":          { "type": "string" },
    "sector":          { "type": "string" },
    "location":        { "type": "string" },
    "publishDate":     { "type": "date" },
    "deadline":        { "type": "date" },
    "estimatedAmount": { "type": "decimal" },
    "description":     { "type": "richtext" },
    "documentsUrl":    { "type": "string" },
    "contactEmail":    { "type": "email" },
    "document":        { "type": "media", "allowedTypes": ["files"] },
    "isPremium":       { "type": "boolean", "default": false }
  }
}
```

### 5.8 GovernmentPersonality

```json
{
  "kind": "collectionType",
  "collectionName": "government_personalities",
  "options": { "draftAndPublish": false },
  "attributes": {
    "name":                 { "type": "string", "required": true },
    "slug":                 { "type": "uid", "targetField": "name" },
    "function":             { "type": "string" },
    "institution":          { "type": "string" },
    "branch":               {
      "type": "enumeration",
      "enum": ["presidence","primature","ministeres","assemblee","senat","judiciaire","regional"],
      "default": "ministeres"
    },
    "badge":                { "type": "string" },
    "badgeColor":           { "type": "string" },
    "category":             {
      "type": "enumeration",
      "enum": ["politique","economie","international","societe","sports","culture"],
      "default": "politique"
    },
    "photo":                { "type": "media", "allowedTypes": ["images"] },
    "avatar":               { "type": "media", "allowedTypes": ["images"] },
    "birthDate":            { "type": "date" },
    "birthPlace":           { "type": "string" },
    "nationality":          { "type": "string" },
    "bio":                  { "type": "richtext" },
    "tags":                 { "type": "json" },
    "articlesCount":        { "type": "integer" },
    "views":                { "type": "integer", "default": 0 },
    "relatedArticleSlugs":  { "type": "json" }
  }
}
```

### 5.9 GovernmentMandate

```json
{
  "kind": "collectionType",
  "collectionName": "government_mandates",
  "options": { "draftAndPublish": false },
  "attributes": {
    "mandateId":          { "type": "string", "required": true, "unique": true },
    "startDate":          { "type": "date", "required": true },
    "endDate":            { "type": "date" },
    "startLabel":         { "type": "string" },
    "endLabel":           { "type": "string" },
    "context":            { "type": "text" },
    "isCurrent":          { "type": "boolean", "default": false },
    "governmentFunction": { "type": "relation", "relation": "manyToOne", "target": "api::government-function.government-function" },
    "personality":        { "type": "relation", "relation": "manyToOne", "target": "api::government-personality.government-personality" },
    "event":              { "type": "relation", "relation": "manyToOne", "target": "api::government-event.government-event" }
  }
}
```

### 5.10 Author

```json
{
  "kind": "collectionType",
  "collectionName": "authors",
  "options": { "draftAndPublish": false },
  "attributes": {
    "name":     { "type": "string", "required": true },
    "slug":     { "type": "uid", "targetField": "name" },
    "email":    { "type": "email" },
    "bio":      { "type": "richtext" },
    "initials": { "type": "string" },
    "avatar":   { "type": "media", "allowedTypes": ["images"] },
    "articles": { "type": "relation", "relation": "oneToMany", "target": "api::article.article", "mappedBy": "author" }
  }
}
```

### 5.11 Rubric

```json
{
  "kind": "collectionType",
  "collectionName": "rubrics",
  "options": { "draftAndPublish": false },
  "attributes": {
    "slug":                 { "type": "string", "required": true },
    "title":                { "type": "string", "required": true },
    "shortDescription":     { "type": "string" },
    "longDescription":      { "type": "text" },
    "colorPrimary":         { "type": "string" },
    "colorSecondary":       { "type": "string" },
    "colorAccent":          { "type": "string" },
    "colorBackground":      { "type": "string" },
    "colorText":            { "type": "string" },
    "heroStyle": {
      "type": "enumeration",
      "enum": ["institutional","immersive","dynamic","data-driven","visual","timeline"]
    },
    "newsletterTitle":       { "type": "string" },
    "newsletterDescription": { "type": "string" },
    "subRubrics":            { "type": "json" },
    "topArticles":           { "type": "json" },
    "order":                 { "type": "integer", "default": 0 },
    "articles":              { "type": "relation", "relation": "oneToMany", "target": "api::article.article", "mappedBy": "rubric" }
  }
}
```

### 5.12 FactCheck

```json
{
  "kind": "collectionType",
  "collectionName": "fact_checks",
  "options": { "draftAndPublish": false },
  "attributes": {
    "claim":         { "type": "string", "required": true },
    "slug":          { "type": "uid", "targetField": "claim" },
    "verdict":       {
      "type": "enumeration",
      "enum": ["vrai","faux","trompeur","en-contexte","non-verifie"]
    },
    "sources":       { "type": "json" },
    "summary":       { "type": "text" },
    "explanation":   { "type": "richtext" },
    "publishedDate": { "type": "datetime" },
    "tags":          { "type": "json" },
    "image":         { "type": "media", "allowedTypes": ["images"] }
  }
}
```

### 5.13 MultimediaItem

```json
{
  "kind": "collectionType",
  "collectionName": "multimedia_items",
  "options": { "draftAndPublish": false },
  "attributes": {
    "title":         { "type": "string", "required": true },
    "slug":          { "type": "uid", "targetField": "title" },
    "type":          {
      "type": "enumeration",
      "enum": ["video","podcast","gallery","infographic","live"],
      "default": "video"
    },
    "category":      { "type": "string" },
    "mediaUrl":      { "type": "string" },
    "thumbnail":     { "type": "string" },
    "thumbnailMedia":{ "type": "media", "allowedTypes": ["images"] },
    "duration":      { "type": "string" },
    "description":   { "type": "richtext" },
    "publishedDate": { "type": "datetime" },
    "views":         { "type": "integer", "default": 0 },
    "isFeatured":    { "type": "boolean", "default": false },
    "sourceLabel":   { "type": "string" },
    "tags":          { "type": "json" }
  }
}
```

### 5.14 AdPackage

```json
{
  "kind": "collectionType",
  "collectionName": "ad_packages",
  "options": { "draftAndPublish": false },
  "attributes": {
    "code":            { "type": "string", "required": true, "unique": true },
    "name":            { "type": "string", "required": true, "unique": true },
    "placement":       { "type": "string" },
    "placementKey":    { "type": "string" },
    "format":          { "type": "string" },
    "description":     { "type": "text" },
    "pricingMonthly":  { "type": "decimal" },
    "pricingWeekly":   { "type": "decimal" },
    "cpm":             { "type": "decimal" },
    "audience":        { "type": "text" },
    "isPremium":       { "type": "boolean", "default": false },
    "order":           { "type": "integer", "default": 0 },
    "isActive":        { "type": "boolean", "default": true },
    "advertiser":      { "type": "string" },
    "headline":        { "type": "string" },
    "body":            { "type": "text" },
    "ctaLabel":        { "type": "string" },
    "ctaUrl":          { "type": "string" },
    "imageUrl":        { "type": "string" },
    "backgroundColor": { "type": "string" },
    "textColor":       { "type": "string" },
    "startsAt":        { "type": "datetime" },
    "endsAt":          { "type": "datetime" },
    "impressions":     { "type": "integer" }
  }
}
```

---

## 6. Payloads — Requêtes d'écriture

### 6.1 Créer un article (admin)

```
POST /api/articles
Authorization: Bearer {admin-jwt}
Content-Type: application/json
```

```json
{
  "data": {
    "title": "Le Cameroun renforce ses exportations agricoles",
    "slug": "cameroun-renforce-exportations-agricoles",
    "subtitle": "Un accord signé avec l'Union Européenne",
    "description": "Le gouvernement camerounais a annoncé un accord majeur...",
    "body": "<p>Contenu HTML de l'article généré par CKEditor...</p>",
    "author": "au1th0r456789",
    "category": "ca7te9go0ry12",
    "rubric": "ru8br1c234567",
    "subRubric": "Agro-industrie",
    "isPremium": false,
    "isFeatured": true,
    "isBreaking": false,
    "isSponsored": false,
    "readTime": 5,
    "tags": ["agriculture", "exportation", "UE", "économie"],
    "publishedDate": "2026-05-25T08:00:00.000Z"
  }
}
```

> **Note** : Les champs `author`, `category`, `rubric` acceptent le `documentId` (string UUID Strapi v5).

### 6.2 Publier un article (workflow draft → published)

```
PUT /api/articles/{documentId}
Authorization: Bearer {admin-jwt}
Content-Type: application/json

{
  "data": {
    "publishedAt": "2026-05-25T08:00:00.000Z"
  }
}
```

Pour dépublier (remettre en brouillon) :

```json
{
  "data": {
    "publishedAt": null
  }
}
```

### 6.3 Créer une édition Kiosque

```
POST /api/kiosque-editions
Authorization: Bearer {admin-jwt}
Content-Type: application/json

{
  "data": {
    "editionId": "CT-2026-05-25",
    "editionNumber": 12451,
    "publication": "Cameroon Tribune",
    "publishDate": "2026-05-25",
    "pages": 32,
    "price": 400,
    "isPremium": true
  }
}
```

> Après création, uploader la couverture et le PDF via `POST /api/upload` puis mettre à jour les champs `coverImage` et `pdf` avec les IDs des fichiers uploadés.

### 6.4 Créer un breaking news

```
POST /api/breaking-newses
Authorization: Bearer {admin-jwt}
Content-Type: application/json

{
  "data": {
    "text": "Conseil des ministres ce soir : 12 nominations annoncées",
    "link": "/articles/conseil-ministres-nominations",
    "level": "major",
    "isActive": true,
    "order": 1,
    "publishedDate": "2026-05-25T17:30:00.000Z"
  }
}
```

**Niveaux de breaking news :**

| Niveau | Usage | Affichage suggéré |
|---|---|---|
| `minor` | Information de moindre importance | Texte normal |
| `info` | Information courante | Texte standard (défaut) |
| `major` | Événement significatif | Texte gras |
| `urgent` | Urgence nationale | Texte rouge, clignotement |

### 6.5 Mettre à jour les vues d'un article

```
PUT /api/articles/{documentId}
Authorization: Bearer {jwt}
Content-Type: application/json

{
  "data": {
    "views": 1247
  }
}
```

### 6.6 Créer une offre d'emploi

```
POST /api/jobs
Authorization: Bearer {admin-jwt}
Content-Type: application/json

{
  "data": {
    "jobCode": "JOB-2026-0541",
    "title": "Développeur Full Stack Node.js/React",
    "slug": "developpeur-full-stack-nodejs-react",
    "company": "CAMTEL",
    "location": "Yaoundé",
    "type": "CDI",
    "sector": "Télécommunications",
    "publishDate": "2026-05-25",
    "deadline": "2026-06-20",
    "experience": "3-5 ans",
    "salary": "500 000 – 800 000 FCFA/mois",
    "description": "<p>Description du poste...</p>",
    "requirements": "<p>Prérequis...</p>",
    "benefits": ["Assurance maladie", "Prime de rendement", "Téléphone de service"],
    "email": "rh@camtel.cm",
    "featured": true,
    "isPremium": false
  }
}
```

### 6.7 Créer un appel d'offres

```
POST /api/tenders
Authorization: Bearer {admin-jwt}
Content-Type: application/json

{
  "data": {
    "reference": "MINTP/DAO/2026/0089",
    "title": "Construction de 50 km de route en zone rurale",
    "slug": "construction-50km-route-zone-rurale",
    "issuer": "Ministère des Travaux Publics",
    "sector": "Travaux",
    "location": "Région du Centre",
    "publishDate": "2026-05-25",
    "deadline": "2026-06-30",
    "estimatedAmount": 2500000000,
    "description": "<p>Description de l'appel d'offres...</p>",
    "documentsUrl": "https://mintp.gov.cm/dao/0089",
    "contactEmail": "dao@mintp.gov.cm",
    "isPremium": false
  }
}
```

### 6.8 Créer un mandat gouvernemental

```
POST /api/government-mandates
Authorization: Bearer {admin-jwt}
Content-Type: application/json

{
  "data": {
    "mandateId": "MAND-2026-0234",
    "startDate": "2026-05-20",
    "endDate": null,
    "startLabel": "Nommé par décret du 20 mai 2026",
    "context": "Suite au remaniement ministériel du 20 mai 2026",
    "isCurrent": true,
    "governmentFunction": "fn1c2t3i4on5",
    "personality": "gp0ers5on6789",
    "event": "ev1nt2id3456"
  }
}
```

---

## 7. Réponses JSON — Exemples complets

### 7.1 Article (réponse complète avec populate)

```
GET /api/articles?filters[slug][$eq]=cameroun-renforce-exportations
&populate[author][fields][0]=name&populate[author][fields][1]=slug&populate[author][fields][2]=avatar
&populate[category][fields][0]=name&populate[category][fields][1]=slug
&populate[rubric][fields][0]=title&populate[rubric][fields][1]=slug
&populate[cover][fields][0]=url&populate[cover][fields][1]=alternativeText
&pagination[limit]=1
```

```json
{
  "data": [
    {
      "id": 247,
      "documentId": "qr9st2uv5wx8yz01",
      "title": "Le Cameroun renforce ses exportations agricoles",
      "slug": "cameroun-renforce-exportations-agricoles",
      "subtitle": "Un accord signé avec l'Union Européenne",
      "description": "Le gouvernement camerounais a annoncé un accord majeur...",
      "body": "<p>Contenu complet de l'article...</p>",
      "imageCaption": null,
      "imageUrl": null,
      "isPremium": false,
      "isSponsored": false,
      "isBreaking": false,
      "isFeatured": true,
      "readTime": 5,
      "views": 1247,
      "tags": ["agriculture", "exportation", "UE", "économie"],
      "publishedDate": "2026-05-25T08:00:00.000Z",
      "subRubric": "Agro-industrie",
      "createdAt": "2026-05-24T18:45:00.000Z",
      "updatedAt": "2026-05-25T07:58:00.000Z",
      "publishedAt": "2026-05-25T08:00:00.000Z",
      "author": {
        "id": 3,
        "documentId": "au1th0r456789",
        "name": "Marie Fotso",
        "slug": "marie-fotso",
        "avatar": {
          "id": 45,
          "url": "/uploads/marie_fotso_avatar.jpg",
          "alternativeText": "Marie Fotso"
        }
      },
      "category": {
        "id": 8,
        "documentId": "ca7te9go0ry12",
        "name": "Économie",
        "slug": "economie"
      },
      "rubric": {
        "id": 2,
        "documentId": "ru8br1c234567",
        "title": "Actualité",
        "slug": "actualite"
      },
      "cover": {
        "id": 312,
        "url": "/uploads/cameroun_exportations_cover.jpg",
        "alternativeText": "Signature accord UE-Cameroun"
      },
      "blocks": []
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "pageSize": 1,
      "pageCount": 1,
      "total": 1
    }
  }
}
```

### 7.2 KiosqueEdition (réponse complète)

```json
{
  "data": {
    "id": 150,
    "documentId": "ki0sq1ue234567",
    "editionId": "CT-2026-05-25",
    "editionNumber": 12451,
    "publication": "Cameroon Tribune",
    "publishDate": "2026-05-25",
    "pages": 32,
    "price": 400,
    "fileSize": 4.7,
    "isPremium": true,
    "createdAt": "2026-05-24T20:00:00.000Z",
    "updatedAt": "2026-05-25T06:30:00.000Z",
    "coverImage": {
      "id": 401,
      "documentId": "med1ia2id3456",
      "name": "ct_20260525_cover.jpg",
      "alternativeText": "Couverture CT 25 mai 2026",
      "url": "/uploads/ct_20260525_cover.jpg",
      "width": 800,
      "height": 1131,
      "formats": {
        "thumbnail": { "url": "/uploads/thumbnail_ct_20260525_cover.jpg", "width": 176, "height": 249 },
        "small":     { "url": "/uploads/small_ct_20260525_cover.jpg", "width": 353, "height": 500 }
      },
      "mime": "image/jpeg",
      "size": 312.4
    },
    "pdf": {
      "id": 402,
      "documentId": "pdf1fi2le3456",
      "name": "ct_20260525.pdf",
      "url": "/uploads/ct_20260525.pdf",
      "mime": "application/pdf",
      "size": 4812.5
    }
  },
  "meta": {}
}
```

### 7.3 BreakingNews (liste active)

```json
{
  "data": [
    {
      "id": 89,
      "documentId": "bn1re2ak3ing",
      "text": "Conseil des ministres ce soir : 12 nominations annoncées",
      "link": "/articles/conseil-ministres-nominations",
      "level": "major",
      "isActive": true,
      "order": 1,
      "publishedDate": "2026-05-25T17:30:00.000Z",
      "createdAt": "2026-05-25T17:28:00.000Z",
      "updatedAt": "2026-05-25T17:28:00.000Z"
    }
  ],
  "meta": {
    "pagination": { "page": 1, "pageSize": 25, "pageCount": 1, "total": 1 }
  }
}
```

### 7.4 SubscriptionPlan (liste)

```json
{
  "data": [
    {
      "id": 1,
      "documentId": "sp0la1n234567",
      "code": "MENSUEL",
      "name": "Abonnement Mensuel",
      "tagline": "Accès complet, sans engagement",
      "description": "Lisez tous les articles premium et le kiosque numérique",
      "icon": "📰",
      "color": "#0A8A43",
      "bgLight": "#F0FFF4",
      "highlights": [
        "Accès illimité aux articles premium",
        "Kiosque numérique complet",
        "Archives 12 mois"
      ],
      "pricingUnit": 5000,
      "pricingMonthly": 5000,
      "pricingSemester": 27000,
      "pricingAnnual": 48000,
      "type": "individual",
      "maxUsers": 1,
      "popular": false,
      "order": 1,
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z"
    }
  ],
  "meta": {
    "pagination": { "page": 1, "pageSize": 25, "pageCount": 1, "total": 3 }
  }
}
```

### 7.5 GovernmentMandate (avec populate)

```json
{
  "data": [
    {
      "id": 45,
      "documentId": "mn1da2te345678",
      "mandateId": "MAND-2026-0234",
      "startDate": "2026-05-20",
      "endDate": null,
      "startLabel": "Nommé par décret du 20 mai 2026",
      "endLabel": null,
      "context": "Suite au remaniement ministériel du 20 mai 2026",
      "isCurrent": true,
      "createdAt": "2026-05-20T15:00:00.000Z",
      "updatedAt": "2026-05-20T15:00:00.000Z",
      "personality": {
        "id": 5,
        "documentId": "gp0ers5on6789",
        "name": "Paul Atanga Nji",
        "slug": "paul-atanga-nji",
        "photo": { "url": "/uploads/paul_atanga_nji.jpg" }
      },
      "governmentFunction": {
        "id": 12,
        "documentId": "fn1c2t3i4on5",
        "title": "Ministre",
        "institution": "Ministère de l'Administration Territoriale",
        "branch": "ministeres"
      },
      "event": {
        "id": 8,
        "documentId": "ev1nt2id3456",
        "title": "Remaniement ministériel du 20 mai 2026",
        "type": "remaniement",
        "date": "2026-05-20"
      }
    }
  ]
}
```

### 7.6 PromoCode (recherche par code)

```json
{
  "data": [
    {
      "id": 7,
      "documentId": "pc0om5o678901",
      "code": "ETUDIANT2026",
      "discountPercent": 50,
      "description": "Tarif spécial étudiants — 50% de réduction",
      "isActive": true,
      "scope": "annual-only",
      "validUntil": "2026-12-31",
      "createdAt": "2026-01-15T00:00:00.000Z",
      "updatedAt": "2026-01-15T00:00:00.000Z"
    }
  ],
  "meta": { "pagination": { "page": 1, "pageSize": 1, "pageCount": 1, "total": 1 } }
}
```

---

## 8. Règles métier & Validations

### 8.1 Unicité des identifiants métier

| Content type | Champs uniques |
|---|---|
| Article | `slug` (auto-généré depuis `title`) |
| KiosqueEdition | `editionId`, `editionNumber` |
| SubscriptionPlan | `code`, `name` |
| PromoCode | `code` |
| Job | `jobCode`, `slug` |
| Tender | `reference`, `slug` |
| GovernmentMandate | `mandateId` |
| GovernmentFunction | `functionId`, `title` |
| GovernmentEvent | `eventId`, `title` (+ `date` unique ensemble) |
| AdPackage | `code`, `name` |

### 8.2 Workflow éditorial Article (Draft & Publish)

```
Brouillon (publishedAt: null)
    ↓  PUT { publishedAt: "2026-05-25T08:00:00.000Z" }
Publié  (publishedAt: non-null)
    ↓  PUT { publishedAt: null }
Brouillon (dépublication)
```

**Impact sur l'API publique :**
- `GET /api/articles` → retourne uniquement les articles avec `publishedAt !== null`
- Pour voir les brouillons : `?publicationState=preview` avec un JWT admin

### 8.3 Logique premium (côté frontend)

Strapi **ne bloque pas** l'accès au contenu premium. La restriction est appliquée par Next.js :

```
Article.isPremium === true
    ↓
Next.js vérifie le JWT dans le cookie
    ↓
GET https://abonnement-api/api/me/subscription → { isActive: true/false }
    ↓
isActive === true  → Afficher le corps complet
isActive === false → Afficher l'aperçu + paywall
```

### 8.4 Validations des champs

| Champ | Type | Règle |
|---|---|---|
| `description` (Article) | text | `maxLength: 280` |
| `price` (KiosqueEdition) | decimal | Défaut `400` |
| `pages` (KiosqueEdition) | integer | Défaut `32` |
| `views` (Article, etc.) | integer | Défaut `0`, jamais négatif |
| `order` (SubscriptionPlan, etc.) | integer | Défaut `0` |
| `isActive` (BreakingNews, PromoCode) | boolean | Défaut `true` |
| `isCurrent` (GovernmentMandate) | boolean | Défaut `false` |
| `isPremium` (KiosqueEdition) | boolean | Défaut `true` |
| `isPremium` (Job, Tender) | boolean | Défaut `false` |

### 8.5 Contraintes de relations

| Relation | Type | Impact suppression |
|---|---|---|
| Article → Author | manyToOne | Article sans auteur possible (nullable) |
| Article → Category | manyToOne | Article sans catégorie possible (nullable) |
| Article → Rubric | manyToOne | Article sans rubrique possible (nullable) |
| GovernmentMandate → Personality | manyToOne | Mandate orphelin si personality supprimée |
| GovernmentMandate → Function | manyToOne | Mandate orphelin si function supprimée |
| GovernmentMandate → Event | manyToOne | Nullable — événement optionnel |

---

## 9. Gestion des erreurs

### 9.1 Structure d'erreur standard Strapi v5

```json
{
  "data": null,
  "error": {
    "status": 400,
    "name": "ValidationError",
    "message": "title must be at least 1 character",
    "details": {
      "errors": [
        {
          "path": ["title"],
          "message": "title must be at least 1 character",
          "name": "ValidationError"
        }
      ]
    }
  }
}
```

### 9.2 Codes d'erreur par scénario

| Scénario | HTTP | `name` |
|---|---|---|
| Identifiants invalides | 400 | `ValidationError` |
| JWT manquant | 401 | `UnauthorizedError` |
| JWT expiré | 401 | `UnauthorizedError` |
| Permissions insuffisantes | 403 | `ForbiddenError` |
| Ressource introuvable | 404 | `NotFoundError` |
| Champ unique en doublon | 400 | `ValidationError` |
| Champ requis manquant | 400 | `ValidationError` |
| Erreur interne Strapi | 500 | `ApplicationError` |

### 9.3 Erreur 404 — Ressource introuvable

```json
{
  "data": null,
  "error": {
    "status": 404,
    "name": "NotFoundError",
    "message": "Not Found",
    "details": {}
  }
}
```

> **Attention** : Pour une liste vide (`filters` ne trouvant rien), Strapi retourne `200` avec `data: []` — **pas** un 404.

### 9.4 Erreur 403 — Permissions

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

**Cause fréquente** : Action non activée dans les permissions du rôle (Admin → Settings → Roles & Permissions).

### 9.5 Gestion côté client (Next.js)

```typescript
async function fetchArticle(slug: string) {
  const res = await fetch(`${STRAPI_URL}/api/articles?filters[slug][$eq]=${slug}&pagination[limit]=1`);

  if (!res.ok) {
    if (res.status === 404) notFound();
    if (res.status === 403) throw new Error('Permission refusée');
    throw new Error(`Erreur API: ${res.status}`);
  }

  const json = await res.json();

  // Liste vide → 200 mais pas d'article
  if (!json.data || json.data.length === 0) notFound();

  return json.data[0];
}
```

---

## 10. Upload & Médias

### 10.1 Endpoint d'upload

```
POST /api/upload
Authorization: Bearer {admin-jwt}
Content-Type: multipart/form-data

files: [fichier binaire]
ref: "api::article.article"          (optionnel — lie le fichier à une entité)
refId: "{documentId}"                 (optionnel)
field: "cover"                        (optionnel — champ cible)
```

**Réponse 200 :**
```json
[
  {
    "id": 312,
    "documentId": "med1ia2file456",
    "name": "cameroun_exportations.jpg",
    "alternativeText": null,
    "caption": null,
    "width": 1200,
    "height": 630,
    "formats": {
      "thumbnail": {
        "url": "/uploads/thumbnail_cameroun_exportations.jpg",
        "width": 245,
        "height": 129,
        "size": 12.4,
        "mime": "image/jpeg"
      },
      "small": {
        "url": "/uploads/small_cameroun_exportations.jpg",
        "width": 500,
        "height": 263,
        "size": 38.7,
        "mime": "image/jpeg"
      },
      "medium": {
        "url": "/uploads/medium_cameroun_exportations.jpg",
        "width": 750,
        "height": 394,
        "size": 72.1,
        "mime": "image/jpeg"
      },
      "large": {
        "url": "/uploads/large_cameroun_exportations.jpg",
        "width": 1000,
        "height": 525,
        "size": 118.3,
        "mime": "image/jpeg"
      }
    },
    "hash": "cameroun_exportations_abc123def",
    "ext": ".jpg",
    "mime": "image/jpeg",
    "size": 245.8,
    "url": "/uploads/cameroun_exportations.jpg",
    "provider": "local",
    "createdAt": "2026-05-25T08:00:00.000Z"
  }
]
```

### 10.2 Formats générés automatiquement

| Format | Largeur max | Usage |
|---|---|---|
| `thumbnail` | 245px | Miniatures, cartes compactes |
| `small` | 500px | Cartes mobiles |
| `medium` | 750px | Corps article, cartes desktop |
| `large` | 1000px | Hero images |
| Original | Variable | Images haute définition |

Pour les **PDF** et **fichiers** : aucun format secondaire généré — seul l'original est disponible.

### 10.3 Lier un media après upload

```
PUT /api/articles/{documentId}
Authorization: Bearer {admin-jwt}
Content-Type: application/json

{
  "data": {
    "cover": 312
  }
}
```

> Strapi v5 accepte l'`id` numérique du fichier pour les relations media dans les payloads de mise à jour.

### 10.4 Types MIME acceptés

| Champ | Types acceptés |
|---|---|
| Couvertures articles, photos | `images` (jpg, png, webp, gif) |
| PDF kiosque | `files` (application/pdf) |
| Vidéos multimédia | `videos` (mp4, webm) |
| Logos entreprise | `images` |
| Documents appels d'offres | `files` |

---

## 11. Configuration de l'API REST

### 11.1 Paramètres globaux (`config/api.ts`)

```typescript
const config: Core.Config.Api = {
  rest: {
    defaultLimit: 25,    // Résultats par défaut si pagination non spécifiée
    maxLimit: 100,       // Limite maximale autorisée par requête
    withCount: true,     // Inclut toujours meta.pagination.total
  },
};
```

### 11.2 Implications pratiques

- Sans paramètre `pagination`, toute liste retourne les **25 premiers** enregistrements
- Demander plus de 100 résultats en une requête est **bloqué** par Strapi
- Pour récupérer tous les enregistrements d'une collection : paginer avec `pagination[page]` ou `pagination[start]`
- `meta.pagination.total` toujours présent dans les réponses liste

### 11.3 Population par défaut

Strapi v5 **ne peuple pas** les relations par défaut. Toujours expliciter `populate` :

```
# Aucune relation retournée (par défaut)
GET /api/articles

# Relation author peuplée
GET /api/articles?populate[author][fields][0]=name

# Toutes les relations de premier niveau (déconseillé en production)
GET /api/articles?populate=*
```

---

## 12. Configuration base de données

### 12.1 Développement — SQLite

```typescript
// config/database.ts (développement)
{
  client: 'sqlite',
  connection: {
    filename: path.join(__dirname, '..', '..', '.tmp', 'data.db'),
  },
  useNullAsDefault: true,
}
```

### 12.2 Production — MySQL 8.0

```typescript
// config/database.ts (production)
{
  client: 'mysql2',
  connection: {
    host:     process.env.DATABASE_HOST,     // mysql-ct (Docker)
    port:     Number(process.env.DATABASE_PORT) || 3306,
    database: process.env.DATABASE_NAME,     // strapi_ct
    user:     process.env.DATABASE_USERNAME, // strapi_ct
    password: process.env.DATABASE_PASSWORD,
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
  },
  pool: { min: 2, max: 10 },
}
```

### 12.3 Réseau Docker

La base MySQL n'est **jamais exposée** directement. Communication interne via le réseau Docker `journal-numerique-net` :

```
next-journal-numerique  → (port 1337) → strapi-journal-numerique
                                ↓
                          (port 3306, réseau interne) → mysql-ct
```

MySQL ne publie aucun port sur l'hôte VPS.

---

## 13. Matrice de permissions détaillée

Configuration recommandée dans l'admin Strapi (**Settings → Roles & Permissions**) :

### 13.1 Rôle Public

| Collection | find | findOne | create | update | delete |
|---|---|---|---|---|---|
| Article | ✅ | ✅ | ❌ | ❌ | ❌ |
| Author | ✅ | ✅ | ❌ | ❌ | ❌ |
| Category | ✅ | ✅ | ❌ | ❌ | ❌ |
| Rubric | ✅ | ✅ | ❌ | ❌ | ❌ |
| BreakingNews | ✅ | ✅ | ❌ | ❌ | ❌ |
| KiosqueEdition | ✅ | ✅ | ❌ | ❌ | ❌ |
| GovernmentPersonality | ✅ | ✅ | ❌ | ❌ | ❌ |
| GovernmentMandate | ✅ | ✅ | ❌ | ❌ | ❌ |
| GovernmentFunction | ✅ | ✅ | ❌ | ❌ | ❌ |
| GovernmentEvent | ✅ | ✅ | ❌ | ❌ | ❌ |
| Personality | ✅ | ✅ | ❌ | ❌ | ❌ |
| FactCheck | ✅ | ✅ | ❌ | ❌ | ❌ |
| MultimediaItem | ✅ | ✅ | ❌ | ❌ | ❌ |
| Job | ✅ | ✅ | ❌ | ❌ | ❌ |
| Tender | ✅ | ✅ | ❌ | ❌ | ❌ |
| SubscriptionPlan | ✅ | ✅ | ❌ | ❌ | ❌ |
| PromoCode | ✅ (filtre code) | ❌ | ❌ | ❌ | ❌ |
| AdPackage | ✅ | ✅ | ❌ | ❌ | ❌ |
| InstitutionalPage | ✅ | ✅ | ❌ | ❌ | ❌ |
| Global (single) | ✅ | — | ❌ | ❌ | ❌ |
| About (single) | ✅ | — | ❌ | ❌ | ❌ |

### 13.2 Rôle Authenticated

Toutes les permissions du rôle Public **plus** :

| Endpoint | Permission |
|---|---|
| `GET /api/users/me` | ✅ |
| `GET /api/promo-codes/{documentId}` | ✅ |
| `PUT /api/articles/{documentId}` (views only) | ✅ (si implémenté) |

### 13.3 Rôle Admin (panel Strapi)

Accès complet à tous les content types via l'interface d'administration :
- CRUD sans restriction
- Gestion des workflows Draft & Publish
- Upload et gestion des médias
- Configuration des permissions
- Gestion des utilisateurs et rôles
- Accès aux logs et à la documentation Strapi

---

*Référence* : CT-DOC-DEV-005 | *Dernière mise à jour* : Mai 2026  
*Sources* : `strapi-journal-numerique/src/api/*/schema.json`, `strapi-journal-numerique/config/`, Strapi v5.46.0 documentation
