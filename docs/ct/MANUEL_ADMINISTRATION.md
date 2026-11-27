# MANUEL D'ADMINISTRATION
## Plateforme Numérique Cameroon Tribune (CT)

**Version** : 1.0  
**Date** : Mai 2026  
**Destinataires** : Équipe rédaction, administrateurs système, responsables IT SOPECAM  
**Prérequis** : Accès à l'interface d'administration Strapi  

---

# PARTIE I — PRISE EN MAIN DE L'INTERFACE STRAPI

## 1.1 Accès à l'interface d'administration

| Interface | URL | Usage |
|---|---|---|
| **Admin strapi-journal-numerique** (éditorial) | `https://srv1603650.hstgr.cloud:1338/admin` | Gestion des contenus éditoriaux |
| **Admin strapi-abonnement-numerique** | `https://srv1603650.hstgr.cloud:1337/admin` | Gestion des abonnements |

> En développement local : `http://localhost:1337/admin` (strapi-journal-numerique) ou `http://localhost:1338/admin`

## 1.2 Connexion

1. Ouvrir l'URL admin dans un navigateur (Chrome recommandé)
2. Saisir l'adresse e-mail et le mot de passe administrateur
3. Cliquer **Se connecter**

En cas d'oubli du mot de passe → cliquer **Mot de passe oublié** → un lien de réinitialisation est envoyé par e-mail.

## 1.3 Navigation dans l'interface

```
┌─────────────────────────────────────────────────────────────────┐
│  [Logo Strapi]    Content Manager    Plugins    Settings        │
├──────────────┬──────────────────────────────────────────────────┤
│              │                                                   │
│  COLLECTION  │              ZONE DE TRAVAIL                     │
│    TYPES     │                                                   │
│              │  ┌─────────────────────────────────────────────┐ │
│  Articles    │  │  Liste des entrées / Formulaire d'édition   │ │
│  Rubriques   │  │                                             │ │
│  Auteurs     │  │                                             │ │
│  ...         │  └─────────────────────────────────────────────┘ │
│              │                                                   │
│  SINGLE      │                                                   │
│    TYPES     │                                                   │
│              │                                                   │
│  Global      │                                                   │
│  About       │                                                   │
└──────────────┴──────────────────────────────────────────────────┘
```

### Concepts clés

| Terme | Définition |
|---|---|
| **Collection Type** | Type de contenu à entrées multiples (ex. Articles, Personnalités) |
| **Single Type** | Type de contenu à entrée unique (ex. Global, About) |
| **Draft** | Brouillon — contenu sauvegardé mais non publié |
| **Published** | Contenu publié — visible sur le site |
| **Locale** | Langue de l'entrée (fr = français, en = anglais) |

---

# PARTIE II — GESTION DES ARTICLES

## 2.1 Créer un article

**Navigation** : Content Manager → Articles → **+ Create new entry**

### Champs obligatoires

| Champ | Type | Description |
|---|---|---|
| **title** | Texte | Titre de l'article (H1) |
| **slug** | Texte | URL de l'article (auto-généré depuis le titre, modifiable) |
| **content** | Riche (Blocks) | Corps de l'article |
| **rubric** | Relation | Rubrique principale (obligatoire) |
| **publishedAt** | Date | Date de publication |

### Champs optionnels importants

| Champ | Type | Description |
|---|---|---|
| **excerpt** | Texte | Chapô / résumé (affiché dans les listings) |
| **coverImage** | Média | Image de couverture (recommandé : 1200×630 px) |
| **author** | Relation | Auteur de l'article |
| **category** | Relation | Catégorie éditoriale (Actualité, Enquête, Décryptage…) |
| **isPremium** | Booléen | Cocher pour verrouiller avec le paywall |
| **isFeatured** | Booléen | Cocher pour mettre en avant sur l'accueil |
| **tags** | Texte (liste) | Mots-clés pour la recherche |
| **readingTime** | Nombre | Temps de lecture estimé (en minutes) |
| **viewCount** | Nombre | Compteur de vues (géré automatiquement) |

### Procédure de création

