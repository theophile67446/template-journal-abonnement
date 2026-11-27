# Plan de test complet — Plateforme Cameroon Tribune (CT)

**Périmètre :** `next-journal-numerique` (site public `:444`) + `react-dashboard-journal-numerique` (admin éditorial) + intégrations Strapi CT / SSO abonnement.

**Environnements :**
| Env | next-journal-numerique | Admin custom | Strapi CT |
|-----|----------|--------------|-----------|
| Prod VPS | `https://srv1603650.hstgr.cloud:444` | (port configuré nginx) | `:1338` |
| Local | `http://localhost:3000` | `http://localhost:3002` (ou port dédié) | `http://localhost:1338` |

**Légende statuts :** ☐ À tester · ☑ OK · ✗ KO · N/A Non applicable

---

## 1. Authentification & session

### 1.1 react-dashboard-journal-numerique (admin éditorial)

| ID | Scénario | Étapes | Résultat attendu | Statut |
|----|----------|--------|------------------|--------|
| AUTH-C01 | Login valide sans remember me | Identifiants admin → connexion | Redirect `/admin`, cookie `ct-admin-session` posé | ☐ |
| AUTH-C02 | Login avec « Se rappeler de moi » | Cocher remember → connexion | Cookie 30j, préférence mémorisée au prochain visit | ☐ |
| AUTH-C03 | Login invalide | Mauvais mot de passe | Message « Email ou mot de passe incorrect » (pas d’erreur Strapi brute) | ☐ |
| AUTH-C04 | Session expirée — navigation | Attendre expiration token / forcer 401 | Redirect `/connexion?expired=1` + bandeau explicatif | ☐ |
| AUTH-C05 | Session expirée — action API | Sauver article après expiration | Toast + redirect login, pas « invalid credential » dans le formulaire | ☐ |
| AUTH-C06 | Refresh silencieux | Utiliser l’admin > 30 min (token court) sans fermer l’onglet | Session prolongée sans déconnexion (refresh token) | ☐ |
| AUTH-C07 | Logout | Bouton déconnexion sidebar | Cookies supprimés, redirect `/connexion` | ☐ |
| AUTH-C08 | Accès `/admin` sans session | URL directe | Redirect `/connexion` | ☐ |
| AUTH-C09 | Polling session client | Rester sur admin 5+ min | `GET /api/auth/session` OK en arrière-plan | ☐ |

### 1.2 next-journal-numerique (abonné / SSO)

| ID | Scénario | Étapes | Résultat attendu | Statut |
|----|----------|--------|------------------|--------|
| AUTH-F01 | Visiteur anonyme | Parcourir articles gratuits | Pas de cookie session, paywall sur premium | ☐ |
| AUTH-F02 | Login via portail abonnement | Header « Se connecter » → abonnement → retour CT | `returnUrl` pointe vers URL CT prod (`:444`) | ☐ |
| AUTH-F03 | Session CT active | Header affiche compte / déconnexion | `GET /api/auth/session` → `authenticated: true` | ☐ |
| AUTH-F04 | Logout CT | Déconnexion header | Cookies effacés, état visiteur | ☐ |
| AUTH-F05 | Premium avec abonnement actif | Article premium + session | Contenu complet visible | ☐ |
| AUTH-F06 | Premium sans abonnement | Article premium | Aperçu + paywall + CTA abonnement | ☐ |

---

## 2. react-dashboard-journal-numerique — Modules admin

Pour chaque module : **Lister · Créer · Modifier · Supprimer/Publier · Recherche/filtre** (selon applicable).

### 2.1 Tableau de bord (`/admin`)

| ID | Test | Statut |
|----|------|--------|
| ADM-01 | Dashboard charge widgets (brouillons, stats) | ☐ |
| ADM-02 | Liens rapides fonctionnels | ☐ |

### 2.2 Éditorial

