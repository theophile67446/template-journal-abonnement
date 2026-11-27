# Plan de test — Module Publicités

> **Date** : 2026-06-01  
> **Application** : react-dashboard-journal-numerique (admin) + next-journal-numerique (site public) + strapi-journal-numerique (Strapi 5)  
> **Objectif** : Valider le cycle de vie complet des espaces publicitaires, des annonceurs et des réservations.

---

## 1. Pré-requis

- [ ] Le back-end Strapi est buildé et démarré (`npm run build && npm run develop`)
- [ ] Le seed a été exécuté (`npm run seed`)
- [ ] Le front-end est démarré (`npm run dev` dans `next-journal-numerique/`)
- [ ] L'admin custom est démarré (`npm run dev` dans `react-dashboard-journal-numerique/`)
- [ ] L'URL Strapi est accessible : `http://localhost:1337`

---

## 2. Données seed attendues

### 2.1 Annonceurs (12)

| # | Société | Statut |
|---|---------|--------|
| 1 | TotalEnergies Marketing Cameroun | actif |
| 2 | Orange Cameroun | actif |
| 3 | MTN Cameroun | actif |
| 4 | Société Générale Cameroun | actif |
| 5 | Banque Atlantique Cameroun | actif |
| 6 | BGFI Bank Cameroun | actif |
| 7 | EcoBank Cameroun | actif |
| 8 | PMUC - Pari Mutuel Urbain Camerounais | actif |
| 9 | Guinness Cameroun (SABC) | actif |
| 10 | DHL Express Cameroun | actif |
| 11 | Canal+ Cameroun | actif |
| 12 | FGVC Banque | actif |

### 2.2 Packages (5 — inchangés)

| Code | Nom | PlacementKey | Format |
|------|-----|-------------|--------|
| `pack-leaderboard` | Leaderboard Premium | `leaderboard` | `728x90 / 320x100` |
| `pack-skyscraper` | Skyscraper Latéral | `sidebar` | `300x600` |
| `pack-mrec` | Pavé MREC In-Content | `mrec` | `300x250` |
| `pack-newsletter` | Sponsoring Newsletter | `newsletter` | `Bannière 600x150 + lien sponsorisé` |
| `pack-publi-redactionnel` | Publi-rédactionnel Premium | `in-article` | `Format long-form 1500 mots` |

### 2.3 Réservations (12)

| Référence | Annonceur | Package | Période | Statut | Scénario |
|-----------|-----------|---------|---------|--------|----------|
| `RES-2026-001` | TotalEnergies | Leaderboard | 01/06 → 30/06 | **active** | Affichée (leaderboard) |
| `RES-2026-002` | Orange | Publi-rédactionnel | 01/06 → 15/06 | **active** | Affichée (in-article) |
| `RES-2026-003` | MTN | MREC | 11/05 → 31/05 | **confirmed** | ❌ Passée — ne doit PAS s'afficher |
| `RES-2026-004` | PMUC | Leaderboard | 01/05 → 31/05 | **completed** | ❌ Passée — ne doit PAS s'afficher |
| `RES-2026-005` | Banque Atlantique | MREC | 10/06 → 10/07 | **pending** | Affichée (mrec) |
| `RES-2026-006` | DHL | Skyscraper | 01/06 → 30/06 | **confirmed** | Affichée (sidebar) |
| `RES-2026-007` | Canal+ | Publi-rédactionnel | 16/06 → 15/07 | **active** | Affichée (in-article) |
| `RES-2026-008` | Société Générale | MREC | 01/06 → 09/06 | **confirmed** | Affichée (mrec) |
| `RES-2026-009` | FGVC Banque | Leaderboard | 01/07 → 31/07 | **pending** | ❌ Future — ne doit PAS s'afficher |
| `RES-2026-010` | ~~Guinness~~ | *supprimé* | — | — | Réservation retirée (chevauchement) |
| `RES-2026-011` | EcoBank | Skyscraper | 15/07 → 15/08 | **confirmed** | ❌ Future — ne doit PAS s'afficher |
| `RES-2026-012` | BGFI Bank | Publi-rédactionnel | 15/06 → 15/07 | **active** | Affichée (in-article) |

**Résultat attendu au 01/06/2026** : 4 réservations actives affichées, 7 non affichées (passées ou futures).