1. Remplir le **titre** → le slug se génère automatiquement
2. Vérifier et ajuster le slug si nécessaire (pas d'accents, pas d'espaces)
3. Choisir la **rubrique** dans la liste déroulante
4. Rédiger le **contenu** dans l'éditeur riche (Blocks Editor)
5. Ajouter l'**image de couverture** (voir section Médias)
6. Renseigner l'**auteur** et la **catégorie**
7. Cocher **isPremium** si l'article est réservé aux abonnés
8. Cliquer **Save** (brouillon) ou directement **Publish**

### Éditeur de contenu riche (Blocks Editor)

L'éditeur permet d'insérer :
- **Paragraphes** de texte
- **Titres** (H2, H3, H4)
- **Listes** à puces et numérotées
- **Citations** (blockquote)
- **Images** (depuis la médiathèque)
- **Liens** hypertexte
- **Séparateurs**

> Raccourcis clavier : `Ctrl+B` gras · `Ctrl+I` italique · `Ctrl+K` lien · `/` pour insérer un bloc

### Publier / Dépublier un article

- **Publier** : Cliquer le bouton **Publish** (en haut à droite)
- **Dépublier** : Cliquer **Unpublish** pour repasser en brouillon
- **Supprimer** : Cliquer **Delete** (irréversible — préférer Unpublish)

## 2.2 Modifier un article existant

1. Content Manager → Articles
2. Utiliser la **barre de recherche** ou les **filtres** (rubrique, statut, date)
3. Cliquer sur l'article à modifier
4. Effectuer les modifications
5. Cliquer **Save** puis **Publish**

## 2.3 Articles Premium (paywall)

Pour qu'un article soit verrouillé pour les non-abonnés :
- Cocher le champ **isPremium** = `true`
- Le site affichera automatiquement les 3 premiers paragraphes puis le mur d'abonnement

## 2.4 Article mis en avant (Hero)

Pour mettre un article à la Une de la page d'accueil :
- Cocher le champ **isFeatured** = `true`
- Un seul article featured est affiché dans le Hero ; si plusieurs sont cochés, c'est le plus récent qui s'affiche

---

# PARTIE III — GESTION DES RUBRIQUES

## 3.1 Rubriques disponibles

**Navigation** : Content Manager → Rubrics

Les rubriques sont préconfigurées. Ne pas en supprimer. Il est possible d'en ajouter de nouvelles.

| Slug | Nom | Couleur |
|---|---|---|
| `politique` | Politique | #F21F26 |
| `economie` | Économie | #1FA9E1 |
| `societe` | Société | #475467 |
| `sports` | Sports | #D97706 |
| `presidentiel` | Présidentiel | #066833 |
| `regions` | Régions | #0A8A43 |
| `international` | International | #1A3A6E |
| `culture` | Culture | #7B3FA0 |
| `gouvernement` | Gouvernement | #066833 |
| `grands-evenements` | Grands Événements | #0A8A43 |

## 3.2 Créer une sous-rubrique

**Navigation** : Content Manager → Categories

Les catégories sont les sous-rubriques. Exemple : `Politique → Assemblée Nationale`.

Champs à remplir :
- **name** : Nom affiché (ex. "Assemblée Nationale")
- **slug** : Identifiant URL (ex. `assemblee-nationale`)
- **rubric** : Rubrique parente

---

# PARTIE IV — GESTION DES AUTEURS

**Navigation** : Content Manager → Authors

## 4.1 Créer un auteur

| Champ | Description |
|---|---|
| **name** | Nom complet du journaliste |
| **slug** | Identifiant URL |
| **bio** | Biographie courte (2-3 lignes) |
| **avatar** | Photo de profil |
| **email** | Email professionnel (non affiché publiquement) |
| **role** | Rôle dans la rédaction (ex. Rédacteur en chef, Journaliste) |

---

# PARTIE V — MODULE BREAKING NEWS

**Navigation** : Content Manager → Breaking-news

Les breaking news sont les alertes défilantes affichées en haut de toutes les pages.

## 5.1 Créer une alerte Breaking News