| Module | Route | Tests fonctionnels | Statut |
|--------|-------|-------------------|--------|
| Articles | `/admin/articles`, `/nouveau`, `/modifier` | CRUD, éditeur riche TipTap (gras, titres, images alignées, tableaux), couverture, premium/featured/breaking, publication | ☐ |
| Rubriques | `/admin/rubriques` | CRUD, couleurs, sous-rubriques, visibilité | ☐ |
| Catégories | `/admin/categories` | CRUD | ☐ |
| Auteurs | `/admin/auteurs` | CRUD, avatar | ☐ |
| Breaking News | `/admin/actualite-chaude/breaking-news` (redirect legacy `/admin/breaking-news`) | Voir **§2.7** — hub Actualité chaude, tests `BN-*` | ☐ |
| Fact-checks | `/admin/fact-checks` | CRUD | ☐ |
| Commentaires | `/admin/commentaires` | Modération, activation | ☐ |

### 2.3 Kiosque & Multimédia

| Module | Route | Tests | Statut |
|--------|-------|-------|--------|
| Éditions PDF | `/admin/editions` | CRUD, upload PDF, couverture | ☐ |
| Multimédia | `/admin/multimedia` | CRUD vidéo/podcast, miniature | ☐ |
| Médiathèque | `/admin/mediatheque` | Upload, recherche, suppression, usage dans éditeur article | ☐ |

### 2.4 Données métier

| Module | Route | Tests | Statut |
|--------|-------|-------|--------|
| Personnalités | `/admin/personnalites` | CRUD, photo, tags | ☐ |
| Emplois | `/admin/emplois` | CRUD offres | ☐ |
| Marchés publics | `/admin/marches-publics` | CRUD appels d’offres | ☐ |
| Annonces légales | `/admin/annonces-legales` | CRUD | ☐ |
| Gouvernement | `/admin/gouvernement` | Fonctions, personnalités, mandats, événements | ☐ |

### 2.5 Plateforme

| Module | Route | Tests | Statut |
|--------|-------|-------|--------|
| Pages institutionnelles | `/admin/pages-institutionnelles` | CRUD contenu statique | ☐ |
| Publicités | `/admin/publicites` | Forfaits, annonceurs, bannières, réservations calendrier | ☐ |
| Newsletter | `/admin/newsletter` | Liste abonnés / campagnes si applicable | ☐ |
| Paramètres | `/admin/parametres` | Profil admin, préférences | ☐ |

### 2.6 API proxy admin (régression)

| ID | Endpoint | Test | Statut |
|----|----------|------|--------|
| API-C01 | `POST /api/auth/login` | 200 + cookies | ☐ |
| API-C02 | `GET /api/auth/session` | 200 authentifié / 401 expiré | ☐ |
| API-C03 | `POST /api/auth/logout` | 200 + cookies cleared | ☐ |
| API-C04 | `GET/POST /api/strapi/*` | Proxy content-manager | ☐ |
| API-C05 | `POST /api/upload` | Upload image → médiathèque | ☐ |
| API-C06 | `GET /api/media` | Liste fichiers | ☐ |

### 2.7 Actualité chaude / Breaking News (CT-DOC-BREAKING-001)

> **Référence détaillée :** `next-journal-numerique/documentation/breaking-news-test-report.md` · `react-dashboard-journal-numerique/documentation/breaking-news-field-mapping.md` (API publique §11)  
> **Gate déploiement :** échec **bloquant** si `BN-01` à `BN-06` KO. Le ticker défilant (`animate-ticker`) ne doit jamais disparaître en prod.

**Environnements & flags :**

| Flag | Composant | Effet test |
|------|-----------|------------|
| `BREAKING_NEWS_V2_ENABLED` / `NEXT_PUBLIC_*` | back + front + admin | API `/active`, formulaire v2, canaux banner/hero/popup |
| `BREAKING_LEGACY_ARTICLE_MERGE` | front | Fusion articles `isBreaking` dans le ticker |
| `BREAKING_WEBSOCKET_ENABLED` / `NEXT_PUBLIC_*` | back + front | SSE `/api/breaking-news/stream` + refetch ticker |
| `BREAKING_LIFECYCLE_CRON_ENABLED` | back | Expiration auto `active → expired` |

#### 2.7.1 Ticker public (next-journal-numerique — bloquant)

