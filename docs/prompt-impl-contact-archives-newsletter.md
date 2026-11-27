# PROMPT D'IMPLÉMENTATION — Contact, Archives & Newsletter
## Cameroon Tribune — react-dashboard-journal-numerique + next-journal-numerique + Strapi CT

> **Version** : 1.0 — 21 juin 2026  
> **Référence** : `cahier-des-charges-contact-archives-newsletter.md`  
> **Périmètre** : Strapi CT (schémas) · react-dashboard-journal-numerique (admin) · next-journal-numerique (pages publiques)  
> **Exécution** : Ce prompt est découpé en 5 sous-prompts séquentiels (P1→P5). Chaque sous-prompt doit être complété et validé avant de passer au suivant.

---

## CONTEXTE IMPÉRATIF À LIRE EN PREMIER

### Architecture du projet

```
VPS : srv1603650.hstgr.cloud
├── Strapi CT          — port interne 1337, exposé nginx :1338
│   └── Base MySQL     — strapi_ct (user: strapi_ct)
├── react-dashboard-journal-numerique     — Next.js 14, port :446, image Docker react-dashboard-journal-numerique:latest
│   └── Source build   /opt/ct-build/react-dashboard-journal-numerique-src/
├── next-journal-numerique           — Next.js 14, port :3000 (nginx :444), image Docker next-journal-numerique:latest
│   └── Source build   /opt/ct/next-journal-numerique-src/
└── Docker Compose     /opt/ct/docker-compose.yml
```

### Règles absolues (NE PAS VIOLER)

1. **Ne jamais redémarrer ou modifier les autres services Docker** (strapi, nextjs, ct-strapi-patnuc-1, etc.). Seuls `ct-strapi-journal-numerique-1`, `ct-next-journal-numerique-1`, `ct-react-dashboard-journal-numerique-1` sont dans le périmètre.
2. **Tout appel API admin passe par le proxy** `/api/strapi/[...path]/route.ts` du react-dashboard-journal-numerique — jamais d'appel Strapi direct depuis les pages admin.
3. **Toutes les variables `NEXT_PUBLIC_*` doivent être passées en `--build-arg`** au `docker build` du next-journal-numerique — elles ne sont pas lues à l'exécution. Valeurs :
   - `NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338`
   - `NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337`
   - `NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud`
   - `NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444`
   - `NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true`
   - `NEXT_PUBLIC_BREAKING_WEBSOCKET_ENABLED=false`
   - `NEXT_PUBLIC_BREAKING_LEGACY_ARTICLE_MERGE=false`
4. **Le Dockerfile next-journal-numerique** est à `/opt/ct/next-journal-numerique-src/Dockerfile`. Il utilise un heredoc SSH — toujours écrire les `ENV VAR=$VAR` via `scp` ou `python3` côté serveur pour ne pas perdre les `$`.
5. **Le Dockerfile react-dashboard-journal-numerique** est à `/opt/ct-build/react-dashboard-journal-numerique-src/Dockerfile`. Rebuild : `cd /opt/ct-build && docker build -f react-dashboard-journal-numerique-src/Dockerfile -t react-dashboard-journal-numerique:latest --no-cache ./react-dashboard-journal-numerique-src`.

### Patterns de code existants à respecter

**Proxy Strapi (react-dashboard-journal-numerique)** — `/api/strapi/[...path]/route.ts` :
```ts
// Toute requête admin vers Strapi passe par ce proxy
// Il gère l'auth session et le wrapping { data: payload }
fetch(`${STRAPI_URL}/content-manager/${path}`, { headers: { Authorization: `Bearer ${session.strapiToken}` } })
```

**Pattern page admin** :
```ts
// app/admin/[section]/page.tsx — Server Component
export default async function Page() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.xxx, { ... }).catch(authCatch({ results: [] }));
  return <><AdminHeader title="..." /><ClientComponent items={data?.results ?? []} /></>
}
```

**UID Strapi** — ajouter dans `/opt/ct-build/react-dashboard-journal-numerique-src/lib/strapi.ts` :
```ts
export const UID = {
  // ... existants ...
  contactService:     "api::contact-service.contact-service",
  faq:                "api::faq.faq",
  contactMessage:     "api::contact-message.contact-message",
  archiveCollection:  "api::archive-collection.archive-collection",
  archiveItem:        "api::archive-item.archive-item",
  newsletterTopic:    "api::newsletter-topic.newsletter-topic",
  newsletterCampaign: "api::newsletter-campaign.newsletter-campaign",
  newsletterTemplate: "api::newsletter-template.newsletter-template",
};
```

**Sidebar react-dashboard-journal-numerique** — `/opt/ct-build/react-dashboard-journal-numerique-src/components/AdminSidebar.tsx` :
```ts
// Ajouter dans la section "Plateforme" existante :
{ href: "/admin/contact/messages",  label: "Messages reçus",     icon: MessageSquare },
{ href: "/admin/contact/services",  label: "Services contact",    icon: Phone },
{ href: "/admin/contact/faq",       label: "FAQ",                 icon: HelpCircle },
// Ajouter dans la section "Kiosque & Multimédia" :
{ href: "/admin/archives",          label: "Archives",            icon: Archive },
// Ajouter dans la section "Newsletter" (créer si absente) :
{ href: "/admin/newsletter",        label: "Dashboard",           icon: BarChart3 },
{ href: "/admin/newsletter/abonnes",    label: "Abonnés",         icon: Users },
{ href: "/admin/newsletter/thematiques", label: "Thématiques",    icon: Tag },
{ href: "/admin/newsletter/campagnes",  label: "Campagnes",       icon: Send },
{ href: "/admin/newsletter/modeles",    label: "Modèles",         icon: FileCode },
{ href: "/admin/newsletter/parametres", label: "Paramètres SMTP", icon: Settings },
```

---

## SOUS-PROMPT P1 — Schémas Strapi CT

**Objectif** : Créer les 8 nouveaux content types Strapi sans toucher aux tables existantes.

### P1.1 — Créer les fichiers de schéma

Pour chaque content type, créer le dossier et les fichiers requis par Strapi v5 dans le conteneur `ct-strapi-journal-numerique-1` (dossier `/app/src/api/`).

**Structure à créer pour chaque content type** :
```
/app/src/api/{nom}/
├── content-types/{nom}/schema.json
├── controllers/{nom}.ts   (généré automatiquement par Strapi — peut être vide)
├── routes/{nom}.ts        (généré automatiquement — peut être vide)
└── services/{nom}.ts      (généré automatiquement — peut être vide)
```

#### Schéma 1 : `contact-service`

Fichier : `/app/src/api/contact-service/content-types/contact-service/schema.json`

```json
{
  "kind": "collectionType",
  "collectionName": "contact_services",
  "info": {
    "singularName": "contact-service",
    "pluralName": "contact-services",
    "displayName": "Service Contact"
  },
  "options": { "draftAndPublish": false },
  "attributes": {
    "name":        { "type": "string", "required": true },
    "description": { "type": "text", "required": true },
    "email":       { "type": "email", "required": true },
    "phone":       { "type": "string" },
    "hours":       { "type": "string" },
    "icon":        { "type": "enumeration", "enum": ["Newspaper","Megaphone","CreditCard","Users","Globe","Headphones","Briefcase","MessageSquare","FileText","Phone"] },
    "color":       { "type": "string" },
    "sortOrder":   { "type": "integer", "default": 0 },
    "isActive":    { "type": "boolean", "default": true }
  }
}
```

#### Schéma 2 : `faq`

Fichier : `/app/src/api/faq/content-types/faq/schema.json`

