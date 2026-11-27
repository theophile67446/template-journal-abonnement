# 📚 Cameroon Tribune — Documentation Complete

Bienvenue dans la documentation du projet **Cameroon Tribune**. Ce répertoire contient tous les fichiers techniques, guides de déploiement et spécifications pour la plateforme numérique.

---

## 🗺️ Navigation rapide

### 📋 Pour comprendre le projet
1. **[CAHIER_DE_CHARGES_TECHNIQUE.md](./CAHIER_DE_CHARGES_TECHNIQUE.md)** — Architecture complète (CMS Strapi v5, Next.js, Docker)
2. **[IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md)** — État d'avancement (90% done, 10% todo)
3. **[REMAINING_TASKS.md](./REMAINING_TASKS.md)** — Tâches prioritaires avec effort estimé

### 🚀 Pour déployer
1. **[DEPLOY.md](./DEPLOY.md)** — VPS Hostinger (mise à jour services)
2. **[GUIDE_DEPLOIEMENT_TECHNIQUE.md](./GUIDE_DEPLOIEMENT_TECHNIQUE.md)** — Setup initial + troubleshooting
3. **[PLAN_DEPLOIEMENT.md](./PLAN_DEPLOIEMENT.md)** — Stratégie déploiement par phases

### 🔍 Pour la recherche (NOUVEAU!)
1. **[SEARCH_IMPLEMENTATION.md](./SEARCH_IMPLEMENTATION.md)** — Architecture API recherche
2. **[SEARCH_API_TEST_GUIDE.md](./SEARCH_API_TEST_GUIDE.md)** — Tests + validation
3. **[strapi-journal-numerique/src/api/search/SEARCH_API.md](./strapi-journal-numerique/src/api/search/SEARCH_API.md)** — Endpoint reference
4. **[next-journal-numerique/documentation/SEARCH_API_INTEGRATION.md](./next-journal-numerique/documentation/SEARCH_API_INTEGRATION.md)** — Hook React guide

### 👨‍💼 Pour administrer
1. **[MANUEL_ADMINISTRATION.md](./MANUEL_ADMINISTRATION.md)** — Guide admin CMS + gestion contenu
2. **[API_REFERENCE.md](./API_REFERENCE.md)** — Liste complète des endpoints

### 📊 Modules et features
1. **[next-journal-numerique/documentation/MODULES.md](./next-journal-numerique/documentation/MODULES.md)** — Tous les 17 modules documentés
2. **[IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md)** — Matrice module vs implementation

---

## 🎯 Cette session (29 Mai 2026)

**Objectif** : Implémenter recherche consolidée  
**Status** : ✅ **COMPLÉTÉ**

### Fichiers créés aujourd'hui
```
✨ Recherche API consolidée
├── strapi-journal-numerique/src/api/search/
│   ├── routes/search.ts
│   ├── controllers/search.ts
│   └── SEARCH_API.md
├── next-journal-numerique/lib/hooks.ts (ajout useConsolidatedSearch)
└── next-journal-numerique/documentation/SEARCH_API_INTEGRATION.md

📚 Documentation
├── SEARCH_IMPLEMENTATION.md (220 lignes)
├── SEARCH_API_TEST_GUIDE.md (280 lignes)
├── IMPLEMENTATION_STATUS.md (200 lignes)
├── REMAINING_TASKS.md (300 lignes)
├── TODAY_SESSION_SUMMARY.md (250 lignes)
├── API_REFERENCE.md (400 lignes)
└── README.md (ce fichier)

💾 Commits
├── strapi-journal-numerique: feat: implement consolidated search API
└── next-journal-numerique: feat: add useConsolidatedSearch hook and search API documentation
```

**Total** : +1500 lignes de code + documentation

Voir **[TODAY_SESSION_SUMMARY.md](./TODAY_SESSION_SUMMARY.md)** pour les détails complets.

---

## 📖 Structure du projet