| ID | Scénario | Étapes | Résultat attendu | Statut |
|----|----------|--------|------------------|--------|
| BN-01 | Ticker visible sous header | Ouvrir `:444` avec ≥1 alerte active | Bandeau rouge `#F21F26`, hauteur ~36px, sous le header (pas dans nav sticky) | ☐ |
| BN-02 | Animation défilement horizontal | Observer 30 s | Classe `animate-ticker`, défilement continu, séparateur `•` entre items | ☐ |
| BN-03 | Plusieurs alertes dans le ticker | ≥2 breaking actifs + optionnel article `isBreaking` | Tous les libellés visibles dans la boucle | ☐ |
| BN-04 | Tri par priorité | Créer alertes `critical`, `elevated`, `normal` actives | Item critique en premier (`sortBreakingTickerItems`) | ☐ |
| BN-05 | Lien article associé | Breaking lié à un article publié | Clic → `/article/{slug}` | ☐ |
| BN-06 | URL externe | Breaking avec `externalUrl` / `link` sans article | Clic → URL externe correcte | ☐ |
| BN-07 | Fusion articles `isBreaking` | Article éditorial `isBreaking=true` + breaking dédié | Articles en tête du ticker, puis entités dédiées | ☐ |
| BN-08 | Fermeture X + réapparition | Clic X → masquage 24 h ; publier/modifier alerte plus récente | Ticker masqué puis réaffiché si `updatedAt` > dismiss | ☐ |
| BN-09 | Expiration automatique | Alerte active avec `expiresAt` passé + cron lifecycle | Disparition du ticker sans action manuelle | ☐ |
| BN-10 | Flag v2 OFF — legacy | `NEXT_PUBLIC_BREAKING_NEWS_V2_ENABLED=false` | `GET /breaking-news-items?isActive=true` ; ticker inchangé visuellement | ☐ |

#### 2.7.2 Admin hub (react-dashboard-journal-numerique)

| ID | Scénario | Étapes | Résultat attendu | Statut |
|----|----------|--------|------------------|--------|
| BN-11 | Création rapide | Hub → champ texte + créer | Entrée visible en liste, ticker front mis à jour | ☐ |
| BN-12 | Formulaire v2 complet | `/nouveau` — titre, priorité, modes, CTA, dates | Validation OK, champs persistés (`title`, `displayModes`, `ctaUrl` résolu) | ☐ |
| BN-13 | Programmation future | `status=scheduled`, `startAt` futur | Absent du ticker avant date ; actif après cron ou activation | ☐ |
| BN-14 | Activation / désactivation | Actions activer / désactiver (API admin ou toggle legacy) | Présence / absence immédiate ou ≤30 s (SSE) sur le front | ☐ |
| BN-15 | Dupliquer | Action duplicate sur une alerte | Copie brouillon, audit log, édition possible | ☐ |
| BN-16 | Archiver + redirect legacy | Archiver une alerte ; ouvrir `/admin/breaking-news` | Retirée du ticker ; redirect 308 → `/admin/actualite-chaude/breaking-news` | ☐ |
| BN-17 | Menu Actualité chaude | Sidebar « Actualité chaude » → Breaking News | Hub accessible, badge compteur alertes actives si applicable | ☐ |

#### 2.7.3 Canaux additionnels & temps réel (next-journal-numerique v2)

| ID | Scénario | Étapes | Résultat attendu | Statut |
|----|----------|--------|------------------|--------|
| BN-18 | Bandeau sous ticker | Alerte `displayModes` inclut `banner`, flag v2 ON | `BreakingBanner` — une alerte max, priorité la plus haute | ☐ |
| BN-19 | Hero page d'accueil | Alerte `critical` + mode `hero` | `BreakingHero` remplace ou complète le hero éditorial | ☐ |
| BN-20 | Popup modale | Alerte mode `popup` | `BreakingPopup` ; dismiss localStorage ; durée `popupDurationSec` | ☐ |
| BN-21 | SSE refresh ticker | `BREAKING_WEBSOCKET_ENABLED=true` ; modifier alerte en admin sans refresh | Ticker mis à jour ≤30 s ; fallback polling 60 s si SSE down | ☐ |