```json
{
  "kind": "collectionType",
  "collectionName": "faqs",
  "info": {
    "singularName": "faq",
    "pluralName": "faqs",
    "displayName": "FAQ"
  },
  "options": { "draftAndPublish": false },
  "attributes": {
    "question":  { "type": "string", "required": true },
    "answer":    { "type": "text", "required": true },
    "category":  { "type": "enumeration", "enum": ["general","abonnement","numerique","publicite","technique"], "default": "general" },
    "sortOrder": { "type": "integer", "default": 0 },
    "isActive":  { "type": "boolean", "default": true }
  }
}
```

#### Schéma 3 : `contact-message`

Fichier : `/app/src/api/contact-message/content-types/contact-message/schema.json`

```json
{
  "kind": "collectionType",
  "collectionName": "contact_messages",
  "info": {
    "singularName": "contact-message",
    "pluralName": "contact-messages",
    "displayName": "Message Contact"
  },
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

#### Schéma 4 : `archive-collection`

Fichier : `/app/src/api/archive-collection/content-types/archive-collection/schema.json`

```json
{
  "kind": "collectionType",
  "collectionName": "archive_collections",
  "info": {
    "singularName": "archive-collection",
    "pluralName": "archive-collections",
    "displayName": "Archive — Collection"
  },
  "options": { "draftAndPublish": false },
  "attributes": {
    "title":         { "type": "string", "required": true },
    "slug":          { "type": "uid", "targetField": "title" },
    "period":        { "type": "string" },
    "description":   { "type": "text", "required": true },
    "coverImage":    { "type": "media", "multiple": false, "required": false, "allowedTypes": ["images"] },
    "category":      { "type": "enumeration", "enum": ["histoire","sports","politique","culture","societe","international"], "required": true },
    "documentCount": { "type": "string" },
    "isPublished":   { "type": "boolean", "default": false },
    "isFeatured":    { "type": "boolean", "default": false },
    "sortOrder":     { "type": "integer", "default": 0 }
  }
}
```

#### Schéma 5 : `archive-item`

Fichier : `/app/src/api/archive-item/content-types/archive-item/schema.json`

```json
{
  "kind": "collectionType",
  "collectionName": "archive_items",
  "info": {
    "singularName": "archive-item",
    "pluralName": "archive-items",
    "displayName": "Archive — Item"
  },
  "options": { "draftAndPublish": false },
  "attributes": {
    "title":       { "type": "string", "required": true },
    "date":        { "type": "string", "required": true },
    "type":        { "type": "enumeration", "enum": ["DOCUMENT","PHOTO","DOSSIER","VIDEO","UNE"], "required": true },
    "image":       { "type": "media", "multiple": false, "allowedTypes": ["images","videos"] },
    "description": { "type": "text" },
    "collection":  {
      "type": "relation",
      "relation": "manyToOne",
      "target": "api::archive-collection.archive-collection",
      "inversedBy": "items"
    },
    "isPublished": { "type": "boolean", "default": false },
    "sortOrder":   { "type": "integer", "default": 0 }
  }
}
```

> ⚠️ Ajouter aussi dans `archive-collection/schema.json` l'attribut `items` inverse :
> ```json
> "items": { "type": "relation", "relation": "oneToMany", "target": "api::archive-item.archive-item", "mappedBy": "collection" }
> ```

#### Schéma 6 : `newsletter-topic`

Fichier : `/app/src/api/newsletter-topic/content-types/newsletter-topic/schema.json`

```json
{
  "kind": "collectionType",
  "collectionName": "newsletter_topics",
  "info": {
    "singularName": "newsletter-topic",
    "pluralName": "newsletter-topics",
    "displayName": "Newsletter — Thématique"
  },
  "options": { "draftAndPublish": false },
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

#### Schéma 7 : `newsletter-campaign`

Fichier : `/app/src/api/newsletter-campaign/content-types/newsletter-campaign/schema.json`

```json
{
  "kind": "collectionType",
  "collectionName": "newsletter_campaigns",
  "info": {
    "singularName": "newsletter-campaign",
    "pluralName": "newsletter-campaigns",
    "displayName": "Newsletter — Campagne"
  },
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
    "htmlContent":      { "type": "text" },
    "textContent":      { "type": "text" },
    "articlesIncluded": { "type": "json" }
  }
}
```

#### Schéma 8 : `newsletter-template`

Fichier : `/app/src/api/newsletter-template/content-types/newsletter-template/schema.json`

```json
{
  "kind": "collectionType",
  "collectionName": "newsletter_templates",
  "info": {
    "singularName": "newsletter-template",
    "pluralName": "newsletter-templates",
    "displayName": "Newsletter — Modèle"
  },
  "options": { "draftAndPublish": false },
  "attributes": {
    "name":         { "type": "string", "required": true },
    "description":  { "type": "text" },
    "htmlTemplate": { "type": "text", "required": true },
    "isDefault":    { "type": "boolean", "default": false }
  }
}
```

#### Évolution `newsletter-subscriber` (existant)

Ajouter dans `/app/src/api/newsletter-subscriber/content-types/newsletter-subscriber/schema.json` les attributs manquants (sans toucher aux existants) :

```json
"isConfirmed":      { "type": "boolean", "default": false },
"confirmedAt":      { "type": "datetime" },
"unsubscribeToken": { "type": "string" }
```

### P1.2 — Fichiers controllers/routes/services

Pour chaque nouveau content type, créer des fichiers minimaux :

**Exemple pour `contact-service`** (même pattern pour tous) :

```ts
// /app/src/api/contact-service/controllers/contact-service.ts
import { factories } from "@strapi/strapi";
export default factories.createCoreController("api::contact-service.contact-service");

// /app/src/api/contact-service/routes/contact-service.ts
import { factories } from "@strapi/strapi";
export default factories.createCoreRouter("api::contact-service.contact-service");

// /app/src/api/contact-service/services/contact-service.ts
import { factories } from "@strapi/strapi";
export default factories.createCoreService("api::contact-service.contact-service");
```

### P1.3 — Permissions Strapi

Après redémarrage, configurer via l'interface Strapi Admin ou via SQL les permissions :

**Public (lecture sans token) :**
- `contact-service` → find, findOne
- `faq` → find, findOne
- `archive-collection` → find, findOne
- `archive-item` → find, findOne
- `newsletter-topic` → find, findOne

**Authentifié (token API) :**
- `contact-message` → create (pour le formulaire de contact)
- `newsletter-subscriber` → find, findOne, create, update, delete
- `newsletter-campaign` → find, findOne, create, update, delete
- `newsletter-template` → find, findOne, create, update, delete
- `newsletter-topic` → find, findOne, create, update, delete

### P1.4 — Redémarrer Strapi CT

```bash
docker restart ct-strapi-journal-numerique-1
# Attendre 30s puis vérifier
sleep 30 && docker logs ct-strapi-journal-numerique-1 --tail=10 2>&1 | grep -E 'Server|Error|warn'
```

**Validation P1.4** :
```bash
# Vérifier que les nouvelles tables existent
docker exec ct-mysql-1 mysql -u strapi_ct -p'un_autre_mot_de_passe_fort' strapi_ct \
  -e "SHOW TABLES LIKE 'contact_%'; SHOW TABLES LIKE 'archive_%'; SHOW TABLES LIKE 'newsletter_%';" 2>/dev/null
# Attendu : contact_services, contact_messages, archive_collections, archive_items, newsletter_topics, newsletter_campaigns, newsletter_templates
```

### P1.5 — Seed des données initiales

Insérer les données initiales via MySQL directement :

```sql
-- Thématiques newsletter (remplace les hardcoded dans Newsletter.tsx)
INSERT INTO newsletter_topics (document_id, topic_id, label, description, color, sort_order, is_active, created_at, updated_at, published_at)
VALUES
  ('nt-gen', 'generalites', 'Actualités générales', 'Le tour de l\'info du jour', '#1D2939', 0, 1, NOW(), NOW(), NOW()),
  ('nt-pol', 'politique', 'Politique', 'Gouvernement, institutions, élections', '#0A8A43', 1, 1, NOW(), NOW(), NOW()),
  ('nt-eco', 'economie', 'Économie', 'Marchés, entreprises, finances', '#0D6DAE', 2, 1, NOW(), NOW(), NOW()),
  ('nt-spt', 'sports', 'Sports', 'Football, athlétisme, Lions indomptables', '#F21F26', 3, 1, NOW(), NOW(), NOW()),
  ('nt-cul', 'culture', 'Culture', 'Arts, patrimoine, cinéma, littérature', '#E8C21A', 4, 1, NOW(), NOW(), NOW()),
  ('nt-soc', 'societe', 'Société', 'Éducation, santé, environnement', '#7C3AED', 5, 1, NOW(), NOW(), NOW()),
  ('nt-int', 'international', 'International', 'Afrique et monde en bref', '#EA580C', 6, 1, NOW(), NOW(), NOW());

-- Services de contact
INSERT INTO contact_services (document_id, name, description, email, phone, hours, icon, color, sort_order, is_active, created_at, updated_at, published_at)
VALUES
  ('cs-red', 'Rédaction', 'Proposer un sujet, signaler une information, envoyer un communiqué de presse', 'redaction@cameroon-tribune.cm', '+237 222 30 43 47', 'Lun-Ven : 7h30 - 17h00', 'Newspaper', '#066833', 0, 1, NOW(), NOW(), NOW()),
  ('cs-pub', 'Régie Publicitaire', 'Espaces publicitaires print et digital, tarifs et insertions', 'publicite@cameroon-tribune.cm', '+237 222 30 43 62', 'Lun-Ven : 8h00 - 16h30', 'Megaphone', '#1FA9E1', 1, 1, NOW(), NOW(), NOW()),
  ('cs-abo', 'Abonnements', 'Souscrire, renouveler ou gérer votre abonnement numérique ou papier', 'abonnements@cameroon-tribune.cm', '+237 222 30 43 58', 'Lun-Ven : 8h00 - 16h00', 'CreditCard', '#0A8A43', 2, 1, NOW(), NOW(), NOW()),
  ('cs-dg',  'Direction Générale', 'Partenariats institutionnels, courrier officiel', 'dg@sopecam.cm', '+237 222 30 40 01', 'Sur rendez-vous', 'Briefcase', '#1D2939', 3, 1, NOW(), NOW(), NOW()),
  ('cs-tech','Support Technique', 'Problèmes d\'accès numérique, application mobile, newsletter', 'support@cameroon-tribune.cm', NULL, 'Lun-Ven : 8h00 - 17h00', 'Headphones', '#6366F1', 4, 1, NOW(), NOW(), NOW());

-- FAQ initiale
INSERT INTO faqs (document_id, question, answer, category, sort_order, is_active, created_at, updated_at, published_at)
VALUES
  ('faq-01', 'Comment s\'abonner à la version numérique ?', 'Rendez-vous sur notre portail d\'abonnement et choisissez votre formule. L\'accès est immédiat après validation du paiement.', 'abonnement', 0, 1, NOW(), NOW(), NOW()),
  ('faq-02', 'Puis-je acheter un seul numéro sans abonnement ?', 'Oui, vous pouvez acheter n\'importe quelle édition à l\'unité depuis le Kiosque numérique, à partir de 400 FCFA.', 'abonnement', 1, 1, NOW(), NOW(), NOW()),
  ('faq-03', 'Quels moyens de paiement acceptez-vous ?', 'Nous acceptons Orange Money, MTN Mobile Money et les cartes bancaires (Visa, Mastercard).', 'abonnement', 2, 1, NOW(), NOW(), NOW()),
  ('faq-04', 'Comment signaler une erreur ou inexactitude dans un article ?', 'Envoyez un email à redaction@cameroon-tribune.cm en indiquant le titre de l\'article et la nature de l\'inexactitude. Notre équipe traitera votre signalement sous 48h.', 'general', 0, 1, NOW(), NOW(), NOW()),
  ('faq-05', 'La newsletter est-elle gratuite ?', 'Oui, la newsletter Cameroon Tribune est entièrement gratuite. Il vous suffit de vous inscrire avec votre adresse email.', 'general', 1, 1, NOW(), NOW(), NOW()),
  ('faq-06', 'Comment me désabonner de la newsletter ?', 'Cliquez sur le lien "Se désabonner" présent en bas de chaque email, ou rendez-vous sur la page /newsletter et utilisez le formulaire de désabonnement.', 'general', 2, 1, NOW(), NOW(), NOW()),
  ('faq-07', 'Puis-je accéder aux archives depuis l\'application mobile ?', 'Le portail Archives est disponible sur le site web. L\'application mobile donne accès aux éditions numériques via votre abonnement actif.', 'numerique', 0, 1, NOW(), NOW(), NOW()),
  ('faq-08', 'Comment soumettre un publi-rédactionnel ?', 'Contactez notre Régie Publicitaire par email à publicite@cameroon-tribune.cm pour obtenir nos tarifs et conditions.', 'publicite', 0, 1, NOW(), NOW(), NOW());
```

### Checklist validation P1

- [ ] Les 8 nouvelles tables existent dans MySQL (`SHOW TABLES LIKE ...`)
- [ ] Strapi CT a redémarré sans erreur
- [ ] `GET http://strapi-journal-numerique:1337/api/contact-services` répond 200
- [ ] `GET http://strapi-journal-numerique:1337/api/faqs` répond 200 avec les 8 entrées
- [ ] `GET http://strapi-journal-numerique:1337/api/newsletter-topics` répond 200 avec les 7 thématiques
- [ ] Les 5 services de contact sont présents en base

---

## SOUS-PROMPT P2 — Administration Contact (react-dashboard-journal-numerique)

**Objectif** : Créer les 3 pages d'administration du module Contact dans react-dashboard-journal-numerique.

### P2.1 — Structure des fichiers à créer

```
/opt/ct-build/react-dashboard-journal-numerique-src/app/admin/contact/
├── messages/
│   ├── page.tsx               (Server Component — liste des messages)
│   └── MessagesClient.tsx     (Client Component — tableau interactif)
├── services/
│   ├── page.tsx               (Server Component)
│   ├── ServicesClient.tsx     (Client Component — liste + réordonnancement)
│   └── ServiceForm.tsx        (Client Component — formulaire création/édition)
└── faq/
    ├── page.tsx               (Server Component)
    ├── FaqClient.tsx          (Client Component — liste groupée par catégorie)
    └── FaqForm.tsx            (Client Component — formulaire création/édition)
```

### P2.2 — Page Messages reçus (`/admin/contact/messages`)

**`page.tsx`** (Server Component) :
```tsx
import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import MessagesClient from "./MessagesClient";
import { authCatch } from "@/lib/auth-catch";

export default async function ContactMessagesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.contactMessage, {
    pageSize: 50,
    sort: "createdAt:desc",
  }).catch(authCatch({ results: [], pagination: {} }));

  const total   = data?.pagination?.total ?? 0;
  const newCount = (data?.results ?? []).filter((m: any) => m.status === "new").length;

  return (
    <>
      <AdminHeader
        title="Messages reçus"
        subtitle={`${total} message${total > 1 ? "s" : ""}${newCount > 0 ? ` — ${newCount} nouveau${newCount > 1 ? "x" : ""}` : ""}`}
      />
      <div className="flex-1 p-6 bg-gray-50">
        <MessagesClient items={data?.results ?? []} />
      </div>
    </>
  );
}
```

**`MessagesClient.tsx`** — Fonctionnalités requises :
- Tableau avec colonnes : Nom, Email, Sujet (badge), Date, Statut (badge coloré), Actions
- Filtres : par statut (`new`/`read`/`replied`/`archived`), par sujet
- Clic sur une ligne → modale de détail avec : message complet, zone "Note interne" éditable, boutons changer statut
- Bouton "Répondre" → ouvre le client mail avec `mailto:${email}?subject=Re: ${subject}`
- Action "Supprimer" avec confirmation
- Changement de statut via `PUT /api/strapi/collection-types/${UID.contactMessage}/${documentId}` avec `{ status: newStatus }`

**Codes couleur des statuts** :
- `new` → rouge (`bg-red-100 text-red-700`)
- `read` → gris (`bg-gray-100 text-gray-600`)
- `replied` → vert (`bg-green-100 text-green-700`)
- `archived` → jaune-gris (`bg-amber-50 text-amber-600`)

**Libellés des sujets** :
```ts
const SUBJECT_LABELS: Record<string, string> = {
  information: "Information générale",
  abonnement:  "Abonnement",
  publicite:   "Publicité",
  technique:   "Support technique",
  redaction:   "Rédaction",
  autre:       "Autre",
};
```

### P2.3 — Page Services de contact (`/admin/contact/services`)

**`page.tsx`** — Même pattern, fetche `UID.contactService` avec `sort: "sortOrder:asc"`.

**`ServicesClient.tsx`** — Fonctionnalités requises :
- Liste des services avec : icône affichée (Lucide), nom, email, statut toggle
- Boutons "Modifier" et "Supprimer" par service
- Bouton "Nouveau service" → ouvre `ServiceForm` en mode création
- Activation/désactivation en un clic via `PUT` sur `isActive`

**`ServiceForm.tsx`** — Formulaire complet :
- Champs : Nom, Description, Email, Téléphone, Horaires, Icône (select avec preview), Couleur (input color), Ordre
- Icône select : `["Newspaper","Megaphone","CreditCard","Users","Globe","Headphones","Briefcase","MessageSquare","FileText","Phone"]`
- `POST` pour création, `PUT` pour modification
- Validation : Nom, Description et Email obligatoires

### P2.4 — Page FAQ (`/admin/contact/faq`)

**`page.tsx`** — Fetche `UID.faq` avec `sort: "category:asc,sortOrder:asc"`.

**`FaqClient.tsx`** — Fonctionnalités requises :
- Affichage groupé par catégorie avec header de section
- Chaque entrée : question (truncate), catégorie, statut toggle, boutons Modifier/Supprimer
- Bouton "Nouvelle question"

**`FaqForm.tsx`** — Formulaire :
- Champs : Question (texte court, requis), Réponse (textarea, requis), Catégorie (select), Ordre, Actif
- Catégories : `{ general: "Général", abonnement: "Abonnement", numerique: "Numérique", publicite: "Publicité", technique: "Technique" }`

### P2.5 — Mise à jour AdminSidebar

Dans `/opt/ct-build/react-dashboard-journal-numerique-src/components/AdminSidebar.tsx`, ajouter dans la section `"Plateforme"` :

```ts
{ href: "/admin/contact/messages", label: "Messages contact", icon: MessageSquare },
{ href: "/admin/contact/services", label: "Services contact",  icon: Phone },
{ href: "/admin/contact/faq",      label: "FAQ",               icon: HelpCircle },
```

Imports à ajouter : `MessageSquare, Phone, HelpCircle` depuis lucide-react.

### P2.6 — Rebuild et déploiement react-dashboard-journal-numerique

```bash
cd /opt/ct-build && docker build -f react-dashboard-journal-numerique-src/Dockerfile -t react-dashboard-journal-numerique:latest --no-cache ./react-dashboard-journal-numerique-src 2>&1 | tail -5
cd /opt/ct && docker compose up -d react-dashboard-journal-numerique --force-recreate 2>&1 | tail -3
```

### Checklist validation P2

- [ ] `/admin/contact/messages` accessible et affiche les messages (ou "Aucun message")
- [ ] `/admin/contact/services` liste les 5 services seedés
- [ ] `/admin/contact/faq` liste les 8 questions seedées groupées par catégorie
- [ ] Création d'un service → apparaît dans la liste
- [ ] Création d'une FAQ → apparaît dans la liste
- [ ] Changement de statut d'un message fonctionne
- [ ] Les 3 entrées sont visibles dans la sidebar sous "Plateforme"

---

## SOUS-PROMPT P3 — Administration Archives (react-dashboard-journal-numerique)

**Objectif** : Créer les pages d'administration du module Archives.

### P3.1 — Structure des fichiers à créer

```
/opt/ct-build/react-dashboard-journal-numerique-src/app/admin/archives/
├── page.tsx                    (Redirect vers /admin/archives/collections)
├── collections/
│   ├── page.tsx                (Server Component — liste des collections)
│   ├── CollectionsClient.tsx   (Client Component)
│   ├── nouveau/
│   │   └── page.tsx            (Server Component — formulaire création)
│   └── [documentId]/
│       └── modifier/
│           └── page.tsx        (Server Component — formulaire édition)
├── items/
│   ├── page.tsx                (Server Component — liste des items)
│   ├── ItemsClient.tsx         (Client Component)
│   ├── nouveau/
│   │   └── page.tsx
│   └── [documentId]/
│       └── modifier/
│           └── page.tsx
└── CollectionForm.tsx           (Formulaire partagé création/édition)
    ItemForm.tsx                 (Formulaire partagé création/édition)
```

### P3.2 — Page Collections (`/admin/archives/collections`)

**`collections/page.tsx`** :
```tsx
import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import CollectionsClient from "./CollectionsClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function CollectionsPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.archiveCollection, {
    pageSize: 50,
    sort: "sortOrder:asc",
    "populate[0]": "coverImage",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Archives — Collections"
        subtitle={`${data?.pagination?.total ?? 0} collection(s)`}
        actions={
          <Link href="/admin/archives/collections/nouveau"
            className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus size={16} /> Nouvelle collection
          </Link>
        }
      />
      <div className="flex-1 p-6 bg-gray-50">
        <CollectionsClient items={data?.results ?? []} />
      </div>
    </>
  );
}
```

**`CollectionsClient.tsx`** — Fonctionnalités :
- Grille 3 colonnes (ou liste) avec : image de couverture (miniature 60px), titre, période, catégorie (badge), statut (Publié/Brouillon), sortOrder
- Filtre par catégorie (select) et statut
- Boutons par ligne : Modifier → `/admin/archives/collections/{documentId}/modifier`, Publier/Dépublier (toggle `isActive`), Supprimer
- URL image couverture : `${process.env.NEXT_PUBLIC_STRAPI_URL}${item.coverImage?.url}` si relative

**`CollectionForm.tsx`** — Formulaire création/modification :
- Champs : Titre (requis), Description (requis), Période, Catégorie (select requis), Nombre de documents (label)
- Image de couverture : utiliser le composant `GalleryButton` existant (déjà dans react-dashboard-journal-numerique)
- Mise en avant (toggle), Publié (toggle), Ordre d'affichage

**Catégories archives** :
```ts
const ARCHIVE_CATEGORIES = {
  histoire:      "Histoire",
  sports:        "Sports",
  politique:     "Politique",
  culture:       "Culture",
  societe:       "Société",
  international: "International",
};
```

### P3.3 — Page Items mémoriels (`/admin/archives/items`)

**Pattern identique** à Collections. Fetche `UID.archiveItem` avec `populate[0]=image&populate[1]=collection`.

**`ItemsClient.tsx`** — Tableau avec : miniature image (40px), titre, date, type (badge), collection associée, statut, actions.

**`ItemForm.tsx`** — Champs :
- Titre (requis), Date/Période (requis), Type (select requis : DOCUMENT/PHOTO/DOSSIER/VIDEO/UNE)
- Image (GalleryButton), Description
- Collection associée : `SearchSelect` sur `archive-collection` (composant existant)
- Publié (toggle), Ordre

### P3.4 — Navigation archives dans sidebar

Dans `AdminSidebar.tsx`, section `"Kiosque & Multimédia"`, ajouter :
```ts
{ href: "/admin/archives/collections", label: "Archives",  icon: Archive },
```

Import : `Archive` depuis lucide-react.

### P3.5 — Rebuild react-dashboard-journal-numerique (voir P2.6)

### Checklist validation P3

- [ ] `/admin/archives/collections` accessible
- [ ] Création d'une collection sans image → enregistrée sans erreur
- [ ] Création d'une collection avec image → image affichée dans la liste
- [ ] `/admin/archives/items` accessible
- [ ] Création d'un item avec collection associée → relation sauvegardée
- [ ] "Archives" visible dans la sidebar sous "Kiosque & Multimédia"

---

## SOUS-PROMPT P4 — Administration Newsletter complète (react-dashboard-journal-numerique)

**Objectif** : Créer le dashboard, la gestion des abonnés améliorée, les thématiques, les campagnes, les modèles et les paramètres SMTP.

### P4.1 — Structure des fichiers à créer

```
/opt/ct-build/react-dashboard-journal-numerique-src/app/admin/newsletter/
├── page.tsx                         (REMPLACER l'existant — Dashboard)
├── NewsletterDashboard.tsx          (Client — KPIs + stats)
├── abonnes/
│   ├── page.tsx                     (Server Component — liste abonnés)
│   └── AbonnesClient.tsx            (Client — liste avec filtres avancés)
├── thematiques/
│   ├── page.tsx
│   ├── ThematiquesClient.tsx
│   └── ThematiqueForm.tsx
├── campagnes/
│   ├── page.tsx
│   ├── CampagnesClient.tsx
│   ├── nouveau/
│   │   └── page.tsx
│   ├── [documentId]/
│   │   └── page.tsx                 (Détail campagne + stats)
│   └── CampagneForm.tsx
├── modeles/
│   ├── page.tsx
│   ├── ModelesClient.tsx
│   └── ModeleForm.tsx
└── parametres/
    ├── page.tsx
    └── ParametresClient.tsx
```

### P4.2 — Dashboard Newsletter (`/admin/newsletter`)

**Remplacer** le `page.tsx` existant par un dashboard complet.

**`NewsletterDashboard.tsx`** — Sections :

**Bande KPI (4 cards)** :
```tsx
// Fetcher côté serveur ou dans le dashboard client :
// Total abonnés : listEntries(token, UID.newsletterSubscriber, { pageSize: 1 }).pagination.total
// Actifs confirmés : filter isActive=true + isConfirmed=true
// En attente : filter isConfirmed=false
// Campagnes envoyées : listEntries(token, UID.newsletterCampaign, { filters: { status: 'sent' } })
```

Cards à afficher :
| Card | Valeur | Couleur |
|---|---|---|
| Total abonnés | Nombre total | Bleu |
| Abonnés actifs | isActive=true AND isConfirmed=true | Vert |
| En attente de confirmation | isConfirmed=false | Orange |
| Campagnes envoyées | status=sent | Violet |

**Tableau des dernières campagnes** : 5 dernières triées par `createdAt:desc`, colonnes Titre, Statut, Date envoi, Destinataires.

**Accès rapides** : Boutons "Nouvelle campagne", "Voir les abonnés", "Gérer les thématiques".

### P4.3 — Abonnés améliorés (`/admin/newsletter/abonnes`)

**Amélioration par rapport à l'existant** (conserver la logique de base, enrichir) :

**Filtres ajoutés** :
- Thématique (select multi) : filtrer sur le champ JSON `topics`
- Statut : Tous / Actifs confirmés / En attente / Inactifs
- Source : page / footer / banner / other
- Période d'inscription : date de/à

**Colonnes ajoutées** :
- Thématiques souscrites (badges colorés)
- Confirmé (oui/non avec date si oui)
- Source

**Actions en masse** :
- Sélection multiple (checkboxes)
- "Désactiver la sélection" (PUT isActive: false en batch)
- "Supprimer la sélection" (DELETE en batch, avec confirmation "Cette action est irréversible")

**Export CSV** : respecter les filtres actifs au moment de l'export.

**Confirmation manuelle** :
```ts
// Bouton dans chaque ligne pour abonnés non confirmés :
PUT /api/strapi/collection-types/${UID.newsletterSubscriber}/${documentId}
Body: { isConfirmed: true, confirmedAt: new Date().toISOString(), isActive: true }
```

### P4.4 — Thématiques (`/admin/newsletter/thematiques`)

**`page.tsx`** : fetche `UID.newsletterTopic` avec `sort: "sortOrder:asc"`.

**`ThematiquesClient.tsx`** :
- Liste avec : ordre, couleur (carré coloré), topicId, label, description, statut, actions
- Boutons : Modifier, Activer/Désactiver, Supprimer
- Réordonnancement via boutons ↑↓ (modifier `sortOrder` via PUT)

**`ThematiqueForm.tsx`** :
- Champs : ID technique (topicId, snake_case, unique), Libellé, Description, Couleur (color picker), Ordre, Actif

### P4.5 — Campagnes (`/admin/newsletter/campagnes`)

**`CampagnesClient.tsx`** :
- Tableau : Titre, Sujet, Statut (badge coloré), Date planifiée/envoyée, Destinataires, Actions
- Filtres par statut : Tous / Brouillon / Planifié / Envoyé / Annulé

**Statuts et couleurs** :
```ts
const STATUS_COLORS = {
  draft:     "bg-gray-100 text-gray-700",
  scheduled: "bg-blue-100 text-blue-700",
  sending:   "bg-yellow-100 text-yellow-700",
  sent:      "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};
const STATUS_LABELS = {
  draft: "Brouillon", scheduled: "Planifié",
  sending: "En cours", sent: "Envoyé", cancelled: "Annulé",
};
```

**`CampagneForm.tsx`** — Sections :

```
Section 1 — Paramètres de base
  - Titre interne (requis)
  - Objet email (requis)
  - Texte de prévisualisation

Section 2 — Audience
  - Radio: "Tous les abonnés" / "Par thématiques"
  - Si "Par thématiques" : checkboxes des thématiques actives

Section 3 — Contenu
  - Sélecteur de modèle (select sur newsletter-templates)
  - Articles inclus : SearchSelect multi sur articles CT (champ articlesIncluded = tableau de documentId)
  - Contenu HTML additionnel (textarea grand format)

Section 4 — Planification
  - Radio: "Envoyer maintenant" / "Planifier"
  - Si "Planifier" : datetime-local input

Actions barre de droite:
  - [Enregistrer brouillon] → POST/PUT avec status: 'draft'
  - [Envoyer test] → input email + bouton → POST /api/newsletter/send-test
  - [Envoyer / Planifier] → confirmation modale + POST/PUT + déclenche envoi si "maintenant"
```

**Page détail campagne** (`/admin/newsletter/campagnes/[documentId]`) :
- En-tête : titre, statut badge, dates
- Cards stats : Destinataires, Taux d'ouverture (openCount/recipientCount), Clics
- Prévisualisation HTML (iframe sandbox ou dangerouslySetInnerHTML dans div isolé)
- Bouton "Annuler" si status = scheduled
- Bouton "Renvoyer test" si status = sent

### P4.6 — Modèles (`/admin/newsletter/modeles`)

**`ModelesClient.tsx`** : liste avec nom, description, badge "Par défaut", actions CRUD.

**`ModeleForm.tsx`** :
- Nom (requis), Description
- HTML Template : textarea monospace avec hint des variables disponibles :
```
Variables disponibles :
{{subject}} {{previewText}} {{articles}} {{unsubscribeUrl}}
{{recipientEmail}} {{date}} {{logoUrl}} {{ctUrl}}
```
- Toggle "Modèle par défaut" : si activé, désactive l'ancien modèle par défaut via batch PUT

### P4.7 — Paramètres SMTP (`/admin/newsletter/parametres`)

**`ParametresClient.tsx`** — Formulaire de configuration :

```tsx
// Ces paramètres sont stockés dans Strapi "global" ou dans un KV store simple
// Pour la V1, utiliser un content type "settings" ou les stocker dans
// l'entrée "global" existante via des champs supplémentaires

const SMTP_FIELDS = [
  { key: "smtpHost",     label: "Hôte SMTP",              type: "text",     placeholder: "smtp.example.com" },
  { key: "smtpPort",     label: "Port SMTP",               type: "number",   placeholder: "587" },
  { key: "smtpUser",     label: "Utilisateur SMTP",        type: "email",    placeholder: "newsletter@..." },
  { key: "smtpPass",     label: "Mot de passe SMTP",       type: "password", placeholder: "••••••••" },
  { key: "smtpFrom",     label: "Email expéditeur",        type: "email",    placeholder: "newsletter@cameroon-tribune.cm" },
  { key: "smtpFromName", label: "Nom expéditeur",          type: "text",     placeholder: "Cameroon Tribune" },
  { key: "contactNotif", label: "Email de notification contact", type: "email", placeholder: "redaction@cameroon-tribune.cm" },
];
```

**Bouton "Tester la configuration"** :
```ts
// POST /api/newsletter/test-smtp avec les paramètres SMTP
// Envoie un email de test à l'email de l'admin connecté
// Retourne success/error
```

> **Note importante** : Stocker les paramètres SMTP dans le content type `global` de Strapi CT (ajouter les champs nécessaires au schéma), ou créer un content type `settings` à entrée unique (singleType).

### P4.8 — Mise à jour sidebar newsletter

Dans `AdminSidebar.tsx`, **remplacer** l'entrée newsletter existante par le groupe complet :

```ts
{
  label: "Newsletter",
  items: [
    { href: "/admin/newsletter",              label: "Dashboard",       icon: BarChart3 },
    { href: "/admin/newsletter/abonnes",      label: "Abonnés",         icon: Users },
    { href: "/admin/newsletter/thematiques",  label: "Thématiques",     icon: Tag },
    { href: "/admin/newsletter/campagnes",    label: "Campagnes",       icon: Send },
    { href: "/admin/newsletter/modeles",      label: "Modèles email",   icon: FileText },
    { href: "/admin/newsletter/parametres",   label: "Config. SMTP",    icon: Settings },
  ],
},
```

### Checklist validation P4

- [ ] `/admin/newsletter` affiche le dashboard avec les 4 KPI
- [ ] `/admin/newsletter/abonnes` liste les abonnés avec filtres fonctionnels
- [ ] Export CSV abonnés fonctionne
- [ ] `/admin/newsletter/thematiques` liste les 7 thématiques seedées
- [ ] Création/modification d'une thématique fonctionne
- [ ] `/admin/newsletter/campagnes` accessible avec tableau vide
- [ ] Création d'une campagne brouillon → sauvegardée
- [ ] `/admin/newsletter/modeles` accessible
- [ ] `/admin/newsletter/parametres` affiche le formulaire SMTP

---

## SOUS-PROMPT P5 — next-journal-numerique : pages dynamiques + routes API

**Objectif** : Rendre `/contact`, `/archives` et `/newsletter` entièrement dynamiques en remplaçant les données hardcodées par des appels API Strapi.

### P5.1 — Routes API à créer dans next-journal-numerique

**Fichiers à créer dans `/opt/ct/next-journal-numerique-src/app/api/`** :

#### `/api/contact/send/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";

const STRAPI = process.env.STRAPI_URL ?? "http://strapi-journal-numerique:1337"; // serveur interne
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN ?? "";
const NOTIF_EMAIL = process.env.CONTACT_NOTIF_EMAIL ?? "redaction@cameroon-tribune.cm";

// Rate limiting simple en mémoire (pour V1)
const ipStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipStore.get(ip);
  if (!entry || entry.resetAt < now) {
    ipStore.set(ip, { count: 1, resetAt: now + 3600_000 });
    return true;
  }
  if (entry.count >= 3) return false;
  entry.count++;
  return true;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: "Trop de demandes. Réessayez dans une heure." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));

  // Honeypot check
  if (body.honeypot) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });

  // Validation
  const { name, email, subject, message, consent } = body;
  if (!name?.trim() || !email?.trim() || !subject || !message?.trim() || !consent) {
    return NextResponse.json({ error: "Tous les champs obligatoires doivent être remplis." }, { status: 400 });
  }
  if (message.length > 2000) {
    return NextResponse.json({ error: "Le message est trop long (max 2000 caractères)." }, { status: 400 });
  }

  // Stocker dans Strapi
  const strapiRes = await fetch(`${STRAPI}/api/contact-messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${STRAPI_TOKEN}`,
    },
    body: JSON.stringify({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: body.phone?.trim() || null,
        subject,
        message: message.trim(),
        consent: true,
        status: "new",
        ipAddress: ip,
        userAgent: req.headers.get("user-agent") ?? "",
      },
    }),
  });

  if (!strapiRes.ok) {
    return NextResponse.json({ error: "Erreur lors de l'enregistrement du message." }, { status: 500 });
  }

  // TODO Phase 2 : envoyer email de notification via Nodemailer
  // sendNotificationEmail({ to: NOTIF_EMAIL, from: email, name, subject, message })

  return NextResponse.json({ success: true });
}
```

#### `/api/newsletter/subscribe/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

