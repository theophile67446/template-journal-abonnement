# CONTEXT IA — strapi-journal-numerique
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
    about/
    ad-package/
    fact-check/
    institutional-page/
    job/
    multimedia-item/
    personality/
    promo-code/
    subscription-plan/
    tender/
  admin/                → panneau Strapi
  components/           → composants réutilisables
  extensions/           → extensions Strapi
  index.ts              → bootstrap + register
config/
  admin.ts
  api.ts
  database.ts           → MySQL config
  middlewares.ts
  plugins.ts
  server.ts
```

## CONVENTIONS ABSOLUES

### Strapi v5 — Document Service API
- TOUJOURS utiliser Document Service : `strapi.documents("api::article.article")`
- JAMAIS Entity Service (v4) : `strapi.entityService` — API dépréciée
- documentId (UUID string) — PAS id (integer) dans les relations et URLs
- Factory defaults : controllers, services, routes sont auto-générés si non surchargés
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

// findOne
const article = await strapi.documents("api::article.article").findOne({
  documentId: "xxxx-uuid",
  populate: { author: true },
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

// publish (article uniquement — draftAndPublish)
await strapi.documents("api::article.article").publish({ documentId: "xxxx-uuid" });

// delete
await strapi.documents("api::article.article").delete({ documentId: "xxxx-uuid" });
```

### Routes & Controllers — factory defaults
```typescript
export default factories.createCoreController(
  "api::article.article",
  ({ strapi }) => ({
    async find(ctx) {
      const { data, meta } = await super.find(ctx);
      return { data, meta };
    },
  })
);

export default factories.createCoreService(
  "api::article.article",
  ({ strapi }) => ({
    async countByRubric(rubricDocumentId: string) {
      return strapi.documents("api::article.article").count({
        filters: { rubric: { documentId: rubricDocumentId } },
      });
    },
  })
);
```

### Middlewares Strapi v5
```typescript
export default (_config: unknown, { strapi }: { strapi: Strapi.Strapi }) =>
  async (ctx: Koa.Context, next: Koa.Next) => {
    await next();
  };
```

### Variables d'environnement (strapi-journal-numerique)
- `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`
- `JWT_SECRET`, `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`
- `AWS_ACCESS_KEY_ID`, `AWS_ACCESS_SECRET`, `AWS_BUCKET`, `AWS_REGION` — R2 upload
- Port d'écoute : 1338

## IDENTITÉ DES TYPES DE CONTENU

### Types éditoriaux principaux
- `article` — title, slug, content (RichText), excerpt, cover, author(relation), rubric(relation), category(relation), publishedDate, viewCount, isPremium, isFeatured, isBreaking, draftAndPublish:true
- `rubric` — name, slug, color, description (8 rubriques)
- `author` — name, bio, avatar
- `category` — name, slug, rubric(relation)
- `kiosque-edition` — title, editionNumber, publicationDate, pdfFile(media), coverImage, isPublished

### Types gouvernement
- `government-personality` — name, title, photo, function(relation), mandate(relation)
- `government-function` — title, description
- `government-event` — title, date, description
- `government-mandate` — startDate, endDate, personality(relation), function(relation)

### Single types
- `breaking-news` — headline, isActive, expiresAt
- `global` — siteName, description, logo, favicon

### Types complémentaires
- `ad-package`, `fact-check`, `institutional-page`, `job`, `multimedia-item`
- `personality`, `promo-code`, `subscription-plan`, `tender`, `about`