#### 2.7.4 API & non-régression

| ID | Scénario | Étapes | Résultat attendu | Statut |
|----|----------|--------|------------------|--------|
| BN-22 | API publique v2 | `GET /api/breaking-news/active?channel=ticker` | 200, payload legacy + v2 (`text`, `ctaUrl`, `priority`) | ☐ |
| BN-23 | Smoke script ticker | `node next-journal-numerique/scripts/ticker-smoke-test.mjs` | Exit 0, ≥1 breaking actif, tri priorité logué | ☐ |
| BN-24 | E2E admin → front | Créer breaking actif admin → `:444` sans refresh manuel | Texte visible dans ticker (SSE ou refresh page) | ☐ |

**Script smoke ticker :**

```bash
cd ct/next-journal-numerique
NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 node scripts/ticker-smoke-test.mjs
```

---

## 3. next-journal-numerique — Pages & parcours public

### 3.1 Accueil & navigation

| ID | Page / zone | Tests | Statut |
|----|-------------|-------|--------|
| HOME-01 | `/` Hero « La Une » | Article `isFeatured` ou fallback | ☐ |
| HOME-02 | Section « Articles à la une » | Grille featured (hors hero) | ☐ |
| HOME-03 | En continu, rubriques thématiques | Liens articles OK | ☐ |
| HOME-04 | Header 3 niveaux | Nav rubriques Strapi, breaking news ticker (§2.7 `BN-01`) | ☐ |
| HOME-05 | Footer | Liens institutionnels, abonnement | ☐ |
| NAV-01 | Menu mobile | Ouverture/fermeture, liens | ☐ |
| NAV-02 | Recherche header | `/recherche?q=` | ☐ |

### 3.2 Articles & contenus éditoriaux

| ID | Route | Tests | Statut |
|----|-------|-------|--------|
| ART-01 | `/article/[slug]` | Titre, couverture, **corps HTML éditeur** (images, listes, H2/H3) | ☐ |
| ART-02 | Article premium paywall | Aperçu + CTA login/abonnement | ☐ |
| ART-03 | Favoris article | Toggle bookmark → sync compte si connecté | ☐ |
| ART-04 | Partage social | Liens Facebook/X/LinkedIn | ☐ |
| ART-05 | Commentaires | Affichage section | ☐ |
| ART-06 | Recommandations | Articles même rubrique | ☐ |

### 3.3 Rubriques

| Rubrique | Route | Tests liste + détail | Statut |
|----------|-------|---------------------|--------|
| Politique | `/politique` | ☐ |
| Économie | `/economie` | ☐ |
| Société | `/societe` | ☐ |
| Sports | `/sports` | ☐ |
| Culture | `/culture` | ☐ |
| International | `/international` | ☐ |
| Régions | `/regions` | ☐ |
| Présidentiel | `/presidentiel` | ☐ |
| Gouvernement | `/gouvernement` | ☐ |
| Fact-check | `/fact-check` | ☐ |
| Multimédia | `/multimedia` | ☐ |
| Rubrique générique | `/rubrique` | ☐ |

### 3.4 Kiosque & abonnement (next-journal-numerique)

| ID | Route | Tests | Statut |
|----|-------|-------|--------|
| KIO-01 | `/kiosque` | Liste éditions | ☐ |
| KIO-02 | `/kiosque/archives` | Archives | ☐ |
| ABO-01 | `/subscription` | Redirect legacy vers portail abonnement | ☐ |
| ABO-02 | `/abonnement` (front) | Page info / redirect | ☐ |
| ABO-03 | `/conditions-abonnement` | Contenu statique | ☐ |

### 3.5 Services & données

