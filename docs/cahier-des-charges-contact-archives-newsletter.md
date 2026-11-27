# Cahier des charges — Fonctionnalités Contact, Archives & Newsletter
## Cameroon Tribune — react-dashboard-journal-numerique

> **Version** : 1.0  
> **Date** : 21 juin 2026  
> **Périmètre** : next-journal-numerique (`/contact`, `/archives`, `/newsletter`) + Administration (react-dashboard-journal-numerique)  
> **Objectif** : Rendre ces trois fonctionnalités entièrement dynamiques et pilotables depuis l'interface d'administration react-dashboard-journal-numerique, sans modification de code pour les opérations courantes.

---

## Sommaire

1. [Contexte et état actuel](#1-contexte-et-état-actuel)
2. [Principes architecturaux](#2-principes-architecturaux)
3. [Fonctionnalité 1 — Contact & Aide](#3-fonctionnalité-1--contact--aide)
4. [Fonctionnalité 2 — Archives & Mémoire](#4-fonctionnalité-2--archives--mémoire)
5. [Fonctionnalité 3 — Newsletter](#5-fonctionnalité-3--newsletter)
6. [Schémas Strapi à créer](#6-schémas-strapi-à-créer)
7. [Routes API à créer dans react-dashboard-journal-numerique](#7-routes-api-à-créer-dans-react-dashboard-journal-numerique)
8. [Pages d'administration à créer](#8-pages-dadministration-à-créer)
9. [Évolutions du next-journal-numerique](#9-évolutions-du-next-journal-numerique)
10. [Plan d'implémentation](#10-plan-dimplémentation)
11. [Règles non fonctionnelles](#11-règles-non-fonctionnelles)

---

## 1. Contexte et état actuel

### 1.1 État actuel par fonctionnalité

| Fonctionnalité | Page next-journal-numerique | Admin react-dashboard-journal-numerique | Strapi CT | Verdict |
|---|---|---|---|---|
| **Contact** | `/contact` — 100 % statique (emails, téléphones, FAQ codés en dur) | Absent | Absent | ❌ Non piloté |
| **Archives** | `/archives` — 100 % statique (collections Unsplash, aucune vraie donnée) | Absent | Absent | ❌ Non piloté |
| **Newsletter** | `/newsletter` — Inscription fonctionnelle vers Strapi, désabonnement basique | `/admin/newsletter` — Liste lecture seule + export CSV | `newsletter_subscribers` (email, topics, isActive) | ⚠️ Partiellement fonctionnel |

### 1.2 Lacunes identifiées

**Contact :**
- Informations de contact non modifiables sans déploiement
- FAQ impossible à maintenir sans code
- Aucun formulaire de message fonctionnel (affichage only)
- Aucune traçabilité des demandes entrantes

**Archives :**
- Zéro contenu réel — photos Unsplash en placeholder
- Aucune collection gérée en base
- La recherche ne fait rien
- Pas de lien avec les vrais documents historiques CT

**Newsletter :**
- Statistiques affichées ("48 000+ abonnés") entièrement fictives
- Double opt-in déclaré mais email de confirmation jamais envoyé
- Thématiques codées en dur dans le JSX
- Aucune capacité d'envoi de campagnes depuis l'admin
- Aucune segmentation ni statistiques réelles

---

## 2. Principes architecturaux

### 2.1 Stack technique (existant à respecter)

- **Strapi CT** (v5) — base de données MySQL, port interne 1337
- **react-dashboard-journal-numerique** — Next.js 14 App Router, proxy via `/api/strapi/[...path]`
- **next-journal-numerique** — Next.js 14, `NEXT_PUBLIC_STRAPI_URL` baked au build pour appels client, `STRAPI_URL` serveur
- **Emails** — à implémenter via un service transactionnel (Nodemailer + SMTP ou Resend/Brevo)

### 2.2 Règles de conception

1. **Tout contenu éditorial passe par Strapi CT** — aucune donnée hardcodée dans le JSX
2. **Toute opération admin passe par le proxy** `/api/strapi/[...path]` du react-dashboard-journal-numerique
3. **Le next-journal-numerique ne contacte jamais Strapi directement** pour les opérations authentifiées
4. **Compatibilité avec les 10+ autres projets sur le VPS** — aucun restart global, aucune modification système
5. **Cohérence visuelle** avec le design system react-dashboard-journal-numerique existant (composants AdminHeader, CrudPage, AdminSidebar)

---

## 3. Fonctionnalité 1 — Contact & Aide

### 3.1 Objectif

Rendre la page `/contact` entièrement pilotable : coordonnées des services, FAQ, page d'aide intégrée — le tout modifiable depuis l'admin sans toucher au code.

### 3.2 Sous-fonctionnalités

#### 3.2.1 Gestion des services de contact

**Besoin :** L'administrateur peut créer, modifier, réordonner et désactiver les fiches des services contactables (Rédaction, Régie Publicitaire, Abonnements, Direction, etc.).

**Champs par service :**

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `name` | string | ✅ | Nom du service (ex. "Rédaction") |
| `description` | text | ✅ | Description courte de ce service |
| `email` | email | ✅ | Adresse email de contact |
| `phone` | string | — | Numéro de téléphone avec indicatif |
| `hours` | string | — | Horaires d'ouverture (ex. "Lun-Ven : 7h30 - 17h00") |
| `icon` | enumeration | ✅ | Icône Lucide associée (liste figée) |
| `color` | string | — | Code couleur hex pour l'accent visuel |
| `sortOrder` | integer | ✅ | Ordre d'affichage (glisser-déposer en admin) |
| `isActive` | boolean | ✅ | Masquer/afficher sur le site |

**Comportement next-journal-numerique :** La grille des services est rendue via un appel API au chargement de la page, triée par `sortOrder`, filtrée sur `isActive = true`.

#### 3.2.2 Gestion de la FAQ

**Besoin :** L'administrateur peut gérer les questions fréquentes affichées sur la page contact, organisées par catégories.

**Champs par entrée FAQ :**

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `question` | string | ✅ | Texte de la question |
| `answer` | richtext | ✅ | Réponse (texte formaté, liens possibles) |
| `category` | enumeration | ✅ | Catégorie (`general`, `abonnement`, `numerique`, `publicite`, `technique`) |
| `sortOrder` | integer | ✅ | Ordre d'affichage au sein de la catégorie |
| `isActive` | boolean | ✅ | Masquer/afficher |

**Comportement next-journal-numerique :** Accordéon groupé par catégorie, rendu dynamique depuis Strapi.

#### 3.2.3 Formulaire de contact avec stockage des messages

**Besoin :** Les visiteurs peuvent envoyer un message via le formulaire `/contact`. Ce message est stocké en base, consultable depuis l'admin, et déclenche une notification email à l'équipe.

**Champs du formulaire (côté visiteur) :**

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `name` | string | ✅ | Nom et prénom |
| `email` | email | ✅ | Adresse email de l'expéditeur |
| `subject` | enumeration | ✅ | Sujet (`information`, `abonnement`, `publicite`, `technique`, `redaction`, `autre`) |
| `message` | text | ✅ | Corps du message (max 2000 caractères) |
| `phone` | string | — | Téléphone optionnel |
| `consent` | boolean | ✅ | Consentement RGPD (case à cocher obligatoire) |

**Champs stockés en base (Strapi) :**

Tous les champs ci-dessus + :

| Champ | Type | Description |
|---|---|---|
| `status` | enumeration | `new` / `read` / `replied` / `archived` |
| `ipAddress` | string | IP de l'expéditeur (anti-spam) |
| `userAgent` | string | Navigateur (anti-spam) |
| `repliedAt` | datetime | Date de réponse si traitée |
| `adminNote` | text | Note interne de l'équipe |

**Flux de traitement :**
1. Visiteur soumet le formulaire → validation next-journal-numerique
2. `POST /api/contact/send` (route API custom dans next-journal-numerique) → stockage dans Strapi + envoi email de notification à l'équipe (adresse configurable dans Paramètres admin)
3. Email de confirmation automatique envoyé à l'expéditeur
4. Admin voit le message dans react-dashboard-journal-numerique avec statut "Nouveau"
5. Admin peut changer le statut, ajouter une note interne, marquer comme traité

**Sécurité anti-spam :**
- Rate limiting : 3 messages par heure par IP
- Honeypot field caché dans le formulaire
- Validation server-side stricte de tous les champs

#### 3.2.4 Informations générales de contact (adresse, horaires globaux)

Gérées via le content type `global` existant de Strapi (ajout de champs `contactAddress`, `contactHours`, `contactMapUrl`). Éditables depuis la page Paramètres de react-dashboard-journal-numerique.

### 3.3 Maquette fonctionnelle de la page `/contact` (dynamique)

```
/contact
├── Hero (titre éditable via institutional-page slug="contact")
├── Section "Nos services"
│   └── Grille de cartes — données depuis contact_services (Strapi)
├── Section "Formulaire de contact"
│   └── Formulaire → POST /api/contact/send (next-journal-numerique API route)
├── Section "FAQ"
│   └── Accordéon groupé par catégorie — données depuis faqs (Strapi)
├── Section "Nous trouver"
│   └── Adresse + carte (coordonnées depuis global Strapi)
└── Section "Réseaux sociaux"
    └── Liens depuis global Strapi
```

### 3.4 Interface d'administration (react-dashboard-journal-numerique)

**Menu :** `Plateforme > Contact & Aide`

**Sous-pages :**

| Sous-page | URL admin | Description |
|---|---|---|
| Messages reçus | `/admin/contact/messages` | Liste + filtres + changement de statut |
| Services | `/admin/contact/services` | CRUD complet des services de contact |
| FAQ | `/admin/contact/faq` | CRUD avec catégories et tri drag-and-drop |

---

## 4. Fonctionnalité 2 — Archives & Mémoire

### 4.1 Objectif

Transformer la page `/archives` en véritable portail documentaire et mémoriel de Cameroon Tribune, avec des collections historiques gérées en base, une recherche fonctionnelle, et une galerie d'archives authentiques.

### 4.2 Sous-fonctionnalités

#### 4.2.1 Gestion des collections thématiques

**Besoin :** L'administrateur peut créer des collections thématiques (ex. "L'Aube de la Nation 1960-1970", "L'Épopée des Lions") avec images, description et documents associés.

**Champs d'une collection :**

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `title` | string | ✅ | Titre de la collection |
| `slug` | uid | ✅ | Identifiant URL |
| `period` | string | — | Période couverte (ex. "1960 - 1974") |
| `description` | text | ✅ | Description courte |
| `coverImage` | media | ✅ | Image de couverture (depuis médiathèque Strapi) |
| `category` | enumeration | ✅ | `histoire`, `sports`, `politique`, `culture`, `societe`, `international` |
| `documentCount` | string | — | Label affiché (ex. "124 documents") |
| `isPublished` | boolean | ✅ | Visible ou non sur le site |
| `isFeatured` | boolean | — | Mise en avant sur la page d'accueil archives |
| `sortOrder` | integer | ✅ | Ordre d'affichage |

#### 4.2.2 Gestion des items mémoriels

**Besoin :** L'administrateur peut alimenter la section "Mémoire" avec des événements historiques marquants : première édition CT, visites officielles, événements sportifs.

**Champs d'un item mémoriel :**

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `title` | string | ✅ | Titre de l'événement |
| `date` | string | ✅ | Date ou période (ex. "1er Juillet 1974", "1991") |
| `type` | enumeration | ✅ | `DOCUMENT`, `PHOTO`, `DOSSIER`, `VIDEO`, `UNE` |
| `image` | media | ✅ | Photo ou scan (depuis médiathèque Strapi) |
| `description` | text | — | Description de l'événement |
| `collection` | relation | — | Lien vers une collection thématique |
| `isPublished` | boolean | ✅ | Visible ou non |
| `sortOrder` | integer | — | Ordre d'affichage |

#### 4.2.3 Recherche dans les archives

**Besoin :** La barre de recherche sur `/archives` doit renvoyer des résultats réels provenant des collections et items mémoriels.

**Implémentation :**
- Route API `GET /api/archives/search?q={query}` dans next-journal-numerique
- Recherche en `$containsi` sur `title`, `description`, `period` dans `archive_collections` et `archive_items`
- Résultats regroupés par type (collections / items)
- Retour en JSON, rendu côté client (React Query ou useEffect)

#### 4.2.4 Page de détail d'une collection

**Besoin :** Chaque collection a sa propre page `/archives/[slug]` qui liste les items mémoriels qui lui sont rattachés.

**Contenu :**
- En-tête : titre, période, description, image couverture
- Grille des items de la collection (photos, documents)
- Lien vers les éditions PDF correspondantes dans le Kiosque (si applicable)

### 4.3 Maquette fonctionnelle de la page `/archives` (dynamique)

```
/archives
├── Hero (dynamique — institutional-page slug="archives")
├── Barre de recherche
│   └── GET /api/archives/search?q=... → résultats dynamiques
├── Section "Collections thématiques"
│   └── Grille de cartes — données depuis archive_collections (Strapi)
│       Filtre par catégorie (histoire, sports, politique...)
├── Section "Mémoire"
│   └── Ligne temporelle — données depuis archive_items (Strapi)
└── Lien vers Kiosque archives (PDF)
```

**Page détail :** `/archives/[slug]`
```
├── En-tête de la collection
├── Grille des items liés
└── Navigation précédent/suivant entre collections
```

### 4.4 Interface d'administration (react-dashboard-journal-numerique)

**Menu :** `Kiosque & Multimédia > Archives`

**Sous-pages :**

| Sous-page | URL admin | Description |
|---|---|---|
| Collections | `/admin/archives/collections` | CRUD complet des collections thématiques |
| Nouvelle collection | `/admin/archives/collections/nouveau` | Formulaire de création |
| Items mémoriels | `/admin/archives/items` | CRUD complet des items |
| Nouvel item | `/admin/archives/items/nouveau` | Formulaire de création avec upload image |

---

## 5. Fonctionnalité 3 — Newsletter

### 5.1 Objectif

Transformer le système newsletter de CT en un outil de gestion complet : gestion des abonnés, envoi de campagnes, opt-in réel, statistiques, segmentation par thématique — tout piloté depuis react-dashboard-journal-numerique.

### 5.2 Sous-fonctionnalités

#### 5.2.1 Gestion des thématiques

**Besoin :** Les thématiques de la newsletter (actuellement hardcodées) doivent être gérables depuis l'admin : créer, modifier, activer/désactiver, réordonner.

**Champs d'une thématique :**

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `id` | string | ✅ | Identifiant technique (ex. "politique") |
| `label` | string | ✅ | Libellé affiché (ex. "Politique") |
| `description` | string | — | Description courte |
| `color` | string | — | Couleur d'accent hex |
| `sortOrder` | integer | ✅ | Ordre d'affichage dans le formulaire |
| `isActive` | boolean | ✅ | Visible ou non dans le formulaire d'inscription |

**Évolution Strapi :** Créer un content type `newsletter_topic`. Le champ `topics` de `newsletter_subscriber` reste JSON (tableau d'IDs).

#### 5.2.2 Gestion des abonnés (amélioration de l'existant)

**Existant :** Page `/admin/newsletter` qui liste les abonnés avec export CSV et suppression.

**À ajouter :**

| Fonctionnalité | Description |
|---|---|
| Filtrage par thématique | Dropdown filtre par thématique sélectionnée |
| Filtrage par statut | `isActive` = Actif / Inactif |
| Statistiques d'en-tête | Total abonnés, actifs, inactifs, confirmés |
| Export segmenté | Export CSV filtré selon les critères actifs |
| Désactivation en masse | Sélection multiple + désactiver |
| Suppression en masse | Sélection multiple + supprimer (RGPD) |
| Confirmation manuelle | Marquer un abonné comme confirmé manuellement |
| Historique des envois | Voir quelles campagnes ont été envoyées à cet abonné |

**Évolution Strapi :** Ajouter les champs manquants à `newsletter_subscriber` :

| Champ | Type | Description |
|---|---|---|
| `isConfirmed` | boolean | Double opt-in validé |
| `confirmedAt` | datetime | Date de confirmation |
| `unsubscribeToken` | string (unique) | Token pour désabonnement one-click |
| `lastSentAt` | datetime | Date du dernier envoi reçu |
| `source` | enumeration | Déjà présent (`footer`, `page`, `banner`, `other`) |

#### 5.2.3 Double opt-in réel

**Besoin :** À l'inscription, un email de confirmation doit être envoyé. L'abonnement n'est actif qu'après clic sur le lien de confirmation.

**Flux technique :**

```
1. POST /api/newsletter/subscribe (next-journal-numerique API route)
   → Valider email + domaine
   → Générer unsubscribeToken unique (UUID)
   → Créer subscriber dans Strapi (isActive: false, isConfirmed: false)
   → Envoyer email de confirmation avec lien :
     https://{CT_URL}/api/newsletter/confirm?token={unsubscribeToken}

2. GET /api/newsletter/confirm?token={token} (next-journal-numerique API route)
   → Trouver subscriber par token
   → SET isActive: true, isConfirmed: true, confirmedAt: now()
   → Rediriger vers /newsletter?confirmed=1

3. GET /api/newsletter/unsubscribe?token={token} (next-journal-numerique API route)
   → Trouver subscriber par token
   → SET isActive: false
   → Rediriger vers /newsletter?unsubscribed=1
```

**Configuration email (react-dashboard-journal-numerique Paramètres) :**
- Hôte SMTP, port, utilisateur, mot de passe
- Adresse expéditeur ("newsletter@cameroon-tribune.cm")
- Nom d'expéditeur ("Cameroon Tribune")

#### 5.2.4 Gestion des campagnes

**Besoin :** L'administrateur peut créer une campagne newsletter, choisir les thématiques ciblées, composer le contenu, planifier l'envoi, et suivre les statistiques.

**Champs d'une campagne :**

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `title` | string | ✅ | Titre interne de la campagne |
| `subject` | string | ✅ | Objet de l'email |
| `previewText` | string | — | Texte de prévisualisation (preview snippet) |
| `status` | enumeration | ✅ | `draft` / `scheduled` / `sending` / `sent` / `cancelled` |
| `targetTopics` | json | — | Thématiques ciblées (vide = tous) |
| `scheduledAt` | datetime | — | Date/heure d'envoi planifié |
| `sentAt` | datetime | — | Date/heure d'envoi effectif |
| `recipientCount` | integer | — | Nombre de destinataires au moment de l'envoi |
| `openCount` | integer | — | Nombre d'ouvertures (si tracking) |
| `clickCount` | integer | — | Nombre de clics (si tracking) |
| `htmlContent` | richtext/longtext | ✅ | Corps HTML de l'email |
| `textContent` | text | — | Version texte brut |
| `articlesIncluded` | json | — | IDs des articles inclus (sélection depuis la liste articles) |
| `templateId` | string | — | Modèle utilisé |

**Flux d'envoi d'une campagne :**

```
Admin crée campagne → [DRAFT]
Admin prévisualise (aperçu dans l'admin)
Admin envoie test à son email personnel
Admin déclenche envoi → [SENDING]
  → Récupérer tous subscribers (isActive: true, isConfirmed: true)
  → Filtrer par targetTopics si défini
  → Batcher l'envoi (100 emails/batch, délai entre batches)
  → Mettre à jour recipientCount
  → Statut → [SENT], sentAt = now()
OU
Admin planifie → [SCHEDULED]
  → Un cron job (ou vérification périodique) déclenche à scheduledAt
```

**Note :** Pour la V1, l'envoi peut être synchrone (déclenché manuellement). La planification automatique est optionnelle (V2).

#### 5.2.5 Modèles d'email (templates)

**Besoin :** L'administrateur peut gérer des modèles d'email réutilisables pour les campagnes (template matinale, template breaking, template événement).

**Champs d'un modèle :**

| Champ | Type | Description |
|---|---|---|
| `name` | string | Nom interne du modèle |
| `description` | text | Description de l'usage |
| `htmlTemplate` | longtext | HTML avec variables (ex. `{{subject}}`, `{{articles}}`) |
| `isDefault` | boolean | Modèle par défaut pour les nouvelles campagnes |

**Variables disponibles dans les templates :**
- `{{subject}}` — Objet de la campagne
- `{{previewText}}` — Texte de preview
- `{{articles}}` — Bloc HTML des articles sélectionnés (rendu automatique)
- `{{unsubscribeUrl}}` — Lien de désabonnement personnalisé
- `{{recipientEmail}}` — Email du destinataire
- `{{date}}` — Date de l'envoi formatée en français
- `{{logoUrl}}` — Logo CT
- `{{ctUrl}}` — URL du site CT

#### 5.2.6 Statistiques newsletter

**Besoin :** Un tableau de bord newsletter avec les métriques clés.

**Métriques à afficher :**

| Métrique | Source | Calcul |
|---|---|---|
| Total abonnés | Strapi `newsletter_subscribers` | COUNT(*) |
| Abonnés actifs (confirmés) | Strapi | COUNT(isActive=true AND isConfirmed=true) |
| Abonnés non confirmés | Strapi | COUNT(isConfirmed=false) |
| Désabonnés (30 derniers jours) | Strapi | — |
| Campagnes envoyées | Strapi `newsletter_campaigns` | COUNT(status='sent') |
| Taux d'ouverture moyen | Strapi | AVG(openCount/recipientCount) — si tracking |
| Évolution abonnés (graphe) | Strapi | COUNT par mois |
| Thématiques les plus choisies | Strapi | Décompte des topics |

**Affichage :** Dashboard avec cards KPI + graphe d'évolution (Chart.js ou recharts).

### 5.3 Interface d'administration (react-dashboard-journal-numerique)

**Menu :** Section dédiée `Newsletter` dans la sidebar

**Sous-pages :**

| Sous-page | URL admin | Description |
|---|---|---|
| Dashboard newsletter | `/admin/newsletter` | KPIs, graphes, accès rapides |
| Abonnés | `/admin/newsletter/abonnes` | Liste complète avec filtres avancés |
| Thématiques | `/admin/newsletter/thematiques` | CRUD des thématiques |
| Campagnes | `/admin/newsletter/campagnes` | Liste + création |
| Nouvelle campagne | `/admin/newsletter/campagnes/nouveau` | Formulaire complet |
| Détail campagne | `/admin/newsletter/campagnes/[id]` | Stats + prévisualisation |
| Modèles | `/admin/newsletter/modeles` | CRUD des templates |
| Paramètres email | `/admin/newsletter/parametres` | Config SMTP |

---

## 6. Schémas Strapi à créer

### 6.1 `contact_service` (nouveau)

```json
{
  "kind": "collectionType",
  "collectionName": "contact_services",
  "attributes": {
    "name":        { "type": "string", "required": true },
    "description": { "type": "text", "required": true },
    "email":       { "type": "email", "required": true },
    "phone":       { "type": "string" },
    "hours":       { "type": "string" },
    "icon":        { "type": "enumeration", "enum": ["Newspaper","Megaphone","CreditCard","Users","Globe","Headphones","Briefcase","MessageSquare","FileText"] },
    "color":       { "type": "string" },
    "sortOrder":   { "type": "integer", "default": 0 },
    "isActive":    { "type": "boolean", "default": true }
  }
}
```

### 6.2 `faq` (nouveau)

```json
{
  "kind": "collectionType",
  "collectionName": "faqs",
  "attributes": {
    "question":   { "type": "string", "required": true },
    "answer":     { "type": "richtext", "required": true },
    "category":   { "type": "enumeration", "enum": ["general","abonnement","numerique","publicite","technique"], "default": "general" },
    "sortOrder":  { "type": "integer", "default": 0 },
    "isActive":   { "type": "boolean", "default": true }
  }
}
```

### 6.3 `contact_message` (nouveau)

```json
{
  "kind": "collectionType",
  "collectionName": "contact_messages",
  "options": { "draftAndPublish": false },
  "attributes": {
    "name":       { "type": "string", "required": true },
    "email":      { "type": "email", "required": true },
    "phone":      { "type": "string" },
    "subject":    { "type": "enumeration", "enum": ["information","abonnement","publicite","technique","redaction","autre"], "required": true },
    "message":    { "type": "text", "required": true },
    "consent":    { "type": "boolean", "required": true },
    "status":     { "type": "enumeration", "enum": ["new","read","replied","archived"], "default": "new" },
    "ipAddress":  { "type": "string" },
    "userAgent":  { "type": "string" },
    "repliedAt":  { "type": "datetime" },
    "adminNote":  { "type": "text" }
  }
}
```

### 6.4 `archive_collection` (nouveau)

```json
{
  "kind": "collectionType",
  "collectionName": "archive_collections",
  "attributes": {
    "title":         { "type": "string", "required": true },
    "slug":          { "type": "uid", "targetField": "title" },
    "period":        { "type": "string" },
    "description":   { "type": "text", "required": true },
    "coverImage":    { "type": "media", "multiple": false, "allowedTypes": ["images"] },
    "category":      { "type": "enumeration", "enum": ["histoire","sports","politique","culture","societe","international"], "required": true },
    "documentCount": { "type": "string" },
    "isPublished":   { "type": "boolean", "default": false },
    "isFeatured":    { "type": "boolean", "default": false },
    "sortOrder":     { "type": "integer", "default": 0 }
  }
}
```

### 6.5 `archive_item` (nouveau)

```json
{
  "kind": "collectionType",
  "collectionName": "archive_items",
  "attributes": {
    "title":       { "type": "string", "required": true },
    "date":        { "type": "string", "required": true },
    "type":        { "type": "enumeration", "enum": ["DOCUMENT","PHOTO","DOSSIER","VIDEO","UNE"], "required": true },
    "image":       { "type": "media", "multiple": false, "allowedTypes": ["images"] },
    "description": { "type": "text" },
    "collection":  { "type": "relation", "relation": "manyToOne", "target": "api::archive-collection.archive-collection" },
    "isPublished": { "type": "boolean", "default": false },
    "sortOrder":   { "type": "integer", "default": 0 }
  }
}
```

### 6.6 `newsletter_topic` (nouveau)

```json
{
  "kind": "collectionType",
  "collectionName": "newsletter_topics",
  "attributes": {
    "topicId":     { "type": "string", "required": true, "unique": true },
    "label":       { "type": "string", "required": true },
    "description": { "type": "string" },
    "color":       { "type": "string" },
    "sortOrder":   { "type": "integer", "default": 0 },
    "isActive":    { "type": "boolean", "default": true }
  }
}
```

### 6.7 `newsletter_campaign` (nouveau)

```json
{
  "kind": "collectionType",
  "collectionName": "newsletter_campaigns",
  "options": { "draftAndPublish": false },
  "attributes": {
    "title":            { "type": "string", "required": true },
    "subject":          { "type": "string", "required": true },
    "previewText":      { "type": "string" },
    "status":           { "type": "enumeration", "enum": ["draft","scheduled","sending","sent","cancelled"], "default": "draft" },
    "targetTopics":     { "type": "json" },
    "scheduledAt":      { "type": "datetime" },
    "sentAt":           { "type": "datetime" },
    "recipientCount":   { "type": "integer" },
    "openCount":        { "type": "integer", "default": 0 },
    "clickCount":       { "type": "integer", "default": 0 },
    "htmlContent":      { "type": "richtext" },
    "textContent":      { "type": "text" },
    "articlesIncluded": { "type": "json" }
  }
}
```

### 6.8 `newsletter_template` (nouveau)

```json
{
  "kind": "collectionType",
  "collectionName": "newsletter_templates",
  "attributes": {
    "name":         { "type": "string", "required": true },
    "description":  { "type": "text" },
    "htmlTemplate": { "type": "text", "required": true },
    "isDefault":    { "type": "boolean", "default": false }
  }
}
```

### 6.9 Évolution de `newsletter_subscriber` (existant)

Ajouter les champs manquants :

```json
"isConfirmed":      { "type": "boolean", "default": false },
"confirmedAt":      { "type": "datetime" },
"unsubscribeToken": { "type": "string" }
```

*(Les champs `isActive`, `topics`, `source` sont déjà présents)*

---

## 7. Routes API à créer dans react-dashboard-journal-numerique

Ces routes gèrent la logique métier non couverte par le simple proxy Strapi.

### 7.1 Contact

| Méthode | Route | Description |
|---|---|---|
| `POST` | `/api/contact/send` | Soumettre un message (validation + stockage + email notification) |

**Corps de la requête :**
```json
{
  "name": "Jean Dupont",
  "email": "jean@example.cm",
  "phone": "+237 6XX XXX XXX",
  "subject": "information",
  "message": "Bonjour, j'aimerais...",
  "consent": true,
  "honeypot": ""
}
```

**Réponse succès (200) :**
```json
{ "success": true, "message": "Votre message a été envoyé." }
```

### 7.2 Newsletter

| Méthode | Route | Description |
|---|---|---|
| `POST` | `/api/newsletter/subscribe` | Inscription avec génération token + email double opt-in |
| `GET` | `/api/newsletter/confirm` | Confirmer l'inscription via token |
| `GET` | `/api/newsletter/unsubscribe` | Désabonnement via token |
| `POST` | `/api/newsletter/send-campaign` | Déclencher l'envoi d'une campagne (admin only, session requise) |
| `POST` | `/api/newsletter/send-test` | Envoyer un test à l'email de l'admin (admin only) |

### 7.3 Archives

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/archives/search` | Recherche full-text dans collections et items |

---

## 8. Pages d'administration à créer

### 8.1 Contact & Aide

#### `/admin/contact/messages` — Messages reçus

**Fonctionnalités :**
- Liste paginée des messages avec : nom, email, sujet, date, statut (badge coloré)
- Filtres : par statut, par sujet, par période
- Clic sur un message → affichage du détail (modal ou page dédiée)
- Actions : Marquer comme lu / Répondre (lien mailto pré-rempli) / Archiver / Supprimer
- Zone "Note interne" éditable directement dans le détail
- Compteur de nouveaux messages dans la sidebar

**Champs affichés dans la liste :**

| Colonne | Type | Description |
|---|---|---|
| Nom | Texte | Nom de l'expéditeur |
| Email | Lien mailto | Email de l'expéditeur |
| Sujet | Badge | Sujet du message |
| Date | Texte formaté | Date de réception |
| Statut | Badge coloré | `Nouveau` (rouge) / `Lu` (gris) / `Répondu` (vert) / `Archivé` |
| Actions | Boutons | Voir · Archiver · Supprimer |

#### `/admin/contact/services` — Services de contact

**Fonctionnalités :**
- Liste des services avec prévisualisation (icône + nom + email)
- Réordonnancement par glisser-déposer (ou flèches)
- Bouton "Nouveau service"
- Activation/désactivation en un clic

**Formulaire de création/modification :**
- Nom du service
- Description
- Email de contact
- Téléphone
- Horaires
- Icône (dropdown avec aperçu)
- Couleur (color picker)
- Statut actif

#### `/admin/contact/faq` — FAQ

**Fonctionnalités :**
- Liste groupée par catégorie
- Bouton "Nouvelle question"
- Tri par drag-and-drop au sein d'une catégorie
- Activation/désactivation en un clic

**Formulaire :**
- Question (texte court)
- Réponse (éditeur rich text)
- Catégorie (select)
- Statut actif

### 8.2 Archives

#### `/admin/archives/collections` — Collections thématiques

**Fonctionnalités :**
- Grille de cartes avec image de couverture, titre, catégorie, statut
- Filtres par catégorie et statut
- Bouton "Nouvelle collection"
- Publication/dépublication en un clic

**Formulaire de collection :**
- Titre
- Description
- Période couverte
- Catégorie (select)
- Image de couverture (MediaPicker, composant existant)
- Nombre de documents (label affiché)
- Mise en avant (toggle)
- Statut publié

#### `/admin/archives/items` — Items mémoriels

**Fonctionnalités :**
- Liste avec image miniature, titre, type, date, collection associée
- Filtres par type et collection
- Bouton "Nouvel item"

**Formulaire d'item :**
- Titre
- Date / période
- Type (select)
- Image (MediaPicker)
- Description
- Collection associée (SearchSelect sur les collections existantes)
- Statut publié

### 8.3 Newsletter

#### `/admin/newsletter` (refonte du dashboard existant)

**Layout :** 4 cards KPI en haut + graphe d'évolution + table des dernières campagnes + accès rapides

**Cards KPI :**
- Total abonnés
- Abonnés actifs et confirmés
- Abonnés en attente de confirmation
- Campagnes envoyées ce mois

#### `/admin/newsletter/abonnes` (refonte de l'existant)

**Améliorations vs l'existant :**
- Filtres : thématique, statut (actif/inactif/non confirmé), source, période d'inscription
- Sélection multiple + actions en masse (désactiver, supprimer)
- Export CSV avec filtres actifs
- Confirmation manuelle d'un abonné (bouton dans le détail)
- Affichage des thématiques souscrites sous forme de badges

#### `/admin/newsletter/thematiques`

**Fonctionnalités :**
- Liste des thématiques avec ordre, statut, couleur
- Drag-and-drop pour réordonner
- CRUD complet

#### `/admin/newsletter/campagnes`

**Liste :**
- Titre, sujet, statut (badge), date planifiée / envoyée, destinataires
- Filtres par statut
- Bouton "Nouvelle campagne"

**Formulaire de campagne** (`/admin/newsletter/campagnes/nouveau`) :

```
Section 1 — Paramètres
├── Titre interne (admin only)
├── Objet de l'email
└── Texte de preview

Section 2 — Audience
├── Ciblage : Tous les abonnés / Par thématiques
└── Thématiques ciblées (checkboxes multi-select)

Section 3 — Contenu
├── Sélecteur de modèle (optionnel)
├── Articles inclus (SearchSelect multi sur les articles CT)
└── Contenu HTML additionnel (éditeur rich text)

Section 4 — Planification
├── Envoyer maintenant / Planifier
└── Date et heure si planifié

Actions
├── Enregistrer brouillon
├── Envoyer test (saisir email de test)
└── Envoyer / Planifier
```

**Page détail campagne** (`/admin/newsletter/campagnes/[id]`) :
- Statut actuel + timeline (créé → planifié → envoyé)
- Statistiques : destinataires, ouvertures, clics
- Prévisualisation HTML de l'email
- Bouton "Annuler" (si scheduled)

#### `/admin/newsletter/modeles`

**Fonctionnalités :**
- Liste des modèles
- Éditeur HTML avec variables disponibles affichées
- Prévisualisation en temps réel
- Définir comme modèle par défaut

#### `/admin/newsletter/parametres`

**Champs :**
- Hôte SMTP
- Port SMTP
- Utilisateur SMTP
- Mot de passe SMTP (champ masqué)
- Email expéditeur newsletter
- Nom expéditeur newsletter
- Email de notification des nouveaux messages contact
- Bouton "Tester la configuration SMTP" (envoi d'un email de test)

---

## 9. Évolutions du next-journal-numerique

### 9.1 `/contact` — passage au dynamique

**Modifications :**
1. Remplacer les constantes `services[]` et `faqItems[]` par des appels API Strapi
2. Activer le formulaire de contact : `POST /api/contact/send`
3. Gérer les états (envoi, succès, erreur)
4. L'adresse et les coordonnées globales viennent du content type `global`

**Hooks à créer :**
- `useContactServices()` → `GET /api/contact-services?filters[isActive][$eq]=true&sort=sortOrder:asc`
- `useFaqs()` → `GET /api/faqs?filters[isActive][$eq]=true&sort=sortOrder:asc`

### 9.2 `/archives` — passage au dynamique

**Modifications :**
1. Remplacer `HISTORICAL_COLLECTIONS[]` par appel à `archive_collections`
2. Remplacer `MEMORY_ITEMS[]` par appel à `archive_items`
3. Activer la recherche : `GET /api/archives/search?q=...`
4. Créer la page `/archives/[slug]` pour le détail d'une collection

**Hooks à créer :**
- `useArchiveCollections(category?)` → avec filtre optionnel par catégorie
- `useArchiveItems(collectionId?)` → avec filtre optionnel par collection

### 9.3 `/newsletter` — passage au dynamique

**Modifications :**
1. Remplacer `TOPICS[]` hardcodées par appel à `newsletter_topics`
2. Remplacer les stats fictives par données réelles depuis Strapi
3. Remplacer le `POST` direct à Strapi par `POST /api/newsletter/subscribe`
4. Remplacer le désabonnement direct par lien vers `/api/newsletter/unsubscribe?token=...`
5. Gérer les paramètres URL `?confirmed=1` et `?unsubscribed=1`

**Hook à créer :**
- `useNewsletterTopics()` → `GET /api/newsletter-topics?filters[isActive][$eq]=true&sort=sortOrder:asc`

---

## 10. Plan d'implémentation

### Phase 1 — Fondations Strapi (Priorité : BLOQUANT)

> Durée estimée : 1-2 jours

- [ ] Créer les 8 content types Strapi décrits en section 6 (via les fichiers `schema.json`)
- [ ] Redémarrer Strapi CT pour prise en compte des schémas
- [ ] Ajouter les permissions API publiques (GET) et admin (CRUD) dans Strapi
- [ ] Seeder les données initiales : services de contact, FAQ de base, thématiques newsletter
- [ ] Migrer les données newsletter existantes (ajouter `isConfirmed`, `unsubscribeToken`)

### Phase 2 — Contact (Priorité : HAUTE)

> Durée estimée : 2-3 jours

- [ ] Route API `/api/contact/send` dans next-journal-numerique (validation, stockage, email)
- [ ] Configurer Nodemailer/SMTP dans next-journal-numerique
- [ ] Mettre à jour Contact.tsx : remplacer les données hardcodées par les hooks
- [ ] Activer le formulaire (gestion états, soumission, succès)
- [ ] Pages admin : `/admin/contact/messages`, `/admin/contact/services`, `/admin/contact/faq`
- [ ] Ajouter "Contact & Aide" dans la sidebar react-dashboard-journal-numerique

### Phase 3 — Newsletter complète (Priorité : HAUTE)

> Durée estimée : 3-4 jours

- [ ] Routes API : `/api/newsletter/subscribe`, `/confirm`, `/unsubscribe`
- [ ] Route admin : `/api/newsletter/send-campaign`, `/send-test`
- [ ] Mise à jour Newsletter.tsx (topics dynamiques, stats réelles, nouveau flux)
- [ ] Pages admin : dashboard, abonnés (refonte), thématiques, campagnes, modèles, paramètres
- [ ] Page de détail campagne avec stats

### Phase 4 — Archives (Priorité : NORMALE)

> Durée estimée : 2-3 jours

- [ ] Mise à jour Archives.tsx (collections et items dynamiques)
- [ ] Route API `/api/archives/search`
- [ ] Créer page `/archives/[slug]` (détail d'une collection)
- [ ] Pages admin : `/admin/archives/collections`, `/admin/archives/items`
- [ ] Ajouter "Archives" dans la sidebar sous "Kiosque & Multimédia"

### Phase 5 — Recette et ajustements (Priorité : NORMALE)

> Durée estimée : 1 jour

- [ ] Seeder du contenu réel dans les archives (collections historiques CT authentiques)
- [ ] Test complet du flux newsletter double opt-in
- [ ] Test des messages contact et notifications email
- [ ] Vérification responsive mobile de toutes les pages
- [ ] Mise à jour du plan de recette (`plan-test-recette-ct.md`)

---

## 11. Règles non fonctionnelles

### 11.1 Sécurité

- **Formulaire contact :** Honeypot + rate limiting 3 req/h/IP + validation server-side stricte
- **Emails :** Jamais envoyé d'email sans consentement explicite (RGPD)
- **Tokens d'unsubscribe :** UUID v4 généré à l'inscription, non prédictible, usage unique possible
- **Admin newsletter :** Envoi de campagnes strictement réservé aux sessions admin authentifiées
- **Données subscribers :** Suppression physique en base sur demande (pas de soft-delete) — conformité RGPD

### 11.2 Performance

- **Archives :** Les images de couverture sont servies via la médiathèque Strapi CT (port 1338), optimisées avec les formats Strapi
- **Newsletter :** L'envoi de campagnes est batché (max 100 emails/minute) pour éviter le blacklistage SMTP
- **Contact :** La liste des services et FAQ est mise en cache SSR (`revalidate: 3600`) — données peu changeantes

### 11.3 Compatibilité

- Aucune dépendance NPM globale ajoutée qui pourrait conflictoyer avec les autres projets
- Le service SMTP utilisé par newsletter/contact est configuré dans react-dashboard-journal-numerique uniquement (pas dans Strapi)
- Les schémas Strapi n'ont aucun impact sur les tables existantes

### 11.4 Expérience utilisateur

- Toutes les pages restent accessibles même si Strapi est temporairement indisponible (messages d'erreur propres, pas de page blanche)
- Les formulaires ont des états clairs : idle / submitting / success / error
- L'admin newsletter affiche un avertissement si SMTP non configuré
- Toutes les actions destructives (suppression abonnés, envoi campagne) demandent une confirmation explicite

---

*Document généré le 21 juin 2026 — Cameroon Tribune / SOPECAM*  
*À réviser après validation technique lors du kickoff d'implémentation.*
