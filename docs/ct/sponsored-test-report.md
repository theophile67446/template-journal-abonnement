# Rapport de tests — Articles sponsorisés

| Attribut | Valeur |
|----------|--------|
| **Référence** | `CT-DOC-SPONSOR-001` — Phase 12 PROMPT 12.1 |
| **Version testée** | 1.1.0 |
| **Date** | 2026-06-11 |
| **Statut** | 🧪 Recette M12 prête — implémentation complète, exécution manuelle requise |
| **Périmètre** | Phases 1 à 11 — strapi-journal-numerique · react-dashboard-journal-numerique · next-journal-numerique |
| **Prérequis** | `SPONSORED_ARTICLES_ENABLED=true` · `NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true` |

### Implémentation (2026-05-27)

| Priorité | Livrable | Statut code |
|----------|----------|-------------|
| Tests unitaires lifecycle-rules | `npm run test:lifecycle-rules` (strapi-journal-numerique) | ✅ |
| validateCampaignPayload | beforeCreate/beforeUpdate Strapi | ✅ |
| Annulation complète | `POST .../cancel` + revert article + log | ✅ |
| Badge strict front | `shouldShowSponsoredBadge` (v2 vs legacy) | ✅ |
| Tracker / CTA | statut campagne + `outboundLinks` / `trackId=primary` | ✅ |
| M9 modèle 3 | URL directe OK, `isArchived` exclu des listes | ✅ |
| M9 modèle 4 | `notFound()` si non publié | ✅ |
| featuredUntil front | `isCurrentlyFeatured` + filtre `getFeaturedArticles` | ✅ |
| Feature flags | `.env` défaut `false` (back / front / admin) | ✅ |
| Migration T-05 | `npm run migrate:sponsored-legacy:dry` | ✅ script |
| Recette M12 | Scénarios ci-dessous | 🔲 exécution QA |

---

## Pré-requis & environnement

### Configuration `.env` requise

```bash
# strapi-journal-numerique
SPONSORED_ARTICLES_ENABLED=true
NEXT_PUBLIC_FRONT_URL=http://localhost:3000
SPONSORED_EXPORT_MAX_ROWS=10000

# react-dashboard-journal-numerique
NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true
STRAPI_URL=http://localhost:1337

# next-journal-numerique
NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true
```

### Données de test à créer avant d'exécuter

| ID | Donnée | Valeur suggérée |
|----|--------|-----------------|
| D-01 | Annonceur | Orange Cameroun — `orange@test.cm` |
| D-02 | Forfait `ad-package` evergreen | code `EVER-3J`, `price_per_day=25000`, `defaultBoostDays=3` |
| D-03 | Forfait `ad-package` featured | code `FEAT-14J`, `price_per_day=8000`, `defaultBoostDays=14` |
| D-04 | Forfait `ad-package` auto archive | code `ARCH-30J`, `price_per_day=4000`, `defaultBoostDays=30` |
| D-05 | Forfait `ad-package` full unpublish | code `FULL-7J`, `price_per_day=15000`, `defaultBoostDays=7` |
| D-06 | Article de test (publié) | "Article de test sponsoring" |
| D-07 | Utilisateur rôle `regie` | `regie@test.cm` |
| D-08 | Utilisateur rôle `redacteur` | `redacteur@test.cm` |

### Convention de résultat

| Symbole | Signification |
|---------|---------------|
| ✅ | Passé |
| ❌ | Échoué |
| ⏭ | Non exécuté / bloqué |
| 🔲 | À exécuter |

---

## Section 1 — Tests modèle Evergreen (SP-M1)

> Modèle : badge permanent (`isPermanentBadge=true`), boost temporaire (`isFeatured`), lifecycle runner gère l'expiry.

### SP-M1-01 — Publication evergreen avec boost 3 jours