const STRAPI = process.env.STRAPI_URL ?? "http://strapi-journal-numerique:1337";
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN ?? "";
const CT_URL = process.env.CT_URL ?? "https://srv1603650.hstgr.cloud:444";

export async function POST(req: NextRequest) {
  const { email, topics } = await req.json().catch(() => ({}));

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Adresse email invalide." }, { status: 400 });
  }

  const unsubscribeToken = randomUUID();

  // Vérifier si déjà inscrit
  const checkRes = await fetch(
    `${STRAPI}/api/newsletter-subscribers?filters[email][$eq]=${encodeURIComponent(email)}&pagination[limit]=1`,
    { headers: { Authorization: `Bearer ${STRAPI_TOKEN}` } }
  );
  const checkData = await checkRes.json();
  if (checkData?.data?.length > 0) {
    return NextResponse.json({ error: "Cette adresse email est déjà inscrite." }, { status: 409 });
  }

  // Créer l'abonné (inactif en attente de confirmation)
  const createRes = await fetch(`${STRAPI}/api/newsletter-subscribers`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${STRAPI_TOKEN}` },
    body: JSON.stringify({
      data: {
        email: email.toLowerCase(),
        topics: Array.isArray(topics) ? topics : ["generalites"],
        isActive: false,
        isConfirmed: false,
        unsubscribeToken,
        source: "page",
      },
    }),
  });

  if (!createRes.ok) {
    return NextResponse.json({ error: "Erreur lors de l'inscription." }, { status: 500 });
  }

  // TODO : envoyer email de confirmation
  // const confirmUrl = `${CT_URL}/api/newsletter/confirm?token=${unsubscribeToken}`;
  // sendConfirmationEmail({ to: email, confirmUrl })

  return NextResponse.json({ success: true });
}
```

#### `/api/newsletter/confirm/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";

const STRAPI = process.env.STRAPI_URL ?? "http://strapi-journal-numerique:1337";
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN ?? "";
const CT_URL = process.env.CT_URL ?? "https://srv1603650.hstgr.cloud:444";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.redirect(`${CT_URL}/newsletter?error=token`);

  const searchRes = await fetch(
    `${STRAPI}/api/newsletter-subscribers?filters[unsubscribeToken][$eq]=${token}&pagination[limit]=1`,
    { headers: { Authorization: `Bearer ${STRAPI_TOKEN}` } }
  );
  const searchData = await searchRes.json();
  const subscriber = searchData?.data?.[0];

  if (!subscriber) return NextResponse.redirect(`${CT_URL}/newsletter?error=notfound`);

  await fetch(`${STRAPI}/api/newsletter-subscribers/${subscriber.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${STRAPI_TOKEN}` },
    body: JSON.stringify({ data: { isActive: true, isConfirmed: true, confirmedAt: new Date().toISOString() } }),
  });

  return NextResponse.redirect(`${CT_URL}/newsletter?confirmed=1`);
}
```

#### `/api/newsletter/unsubscribe/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";