```
ct/
├── strapi-journal-numerique/                           # Strapi CMS (port 1337)
│   ├── src/
│   │   ├── api/
│   │   │   ├── article/               # Articles
│   │   │   ├── search/                # ✨ NEW: Consolidated search API
│   │   │   ├── job/                   # Emplois
│   │   │   ├── personality/           # Personnalités
│   │   │   ├── fact-check/            # Vérifications
│   │   │   ├── comment/               # Commentaires
│   │   │   ├── ad-reservation/        # Réservations pub
│   │   │   ├── government-*/          # Gouvernement
│   │   │   ├── multimedia-item/       # Vidéos/podcasts
│   │   │   └── [16+ autres]
│   │   ├── config/
│   │   │   └── cron-tasks.ts          # Cron jobs
│   │   └── index.ts                   # Bootstrap + permissions
│   ├── package.json
│   └── Dockerfile
│
├── next-journal-numerique/                          # Next.js public site (port 3000)
│   ├── app/
│   │   ├── recherche/                 # Search page
│   │   ├── article/[slug]/            # Article detail
│   │   ├── rubrique/[slug]/           # Section
│   │   ├── emplois/                   # Jobs listing
│   │   └── [28+ routes]
│   ├── lib/
│   │   └── hooks.ts                   # ✨ NEW: useConsolidatedSearch hook
│   ├── components/
│   │   ├── AdPlaceholder.tsx          # Ad display
│   │   ├── CommentSection.tsx         # Comments
│   │   └── [50+ components]
│   ├── documentation/
│   │   ├── MODULES.md                 # Feature inventory
│   │   └── SEARCH_API_INTEGRATION.md  # ✨ NEW: Search guide
│   ├── package.json
│   └── Dockerfile
│
├── react-dashboard-journal-numerique/                    # Next.js admin interface (port 3000)
│   ├── app/admin/
│   │   ├── page.tsx                   # Dashboard
│   │   ├── articles/                  # Article CRUD
│   │   ├── publicites/                # Ad management
│   │   ├── emplois/                   # Jobs CRUD
│   │   └── [20+ admin routes]
│   └── Dockerfile
│
├── Documentation (this folder)
│   ├── CAHIER_DE_CHARGES_TECHNIQUE.md           # Full spec
│   ├── DEPLOY.md                                # VPS deployment
│   ├── REMAINING_TASKS.md                       # Roadmap
│   ├── API_REFERENCE.md                         # Endpoints
│   ├── SEARCH_IMPLEMENTATION.md                 # ✨ NEW: Search API guide
│   ├── SEARCH_API_TEST_GUIDE.md                 # ✨ NEW: Tests
│   ├── IMPLEMENTATION_STATUS.md                 # ✨ NEW: Status update
│   ├── TODAY_SESSION_SUMMARY.md                 # ✨ NEW: Session recap
│   └── README.md (ce fichier)
│
└── docker-compose.yml                # Orchestra pour VPS
```

---

## 🎓 Modules (17 total)

| # | Module | Status | Notes |
|---|--------|--------|-------|
| 1 | Actualités | ✅ | CRUD, SSR, premium |
| 2 | Rubriques | ✅ | 8 sections |
| 3 | Breaking News | ✅ | Animation bandeau |
| 4 | Kiosque PDF | ✅ | Lecteur + archives |
| 5 | Abonnements | ⚠️ | Schema OK, manque payment |
| 6 | Favoris | ✅ | localStorage |
| 7 | Commentaires | ⚠️ | Backend OK, UI à intégrer |
| 8 | Gouvernement | ✅ | Organigramme + timeline |
| 9 | Personnalités | ✅ | Répertoire + trending |
| 10 | Emplois | ✅ | Listing + detail |
| 11 | Marchés publics | ✅ | Appels d'offres |
| 12 | Fact-check | ✅ | 5 verdicts |
| 13 | Multimédia | ✅ | Vidéos/podcasts |
| 14 | **Recherche** | ✅ | ✨ **Consolidée** |
| 15 | Publicité | ⚠️ | Espaces OK, affichage à faire |
| 16 | Newsletter | ⚠️ | Storage OK, email à faire |
| 17 | Pages instit. | ✅ | About, legal, contact |