> **Note** : le système empêche deux réservations de chevaucher la même période sur un même package (contrainte métier lifecycle). D'où les dates consécutives ou disjointes.

---

## 3. Scénarios de test Admin (react-dashboard-journal-numerique)

### 3.1 Navigation

| Étape | Action | Résultat attendu |
|-------|--------|-----------------|
| 3.1.1 | Se connecter à `/admin` | Tableau de bord visible |
| 3.1.2 | Cliquer sur **Espaces publicitaires** dans la sidebar | Sous-menu s'ouvre avec *Packages*, *Réservations* |
| 3.1.3 | Cliquer sur *Packages* | Liste des 5 packages avec filtres et barre de recherche |
| 3.1.4 | Cliquer sur *Réservations* | Onglets horizontal *Calendrier* / *Liste* / *Annonceurs* |

### 3.2 Gestion des annonceurs

| Étape | Action | Résultat attendu |
|-------|--------|-----------------|
| 3.2.1 | Onglet *Annonceurs* | Liste des 12 annonceurs avec pagination |
| 3.2.2 | Cliquer **Nouvel annonceur** | Modal s'ouvre avec formulaire |
| 3.2.3 | Remplir formulaire + sauvegarder | Annonceur créé, toast de confirmation |
| 3.2.4 | Désactiver un annonceur (toggle `is_active`) | Statut passe à *Inactif*, réservations liées restent en base |

### 3.3 Création d'une réservation

| Étape | Action | Résultat attendu |
|-------|--------|-----------------|
| 3.3.1 | Onglet *Calendrier*, sélectionner un package | Calendrier + liste des réservations du package s'affichent |
| 3.3.2 | Cliquer **Nouvelle réservation** | Modal s'ouvre avec package pré-sélectionné |
| 3.3.3 | Choisir un annonceur, dates, contenu | Prix estimé calculé automatiquement |
| 3.3.4 | Choisir dates qui chevauchent une réservation existante | Warning de conflit affiché (si implémenté) |
| 3.3.5 | Sauvegarder | Réservation créée avec statut `pending`, toast confirmé |
| 3.3.6 | Vérifier dans Strapi Admin natif | La réservation apparaît dans *Réservation publicitaire* |

### 3.4 Activation / Désactivation d'un package

| Étape | Action | Résultat attendu |
|-------|--------|-----------------|
| 3.4.1 | Aller dans *Packages*, désactiver `pack-leaderboard` | `isActive` passe à `false` |
| 3.4.2 | Rafraîchir le front (home) | Les bannières leaderboard doivent disparaître ou afficher le fallback placeholder |
| 3.4.3 | Réactiver `pack-leaderboard` | Les bannières réapparaissent |

### 3.5 Annulation d'une réservation

| Étape | Action | Résultat attendu |
|-------|--------|-----------------|
| 3.5.1 | Ouvrir une réservation active (ex: RES-2026-001) | Modal d'édition |
| 3.5.2 | Changer le statut en `cancelled` + sauvegarder | Statut mis à jour |
| 3.5.3 | Rafraîchir le front | La pub TotalEnergies disparaît du leaderboard |
| 3.5.4 | Remettre le statut `active` | La pub réapparaît |

---

## 4. Scénarios de test Front-end (next-journal-numerique)

### 4.1 Affichage des publicités

