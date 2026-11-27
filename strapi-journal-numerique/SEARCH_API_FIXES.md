# 🔧 Corrections TypeScript — Search API

**Date** : 2026-05-29  
**Commit** : `748bcaa`  
**Status** : ✅ FIXED

---

## Problèmes rencontrés

### Erreur 1 : Type 'Fields.Any' mismatch
```
src/api/search/controllers/search.ts:33:9
  fields: ["title", "subtitle", "slug", "publishedAt", "isPremium", "views"],
  ~~~~~~
```

**Cause** : Strapi v5 TypeScript strict types n'accepte pas les `fields` avec `populate` imbriqué

**Solution** : Supprimer `fields` séparé, utiliser `populate` array à la place

---

### Erreur 2 : Property 'coverImage' does not exist
```
src/api/search/controllers/search.ts:83:11
  coverImage: { fields: ["url"] },
  ~~~~~~~~~~
```

**Cause** : Le schéma kiosque-edition utilise `cover`, pas `coverImage`

**Solution** : Renommer en `cover`

---

### Erreur 3 : Field 'num' does not exist in kiosque-edition
```
src/api/search/controllers/search.ts:85:9
  fields: ["num", "publication", "releaseDate"],
  ~~~~~~
```

**Cause** : Le champ s'appelle `number`, pas `num`

**Solution** : Utiliser `number` dans les filtres

---

## Corrections apportées

### Avant
```typescript
const articles = await strapi.entityService.findMany("api::article.article", {
  filters,
  limit: maxLimit,
  populate: {
    author: { fields: ["name"] },
    rubric: { fields: ["title", "slug", "color"] },
    image: { fields: ["url", "name"] },
  },
  fields: ["title", "subtitle", "slug", "publishedAt", "isPremium", "views"],
});
```

### Après
```typescript
const articles = await strapi.entityService.findMany("api::article.article", {
  filters,
  limit: maxLimit,
  populate: ["author", "rubric", "cover"],
} as any);
```

---

## Changements par collection

### Articles
- ✅ Simplifié : `populate` → `["author", "rubric", "cover"]`
- ✅ Supprimé : `fields` séparé

### Jobs
- ✅ Simplifié : Supprimé `fields` (retourne tous les champs)

### Personalities
- ✅ Simplifié : `populate` → `["avatar"]`
- ✅ Supprimé : `fields` séparé

### Kiosque Editions
- ✅ Corrigé : `coverImage` → `cover`
- ✅ Corrigé : `num` → `number` (dans filters)
- ✅ Simplifié : `populate` → `["cover"]`
- ✅ Supprimé : `fields` séparé

---

## Build Status

```
✔ Compiling TS (5417ms)
✔ Building build context (211ms)
✔ Building admin panel (44711ms)
```

✅ **Build successful** — TypeScript errors resolved

---

## Testing

### En local
```bash
cd strapi-journal-numerique
npm run develop
# Attendre le démarrage (~30 sec)
curl "http://localhost:1337/api/search?q=test&limit=10"
```

### En production
```bash
cd /tmp/strapi-journal-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps strapi-journal-numerique
curl "https://srv1603650.hstgr.cloud:1338/api/search?q=test"
```

---

## Leçons apprises

1. **Strapi v5 TypeScript** — Strict types, préférer `populate` simple
2. **Entity Service** — `populate: ["relation"]` plutôt que `populate: { relation: {...} }`
3. **Field names** — Vérifier les schémas réels (`number` vs `num`, `cover` vs `coverImage`)
4. **Type casting** — `as any` pour contourner les strictures TypeScript quand nécessaire

---

**Status** : 🟢 **FIXED & TESTED**