const STRAPI = process.env.STRAPI_URL ?? "http://strapi-journal-numerique:1337";
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN ?? "";
const CT_URL = process.env.CT_URL ?? "https://srv1603650.hstgr.cloud:444";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.redirect(`${CT_URL}/newsletter?error=token`);

  const searchRes = await fetch(
    `${STRAPI}/api/newsletter-subscribers?filters[unsubscribeToken][$eq]=${token}&pagination[limit]=1`,
    { headers: { Authorization: `Bearer ${STRAPI_TOKEN}` } }
  );
  const searchData = await searchRes.json();
  const subscriber = searchData?.data?.[0];

  if (!subscriber) return NextResponse.redirect(`${CT_URL}/newsletter?unsubscribed=1`);

  await fetch(`${STRAPI}/api/newsletter-subscribers/${subscriber.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${STRAPI_TOKEN}` },
    body: JSON.stringify({ data: { isActive: false } }),
  });

  return NextResponse.redirect(`${CT_URL}/newsletter?unsubscribed=1`);
}
```

#### `/api/archives/search/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";

const STRAPI = process.env.STRAPI_URL ?? "http://strapi-journal-numerique:1337";
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN ?? "";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q || q.length < 2) return NextResponse.json({ collections: [], items: [] });

  const qEnc = encodeURIComponent(q);
  const [colRes, itemRes] = await Promise.all([
    fetch(
      `${STRAPI}/api/archive-collections?filters[$or][0][title][$containsi]=${qEnc}&filters[$or][1][description][$containsi]=${qEnc}&filters[isPublished][$eq]=true&pagination[limit]=6&populate=coverImage`,
      { headers: { Authorization: `Bearer ${STRAPI_TOKEN}` } }
    ),
    fetch(
      `${STRAPI}/api/archive-items?filters[$or][0][title][$containsi]=${qEnc}&filters[$or][1][description][$containsi]=${qEnc}&filters[isPublished][$eq]=true&pagination[limit]=8&populate=image`,
      { headers: { Authorization: `Bearer ${STRAPI_TOKEN}` } }
    ),
  ]);

  const [colData, itemData] = await Promise.all([colRes.json(), itemRes.json()]);
  return NextResponse.json({
    collections: colData?.data ?? [],
    items:       itemData?.data ?? [],
  });
}
```

### P5.2 — Mise à jour Contact.tsx

Dans `/opt/ct/next-journal-numerique-src/src-pages/Contact.tsx` :

**Remplacer les constantes hardcodées** par des hooks dynamiques :

```ts
// Ajouter dans lib/hooks.ts :
export function useContactServices() {
  return useResource<any[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/contact-services?filters[isActive][$eq]=true&sort=sortOrder:asc&pagination[limit]=20"
    );
    return r.data || [];
  });
}

