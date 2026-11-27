# GitHub Copilot Instructions — strapi-journal-numerique
# CT-DIGITAL-2026 — API éditoriale Cameroon Tribune

## PROJET
Strapi v5 — API REST éditoriale de Cameroon Tribune (SOPECAM).
Backend de next-journal-numerique : contenu éditorial, rubriques, auteurs, kiosque PDF, gouvernement.
Base de données MySQL 8.0. 21 types de contenu.

## STACK
- Strapi v5.46.0 — App Router, Document Service API
- TypeScript 5 — typage strict
- MySQL 8.0 — base de données principale (jamais accès direct externe)
- Node.js 18 LTS
- Docker — conteneur strapi-journal-numerique, réseau journal-numerique-net
- Cloudflare R2 — stockage médias (plugin strapi-provider-upload-aws-s3)

## ARCHITECTURE
```
src/
  api/                  → 21 types de contenu
    article/            → draftAndPublish:true (SEUL avec workflow)
    rubric/             → 8 rubriques éditoriales
    author/
    category/
    kiosque-edition/    → éditions PDF
    government-personality/
    government-function/
    government-event/
    government-mandate/
    breaking-news/      → single type
    global/             → single type
    about/ ad-package/ fact-check/ institutional-page/
    job/ multimedia-item/ personality/ promo-code/
    subscription-plan/ tender/
  admin/ components/ extensions/
  index.ts
config/
  admin.ts  api.ts  database.ts  middlewares.ts  plugins.ts  server.ts
```

## CONVENTIONS ABSOLUES

### Strapi v5 — Document Service API
- TOUJOURS utiliser Document Service : `strapi.documents("api::article.article")`
- JAMAIS Entity Service (v4) : `strapi.entityService` — API dépréciée
- documentId (UUID string) — PAS id (integer) dans les relations et URLs
- Factory defaults : controllers, services, routes auto-générés si non surchargés
- Seul `article` a `draftAndPublish: true` — les autres types sont published-only
- Lifecycle hooks dans `src/api/<type>/content-types/<type>/lifecycles.ts`

### Document Service — Patterns CRUD
```typescript
// findMany avec filtres
const articles = await strapi.documents("api::article.article").findMany({
  filters: { rubric: { documentId: rubricId }, publishedAt: { $notNull: true } },
  populate: { author: true, rubric: true, cover: true },
  sort: { publishedDate: "desc" },
  limit: 25,
});

// create
const newDoc = await strapi.documents("api::article.article").create({
  data: { title, content, publishedDate },
});

// update
await strapi.documents("api::article.article").update({
  documentId: "xxxx-uuid",
  data: { title: "Nouveau titre" },
});

// publish (article uniquement)
await strapi.documents("api::article.article").publish({ documentId: "xxxx-uuid" });
```

### Route + Controller pattern
```typescript
// controller — factory avec surcharge minimale
export default factories.createCoreController(
  "api::article.article",
  ({ strapi }) => ({
    async find(ctx) {
      const { data, meta } = await super.find(ctx);
      return { data, meta };
    },
  })
);

// route custom
export default {
  routes: [
    {
      method: "GET",
      path: "/articles/breaking",
      handler: "article.findBreaking",
      config: { auth: false },
    },
  ],
};
```

### Middleware pattern
```typescript
export default (_config: unknown, { strapi }: { strapi: Strapi.Strapi }) =>
  async (ctx: Koa.Context, next: Koa.Next) => {
    await next();
  };
```

## TYPES DE CONTENU — Champs clés

### article (principal — draftAndPublish:true)
title, slug, content (RichText), excerpt, cover(media), author(relation), rubric(relation),
category(relation), publishedDate, viewCount, isPremium, isFeatured, isBreaking

### Rubriques (8)
Politique (#0A8A43), Économie (#1FA9E1), Société (#475467), Sport (#E8C21A),
Culture (#8B5CF6), International (#F59E0B), Régions (#6B7280), Emploi (#4F46E5)

### kiosque-edition
title, editionNumber, publicationDate, pdfFile(media), coverImage, isPublished

### Single types
- `breaking-news` : headline, isActive, expiresAt
- `global` : siteName, description, logo, favicon

## CONTEXTE FONCTIONNEL

### Qui utilise ce projet ?
- **Journalistes CT** — créent et rédigent via Strapi admin (:1338/admin)
- **Rédacteurs en chef** — publient les articles (draft → publish)
- **next-journal-numerique** — consomme l'API REST pour afficher tout le contenu
- **Portail abonné** — lit les articles premium via cette API

### Workflow éditorial
1. Journaliste rédige un article (`draft`)
2. Rédacteur en chef publie (`publish` → `publishedAt` renseigné)
3. Article visible sur next-journal-numerique immédiatement
4. Retour draft possible pour corrections

### Contenu et types
- **Articles** : seul type avec draftAndPublish — workflow éditorial
- **Rubriques** : 8 catégories, chacune avec sa couleur et son hero
- **Kiosque** : éditions PDF quotidiennes
- **Gouvernement** : personnalités, fonctions, mandats, événements
- **Breaking news** : single type activable à chaud
- **Emploi, appels d'offres, faits vérifiés**

## PHILOSOPHIE DE L'API

### Performance
- Populate sélectif systématique — jamais `populate: "*"`
- Pagination sur tous les endpoints de liste
- `documentId` UUID stable — clé universelle

### Séparation stricte
- strapi-journal-numerique = données éditoriales publiques uniquement
- Données abonnés → strapi-abonnement-numerique exclusivement

## RÈGLES CRITIQUES — NE JAMAIS FAIRE
- Utiliser `strapi.entityService` (v4) — toujours `strapi.documents()` (v5)
- Utiliser `id` integer dans les filtres — toujours `documentId`
- Activer `draftAndPublish: true` sur un nouveau type sans validation
- Exposer la DB MySQL directement hors réseau Docker journal-numerique-net
- `populate: "*"` — toujours populate sélectif
- Stocker des données sensibles abonnés dans strapi-journal-numerique
- Créer des routes sans policy d'authentification

## RELATIONS INTER-PROJETS
- next-journal-numerique : consomme cette API via REST, port :1338
- strapi-abonnement-numerique : API séparée abonnés, port :1337
- VPS : srv1603650.hstgr.cloud, Docker journal-numerique-net, Nginx → :1338/api