| ID | Route | Tests | Statut |
|----|-------|-------|--------|
| SVC-01 | `/emplois`, `/emplois/[id]` | Liste + détail | ☐ |
| SVC-02 | `/appels-offres`, `/appels-offres/[id]` | Liste + détail | ☐ |
| SVC-03 | `/annonces-legales` | Liste | ☐ |
| SVC-04 | `/archives`, `/archives/[id]` | Archives | ☐ |
| SVC-05 | `/personnalites`, `/personnalite/[id]` | Annuaire | ☐ |
| SVC-06 | `/grands-evenements` | Liste | ☐ |
| SVC-07 | `/publicite` | Page annonceurs | ☐ |
| SVC-08 | `/newsletter` | Inscription | ☐ |
| SVC-09 | `/recherche` | Résultats full-text | ☐ |
| SVC-10 | `/favorites` | Liste favoris local + sync compte | ☐ |

### 3.6 Pages institutionnelles

| Route | Statut |
|-------|--------|
| `/about`, `/contact`, `/legal`, `/privacy`, `/cookies`, `/cgu` | ☐ |
| `/editorial`, `/publications`, `/partenariats`, `/mobile`, `/statistics` | ☐ |
| `/sitemap` | ☐ |
| `/accueil-2` (variante) | ☐ |

### 3.7 API next-journal-numerique

| ID | Route | Test | Statut |
|----|-------|------|--------|
| API-F01 | `GET /api/auth/session` | Session SSO | ☐ |
| API-F02 | `GET /api/auth/sso` | Bootstrap | ☐ |
| API-F03 | `GET/POST /api/reader/favorites` | Proxy abonnement | ☐ |
| API-F04 | `GET/POST /api/reader/history` | Historique lecture | ☐ |

---

## 4. Intégration react-dashboard-journal-numerique → next-journal-numerique (E2E contenu)

| ID | Scénario | Statut |
|----|----------|--------|
| E2E-01 | Créer article avec images alignées dans admin → vérifier rendu `/article/slug` | ☐ |
| E2E-02 | Marquer article `isFeatured` → visible hero + section « À la une » | ☐ |
| E2E-03 | Marquer `isPremium` (1 des 10 seed) → paywall front | ☐ |
| E2E-04 | Breaking news admin → ticker header front (voir **BN-11**, **BN-24** ; gate **BN-01**–**BN-06**) | ☐ |
| E2E-05 | Nouvelle rubrique admin → menu header après revalidation | ☐ |
| E2E-06 | Upload médiathèque → image inline éditeur → affichage article | ☐ |
| E2E-07 | Édition PDF admin → kiosque front | ☐ |
| E2E-08 | Personnalité admin → page `/personnalites` | ☐ |

---

## 5. Non-régression transversale

| ID | Domaine | Test | Statut |
|----|---------|------|--------|
| REG-01 | SEO | `title`, meta, canonical accueil + article | ☐ |
| REG-02 | Performance | LCP accueil < 3s (prod) | ☐ |
| REG-03 | Mobile | Responsive accueil + article | ☐ |
| REG-04 | Accessibilité | Contraste, focus clavier formulaires | ☐ |
| REG-05 | Ads | Emplacements `home-leaderboard`, `article-incontent` | ☐ |
| REG-06 | 404 | `/article/inexistant` → page erreur | ☐ |

---

## 6. Matrice de priorité (smoke quotidien)

Exécuter **avant chaque déploiement** :

1. AUTH-C01, AUTH-C03, AUTH-C07  
2. AUTH-F02, AUTH-F03  
3. HOME-01, ART-01  
4. E2E-01, E2E-02  
5. API-C02, API-F01  
6. **BN-01, BN-02, BN-05** (ticker breaking — bloquant)  
7. **BN-23** (smoke script API ticker)

---

## 7. Modèle de rapport de bug

```
ID test :
Environnement :
Navigateur :
Compte :
Étapes :
Résultat obtenu :
Résultat attendu :
Capture / logs :
Sévérité : Bloquant | Majeur | Mineur
```

---

## 8. Historique des exécutions

| Date | Exécuteur | Version / commit | Smoke | Complet | Notes |
|------|-----------|----------------|-------|---------|-------|
| | | | ☐ | ☐ | |

---

*Document généré pour la plateforme Cameroon Tribune — à mettre à jour à chaque nouveau module ou route.*  
*Dernière extension : §2.7 Breaking News (PROMPT 12.2 — CT-DOC-BREAKING-001), 24 cas `BN-*`.*