export function useFaqs(category?: string) {
  return useResource<any[]>(async () => {
    const params = category
      ? `/faqs?filters[isActive][$eq]=true&filters[category][$eq]=${category}&sort=sortOrder:asc&pagination[limit]=50`
      : `/faqs?filters[isActive][$eq]=true&sort=category:asc,sortOrder:asc&pagination[limit]=100`;
    const r = await api<{ data: any[] }>(params);
    return r.data || [];
  }, [category]);
}
```

**Remplacer dans Contact.tsx** :
- `const services = [...]` → `const { data: services = [] } = useContactServices();`
- `const faqItems = [...]` → `const { data: faqData = [] } = useFaqs();`
- Grouper les FAQ par catégorie via `useMemo`

**Activer le formulaire** :
```ts
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setStatus("submitting");
  try {
    const res = await fetch("/api/contact/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, subject, message, consent, honeypot: "" }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error ?? "Erreur");
    }
    setStatus("success");
  } catch (err) {
    setError(err instanceof Error ? err.message : "Erreur inconnue");
    setStatus("error");
  }
};
```

### P5.3 — Mise à jour Archives.tsx

Dans `/opt/ct/next-journal-numerique-src/src-pages/Archives.tsx` :

**Ajouter hooks** :
```ts
// Dans lib/hooks.ts :
export function useArchiveCollections(category?: string) {
  return useResource<any[]>(async () => {
    const cat = category ? `&filters[category][$eq]=${category}` : "";
    const r = await api<{ data: any[] }>(
      `/archive-collections?filters[isPublished][$eq]=true&sort=sortOrder:asc&populate=coverImage&pagination[limit]=20${cat}`
    );
    return r.data || [];
  }, [category]);
}