**Préconditions** : D-01, D-02, D-06 créés. Lifecycle runner actif (cron ou `run-lifecycle` manuel).

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Créer campagne : annonceur=D-01, adPackage=D-02 (`EVER-3J`), article=D-06, `startAt=maintenant` | Campagne créée, statut=`active`, `boostEndsAt=now+3j`, `isPermanentBadge=true` | 🔲 | |
| 2 | Vérifier article D-06 via GET Strapi | `isFeatured=true`, `featuredUntil=boostEndsAt`, `sponsoredBadgeActive=true`, `isPermanentBadge=true` | 🔲 | |
| 3 | Ouvrir homepage `next-journal-numerique` | Article D-06 en position mise en avant, badge "Sponsorisé" visible | 🔲 | |
| 4 | Ouvrir page article D-06 | Badge "Sponsorisé" taille `md` visible | 🔲 | |
| 5 | Inspecter Network (DevTools) | Aucun appel analytics au chargement (pas encore d'outbound click) | 🔲 | |

**Statut SP-M1-01** : 🔲

---

### SP-M1-02 — J+4 post-boost (badge reste, featured OFF)

**Préconditions** : SP-M1-01 passé. Simuler expiry : mettre `boostEndsAt=now-1h` en base, déclencher `POST /api/sponsored-campaigns/run-lifecycle`.

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Exécuter manuellement : `POST /api/sponsored-campaigns/run-lifecycle` (token admin) | Réponse 200, log `applyBoostEnd` visible | 🔲 | |
| 2 | GET article D-06 via Strapi | `isFeatured=false`, `featuredUntil=null` (ou passé), `sponsoredBadgeActive=true`, `isPermanentBadge=true` | 🔲 | |
| 3 | GET campagne | `status=boost_ended` | 🔲 | |
| 4 | Ouvrir homepage | Article D-06 **absent** de la section featured, mais visible dans le flux chronologique | 🔲 | |
| 5 | Ouvrir page article D-06 | Badge "Sponsorisé" **toujours visible** (badge permanent evergreen) | 🔲 | |
| 6 | Onglet Lifecycle dans CampaignDetail admin | Entrée `applyBoostEnd` dans l'historique | 🔲 | |

**Statut SP-M1-02** : 🔲

---

### SP-M1-03 — Re-boost 48h

**Préconditions** : SP-M1-02 passé. Campagne en statut `boost_ended`.

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Ouvrir fiche campagne admin → onglet Re-boost | Formulaire visible, présets 24h/48h/72h/Personnalisé | 🔲 | |
| 2 | Sélectionner 48h, cliquer "Activer le re-boost" | Message de succès : "Re-boost activé pour 48h — fin prévue le [date]" | 🔲 | |
| 3 | GET campagne Strapi | `boostEndsAt=now+48h`, `status=active` | 🔲 | |
| 4 | GET article D-06 | `isFeatured=true`, `featuredUntil=now+48h`, `isPermanentBadge=true` (inchangé) | 🔲 | |
| 5 | Vérifier onglet Lifecycle | Entrée `reboost_started` avec `durationHours=48` | 🔲 | |
| 6 | Attendre expiry (ou forcer `boostEndsAt=now-1m`) + run-lifecycle | `status=boost_ended`, `isFeatured=false`, `isPermanentBadge=true` **inchangé** | 🔲 | |
| 7 | Tester durée invalide : saisir 0h | Message erreur "Durée invalide." | 🔲 | |
| 8 | Tester durée invalide : saisir 169h | Message erreur "Durée maximale : 168h (7 jours)." | 🔲 | |
| 9 | Tenter re-boost sur campagne `completed` | Bouton désactivé + message explicatif affiché | 🔲 | |

**Statut SP-M1-03** : 🔲

---

### SP-M1-04 — Stats J+30

**Préconditions** : Campagne active 30 jours en simulation. Rollup `sponsored-analytics-daily` peuplé.

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Ouvrir onglet Statistiques de la fiche campagne admin | KPIs affichés : vues totales, clics, CTR, conversions | 🔲 | |
| 2 | Vérifier que les stats J-1 et J-30 sont présentes dans le tableau | Pas de trou dans la série temporelle | 🔲 | |
| 3 | Export CSV campagne : `GET /api/sponsored/exports/campaign/[id]?dateFrom=...&dateTo=...` | Fichier téléchargé, ouverture Excel FR (UTF-8 BOM, séparateur `;`) | 🔲 | |
| 4 | Vérifier colonnes CSV : date, pageViews, uniqueSessions, outboundClicks, ctr, conversionCount, avgDwellSeconds, readCompleteCount, topReferrer1, topReferrer2, campaignStatus | 11 colonnes présentes, valeurs cohérentes | 🔲 | |

**Statut SP-M1-04** : 🔲

---

## Section 2 — Tests modèle Featured window (SP-M2)

> Modèle : badge actif pendant la campagne, `isFeatured` pendant `boostDays`, badge OFF à `endAt`.

### SP-M2-01 — Fin de campagne featured window

**Préconditions** : Campagne `featured_window`, `endAt=maintenant-1h`, `status=active`.

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Déclencher run-lifecycle | Réponse 200 | 🔲 | |
| 2 | GET campagne | `status=completed` | 🔲 | |
| 3 | GET article lié | `sponsoredBadgeActive=false`, `isFeatured=false`, `isSponsored=false` (ou inchangé legacy) | 🔲 | |
| 4 | Ouvrir homepage | Article absent de la section featured, badge "Sponsorisé" absent | 🔲 | |
| 5 | URL directe de l'article | Article accessible normalement (pas de 404), sans badge | 🔲 | |
| 6 | Vérifier lifecycle-log | Entrée `campaign_completed` avec `previousStatus=active` | 🔲 | |

**Statut SP-M2-01** : 🔲

---

### SP-M2-02 — Stats post-fin (historique intact)

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Ouvrir fiche campagne admin (campagne `completed`) | Onglet Statistiques toujours accessible | 🔲 | |
| 2 | Vérifier agrégats `sponsored-analytics-daily` en base | Entrées conservées, non supprimées | 🔲 | |
| 3 | Export CSV campagne | Export fonctionne, colonne `campaignStatus=completed` | 🔲 | |
| 4 | Export global CSV | Campagne `completed` présente si `includeCompleted=true` (paramètre par défaut) | 🔲 | |

**Statut SP-M2-02** : 🔲

---

## Section 3 — Tests modèle Auto archive (SP-M3)

> Modèle : à `endAt`, badge OFF + article masqué des listes (`isArchived=true`), URL directe reste accessible.

### SP-M3-01 — Fin de campagne auto archive

**Préconditions** : Campagne `auto_archive`, `endAt=maintenant-1h`.

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Déclencher run-lifecycle | Réponse 200 | 🔲 | |
| 2 | GET campagne | `status=completed` | 🔲 | |
| 3 | GET article lié | `isArchived=true`, `sponsoredBadgeActive=false`, `isFeatured=false` | 🔲 | |
| 4 | Ouvrir homepage | Article absent des listes (filtré par `isArchived=true` côté front) | 🔲 | |
| 5 | URL directe `/article/[slug]` | Article **accessible** (200), sans badge sponsorisé | 🔲 | |

**Statut SP-M3-01** : 🔲

---

### SP-M3-02 — Article non trouvé en recherche

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Recherche next-journal-numerique par titre de l'article archivé | Article n'apparaît pas dans les résultats | 🔲 | |
| 2 | Vérifier que `GET /api/articles?filters[isArchived][$eq]=false` exclut l'article | Article absent de la réponse API | 🔲 | |
| 3 | Admin dashboard → liste campagnes | Campagne visible avec statut `completed` et badge "Auto archivé" | 🔲 | |

**Statut SP-M3-02** : 🔲

---

## Section 4 — Tests modèle Full unpublish (SP-M4)

> Modèle : à `endAt`, article dépublié (`publishedAt=null` → draft), URL publique retourne 404.

### SP-M4-01 — Fin de campagne : 404 public

**Préconditions** : Campagne `full_unpublish`, `endAt=maintenant-1h`.

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Déclencher run-lifecycle | Réponse 200 | 🔲 | |
| 2 | GET campagne | `status=completed` | 🔲 | |
| 3 | GET article lié (avec `?publicationState=live`) | `data=null` ou 404 (article en draft) | 🔲 | |
| 4 | URL publique `/article/[slug]` | Retourne 404 côté front | 🔲 | |
| 5 | Ouvrir article en mode admin Strapi (preview draft) | Article visible en mode preview | 🔲 | |
| 6 | Vérifier lifecycle-log | Entrée `article_unpublished` avec `previousStatus=active` | 🔲 | |

**Statut SP-M4-01** : 🔲

---

### SP-M4-02 — Admin stats après dépublication

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Ouvrir fiche campagne admin (campagne `completed`) | Onglet Statistiques accessible | 🔲 | |
| 2 | Vérifier `sponsored-analytics-daily` en base | Métriques conservées (règle E9 — stats immuables) | 🔲 | |
| 3 | Export CSV campagne | Téléchargement réussi, données présentes | 🔲 | |
| 4 | Export PDF campagne | HTML rapport généré, bloc commercial visible avec `priceAmount` | 🔲 | |

**Statut SP-M4-02** : 🔲

---

### SP-M4-03 — Comportement SEO Google cache

> Hors scope technique — à documenter uniquement.

| # | Comportement attendu | Documentation |
|---|----------------------|---------------|
| 1 | Google peut avoir une version en cache de la page avant dépublication | Durée de vie cache Google ~1-7 jours — hors contrôle applicatif |
| 2 | Un `<meta name="robots" content="noindex">` peut être ajouté en draft si supporté par `next-journal-numerique` | Recommandation : ajouter en phase 2 |
| 3 | Le sitemap XML doit exclure les articles dépubliés | Vérifier que `next-journal-numerique` génère le sitemap avec `?publicationState=live` uniquement |

**Note** : ce test ne peut être automatisé en local — documenter le comportement observé en production.

**Statut SP-M4-03** : ⏭ (hors scope)

---

## Section 5 — Tests tracking

> Route : `POST /api/sponsored-analytics/collect` — publique, rate-limited, origin-checked.

### SP-T-01 — Événement page_view

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Ouvrir page article D-06 (campagne active) | Requête `POST /api/sponsored-analytics/collect` visible dans onglet Network | 🔲 | |
| 2 | Inspecter payload de la requête | `{ eventType: "page_view", campaignId: "[id]", sessionId: "[uuid]", referrer: "[url]" }` | 🔲 | |
| 3 | Vérifier réponse | HTTP 200 ou 204 | 🔲 | |
| 4 | GET `sponsored-analytics-events` (admin) | Entrée créée avec `eventType=page_view`, `campaignId` correct | 🔲 | |
| 5 | Recharger la page plusieurs fois (même session) | `uniqueSessions` ne doit pas incrémenter (déduplication par `sessionId`) | 🔲 | |

**Statut SP-T-01** : 🔲

---

### SP-T-02 — Événement read_progress

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Scroller jusqu'en bas de l'article D-06 | Requête `POST /api/sponsored-analytics/collect` avec `eventType=read_progress` | 🔲 | |
| 2 | Vérifier payload | `{ eventType: "read_progress", progressPercent: 100, dwellSeconds: [n] }` | 🔲 | |
| 3 | Vérifier que l'événement n'est envoyé qu'une fois par session | Rechargement = pas de doublon `read_progress=100` | 🔲 | |

**Statut SP-T-02** : 🔲

---

### SP-T-03 — Événement outbound_click

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Cliquer sur un lien `outboundLinks` dans l'article D-06 | Requête `POST /api/sponsored-analytics/collect` avec `eventType=outbound_click` | 🔲 | |
| 2 | Vérifier payload | `{ eventType: "outbound_click", trackId: "[id_lien]", url: "[url_destination]" }` | 🔲 | |
| 3 | Vérifier que la navigation vers la destination se fait bien après l'événement | Ouverture lien en nouvel onglet ou navigation normale | 🔲 | |

**Statut SP-T-03** : 🔲

---

### SP-T-04 — Rate limit (60 événements/min par sessionId)

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Envoyer 61 requêtes `page_view` depuis le même `sessionId` en moins d'une minute (script curl ou Postman) | Les 60 premières : HTTP 200. La 61e : HTTP 429 | 🔲 | |
| 2 | Vérifier message erreur 429 | `{ "error": "Rate limit dépassé. Réessayez dans [n]s." }` (ou équivalent) | 🔲 | |
| 3 | Attendre 1 minute, ré-envoyer 1 requête | HTTP 200 — bucket remis à zéro | 🔲 | |
| 4 | Envoyer requête depuis origin non autorisée (autre domaine) | HTTP 403 — origine rejetée | 🔲 | |

**Commande curl de test** :
```bash
# Remplacer [SESSION_ID] et [CAMPAIGN_ID]
for i in $(seq 1 62); do
  curl -s -o /dev/null -w "%{http_code}\n" \
    -X POST http://localhost:1337/api/sponsored-analytics/collect \
    -H "Content-Type: application/json" \
    -d "{\"eventType\":\"page_view\",\"sessionId\":\"[SESSION_ID]\",\"campaignId\":\"[CAMPAIGN_ID]\"}"
done
```

**Statut SP-T-04** : 🔲

---

### SP-T-05 — Campagne inexistante ou inactive

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Envoyer `page_view` avec `campaignId` fictif | HTTP 404 — campagne introuvable | 🔲 | |
| 2 | Envoyer `page_view` avec `campaignId` de campagne `completed` | HTTP 400 — campagne inactive | 🔲 | |

**Statut SP-T-05** : 🔲

---

## Section 6 — Tests prix

### SP-P-01 — Wizard pré-remplit le prix depuis `ad-package`

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Créer nouvelle campagne → sélectionner forfait D-02 (`EVER-3J`, `price_per_day=25000`, `defaultBoostDays=3`) | Champ `priceAmount` pré-rempli à `75000` (25000 × 3) | 🔲 | |
| 2 | Modifier `boostDays` manuellement à 5 | `priceAmount` mis à jour à `125000` (si calcul dynamique) ou reste `75000` si non dynamique | 🔲 | |
| 3 | Sauvegarder la campagne | `priceAmount` sauvegardé en base | 🔲 | |

**Statut SP-P-01** : 🔲

---

### SP-P-02 — `priceAmount` sauvegardé et visible

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | GET `/api/sponsored-campaigns/[id]` (rôle `regie`) | `priceAmount=75000`, `priceCurrency=XAF` dans la réponse | 🔲 | |
| 2 | Fiche campagne admin → bloc commercial | Montant HT affiché : "75 000 XAF" | 🔲 | |
| 3 | GET `/api/sponsored-campaigns/[id]` (rôle `redacteur`) | `priceAmount` présent (les rédacteurs voient le montant — pas de restriction de champ) | 🔲 | |
| 4 | Vue annonceur admin `/admin/articles-sponsorises/annonceur/[id]` | Colonne "Montant HT" **absente** (paramètre `hidePrice=true`) | 🔲 | |

**Statut SP-P-02** : 🔲

---

### SP-P-03 — Export CSV contient le montant

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Exporter CSV annonceur : `GET /api/sponsored/exports/advertiser/[id]` | Colonne `priceAmountXAF` présente avec valeur `75000` | 🔲 | |
| 2 | Exporter CSV global : `GET /api/sponsored/exports/global` | Colonne `priceAmountXAF` présente | 🔲 | |
| 3 | Exporter CSV campagne : `GET /api/sponsored/exports/campaign/[id]` | Pas de colonne montant (rapport de performance, pas commercial) | 🔲 | |

**Statut SP-P-03** : 🔲

---

## Section 7 — Tests statistiques

### SP-S-01 — CTR calculé correctement

> CTR = (outboundClicks / pageViews) × 100 — calculé lors du rollup daily.

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Insérer manuellement : 1000 `page_view` + 50 `outbound_click` pour la campagne D (même journée) | — | 🔲 | |
| 2 | Déclencher rollup via `POST /api/sponsored-campaigns/run-lifecycle` | Entrée `sponsored-analytics-daily` créée | 🔲 | |
| 3 | Vérifier entrée daily en base | `pageViews=1000`, `outboundClicks=50`, `ctr=5.00` (5%) | 🔲 | |
| 4 | Onglet Statistiques fiche campagne | CTR affiché "5,00 %" | 🔲 | |

**Statut SP-S-01** : 🔲

---

### SP-S-02 — topReferrers présents

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Insérer événements `page_view` avec referrers variés : 400× `google.com`, 300× `facebook.com`, 200× `twitter.com`, 100× `direct` | — | 🔲 | |
| 2 | Déclencher rollup | Daily créé | 🔲 | |
| 3 | Vérifier champ `topReferrers` en base | `{ "google.com": 400, "facebook.com": 300, "twitter.com": 200 }` (top 3 minimum) | 🔲 | |
| 4 | Export CSV campagne | Colonnes `topReferrer1=google.com`, `topReferrer2=facebook.com` | 🔲 | |
| 5 | Rapport PDF campagne | Section "Top 3 sources" présente avec les valeurs | 🔲 | |

**Statut SP-S-02** : 🔲

---

### SP-S-03 — Benchmark percentile (si implémenté)

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Avec plusieurs campagnes actives simultanément, ouvrir stats d'une campagne | Indicateur de percentile ou position relative visible (si UI implémentée) | 🔲 | |
| 2 | Si non implémenté en v1.1.0 | Documenter : prévu v1.2 — hors périmètre actuel | ⏭ | |

**Statut SP-S-03** : ⏭ (prévu v1.2)

---

## Section 8 — Tests exports

### SP-E-01 — CSV UTF-8 BOM (compatibilité Excel FR)

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Exporter `GET /api/sponsored/exports/global` | Téléchargement déclenché, content-type `text/csv; charset=utf-8` | 🔲 | |
| 2 | Ouvrir le fichier dans Excel (version FR) | Accents affichés correctement, pas de caractères corrompus | 🔲 | |
| 3 | Vérifier séparateur | Point-virgule (`;`) utilisé, colonnes bien séparées dans Excel FR | 🔲 | |
| 4 | Vérifier BOM en hex | Premiers 3 octets = `EF BB BF` (UTF-8 BOM) | 🔲 | |
| 5 | Exporter avec filtre `includeCompleted=false` | Campagnes `completed` absentes du CSV | 🔲 | |
| 6 | Exporter avec `SPONSORED_EXPORT_MAX_ROWS=5` et 10 lignes en base | Seulement 5 lignes + en-tête dans le CSV | 🔲 | |

**Commande vérification BOM** :
```bash
xxd ct/documentation/test-export.csv | head -1
# Attendu : 00000000: efbb bf64 6174 6543 ...
```

**Statut SP-E-01** : 🔲

---

### SP-E-02 — PDF avec bloc commercial

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Ouvrir `GET /api/sponsored/exports/campaign/[id]/pdf` dans le navigateur | Page HTML A4 s'affiche avec styles `@media print` | 🔲 | |
| 2 | Vérifier présence bloc annonceur | Nom annonceur, email, montant HT en XAF, `contractRef` | 🔲 | |
| 3 | Vérifier présence bloc campagne | Modèle de diffusion, forfait adPackage, boostDays, dates début/fin | 🔲 | |
| 4 | Vérifier KPIs | Vues totales, clics sortants, CTR, conversions | 🔲 | |
| 5 | Vérifier tableau hebdomadaire | Colonnes : Semaine, Vues, Sessions uniques, Clics, CTR | 🔲 | |
| 6 | Vérifier section Top 3 référents | Sources de trafic avec comptages | 🔲 | |
| 7 | Vérifier footer | "Données confidentielles – usage interne annonceur" | 🔲 | |
| 8 | Utiliser Ctrl+P (ou `?autoprint=1`) | Dialogue impression natif du navigateur | 🔲 | |
| 9 | Générer PDF via dialogue impression | PDF A4 généré, bouton "Imprimer" absent du PDF (classe `no-print`) | 🔲 | |
| 10 | URL `?autoprint=1` | Impression déclenchée automatiquement après 600ms | 🔲 | |

**Statut SP-E-02** : 🔲

---

### SP-E-03 — Filtre annonceur dans les exports

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Exporter `GET /api/sponsored/exports/advertiser/[id]` avec ID annonceur D-01 | Seulement les campagnes de D-01 dans le CSV | 🔲 | |
| 2 | Tenter avec ID annonceur inexistant | HTTP 404 | 🔲 | |
| 3 | Vérifier que `priceAmountXAF` est présent dans ce CSV (export admin, pas vue annonceur) | Colonne présente | 🔲 | |
| 4 | Vérifier colonnes CSV annonceur | 11 colonnes : campaignId, articleTitle, sponsorshipModel, status, startAt, endAt, totalPageViews, totalOutboundClicks, avgCTR, totalConversions, priceAmountXAF | 🔲 | |
| 5 | Panel Exports admin → bloc "Export annonceur" | Saisie ID annonceur + clic "Télécharger" fonctionne | 🔲 | |

**Statut SP-E-03** : 🔲

---

## Section 9 — Tests permissions

### SP-SEC-01 — Rôle `regie` : accès complet

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Authentifier utilisateur D-07 (rôle `regie`) via Strapi API | Token JWT retourné | 🔲 | |
| 2 | `GET /api/sponsored-campaigns` avec token D-07 | HTTP 200, liste des campagnes | 🔲 | |
| 3 | `POST /api/sponsored-campaigns` avec token D-07 | HTTP 200/201, campagne créée | 🔲 | |
| 4 | `PUT /api/sponsored-campaigns/[id]` avec token D-07 | HTTP 200, mise à jour OK | 🔲 | |
| 5 | `POST /api/sponsored-campaigns/[id]/reboost` avec token D-07 | HTTP 200, re-boost activé | 🔲 | |
| 6 | `GET /api/sponsored/exports/global` (proxy Next.js) avec session D-07 | HTTP 200, CSV téléchargé | 🔲 | |

**Statut SP-SEC-01** : 🔲

---

### SP-SEC-02 — Rôle `redacteur` : lecture seule

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Authentifier utilisateur D-08 (rôle `redacteur`) | Token JWT retourné | 🔲 | |
| 2 | `GET /api/sponsored-campaigns` avec token D-08 | HTTP 200 | 🔲 | |
| 3 | `POST /api/sponsored-campaigns` avec token D-08 | HTTP 403 — rôle insuffisant | 🔲 | |
| 4 | `PUT /api/sponsored-campaigns/[id]` avec token D-08 | HTTP 403 | 🔲 | |
| 5 | `DELETE /api/sponsored-analytics-dailies/[id]` avec token D-08 | HTTP 403 (DELETE réservé `super_admin`) | 🔲 | |

**Statut SP-SEC-02** : 🔲

---

### SP-SEC-03 — Accès non authentifié

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | `GET /api/sponsored-campaigns` sans token | HTTP 401 | 🔲 | |
| 2 | `POST /api/sponsored-campaigns` sans token | HTTP 401 | 🔲 | |
| 3 | `POST /api/sponsored-analytics/collect` sans token | HTTP 200 (route publique) | 🔲 | |
| 4 | `GET /api/sponsored/exports/global` (Next.js) sans cookie session | Redirection vers login ou HTTP 401 | 🔲 | |

**Statut SP-SEC-03** : 🔲

---

### SP-SEC-04 — Visibilité croisée annonceurs (isolation)

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Créer annonceur D-09 "Rival Corp" avec sa propre campagne | — | 🔲 | |
| 2 | Ouvrir `/admin/articles-sponsorises/annonceur/[id-D01]` | Seules les campagnes de D-01 visibles | 🔲 | |
| 3 | Modifier l'URL pour mettre l'ID de D-09 | Page D-09 visible (admin voit tous les annonceurs) | 🔲 | |
| 4 | Vérifier que la colonne "Montant HT" est absente dans la vue annonceur | `hidePrice=true` effectif | 🔲 | |
| 5 | Tenter `/admin/articles-sponsorises/annonceur/[id-inexistant]` | Page 404 (notFound()) | 🔲 | |

**Statut SP-SEC-04** : 🔲

---

### SP-SEC-05 — Feature flag désactivé

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Passer `SPONSORED_ARTICLES_ENABLED=false` (strapi-journal-numerique) et redémarrer | — | 🔲 | |
| 2 | `POST /api/sponsored-campaigns` | HTTP 403 ou comportement contrôlé par flag | 🔲 | |
| 3 | Passer `NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=false` (react-dashboard-journal-numerique) | Menu "Articles Sponsorisés" absent de la sidebar | 🔲 | |
| 4 | Naviguer directement vers `/admin/articles-sponsorises` | Redirection vers `/admin` | 🔲 | |
| 5 | Ouvrir ArticleForm pour un article lié à une campagne | Metabox "Sponsoring" absente, switch "Sponsorisé" présent (mode legacy) | 🔲 | |

**Statut SP-SEC-05** : 🔲

---

## Section 10 — Tests non-fonctionnels

### SP-NF-01 — Dashboard 100 campagnes : TTFB < 2s

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Insérer 100 campagnes en base (script seed) | — | 🔲 | |
| 2 | Ouvrir `/admin/articles-sponsorises` | Page chargée | 🔲 | |
| 3 | Mesurer TTFB via DevTools → Network | TTFB < 2000ms | 🔲 | |
| 4 | Filtrer par statut `active` (sans rechargement complet) | Filtre client instantané | 🔲 | |
| 5 | Paginer (si pagination implémentée) | Temps de réponse < 1s entre pages | 🔲 | |

**Script seed rapide** :
```bash
# Créer 100 campagnes via API Strapi (adapter avec token admin)
for i in $(seq 1 100); do
  curl -s -X POST http://localhost:1337/api/sponsored-campaigns \
    -H "Authorization: Bearer [ADMIN_TOKEN]" \
    -H "Content-Type: application/json" \
    -d "{\"data\":{\"status\":\"active\",\"sponsorshipModel\":\"evergreen\",\"startAt\":\"2026-01-01\"}}"
done
```

**Statut SP-NF-01** : 🔲

---

### SP-NF-02 — Rollup 100k événements : job < 10 min

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Insérer 100 000 entrées `sponsored-analytics-event` en base | — | 🔲 | |
| 2 | Déclencher rollup : `POST /api/sponsored-campaigns/run-lifecycle` et mesurer durée | Durée < 10 minutes | 🔲 | |
| 3 | Vérifier que les agrégats daily sont corrects pour J-1 | Comptages cohérents | 🔲 | |
| 4 | Vérifier consommation mémoire Strapi pendant le job | Pas d'OOM (Out of Memory) | 🔲 | |

**Note** : tester sur machine de dev avec PostgreSQL local — les performances peuvent varier en production.

**Statut SP-NF-02** : 🔲

---

### SP-NF-03 — Beacon flood : rate limit actif

> Redondant avec SP-T-04 mais testé à plus grande échelle.

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Ouvrir 10 onglets simultanément sur l'article D-06 (même `sessionId` simulé) | Rate limit déclenché après 60 événements/min | 🔲 | |
| 2 | Vérifier que Strapi ne crash pas sous la charge | Serveur répond toujours après le test | 🔲 | |
| 3 | Vérifier que les entrées en base n'explosent pas (rate limit côté contrôleur, pas seulement côté client) | Moins de 70 événements en base pour 200 tentatives | 🔲 | |
| 4 | Cleanup automatique du bucket mémoire | Après 5 min d'inactivité, interval de nettoyage libère la mémoire | 🔲 | |

**Statut SP-NF-03** : 🔲

---

## Section 11 — Validation build & intégration

### SP-BUILD-01 — `npm run build` (react-dashboard-journal-numerique) sans erreur

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | `cd ct/react-dashboard-journal-numerique && npm run build` | Build réussi, 0 erreur TypeScript | 🔲 | |
| 2 | Vérifier warnings TypeScript | 0 erreur de type (warnings tolérés si non bloquants) | 🔲 | |
| 3 | `npm run build` (next-journal-numerique) | Build réussi | 🔲 | |
| 4 | `npm run build` (strapi-journal-numerique) via TypeScript check | `tsc --noEmit` sans erreur | 🔲 | |

**Statut SP-BUILD-01** : 🔲

---

### SP-BUILD-02 — Navigation admin E2E

| # | Étape | Résultat attendu | Résultat | Erreur |
|---|-------|-----------------|----------|--------|
| 1 | Ouvrir `/admin` → menu "Articles Sponsorisés" visible | Lien présent dans la sidebar | 🔲 | |
| 2 | `/admin/articles-sponsorises` | Page liste campagnes chargée | 🔲 | |
| 3 | `/admin/articles-sponsorises/campagnes/nouveau` | Formulaire création campagne | 🔲 | |
| 4 | `/admin/articles-sponsorises/campagnes/[id]` | Fiche campagne avec 4 onglets | 🔲 | |
| 5 | `/admin/articles-sponsorises/annonceur` | Liste des annonceurs avec comptages | 🔲 | |
| 6 | `/admin/articles-sponsorises/annonceur/[id]` | Campagnes filtrées par annonceur, montant masqué | 🔲 | |
| 7 | `/admin/articles-sponsorises/statistiques` | Page statistiques (stub ou implémentée) | 🔲 | |
| 8 | `/admin/articles-sponsorises/exports` | Panel exports avec 3 blocs | 🔲 | |
| 9 | `/admin/articles/[id]/modifier` | Metabox Sponsoring visible dans ArticleForm | 🔲 | |

**Statut SP-BUILD-02** : 🔲

---

## Résumé des validations (checklist finale)

| Critère | Statut |
|---------|--------|
| Les 4 modèles testés de bout en bout (SP-M1 à SP-M4) | 🔲 |
| Tracking vérifié dans l'onglet Network du navigateur (SP-T-01 à SP-T-03) | 🔲 |
| Rate limit fonctionnel : 429 à la 61e requête (SP-T-04) | 🔲 |
| Prix sauvegardé et visible dans l'export CSV annonceur (SP-P-02, SP-P-03) | 🔲 |
| PDF généré avec bloc commercial complet (SP-E-02) | 🔲 |
| CSV UTF-8 BOM + séparateur `;` (SP-E-01) | 🔲 |
| Rôle `regie` : accès complet (SP-SEC-01) | 🔲 |
| Rôle `redacteur` : lecture seule, écriture 403 (SP-SEC-02) | 🔲 |
| Accès sans token : 401 (SP-SEC-03) | 🔲 |
| Feature flag OFF : redirection + sidebar masquée (SP-SEC-05) | 🔲 |
| `npm run build` (react-dashboard-journal-numerique) passe sans erreur (SP-BUILD-01) | 🔲 |
| Navigation admin E2E : toutes les pages répondent (SP-BUILD-02) | 🔲 |
| TTFB < 2s avec 100 campagnes (SP-NF-01) | 🔲 |
| Rollup 100k events < 10 min (SP-NF-02) | 🔲 |
| Re-boost : `isPermanentBadge` non affecté (SP-M1-03 étape 6) | 🔲 |

---

## Journal d'exécution

> Compléter lors des sessions de test.

| Date | Testeur | Tests exécutés | Passés | Échoués | Notes |
|------|---------|----------------|--------|---------|-------|
| | | | | | |

---

*Fin du rapport — `sponsored-test-report.md` — PROMPT 12.1*  
*Référence CDC : `CT-DOC-SPONSOR-001` §9 + extensions v1.1.0*