---

## 🚀 Démarrage rapide

### En local

```bash
# Back-end
cd ct/strapi-journal-numerique
npm install
npm run develop     # http://localhost:1337 + /admin

# Frontend
cd ct/next-journal-numerique
npm install
npm run dev         # http://localhost:3000

# Admin (nouveau)
cd ct/react-dashboard-journal-numerique
npm install
npm run dev         # http://localhost:3001 (après config .env)
```

### En production (VPS)

```bash
# Voir DEPLOY.md pour instructions complètes
cd /tmp/strapi-journal-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps strapi-journal-numerique
```

---

## 🔗 URLs principales

| Service | Local | Production |
|---------|-------|-----------|
| Frontend | http://localhost:3000 | https://srv1603650.hstgr.cloud:444 |
| Backend API | http://localhost:1337 | https://srv1603650.hstgr.cloud:1338 |
| Admin old | — | https://srv1603650.hstgr.cloud:445 |
| Admin new | http://localhost:3001 | https://srv1603650.hstgr.cloud:446 |

---

## 🆘 Aide rapide

### Vérifier l'API recherche
```bash
curl "http://localhost:1337/api/search?q=cameroon&limit=30" | jq .
```

### Tester hook React
```typescript
const { results, loading, error } = useConsolidatedSearch("cameroon");
console.log(results); // { articles, jobs, personalities, editions }
```

### Logs Docker
```bash
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 strapi-journal-numerique
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 next-journal-numerique
```

### Reset BDD (dev only)
```bash
npm run seed:example  # Populate dummy data
npm run seed:ct       # Populate CT data
```

---

## 📞 Contactez-nous

- **Email** : tech@sopecam.cm
- **Issues** : GitHub (repos privés)
- **Slack** : #tech-cameroon-tribune

---

## 📝 Licenses & Credits

- **Strapi v5** : Open Source (BUSL license)
- **Next.js 15** : Vercel (Apache 2.0)
- **React 19** : Meta (MIT)
- **Tailwind CSS 4** : Tailwind Labs (MIT)

---

## 🎯 Prochaines priorités

### Cette semaine
- [ ] Tester API recherche en production
- [ ] Intégrer hook dans header autocomplete (optionnel)

### Ce mois
- [ ] Payment gateway (Stripe/Paytech) — 🔴 CRITIQUE
- [ ] Email service (SendGrid) — 🔴 CRITIQUE
- [ ] Affichage publicités — 🟡 IMPORTANT

Voir **[REMAINING_TASKS.md](./REMAINING_TASKS.md)** pour la roadmap complète.

---

## 📊 Statistiques du projet

| Métrique | Valeur |
|----------|--------|
| Collections Strapi | 23 |
| Routes Next.js | 28 |
| Sections admin | 20 |
| Endpoints API | 40+ |
| Fichiers doc | 10 |
| Lignes de code | ~50k |
| Tests définis | 15+ |

---

## ✨ Dernière mise à jour

- **Date** : 2026-05-29
- **What's new** : ✅ Recherche consolidée implémentée
- **Commits** : 2 (strapi-journal-numerique + next-journal-numerique)
- **Documentation** : +1500 lignes
- **Next** : Payment gateway

Voir **[TODAY_SESSION_SUMMARY.md](./TODAY_SESSION_SUMMARY.md)** pour les détails.

---

**Made with ❤️ by Tech Team Cameroon Tribune**  
**Hosted on** : Hostinger VPS (srv1603650.hstgr.cloud)  
**Tech Stack** : Strapi v5 + Next.js 15 + React 19 + Tailwind CSS + Docker