export function useArchiveItems() {
  return useResource<any[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/archive-items?filters[isPublished][$eq]=true&sort=sortOrder:asc&populate=image&pagination[limit]=20"
    );
    return r.data || [];
  });
}
```

**Dans Archives.tsx** :
- Remplacer `HISTORICAL_COLLECTIONS` par `useArchiveCollections(activeCategory)`
- Remplacer `MEMORY_ITEMS` par `useArchiveItems()`
- Activer la recherche : `GET /api/archives/search?q=${searchQuery}` avec debounce 400ms
- Ajouter filtres par catégorie (boutons : Tous / Histoire / Sports / Politique / Culture / Société / International)
- Afficher les résultats de recherche en overlay si `searchQuery.length >= 2`

**Image collection** : `${NEXT_PUBLIC_STRAPI_URL}${item.coverImage?.url}` si relative, sinon `item.coverImage?.url` directement.

**Créer la page détail** `/opt/ct/next-journal-numerique-src/app/archives/[slug]/page.tsx` :
```tsx
export const dynamic = "force-dynamic";
import Component from "@/src-pages/ArchiveDetail";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Component slug={slug} />;
}
```

Et `src-pages/ArchiveDetail.tsx` : fetche la collection par slug + ses items.

### P5.4 — Mise à jour Newsletter.tsx

Dans `/opt/ct/next-journal-numerique-src/src-pages/Newsletter.tsx` :

**Remplacer `TOPICS`** :
```ts
// const TOPICS = [...] — SUPPRIMER
// Remplacer par :
const { data: topicsData = [] } = useResource<any[]>(async () => {
  const r = await api<{ data: any[] }>(
    "/newsletter-topics?filters[isActive][$eq]=true&sort=sortOrder:asc"
  );
  return r.data || [];
});
const TOPICS = topicsData.map((t: any) => ({
  id:    t.topicId,
  label: t.label,
  desc:  t.description || "",
  color: t.color ? `bg-[${t.color}]` : "bg-[#1D2939]",
}));
```

**Remplacer le flux d'inscription** :
```ts
// Remplacer le fetch direct vers Strapi par :
const res = await fetch("/api/newsletter/subscribe", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, topics: Array.from(topics) }),
});
```

**Remplacer le désabonnement** :
```ts
// Au lieu du fetch direct Strapi :
// Afficher un lien : /api/newsletter/unsubscribe?token={token}
// Pour le formulaire de désabonnement :
const searchRes = await fetch(
  `${NEXT_PUBLIC_STRAPI_URL}/api/newsletter-subscribers?filters[email][$eq]=${encodeURIComponent(unsubEmail)}&pagination[limit]=1`
);
// → récupérer le token → afficher le lien de désabonnement
```

**Gérer les query params** :
```ts
// En haut du composant :
const searchParams = useSearchParams();
useEffect(() => {
  if (searchParams?.get("confirmed") === "1") setStatus("confirmed");
  if (searchParams?.get("unsubscribed") === "1") setUnsubStatus("done");
}, [searchParams]);
// Afficher les messages correspondants
```

**Remplacer les stats fictives** :
```ts
// Fetcher les vraies stats depuis Strapi :
const { data: stats } = useResource(async () => {
  const r = await api<{ meta: { pagination: { total: number } } }>(
    "/newsletter-subscribers?filters[isActive][$eq]=true&filters[isConfirmed][$eq]=true&pagination[limit]=1"
  );
  return { activeCount: r.meta?.pagination?.total ?? 0 };
});
// Remplacer "48 000+" par stats.activeCount.toLocaleString("fr-FR") + " abonnés"
```

### P5.5 — Rebuild et déploiement next-journal-numerique

```bash
ssh root@srv1603650.hstgr.cloud "cd /opt/ct && docker build \
  -f /opt/ct/next-journal-numerique-src/Dockerfile \
  -t next-journal-numerique:latest \
  --no-cache \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  --build-arg NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true \
  --build-arg NEXT_PUBLIC_BREAKING_WEBSOCKET_ENABLED=false \
  --build-arg NEXT_PUBLIC_BREAKING_LEGACY_ARTICLE_MERGE=false \
  /opt/ct/next-journal-numerique-src 2>&1 | tail -6"