| Champ | Type | Description |
|---|---|---|
| **text** | Texte | Texte de l'alerte (court, < 150 caractères) |
| **level** | Enum | Niveau d'urgence : `minor` · `info` · `major` · `urgent` |
| **link** | Texte | URL vers l'article associé (optionnel) |
| **isActive** | Booléen | Cocher pour activer l'affichage |
| **expiresAt** | Date | Date/heure de fin d'affichage automatique |

## 5.2 Niveaux d'alerte

| Niveau | Couleur | Usage |
|---|---|---|
| `minor` | Gris | Information de routine |
| `info` | Bleu | Information importante non urgente |
| `major` | Orange | Événement important à signaler |
| `urgent` | Rouge | Information urgente (élection, accident majeur, décès) |

## 5.3 Bonnes pratiques

- Une seule breaking news active à la fois (la plus récente est affichée)
- Toujours renseigner **expiresAt** pour éviter des alertes périmées
- Dépublier l'alerte dès qu'elle n'est plus d'actualité

---

# PARTIE VI — MODULE GOUVERNEMENT

## 6.1 Personnalités gouvernementales

**Navigation** : Content Manager → Government-personalities

### Créer une fiche personnalité gouvernementale

| Champ | Description |
|---|---|
| **name** | Nom complet (ex. "Paul BIYA") |
| **slug** | Identifiant URL |
| **title** | Titre officiel (ex. "Président de la République") |
| **photo** | Photo officielle (format portrait recommandé) |
| **biography** | Biographie structurée |
| **branch** | Branche institutionnelle (voir liste ci-dessous) |
| **isCurrentlyInOffice** | Booléen — en poste actuellement ? |
| **politicalParty** | Parti politique |
| **articles** | Articles CT liés à cette personnalité (relation) |

### Branches institutionnelles disponibles

- `presidence` — Présidence de la République
- `primature` — Primature
- `ministere` — Ministères
- `assemblee` — Assemblée Nationale
- `senat` — Sénat
- `judiciaire` — Pouvoir Judiciaire
- `gouvernorat` — Gouvernorats Régionaux

## 6.2 Fonctions gouvernementales

**Navigation** : Content Manager → Government-functions

Représente un poste dans l'organigramme (ex. "Ministre de l'Économie").

| Champ | Description |
|---|---|
| **title** | Intitulé du poste |
| **branch** | Branche institutionnelle |
| **ministry** | Ministère ou institution |
| **currentHolder** | Personnalité actuellement en poste (relation) |

## 6.3 Mandats

**Navigation** : Content Manager → Government-mandates

Trace l'historique des titulaires d'un poste.

| Champ | Description |
|---|---|
| **personality** | Personnalité concernée (relation) |
| **function** | Fonction occupée (relation) |
| **startDate** | Date de prise de fonction |
| **endDate** | Date de fin (laisser vide si toujours en poste) |
| **notes** | Contexte (nomination par décret, remaniement, etc.) |

## 6.4 Événements gouvernementaux

**Navigation** : Content Manager → Government-events

| Champ | Description |
|---|---|
| **title** | Intitulé de l'événement |
| **type** | Type : `nomination` · `remaniement` · `reaffectation` · `discours` · `ceremonie` |
| **date** | Date de l'événement |
| **description** | Résumé de l'événement |
| **personalities** | Personnalités impliquées (relation multiple) |
| **article** | Article CT associé (relation, optionnel) |

---

# PARTIE VII — MODULE PERSONNALITÉS PUBLIQUES

**Navigation** : Content Manager → Personalities

Annuaire des figures publiques camerounaises (non gouvernementales).

## 7.1 Créer un profil personnalité

| Champ | Description |
|---|---|
| **name** | Nom complet |
| **slug** | Identifiant URL |
| **category** | Catégorie : `politique` · `economie` · `sports` · `culture` · `societe` |
| **function** | Fonction actuelle (ex. "Entraîneur des Lions Indomptables") |
| **photo** | Portrait photo |
| **biography** | Biographie détaillée |
| **tags** | Mots-clés associés |
| **articles** | Articles CT mentionnant cette personnalité (relation) |