## RUBRIQUES (8)
Politique (#0A8A43), Économie (#1FA9E1), Société (#475467), Sport (#E8C21A),
Culture (#8B5CF6), International (#F59E0B), Régions (#6B7280), Emploi (#4F46E5)

## CONTEXTE FONCTIONNEL

### Qui utilise ce projet ?
- **Journalistes CT** — rédigent et soumettent les articles via Strapi admin (:1338/admin)
- **Rédacteurs en chef** — valident, corrigent et publient (workflow draft → publish)
- **next-journal-numerique** — consomme l'API REST pour afficher tout le contenu éditorial
- **Portail abonné** — lit les articles premium via cette API

### Workflow éditorial
1. **Rédaction** : journaliste crée un article `draft` dans Strapi admin
2. **Relecture** : rédacteur en chef révise le contenu
3. **Publication** : action `publish` → `publishedAt` renseigné → visible sur next-journal-numerique immédiatement
4. **Modification** : retour en draft possible, modification, re-publication
5. **Archivage** : article reste accessible après dépublication (slug préservé pour les liens)

### Contenu géré
- **Articles** (draftAndPublish) : titre, slug, corps RichText, extrait, cover, auteur, rubrique, catégorie, dates, flags premium/featured/breaking
- **Rubriques** (8) : Politique, Économie, Société, Sport, Culture, International, Régions, Emploi — chacune avec sa couleur et son identité visuelle
- **Auteurs** : profils journalistes (bio, avatar, articles associés)
- **Kiosque** : éditions PDF du journal imprimé (quotidien)
- **Gouvernement** : trombinoscope personnalités / fonctions / mandats / événements officiels
- **Breaking news** : single type — headline activable/désactivable en temps réel
- **Global** : configuration générale (nom site, logo, favicon, meta)
- **Emploi et appels d'offres** : `job` et `tender`

### Accès API
- Lecture publique : `GET /api/articles?...` — aucune auth requise
- Mutations : token API Strapi (`STRAPI_JOURNAL_NUMERIQUE_API_TOKEN`) requis dans l'Authorization header
- Strapi admin (:1338/admin) : équipe éditoriale CT uniquement

## PHILOSOPHIE DE L'API

### Performance et légèreté
- Populate sélectif systématique — jamais `populate: "*"` (charge tout le graphe relationnels)
- Pagination obligatoire (`pagination[limit]`) sur tous les endpoints de liste
- Cache côté next-journal-numerique : `next: { revalidate: 3600 }` — revalidation horaire

### Cohérence des réponses
- Format uniforme : `{ data: [...], meta: { pagination: { page, pageSize, total } } }`
- `documentId` (UUID string) — identifiant stable après migrations et re-imports
- `publishedAt !== null` = article visible au public — convention inviolable

### Séparation stricte des responsabilités
- strapi-journal-numerique = données éditoriales publiques (articles, rubriques, auteurs...)
- strapi-abonnement-numerique = données abonnés privées (identité, paiement, mots de passe...)
- Jamais de données abonné dans strapi-journal-numerique, jamais d'articles dans strapi-abonnement-numerique

## RÈGLES CRITIQUES — NE JAMAIS FAIRE
- ❌ Utiliser `strapi.entityService` (v4) — toujours `strapi.documents()` (v5)
- ❌ Utiliser `id` integer dans les filtres ou relations — toujours `documentId`
- ❌ Activer `draftAndPublish: true` sur un nouveau type sans validation — seul `article` l'a
- ❌ Exposer la DB MySQL directement (hors réseau Docker journal-numerique-net)
- ❌ `populate: "*"` dans les controllers — toujours populate sélectif
- ❌ Stocker des données sensibles abonnés dans strapi-journal-numerique — c'est le rôle de strapi-abonnement-numerique
- ❌ Modifier `config/database.ts` sans tester la migration en staging
- ❌ Créer des routes sans policy d'authentification appropriée

## RELATIONS INTER-PROJETS
- next-journal-numerique (../next-journal-numerique) : consomme cette API via REST, port :1338
- strapi-abonnement-numerique (../../strapi-abonnement-numerique) : API séparée pour abonnés, port :1337
- abonnement (../../abonnement) : portail abonné Next.js, lit aussi strapi-journal-numerique
- VPS : srv1603650.hstgr.cloud, Docker journal-numerique-net, Nginx → :1338/api

## DOCUMENTATION COMPLÈTE
Voir ct/documentation/ pour les documents de référence :
- ARCHITECTURE_TECHNIQUE.md (CT-DOC-DEV-001)
- BASE_DONNEES_LOGIQUE_METIER.md (CT-DOC-DEV-002)
- DOCUMENTATION_API.md (CT-DOC-DEV-003)
- GUIDE_CONTRIBUTION.md (CT-DOC-DEV-004)
- SPECIFICATION_API_BACKEND.md (CT-DOC-DEV-005)
- MODELE_SQL_COMPLET.md (CT-DOC-DB-001)
- PROMPT_IA_MASTER.md (CT-DOC-IA-001)
- DIAGRAMMES_TECHNIQUES.md (CT-DOC-VIZ-001)
- CAHIER_SECURITE_CONFORMITE.md (CT-DOC-SEC-001)
- PLAN_DEPLOIEMENT_EXPLOITATION.md (CT-DOC-OPS-001)