| Page | Format | PlacementKey | Pub attendue |
|------|--------|-------------|--------------|
| Home (desktop) | `970×90` | leaderboard | TotalEnergies, ou fallback |
| Home (mobile) | `320×50` | leaderboard | Même pool (filtre format) |
| Article (in-content) | `640×120` | in-article | Orange, Canal+, BGFI |
| Article (sidebar) | `300×250` | mrec | Société Générale (jusqu'au 09/06), puis Banque Atlantique (à partir du 10/06) |
| Rubrique | `300×250` | mrec | Banque Atlantique, Société Générale |

### 4.2 Vérification du filtrage par date

| Étape | Action | Résultat attendu |
|-------|--------|-----------------|
| 4.2.1 | Ouvrir la home le 01/06/2026 | Voir TotalEnergies (leaderboard), Orange (in-article), SG (mrec), DHL (sidebar) |
| 4.2.2 | Simuler une date future (01/08/2026) | Voir BGFI (in-article), EcoBank (sidebar), FGVC (leaderboard) |
| 4.2.3 | Simuler une date passée (15/05/2026) | Voir PMUC (leaderboard), MTN (mrec) |

> **Note** : Pour simuler une date, modifier temporairement l'horloge système ou patcher `new Date()` dans `useActiveReservations`.

### 4.3 Vérification du filtrage par statut

| Étape | Action | Résultat attendu |
|-------|--------|-----------------|
| 4.3.1 | Vérifier la requête API | `booking_status[$in]=confirmed,active,pending` |
| 4.3.2 | Modifier une réservation en `cancelled` | Elle disparaît du front sous 5 min (TTL du cache SWR) |
| 4.3.3 | Modifier une réservation en `completed` | Elle disparaît car `end_date < aujourd'hui` |

> **Note importante** : Strapi 5 a un bug connu où les opérateurs `$gte`/`$lte` sur les champs `date` se comportent comme `$eq`. Le front contourne ce problème en récupérant toutes les réservations avec les bons statuts, puis en filtrant par date côté client (`isCampaignInRange`).

---

## 5. Scénarios de test API / Strapi natif

### 5.1 Endpoints publics

```bash
# Lister les packages actifs
curl "http://localhost:1337/api/ad-packages?filters[isActive][$eq]=true"

# Lister les réservations actives
curl "http://localhost:1337/api/ad-reservations?filters[booking_status][$in][0]=confirmed&filters[booking_status][$in][1]=active&filters[booking_status][$in][2]=pending&filters[start_date][$lte]=2026-06-01&filters[end_date][$gte]=2026-06-01&populate[ad_space]=true&populate[advertiser]=true"

# Lister les annonceurs
curl "http://localhost:1337/api/advertisers?filters[is_active][$eq]=true"
```

### 5.2 Permissions

| Endpoint | Public (sans token) | Authentifié | Admin |
|----------|-------------------|-------------|-------|
| `GET /ad-packages` | ✅ Oui | ✅ Oui | ✅ Oui |
| `GET /ad-reservations` | ✅ Oui (filtrées) | ✅ Oui | ✅ Oui |
| `GET /advertisers` | ✅ Oui (basique) | ✅ Oui | ✅ Oui |
| `POST /ad-reservations` | ❌ Non | ❌ Non | ✅ Oui |
| `PUT /ad-reservations/:id` | ❌ Non | ❌ Non | ✅ Oui |

---

## 6. Checklist de validation rapide

```
□ Seed exécuté sans erreur
□ 12 annonceurs visibles dans l'admin
□ 5 packages visibles dans l'admin
□ 12 réservations visibles dans l'admin
□ Réservations filtrables par package dans le calendrier
□ Création de réservation fonctionne (status = pending par défaut)
□ Désactivation d'un package masque la pub sur le front
□ Annulation d'une réservation masque la pub sur le front
□ Réservations passées (completed) non affichées
□ Réservations futures (start_date > today) non affichées
□ Le prix estimé s'affiche dans le formulaire de réservation
□ Les couleurs de marque s'affichent correctement sur le front
```

---

## 7. Commandes de déploiement (VPS)

```bash
# Sur le VPS
ssh root@srv1603650.hstgr.cloud
cd /tmp/react-dashboard-journal-numerique
git pull origin main
cd strapi-journal-numerique
npm run build

# Redémarrer le conteneur
cd /tmp/react-dashboard-journal-numerique
docker compose -f react-dashboard-journal-numerique.docker-compose.yml up -d --force-recreate react-dashboard-journal-numerique

# Exécuter le seed (depuis le conteneur)
docker exec -it react-dashboard-journal-numerique sh
cd /app/strapi-journal-numerique
npm run seed
exit
```

---

## 8. Notes de maintenance

- **Idempotence** : le seed peut être relancé sans créer de doublons (upsert par `company_name`, `code`, `reference`).
- **Images** : les réservations utilisent les images existantes du seed (`IMAGES.douala`, `IMAGES.yaounde`, `IMAGES.bamileke`).
- **Dates** : les réservations sont calées sur **juin 2026** pour la démo. Pour une démo future, ajuster les `start_date` / `end_date` dans `strapi-journal-numerique/scripts/data/ad-reservations.js`.