ssh root@srv1603650.hstgr.cloud "cd /opt/ct && docker compose up -d next-journal-numerique --force-recreate 2>&1 | tail -3"
```

### Checklist validation P5

- [ ] `POST /api/contact/send` → 200 avec données valides, 400 avec données invalides
- [ ] `GET /api/archives/search?q=cameroun` → retourne collections et items
- [ ] `POST /api/newsletter/subscribe` → 200 avec email valide, 409 si déjà inscrit
- [ ] `/contact` : les services s'affichent dynamiquement depuis Strapi
- [ ] `/contact` : la FAQ s'affiche groupée par catégorie depuis Strapi
- [ ] `/contact` : le formulaire soumet et affiche le message de succès
- [ ] `/archives` : les collections s'affichent depuis Strapi (ou message "Aucune collection" si vide)
- [ ] `/archives` : la recherche interroge l'API et affiche les résultats
- [ ] `/newsletter` : les thématiques viennent de Strapi
- [ ] `/newsletter` : l'inscription appelle `/api/newsletter/subscribe`
- [ ] `/newsletter?confirmed=1` affiche le message de confirmation

---

## CHECKLIST GLOBALE DE VALIDATION

### Infrastructure
- [ ] Les 8 nouvelles tables existent dans MySQL
- [ ] Strapi CT redémarre sans erreur après ajout des schémas
- [ ] react-dashboard-journal-numerique rebuild et redémarre sans erreur
- [ ] next-journal-numerique rebuild avec tous les `--build-arg` et redémarre sans erreur
- [ ] Aucun autre service Docker n'a été touché

### Fonctionnalité Contact
- [ ] Données seedées visibles sur `/contact`
- [ ] Formulaire de contact fonctionnel (stockage dans Strapi)
- [ ] Rate limiting actif (4ème soumission dans l'heure → rejetée)
- [ ] Admin `/admin/contact/messages` : messages visibles et actions fonctionnelles
- [ ] Admin `/admin/contact/services` : CRUD complet
- [ ] Admin `/admin/contact/faq` : CRUD complet

### Fonctionnalité Archives
- [ ] Page `/archives` affiche les collections seedées (ou "aucune" si vide)
- [ ] Filtres par catégorie fonctionnels
- [ ] Recherche retourne des résultats réels
- [ ] Page `/archives/[slug]` accessible
- [ ] Admin `/admin/archives/collections` : CRUD avec upload image
- [ ] Admin `/admin/archives/items` : CRUD avec relation collection

### Fonctionnalité Newsletter
- [ ] Thématiques dynamiques sur `/newsletter`
- [ ] Inscription via `/api/newsletter/subscribe` (créé en base isConfirmed=false)
- [ ] Confirmation via `/api/newsletter/confirm?token=...` (isConfirmed→true)
- [ ] Désabonnement via `/api/newsletter/unsubscribe?token=...`
- [ ] Admin dashboard newsletter avec KPIs réels
- [ ] Filtres avancés abonnés fonctionnels
- [ ] Création campagne brouillon fonctionnelle
- [ ] Gestion thématiques CRUD
- [ ] Page paramètres SMTP accessible

---

## NOTES DE DÉPLOIEMENT CRITIQUES

### Variables d'environnement next-journal-numerique à ajouter dans docker-compose.yml

```yaml
# Ajouter dans le service next-journal-numerique sous environment: :
STRAPI_API_TOKEN: ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}      # Déjà présent
CT_URL: ${CT_URL}                              # Déjà présent
CONTACT_NOTIF_EMAIL: "redaction@cameroon-tribune.cm"  # À ajouter
```

### Variables ARG à ajouter dans le Dockerfile next-journal-numerique

```dockerfile
# Ces ARG sont déjà dans le Dockerfile — aucun ajout nécessaire
# Les nouvelles routes API utilisent uniquement STRAPI_URL (server-side, pas NEXT_PUBLIC)
# et STRAPI_API_TOKEN (runtime, pas baked)
```

### Token API Strapi

Les routes API next-journal-numerique (`/api/contact/send`, `/api/newsletter/subscribe`, etc.) utilisent `process.env.STRAPI_API_TOKEN` pour écrire dans Strapi. Ce token est déjà configuré dans docker-compose sous `STRAPI_JOURNAL_NUMERIQUE_API_TOKEN`. Vérifier qu'il a les permissions d'écriture sur les nouveaux content types.

### Permissions Strapi — Vérification

```bash
# Vérifier que le token API a accès en création sur contact-messages :
docker exec ct-next-journal-numerique-1 wget -qO- \
  'http://strapi-journal-numerique:1337/api/contact-messages?pagination[limit]=1' \
  --header="Authorization: Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}" 2>/dev/null | head -c 100
# Doit retourner du JSON, pas une erreur 403
```

---

*Prompt généré le 21 juin 2026 — Cameroon Tribune / SOPECAM*  
*Référence : `cahier-des-charges-contact-archives-newsletter.md`*