---

# PARTIE VIII — MODULE KIOSQUE NUMÉRIQUE

**Navigation** : Content Manager → Kiosque-editions

## 8.1 Ajouter une édition PDF

| Champ | Description |
|---|---|
| **title** | Titre de l'édition (ex. "Cameroon Tribune N°12345") |
| **slug** | Identifiant URL (ex. `ct-12345-15-mai-2026`) |
| **publicationDate** | Date de parution |
| **editionNumber** | Numéro de l'édition |
| **publication** | Publication : `cameroon-tribune` · `nyanga` · `ct-weekend` |
| **coverImage** | Image de couverture (JPG, 600×840 px recommandé) |
| **pdfFile** | Fichier PDF de l'édition |
| **pageCount** | Nombre de pages |
| **isPremium** | Cocher si réservé aux abonnés PDF/Combiné |
| **price** | Prix unitaire en FCFA (si vente à l'unité) |
| **summary** | Résumé des articles phares de cette édition |

## 8.2 Procédure d'upload d'une édition quotidienne

1. Préparer le PDF de l'édition du jour (nommage : `CT_YYYYMMDD.pdf`)
2. Content Manager → Kiosque-editions → **+ Create new entry**
3. Remplir le titre, la date, le numéro
4. Uploader le PDF via le champ **pdfFile** (bouton "Upload a file")
5. Uploader l'image de couverture (scan de la Une)
6. Cocher **isPremium** selon le plan d'accès
7. Cliquer **Publish**

> Les nouvelles éditions apparaissent automatiquement dans le widget kiosque de l'accueil et dans la section Kiosque.

---

# PARTIE IX — MODULE MULTIMÉDIA

**Navigation** : Content Manager → Multimedia-items

## 9.1 Ajouter un contenu multimédia

| Champ | Description |
|---|---|
| **title** | Titre du contenu |
| **slug** | Identifiant URL |
| **type** | Type : `video` · `podcast` · `gallery` · `infographic` · `live` |
| **thumbnail** | Vignette d'aperçu |
| **url** | URL de la vidéo (YouTube, Vimeo) ou du fichier audio |
| **duration** | Durée en secondes (pour vidéo et podcast) |
| **description** | Description du contenu |
| **rubric** | Rubrique associée |
| **publishedAt** | Date de publication |

### Intégration vidéo YouTube

Pour les vidéos hébergées sur YouTube :
- Coller l'URL YouTube complète dans le champ **url**
- Le lecteur embarqué sera affiché automatiquement sur le site

---

# PARTIE X — MODULE EMPLOIS & APPELS D'OFFRES

## 10.1 Offres d'emploi

**Navigation** : Content Manager → Jobs

| Champ | Description |
|---|---|
| **title** | Intitulé du poste |
| **slug** | Identifiant URL |
| **company** | Nom de l'entreprise recruteur |
| **companyLogo** | Logo de l'entreprise |
| **contractType** | Type : `cdi` · `cdd` · `stage` · `freelance` · `benevolat` |
| **location** | Ville ou région |
| **sector** | Secteur d'activité |
| **experienceLevel** | Niveau requis |
| **salaryRange** | Fourchette salariale (texte libre, optionnel) |
| **description** | Description complète du poste |
| **responsibilities** | Liste des missions |
| **requirements** | Prérequis et qualifications |
| **benefits** | Avantages offerts |
| **contactEmail** | Email de candidature |
| **applicationDeadline** | Date limite de candidature |
| **isFeatured** | Cocher pour offre mise en avant (payante) |
| **isPremium** | Cocher si accès réservé |
| **referenceCode** | Code de référence interne |

## 10.2 Appels d'offres

**Navigation** : Content Manager → Tenders

| Champ | Description |
|---|---|
| **title** | Intitulé de l'appel d'offres |
| **slug** | Identifiant URL |
| **reference** | Référence officielle |
| **issuer** | Organisme émetteur (maître d'ouvrage) |
| **sector** | Secteur (infrastructure, santé, éducation…) |
| **location** | Localisation du marché |
| **estimatedBudget** | Montant estimatif (optionnel) |
| **description** | Description du marché |
| **submissionDeadline** | Date limite de remise des offres |
| **documents** | Fichiers téléchargeables (DAO, cahier des charges) |
| **contactInfo** | Adresse et contact pour dépôt |
| **isPremium** | Cocher si accès réservé aux abonnés |

---

# PARTIE XI — MODULE CT VÉRIFIE (FACT-CHECKING)

**Navigation** : Content Manager → Fact-checks

## 11.1 Créer un fact-check

| Champ | Description |
|---|---|
| **claim** | L'affirmation à vérifier (citation exacte) |
| **verdict** | Verdict : `true` · `false` · `imprecise` · `context` |
| **explanation** | Analyse journalistique détaillée |
| **sources** | Sources utilisées (texte ou liste de liens) |
| **author** | Journaliste ayant effectué la vérification |
| **category** | Catégorie : `politique` · `economie` · `sante` · `desinformation` |
| **coverImage** | Image illustrative |
| **verificationDate** | Date de vérification |

### Verdicts et leur signification

| Code | Affichage | Signification |
|---|---|---|
| `true` | ✅ VRAI | L'affirmation est exacte et vérifiable |
| `false` | ❌ FAUX | L'affirmation est inexacte ou mensongère |
| `imprecise` | ⚠️ IMPRÉCIS | Partiellement vrai, partiellement faux |
| `context` | ℹ️ EN CONTEXTE | Vrai mais nécessite un contexte |

---

# PARTIE XII — GESTION DES PAGES INSTITUTIONNELLES

**Navigation** : Content Manager → Institutional-pages

Ces pages couvrent : À Propos, Contact, CGU, Mentions légales, Politique de confidentialité, etc.

## 12.1 Modifier une page institutionnelle

1. Content Manager → Institutional-pages
2. Sélectionner la page à modifier (ex. "À Propos")
3. Modifier le contenu dans l'éditeur riche
4. Cliquer **Save** puis **Publish**

> Ces pages sont éditées rarement. Ne pas supprimer les entrées existantes.

---

# PARTIE XIII — SINGLE TYPES (CONTENUS UNIQUES)

## 13.1 Global (paramètres généraux du site)

**Navigation** : Content Manager → Global

| Champ | Description |
|---|---|
| **siteName** | Nom du site (Cameroon Tribune) |
| **siteDescription** | Description SEO globale |
| **defaultSeoImage** | Image par défaut pour les partages sociaux |
| **favicon** | Icône du site |
| **socialLinks** | Liens réseaux sociaux (Facebook, Twitter, YouTube…) |
| **maintenanceMode** | Activer/désactiver le mode maintenance |

## 13.2 About (page À Propos)

**Navigation** : Content Manager → About

Contenu de la page de présentation de Cameroon Tribune. Modifier le texte et les médias via l'éditeur riche.

---

# PARTIE XIV — PACKAGES PUBLICITAIRES

**Navigation** : Content Manager → Ad-packages

## 14.1 Gérer les offres publicitaires

| Champ | Description |
|---|---|
| **name** | Nom du package (ex. "Leaderboard Desktop 1 mois") |
| **format** | Format : `leaderboard` · `banner-mobile` · `sponsored-content` · `mid-page` |
| **dimensions** | Dimensions en pixels (ex. "970×90") |
| **placement** | Emplacement sur le site |
| **duration** | Durée en jours |
| **price** | Prix en FCFA |
| **description** | Description pour les annonceurs |
| **isAvailable** | Cocher si le slot est disponible à la réservation |

---

# PARTIE XV — CODES PROMOTIONNELS

**Navigation** : Content Manager → Promo-codes

## 15.1 Créer un code promo

| Champ | Description |
|---|---|
| **code** | Code à saisir par l'utilisateur (ex. "LANCEMENT25") |
| **discountType** | Type : `percentage` (%) · `fixed` (montant fixe FCFA) |
| **discountValue** | Valeur de la remise (ex. 25 pour 25%) |
| **maxUses** | Nombre d'utilisations maximum |
| **usedCount** | Compteur d'utilisations (auto, lecture seule) |
| **expiresAt** | Date d'expiration |
| **isActive** | Cocher pour activer le code |
| **applicablePlans** | Plans d'abonnement éligibles (relation) |

---

# PARTIE XVI — GESTION DES MÉDIAS (MÉDIATHÈQUE)

## 16.1 Accéder à la médiathèque

**Navigation** : Content Manager → **Media Library** (icône en haut à gauche)

## 16.2 Uploader un fichier

1. Cliquer **+ Upload assets**
2. Glisser-déposer les fichiers ou cliquer **Browse files**
3. Ajouter les métadonnées : **nom alternatif** (Alt text) pour les images
4. Cliquer **Upload** pour confirmer

### Formats acceptés

| Type | Formats | Taille max recommandée |
|---|---|---|
| Images | JPG, PNG, WebP, SVG | 5 Mo |
| PDF (kiosque) | PDF | 50 Mo |
| Vidéo | MP4 (déconseillé — préférer YouTube) | 500 Mo |
| Audio | MP3, OGG | 100 Mo |

## 16.3 Bonne pratiques pour les images

- **Image de couverture d'article** : 1200×630 px minimum (ratio 16:9)
- **Portrait personnalité** : 400×500 px (ratio 4:5, fond neutre)
- **Couverture kiosque** : 600×840 px (ratio A4)
- **Logo entreprise (emploi)** : 200×200 px (carré)
- Toujours renseigner le texte alternatif (Alt) pour l'accessibilité SEO

## 16.4 Organiser la médiathèque

Créer des dossiers pour organiser les médias :
- Media Library → **+ Create folder**
- Exemples : `articles/2026/05` · `personnalites` · `kiosque` · `logos`

---

# PARTIE XVII — GESTION DES UTILISATEURS STRAPI

## 17.1 Rôles disponibles dans strapi-journal-numerique

| Rôle | Permissions |
|---|---|
| **Super Admin** | Accès complet à tout, y compris Settings |
| **Editor** | Créer, modifier, publier tous les contenus |
| **Author** | Créer et modifier ses propres contenus uniquement |
| **Viewer** | Lecture seule (pas de création ni modification) |

## 17.2 Créer un nouveau compte administrateur

1. **Settings** → **Administration Panel** → **Users**
2. Cliquer **+ Invite new user**
3. Remplir : Prénom, Nom, Email
4. Choisir le **Rôle**
5. Cliquer **Invite** — l'utilisateur reçoit un email avec un lien d'activation

## 17.3 Modifier les droits d'un utilisateur

1. **Settings** → **Administration Panel** → **Users**
2. Cliquer sur l'utilisateur
3. Modifier le **Rôle** et les permissions
4. Cliquer **Save**

## 17.4 Réinitialiser un mot de passe (admin)

```bash
# Via la CLI Docker sur le VPS
docker exec -it ct-strapi-journal-numerique-1 \
  npx strapi admin:reset-user-password \
  --email=adresse@email.com \
  --password=NouveauMotDePasse123!
```

---

# PARTIE XVIII — TOKENS API

## 18.1 Générer un token API (pour le front-end)

1. **Settings** → **API Tokens** → **+ Create new API Token**
2. Remplir :
   - **Name** : `next-journal-numerique-production`
   - **Token type** : `Read-only`
   - **Token duration** : `Unlimited`
3. Cliquer **Save**
4. **Copier immédiatement le token affiché** (il n'est visible qu'une seule fois)
5. Mettre à jour le fichier `/opt/ct/.env` sur le VPS :
   ```env
   STRAPI_JOURNAL_NUMERIQUE_API_TOKEN=<token_copié>
   ```
6. Redémarrer le container next-journal-numerique :
   ```bash
   cd /opt/ct && docker compose up -d --no-deps next-journal-numerique
   ```

> **Sécurité** : Ne jamais utiliser un token Full Access pour le front-end. Toujours `Read-only`.

## 18.2 Révoquer un token compromis

1. **Settings** → **API Tokens**
2. Cliquer sur le token concerné
3. Cliquer **Delete** → Confirmer
4. Générer un nouveau token et mettre à jour l'environnement

---

# PARTIE XIX — PERMISSIONS API (ACCÈS PUBLIC)

Les permissions contrôlent quels contenus sont accessibles sans token API.

**Navigation** : Settings → Users & Permissions plugin → Roles → **Public**

## 19.1 Permissions minimales recommandées pour le rôle Public

| Content Type | Permissions à activer |
|---|---|
| Article | `find`, `findOne` |
| Rubric | `find`, `findOne` |
| Category | `find`, `findOne` |
| Author | `find`, `findOne` |
| Personality | `find`, `findOne` |
| Government-personality | `find`, `findOne` |
| Breaking-news | `find`, `findOne` |
| Fact-check | `find`, `findOne` |
| Job | `find`, `findOne` |
| Tender | `find`, `findOne` |
| Kiosque-edition | `find`, `findOne` |
| Multimedia-item | `find`, `findOne` |
| Institutional-page | `find`, `findOne` |
| Global | `find` |
| About | `find` |

> Les champs sensibles (emails, données personnelles) doivent être masqués via le **Content Type Builder** → champ → **Private**.

---

# PARTIE XX — ADMINISTRATION SYSTÈME

## 20.1 Connexion au VPS

```bash
ssh root@srv1603650.hstgr.cloud
```

## 20.2 État des services

```bash
cd /opt/ct
docker compose ps
```

Résultat attendu :

```
NAME                 STATUS              PORTS
ct-nginx-1           running             0.0.0.0:80->80, 0.0.0.0:443->443, ...
ct-strapi-journal-numerique-1       running             
ct-next-journal-numerique-1       running             
ct-mysql-1           running (healthy)   
ct-strapi-1          running             
ct-nextjs-1          running             
ct-postgres-1        running             
```

## 20.3 Consulter les logs

```bash
# Logs en temps réel d'un service
docker compose logs -f strapi-journal-numerique

# Dernières 100 lignes
docker compose logs --tail=100 next-journal-numerique

# Logs Nginx (accès + erreurs)
docker compose logs --tail=200 nginx
```

## 20.4 Redémarrer un service

```bash
# Redémarrer uniquement Nginx (sans recréer le container)
docker compose restart nginx

# Redémarrer le strapi-journal-numerique
docker compose restart strapi-journal-numerique

# Redémarrer le next-journal-numerique
docker compose restart next-journal-numerique
```

## 20.5 Redémarrage complet de la plateforme

```bash
cd /opt/ct
docker compose down
docker compose up -d
```

## 20.6 Accéder au shell d'un container

```bash
# Shell interactif dans strapi-journal-numerique
docker exec -it ct-strapi-journal-numerique-1 sh

# Shell MySQL
docker exec -it ct-mysql-1 mysql -u strapi_ct_user -p strapi_ct

# Shell PostgreSQL
docker exec -it ct-postgres-1 psql -U strapi_ab_user strapi_abonnement
```

## 20.7 Injecter les données initiales (seed)

```bash
# Seed complet strapi-journal-numerique (articles, rubriques, personnalités, gouvernement)
docker exec -it ct-strapi-journal-numerique-1 npm run seed:ct

# Seed données d'exemple
docker exec -it ct-strapi-journal-numerique-1 npm run seed:example
```

> **Attention** : Le seed réinitialise les données existantes. Ne pas exécuter en production si des données réelles ont déjà été saisies.

---

# PARTIE XXI — DÉPANNAGE COURANT

## 21.1 Le site affiche une page blanche

```bash
# Vérifier les logs du front
docker compose logs --tail=50 next-journal-numerique

# Erreurs fréquentes :
# - "Cannot fetch API" → vérifier STRAPI_API_TOKEN dans .env
# - "Connection refused" → strapi-journal-numerique n'est pas démarré
docker compose ps strapi-journal-numerique
```

## 21.2 Les images ne s'affichent pas

```bash
# Vérifier que les uploads sont accessibles
curl -I https://srv1603650.hstgr.cloud:1338/uploads/<nom_fichier>

# Vérifier le volume Strapi
docker exec ct-strapi-journal-numerique-1 ls /app/public/uploads/ | head -20
```

## 21.3 Erreur 502 après un redéploiement

```bash
# TOUJOURS exécuter après un redéploiement
docker compose restart nginx
```

## 21.4 Strapi refuse de démarrer (MySQL not ready)

```bash
# Vérifier l'état de MySQL
docker compose ps mysql
# Si not healthy → attendre 30 secondes et redémarrer strapi-journal-numerique
docker compose restart strapi-journal-numerique
```

## 21.5 Impossible d'uploader un fichier volumineux (PDF kiosque)

Vérifier la configuration Nginx :
```bash
# La directive doit être présente dans nginx.conf
grep client_max_body_size /opt/ct/nginx.conf
# → client_max_body_size 500M;
```

Si le fichier est > 500 Mo, augmenter cette valeur et redémarrer Nginx.

## 21.6 Le seed échoue avec une erreur de contrainte

```bash
# Vider les tables avant de rejouer le seed
docker exec -it ct-mysql-1 mysql -u strapi_ct_user -p -e \
  "DELETE FROM strapi_ct.articles; DELETE FROM strapi_ct.rubrics;"
# Puis relancer le seed
docker exec -it ct-strapi-journal-numerique-1 npm run seed:ct
```

## 21.7 Token API invalide (401 Unauthorized)

1. Se connecter à l'admin Strapi : `https://srv1603650.hstgr.cloud:1338/admin`
2. Settings → API Tokens
3. Vérifier que le token `next-journal-numerique-production` existe et est actif
4. Si nécessaire, le régénérer et mettre à jour `/opt/ct/.env`
5. Redémarrer next-journal-numerique : `docker compose restart next-journal-numerique`

---

# PARTIE XXII — CHECKLIST QUOTIDIENNE ADMINISTRATEUR

Effectuer ces vérifications chaque matin :

```
□ Vérifier l'état des containers : docker compose ps
□ Vérifier les URLs publiques répondent bien en HTTP 200
□ Consulter les logs Nginx pour erreurs 502/503 de la nuit
□ Vérifier que la sauvegarde de la nuit s'est exécutée
□ Vérifier la date d'expiration SSL (certbot certificates)
□ S'assurer qu'aucune breaking news périmée n'est encore active
□ Vérifier l'espace disque : df -h /
```

---

# ANNEXE A — AIDE-MÉMOIRE ÉDITORIAL

| Action | Navigation Strapi |
|---|---|
| Publier un article | Content Manager → Articles → Ouvrir → **Publish** |
| Mettre en Une | Content Manager → Articles → Ouvrir → cocher `isFeatured` |
| Ajouter une breaking news | Content Manager → Breaking-news → **+ Create** |
| Uploader une édition PDF | Content Manager → Kiosque-editions → **+ Create** |
| Modifier la page À Propos | Content Manager → About → Éditer |
| Créer une offre d'emploi | Content Manager → Jobs → **+ Create** |
| Ajouter un fact-check | Content Manager → Fact-checks → **+ Create** |
| Créer un code promo | Content Manager → Promo-codes → **+ Create** |

# ANNEXE B — GLOSSAIRE STRAPI

| Terme | Signification |
|---|---|
| **Draft** | Brouillon, non publié |
| **Published** | Publié et visible sur le site |
| **Collection Type** | Modèle à entrées multiples |
| **Single Type** | Modèle à entrée unique |
| **Relation** | Lien entre deux types de contenus |
| **Media** | Fichier (image, PDF, vidéo, audio) |
| **Locale** | Langue du contenu (`fr`, `en`) |
| **API Token** | Clé d'accès pour les appels API |
| **Populate** | Récupérer les relations imbriquées dans une requête API |

---

*Manuel d'administration — Plateforme Numérique Cameroon Tribune — Mai 2026*
