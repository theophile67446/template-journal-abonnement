# Prompts — Landing SOPECAM « Abonnement Cameroon Tribune »

> **Fichier** : `ct/documentation/prompts-landing-sopecam-abonnement.md`  
> **Objectif** : landing **belle et fidèle** au document SOPECAM sur **next-journal-numerique** (`/promote`), **orientée conversion** (clic → souscription), collecte de demandes, persistance **strapi-abonnement-numerique**, emails via **mailer Strapi**, admin **abonnement**.  
> **Règle d'usage** : exécuter **un seul prompt à la fois**. Ne passer au suivant qu'après validation du livrable.

---

## Guide d'utilisation

| Principe | Application |
|---|---|
| **Un prompt = une micro-tâche** | Ne pas fusionner deux prompts |
| **Lire avant d'agir** | Chaque prompt liste les fichiers à lire obligatoirement |
| **Ne pas inventer** | Emails **uniquement** via `strapi-abonnement-numerique/src/utils/mailer.ts` — jamais de SMTP côté next-journal-numerique ou abonnement |
| **Page orpheline** | `/promote` accessible **par URL directe uniquement** — aucun lien depuis Home, Header, Footer, sitemap |
| **Minimiser le scope** | Pas de paiement en ligne, pas de création auto d'abonné — demande manuelle uniquement |
| **Valider** | Chaque prompt a une checklist à cocher avant de continuer |
| **Commits** | Un commit par prompt validé (message en français, impératif) |
| **Fidélité + conversion** | Contenu et style **exactement** comme le document SOPECAM fourni — **et** chaque bloc orienté pour faire **cliquer et souscrire** |

### Double contrainte : document officiel × landing de conversion

Cette page n'est **pas** un PDF mis en HTML. C'est une **landing commerciale** qui reprend **à l'identique** le contenu et la mise en forme du document « OFFRE TARIFAIRE SOPECAM NUMERIQUE », tout en guidant l'utilisateur vers **une action : choisir une offre → remplir le formulaire → envoyer sa demande de souscription**.

| Pilier | Règle |
|---|---|
| **Contenu exact** | Textes, intitulés de sections, listes, chiffres, colonnes et montants **verbatim** (Annexe A). Aucune reformulation marketing qui altere le tarif ou les libellés officiels. |
| **Style exact** | Hiérarchie h1/h2/h3, paragraphes, listes à puces, blocs chiffres, tableaux HTML, bloc contact — conformes à la **description technique client** (Annexe D). |
| **Objectif conversion** | Chaque zone tarifaire doit avoir un **CTA visible** ; le parcours doit mener en **≤ 3 clics** à l'envoi du formulaire. |
| **Beau & pro** | Rendu soigné, espacements généreux, typographie lisible, couleurs SOPECAM/CT — impression « document institutionnel premium », pas page admin. |

**Conversion sans réordonner le document** :

L'**ordre des sections à l'écran** suit **strictement** le document SOPECAM (Présentation → Presse → Chiffres → Prestations → Pub Meta → Abonnement → Contact). On ne déplace pas les blocs pour « optimiser » le scroll.

La conversion s'obtient par **emphases visuelles et CTA**, pas par réarrangement :

| Levier | Application |
|---|---|
| **Hero** | Logo CT + titres officiels + accroche (1 phrase) + CTA « Voir les offres d'abonnement » → scroll `#tarifaire-abonnement` |
| **Section abonnement** (`#tarifaire-abonnement`) | Fond/teinte vert léger, sous-titre incitatif, bouton **« Souscrire »** sur **chaque** ligne — **zone de conversion n°1** |
| **Grille pub Meta** | Bouton **« Demander cette offre »** par ligne |
| **Prestations** | Cartes cliquables « Demander cette offre » |
| **Présentation + chiffres + presse** | Crédibilité — contenu verbatim, pas de CTA (informatif) |
| **Contact** | Bloc verbatim + liens `tel:` / `mailto:` optionnels |

**Patterns CTA obligatoires** :

| Élément | Comportement |
|---|---|
| Bouton primaire | Fond `#066833` / `#0A8A43`, texte blanc, libellé action : **« Souscrire »** (abonnement) ou **« Demander cette offre »** (pub/prestation) |
| Ligne tableau | Hover : fond `#f0fff4` ; colonne action sticky avec bouton |
| Produit sélectionné | Bordure vert CT + badge « Offre sélectionnée » |
| Barre sticky mobile | Si produit sélectionné : bandeau bas « [Produit] — Finaliser ma demande » |
| Formulaire | Titre : « Finaliser votre demande de souscription » ; bouton submit : **« Envoyer ma demande »** |
| Succès | Icône check + « Demande enregistrée » + rappel email accusé réception |

**Interdit côté design** :
- Mur de texte sans CTA entre deux sections tarifaires
- Tableaux « morts » sans action cliquable sur les lignes produits
- Style générique type blog CT (hero sombre `/welcome`) — ici document clair, institutionnel, **actionnable**

### Template de chaque prompt

```
RÔLE → CONTEXTE → RÉFÉRENCES → TÂCHE → CONTRAINTES → LIVRABLE → VALIDATION
```

### Projets concernés

| Alias | Chemin | Rôle |
|---|---|---|
| **next-journal-numerique** | `ct/next-journal-numerique/` | Landing publique, formulaire, proxy API |
| **strapi-abonnement-numerique** | `strapi-abonnement-numerique/` | Strapi — entité demandes, route submit, **envoi emails (mailer)** |
| **abonnement** | `abonnement/` | Admin Next.js — liste et traitement manuel (pas d'envoi mail) |

### URL & visibilité (figé)

| Surface | URL |
|---|---|
| Landing publique | `https://…:444/promote` |
| API collecte | `POST /api/promote/subscription-lead` (next-journal-numerique) → `POST /api/subscription-leads/submit` (strapi-abonnement-numerique) |
| Admin demandes | `https://…/admin/demandes-sopecam` (app abonnement) |

**Règle d'isolation `/promote`** :
- Pas de lien dans `Header.tsx`, `Footer.tsx`, `Home.tsx`, sidebar, pages institutionnelles, landing `/welcome`, `/abonnement`
- Pas d'entrée dans sitemap (`sitemap.ts` / `robots.ts`) — `robots: { index: false, follow: false }` sur la page
- Pas de redirect automatique depuis une autre route CT
- Accès uniquement via URL partagée (QR code, email commercial, réseaux sociaux, etc.)
- La page n'utilise **pas** le layout racine avec Header/Footer si celui-ci les injecte — layout dédié `app/promote/layout.tsx`

### Système email — strapi-abonnement-numerique (source de vérité)

> **Tous les emails** (notification interne + accusé client) passent par le service mailer Strapi.  
> **Interdit** : envoyer depuis next-journal-numerique, depuis l'app abonnement, ou via `fetch('/api/email/...')` depuis le navigateur.

| Élément | Chemin | Rôle |
|---|---|---|
| **Mailer principal** | `strapi-abonnement-numerique/src/utils/mailer.ts` | `sendTransactionalEmail`, `dispatchEmail`, layout HTML CT |
| **Config provider** | `getMailConfig()` dans `mailer.ts` | Lit `platform-setting` (DB) puis fallback `.env` |
| **Providers supportés** | gmail (SMTP), mailersend, resend | Choix via `platform-setting.mailProvider` |
| **Variables env** | `SMTP_EMAIL`, `SMTP_PASSWORD`, `MAILERSEND_*`, `RESEND_*` | Voir `platform-setting` schema |
| **Template visuel** | `sendTransactionalEmail` | Header vert `#0f4d34`, titre doré, footer SOPECAM — **ne pas dupliquer** |
| **Pattern d'appel** | Service Strapi après insert lead | Comme `organization-invite.ts`, `auth.ts`, `cron-tasks.ts` |

**Signature à utiliser** (`sendTransactionalEmail`) :

```ts
import { sendTransactionalEmail } from '../../../utils/mailer';

await sendTransactionalEmail({
  to: 'destinataire@example.com',
  toName: 'Nom optionnel',
  subject: 'Sujet',
  heading: 'Titre dans le corps du mail',
  body: 'Texte plain avec \\n\\n pour paragraphes',
  cta: { label: 'Voir la demande', url: 'https://…' }, // optionnel
});
```

**Fichier dédié à créer** : `strapi-abonnement-numerique/src/api/subscription-lead/services/subscription-lead-email.ts`
- `sendAdminLeadNotification(lead)` → `mimb.nout@gmail.com`
- `sendLeadAcknowledgment(lead)` → email du demandeur
- Appelé depuis `subscription-lead` service **après** persistance BD
- Erreurs : `strapi.log.warn` — **ne pas annuler** le lead (pattern `organization-invite`)

**Références d'implémentation existantes** (lire avant PROMPT 1.3) :
- `strapi-abonnement-numerique/src/api/organization-invite/services/organization-invite.ts` (l.248)
- `strapi-abonnement-numerique/src/api/auth/controllers/auth.ts` (l.625)
- `strapi-abonnement-numerique/config/cron-tasks.ts` (notifications batch)
- `strapi-abonnement-numerique/src/utils/notification-service.ts`

**Non utilisé pour cette feature** :
- `abonnement/lib/welcome-email.ts` — proxy HTTP client → réservé à l'app abonnement connectée
- `strapi-abonnement-numerique/src/api/email/controllers/email.ts` — routes HTTP `/email/welcome`, `/email/subscriber-notification` ; ne pas appeler depuis la landing

**Test email en dev/prod** : route existante `POST /api/email-tester/test` (admin) ou paramètres plateforme dans abonnement admin.

### Constantes métier (Phase 0 — ne pas modifier sans accord)

| Constante | Valeur |
|---|---|
| Email notification interne (hardcodé v1) | `mimb.nout@gmail.com` |
| Titre page | `Abonnement Cameroon Tribune` |
| Sous-titre document | `OFFRE TARIFAIRE SOPECAM NUMERIQUE` |
| Source lead | `promote-landing` |
| Devise affichée | Francs CFA HT |
| CTA abonnement | `Souscrire` |
| CTA pub / prestation | `Demander cette offre` |
| CTA submit formulaire | `Envoyer ma demande` |

---

## Phase 0 — Cadrage & audit

### PROMPT 0.1 — Rédiger le cahier des charges technique

**RÔLE**  
Tu es un architecte produit / lead dev. Tu produis un CDC concis et actionnable.

**CONTEXTE**  
Avant toute implémentation, formaliser le périmètre : page **orpheline** `/promote` (URL seule), sans en-tête site CT, logo CT, parcours produit → formulaire, persistance, emails via mailer strapi-abonnement-numerique, admin.

**RÉFÉRENCES (lire obligatoirement)**
- Ce fichier (contenu métier + § système email + § isolation `/promote`)
- `ct/next-journal-numerique/app/welcome/page.tsx` (landing existante **avec** Header — **ne pas** réutiliser ce pattern)
- `ct/next-journal-numerique/components/Header.tsx`, `Footer.tsx` (vérifier qu'aucun lien `/promote` n'y sera ajouté)
- `strapi-abonnement-numerique/src/utils/mailer.ts` — **`sendTransactionalEmail`**
- `strapi-abonnement-numerique/src/api/organization-invite/services/organization-invite.ts` (pattern email post-action)
- `abonnement/app/admin/` (structure admin)

**TÂCHE**  
Créer `ct/documentation/cahier-charges-landing-sopecam.md` contenant :

1. **Objectifs** : landing **belle**, fidèle au document SOPECAM, **orientée conversion** (clic → souscription)
2. **Hors périmètre** (pas de paiement, pas de compte auto-créé, pas de lien navigation site)
3. **Charte visuelle** : Annexe D + § double contrainte — hiérarchie, CTA, couleurs, typo
4. **Parcours utilisateur** : URL `/promote` → scan offre → **clic CTA** → formulaire → confirmation + email
5. **Politique page orpheline** : grep de non-régression
6. **Modèle de données** `subscription-lead`
7. **Catalogue produits** et règles CTA par catégorie
8. **Emails** via mailer strapi-abonnement-numerique
9. **Sécurité** + **`noindex`**
10. **Checklist recette** incluant critères **contenu exact** et **conversion UX**

**CONTRAINTES**  
- Lecture seule du code ; seul le CDC est créé.
- Citer les fichiers existants réutilisables.

**LIVRABLE**  
`ct/documentation/cahier-charges-landing-sopecam.md`

**VALIDATION**
- [ ] Parcours produit → formulaire documenté
- [ ] Schéma entité Strapi complet
- [ ] Emails (2) spécifiés avec variables
- [ ] Politique page orpheline `/promote` documentée
- [ ] Architecture email mailer (pas HTTP `/email/*`) documentée

---

### PROMPT 0.2 — Auditer mailer strapi-abonnement-numerique, proxy API et admin

**RÔLE**  
Développeur senior — audit lecture seule.

**CONTEXTE**  
Documenter comment brancher la collecte et l'envoi d'emails **exclusivement** via le mailer Strapi intégré à strapi-abonnement-numerique.

**RÉFÉRENCES (lire obligatoirement)**
- `strapi-abonnement-numerique/src/utils/mailer.ts` — **`sendTransactionalEmail`**, `getMailConfig`, `dispatchEmail`, layout HTML
- `strapi-abonnement-numerique/src/api/organization-invite/services/organization-invite.ts` — appel direct mailer après action métier
- `strapi-abonnement-numerique/src/api/auth/controllers/auth.ts` — OTP email
- `strapi-abonnement-numerique/src/api/platform-setting/content-types/platform-setting/schema.json` — champs SMTP / MailerSend / Resend
- `ct/next-journal-numerique/lib/strapi.ts` — `fetchAbonnementAPI`
- `abonnement/components/AdminSidebar.tsx`
- `ct/next-journal-numerique/app/layout.tsx` — vérifier si Header/Footer sont globaux

**TÂCHE**  
Produire `ct/documentation/sopecam-landing-audit-baseline.md` :

1. **Mailer** : signature `sendTransactionalEmail`, providers, config DB vs `.env`, gestion erreurs
2. **Pattern recommandé** : service `subscription-lead-email.ts` importe mailer — **pas** d'appel HTTP interne à `/api/email/subscriber-notification`
3. Entité « lead » : existe ou à créer
4. Proxy next-journal-numerique → strapi-abonnement-numerique (route API Next server-side)
5. Pattern admin liste (ex. `abonnements/page.tsx`)
6. **Isolation `/promote`** : fichiers next-journal-numerique où un lien serait interdit ; layout à utiliser
7. Variables `.env` : next-journal-numerique (`ABONNEMENT_API_URL`), strapi-abonnement-numerique (SMTP déjà configuré pour abonnement)

**LIVRABLE**  
`ct/documentation/sopecam-landing-audit-baseline.md`

**VALIDATION**
- [ ] `sendTransactionalEmail` documenté avec exemple copiable
- [ ] Interdiction appels HTTP email depuis front confirmée
- [ ] Pattern proxy API recommandé
- [ ] Checklist isolation `/promote` listée

---

## Phase 1 — Données & backend (strapi-abonnement-numerique)

### PROMPT 1.1 — Créer l'entité Strapi `subscription-lead`

**RÔLE**  
Développeur Strapi v5.

**CONTEXTE**  
Persister chaque demande de souscription / devis dans la BD abonnement.

**RÉFÉRENCES**
- `ct/documentation/cahier-charges-landing-sopecam.md` § modèle de données
- `strapi-abonnement-numerique/src/api/renewal-intent/content-types/renewal-intent/schema.json` (référence enum / statuts)
- Conventions UID : `api::subscription-lead.subscription-lead`

**TÂCHE**  
Créer le content-type `subscription-lead` :

| Champ | Type | Notes |
|---|---|---|
| `fullName` | string, required | Nom complet |
| `email` | email, required | |
| `phone` | string, required | Format libre, min 8 caractères côté validation |
| `productCode` | string, required | Ex. `PACK3T-MENSUEL` |
| `productLabel` | string, required | Libellé affiché |
| `productCategory` | enum | `pub_meta`, `abonnement`, `prestation`, `offre_speciale` |
| `priceLabel` | string | Ex. « 4 500 FCFA HT » ou « À négocier » |
| `status` | enum | `pending`, `contacted`, `converted`, `rejected` — default `pending` |
| `source` | string | default `promote-landing` |
| `adminNotes` | text | nullable |
| `ipHash` | string | optionnel anti-spam |
| `userAgent` | string | optionnel |
| `submittedAt` | datetime | auto |

- `draftAndPublish: false`
- Permissions : **Public** → `create` uniquement via route custom (pas REST ouvert en écriture)
- **Admin** / token API → read, update

**CONTRAINTES**  
- Pas de relation obligatoire à `subscriber` (lead avant compte).
- Nom collection : `subscription_leads`.

**LIVRABLE**  
Schema + registration Strapi ; build `npm run build` OK.

**VALIDATION**
- [ ] Content-type visible dans Strapi admin
- [ ] Champs conformes au CDC
- [ ] Build Strapi passe

---

### PROMPT 1.2 — Route publique `POST /subscription-leads/submit`

**RÔLE**  
Développeur Strapi — API custom.

**CONTEXTE**  
Point d'entrée unique pour la landing next-journal-numerique. Validation stricte, insertion, déclenchement emails (prompt suivant).

**RÉFÉRENCES**
- `strapi-abonnement-numerique/src/api/email/controllers/email.ts` (validation body)
- `strapi-abonnement-numerique/src/api/signup-otp/` ou routes custom similaires (pattern auth: false)
- CDC § sécurité

**TÂCHE**  
Créer :
- `src/api/subscription-lead/routes/01-custom-submit.ts`
- `src/api/subscription-lead/controllers/subscription-lead.ts`
- `src/api/subscription-lead/services/subscription-lead.ts`

**Payload attendu (JSON)** :
```json
{
  "fullName": "Jean Dupont",
  "email": "jean@example.com",
  "phone": "+237699000000",
  "productCode": "VISUEL-SIMPLE-CT",
  "productLabel": "Visuel simple — CT",
  "productCategory": "pub_meta",
  "priceLabel": "150 000 FCFA HT"
}
```

**Règles** :
- 400 si champ manquant ou email invalide
- 429 rate limit : 5 req / 15 min / IP (Map mémoire, même pattern que sponsored collect)
- Vérifier que `productCode` existe dans un catalogue serveur (fichier `subscription-lead-catalog.ts` — liste blanche)
- Insertion append-only
- Réponse 201 `{ ok: true, referenceId: documentId }` — **ne pas** renvoyer de données admin

**CONTRAINTES**  
- Pas d'auth JWT requise côté client.
- Pas d'email dans ce prompt (1.3).

**LIVRABLE**  
Route testable via curl/Postman.

**VALIDATION**
- [ ] POST valide crée un enregistrement
- [ ] POST invalide → 400
- [ ] productCode inconnu → 400
- [ ] Rate limit fonctionne

---

### PROMPT 1.3 — Service email via mailer strapi-abonnement-numerique

**RÔLE**  
Développeur Strapi — intégration mailer **native** (pas de route HTTP email intermédiaire).

**CONTEXTE**  
À chaque soumission réussie (après insert `subscription-lead`) :
1. Email à **`mimb.nout@gmail.com`** (hardcodé v1)
2. Accusé de réception à l'email du demandeur

Les deux emails utilisent **`sendTransactionalEmail`** de `strapi-abonnement-numerique/src/utils/mailer.ts` — même layout HTML que les mails abonnement existants (header vert CT, footer SOPECAM).

**RÉFÉRENCES**
- § **Système email — strapi-abonnement-numerique** (ce fichier)
- `strapi-abonnement-numerique/src/utils/mailer.ts` — `sendTransactionalEmail`
- `strapi-abonnement-numerique/src/api/organization-invite/services/organization-invite.ts` — try/catch + log warn sans rollback
- Annexe B (brouillon accusé client)

**TÂCHE**  
1. Créer `strapi-abonnement-numerique/src/config/sopecam-leads.ts` :
```ts
export const SOPECAM_LEAD_NOTIFY_EMAIL = 'mimb.nout@gmail.com';
export const ABONNEMENT_ADMIN_LEADS_URL =
  process.env.ABONNEMENT_ADMIN_URL?.replace(/\/$/, '') + '/admin/demandes-sopecam'
  || 'https://srv1603650.hstgr.cloud/admin/demandes-sopecam';
```
2. Créer `strapi-abonnement-numerique/src/api/subscription-lead/services/subscription-lead-email.ts` :
   - `export async function notifyLeadEmails(strapi, lead: SubscriptionLeadRecord): Promise<void>`
   - Import : `import { sendTransactionalEmail } from '../../../utils/mailer';`
   - **Email admin** — `to: SOPECAM_LEAD_NOTIFY_EMAIL`, sujet `[Promote] Nouvelle demande — {productLabel}`, body récap (nom, email, tel, produit, prix, date, référence documentId), CTA optionnel vers admin
   - **Email client** — `to: lead.email`, sujet accusé réception, heading + body Annexe B
3. Appeler `notifyLeadEmails` depuis le service submit **après** `create` réussi
4. Échec email : `strapi.log.warn('[subscription-lead] email failed: …')` — **ne pas** supprimer le lead ni retourner 500 au client si seul l'email échoue (lead prioritaire ; le client voit quand même succès)

**CONTRAINTES**  
- **Interdit** : `fetch` vers `/api/email/subscriber-notification`, nodemailer direct hors mailer, envoi depuis next-journal-numerique ou abonnement
- Hardcoder `mimb.nout@gmail.com` uniquement dans `sopecam-leads.ts`
- Réutiliser le gabarit `sendTransactionalEmail` — pas de HTML custom parallèle

**LIVRABLE**  
Soumission → 2 emails via provider configuré (Gmail/MailerSend/Resend selon platform-setting).

**VALIDATION**
- [ ] Import direct depuis `utils/mailer.ts` (grep : pas d'appel HTTP email)
- [ ] Admin reçoit notification complète
- [ ] Client reçoit accusé au format CT existant
- [ ] Lead persisté même si email échoue (log warning)
- [ ] Test OK avec config SMTP/MailerSend déjà utilisée par abonnement

---

### PROMPT 1.4 — Catalogue produits serveur (liste blanche)

**RÔLE**  
Développeur Strapi.

**CONTEXTE**  
Empêcher l'injection de productCode arbitraires ; single source of truth alignée avec le front.

**RÉFÉRENCES**
- Contenu métier § grilles tarifaires (ce document, Annexe A)
- `strapi-abonnement-numerique/src/api/subscription-lead/services/subscription-lead.ts`

**TÂCHE**  
Créer `strapi-abonnement-numerique/src/config/sopecam-product-catalog.ts` exportant un tableau :

```ts
export type SopecamProduct = {
  code: string;
  label: string;
  category: 'pub_meta' | 'abonnement' | 'prestation' | 'offre_speciale';
  priceLabel: string; // "150 000 FCFA HT" | "À négocier"
  tableGroup?: string;  // ex. "pub_meta", "abonnement"
};

export const SOPECAM_PRODUCT_CATALOG: SopecamProduct[] = [ /* … */ ];
export function findSopecamProduct(code: string): SopecamProduct | undefined;
```

Remplir **tous** les produits sélectionnables (Annexe A).

**CONTRAINTES**  
- Doit rester synchronisé avec le front (prompt 3.1) — commentaire cross-référence dans les deux fichiers.

**LIVRABLE**  
Catalogue complet + tests unitaires légers (`findSopecamProduct`).

**VALIDATION**
- [ ] Tous les tarifs abonnement numérique couverts
- [ ] Toutes les lignes pub Meta couvertes
- [ ] Offres spéciales / prestations clés couvertes

---

## Phase 2 — Contenu & structure next-journal-numerique

### PROMPT 2.1 — Fichier de contenu statique SOPECAM

**RÔLE**  
Développeur next-journal-numerique.

**CONTEXTE**  
Externaliser tout le texte et les tableaux pour une page maintenable.

**RÉFÉRENCES**
- Annexe A (contenu intégral)
- Description mise en forme HTML/CSS fournie par le client
- `ct/next-journal-numerique/lib/landing/landing-content.ts` (pattern data séparée)

**TÂCHE**  
Créer `ct/next-journal-numerique/lib/sopecam-offer/content.ts` exportant :

```ts
export const SOPECAM_PRESENTATION = { title, paragraphs, ... };
export const SOPECAM_PRESS_PRODUCTS: string[];
export const SOPECAM_DIGITAL_STATS: { value: string; label: string }[];
export const SOPECAM_PRESTATIONS: string[];
export const SOPECAM_PUB_META_TABLE: { headers: string[]; rows: string[][] };
export const SOPECAM_ABO_TABLE: { headers: string[]; rows: string[][] };
export const SOPECAM_CONTACT = { direction, website, phone, email, address };
export const SOPECAM_PRODUCTS: SopecamProduct[]; // miroir du catalogue back
```

**Données obligatoires** — reprendre verbatim :
- Présentation SOPECAM (décret 1977, mission, etc.)
- 5 titres presse
- 5 stats digitales
- 6 prestations
- Table pub Meta (10 lignes + note frais techniques)
- Table abonnement (NYANGA, PACK3T, PACK2M, PACK PREMIUM — toutes colonnes)

**CONTRAINTES**  
- Pas de composant UI dans ce fichier.
- Montants en FCFA HT, espaces insécables recommandés (`\u00a0` ou ` `).

**LIVRABLE**  
Fichier content.ts typé, exporte aussi helper `getProductByCode`.

**VALIDATION**
- [ ] Texte présentation complet
- [ ] 2 tableaux conformes au document source
- [ ] Catalogue produits exporté (codes stables)

---

### PROMPT 2.2 — Route `/promote`, hero conversion & layout orphelin

**RÔLE**  
Développeur Next.js 15 (App Router) + sens UX conversion.

**CONTEXTE**  
Page autonome `/promote` : pas de Header/Footer CT. Dès l'arrivée, l'utilisateur doit comprendre qu'il peut **souscrire** — pas seulement lire un document.

**RÉFÉRENCES**
- § **Double contrainte** (ce fichier)
- `ct/next-journal-numerique/app/layout.tsx`
- Logo CT, charte vert `#066833`

**TÂCHE**  
1. `app/promote/layout.tsx` — orphelin, `robots: noindex`, fond `#fafafa` ou blanc
2. `app/promote/page.tsx` → `<PromoteOfferPage />`
3. **`PromoteHero`** (composant dédié) :
   - Logo CT centré
   - `<h1>Abonnement Cameroon Tribune</h1>` (document client)
   - Sous-titre : `OFFRE TARIFAIRE SOPECAM NUMERIQUE`
   - **Accroche conversion** (1 ligne, sous le sous-titre) : ex. « Choisissez votre offre et envoyez votre demande — notre équipe vous accompagne. »
   - **CTA primaire** : bouton « Voir les offres d'abonnement » → scroll `#tarifaire-abonnement` (smooth)
   - **CTA secondaire** (lien discret) : « Voir la grille publicitaire » → `#grille-pub-meta`
   - Séparateur visuel sous le hero (bordure fine ou ombre légère)

**CONTRAINTES**  
- Hero **above the fold** sur mobile : logo + titre + au moins un CTA visible sans scroll
- Pas de lien `/promote` ailleurs sur le site
- Textes officiels du document inchangés pour h1/sous-titre ; seule l'accroche conversion est additive (1 phrase max)

**VALIDATION**
- [ ] CTA hero scroll vers section abonnement
- [ ] Rendu premium (espacement, centrage max-w 900px)
- [ ] noindex + grep isolation OK

---

### PROMPT 2.3 — Sections statiques : contenu exact + mise en forme conversion

**RÔLE**  
Développeur next-journal-numerique / intégrateur — **document officiel rendu cliquable**.

**CONTEXTE**  
Reproduire **exactement** la structure et le style du document client (Annexe D), **tout en intégrant des CTA** sur chaque offre tarifaire. La section **Tarifaire abonnement numérique** est la zone de conversion n°1.

**RÉFÉRENCES**
- Annexe D — description technique mise en forme (h1/h2, tableaux, stats grid, contact)
- Annexe A — contenu intégral
- § Double contrainte — patterns CTA
- `ct/next-journal-numerique/lib/sopecam-offer/content.ts`
- Charte : vert `#066833` / `#0A8A43`, anthracite `#1D2939`, gris `#667085`

**TÂCHE**  
Créer `ct/next-journal-numerique/components/sopecam-offer/` :

| Composant | Rôle |
|---|---|
| `PromoteOfferPage.tsx` | Orchestrateur — **ordre sections** voir ci-dessous |
| `SopecamSection.tsx` | `<section id="…">` + h2 uppercase bordure basse |
| `SopecamStatsGrid.tsx` | Cartes chiffres `#f5f5f5`, chiffres en **gras** |
| `SopecamBulletList.tsx` | Listes presse / prestations + icônes Lucide |
| `SopecamPricingTable.tsx` | Tableau + **colonne Action** avec boutons CTA |
| `SopecamContactBlock.tsx` | Bloc contact encadré, fond contrasté |

**Ordre de rendu recommandé (conversion + respect contenu)** :

1. Hero (`PromoteHero`) — déjà prompt 2.2
2. **Présentation** — texte verbatim SOPECAM
3. **Nos produits presse** — liste informative (non cliquable)
4. **Notre présence digitale en chiffres** — stats grid (crédibilité)
5. **Nos prestations** — liste + cartes CTA « Demander cette offre »
6. **`#grille-pub-meta`** — Grille tarifaire publicitaire Meta — tableau + CTA par ligne
7. **`#tarifaire-abonnement`** — **Tarifaire abonnement numérique** — section **mise en avant** :
   - Fond section légèrement teinté (`bg-[#f0fff4]/40` ou bordure gauche vert CT 4px)
   - Sous-titre : « Choisissez votre formule et cliquez sur Souscrire »
   - Tableau avec colonne **Souscrire** (bouton vert par ligne produit)
8. **Contact** — bloc footer verbatim

**Styles document client (Tailwind)** :
- Conteneur : `max-w-[900px] mx-auto px-4 sm:px-6 py-8`
- h2 : uppercase, `text-xl md:text-2xl`, `font-bold`, `border-b border-gray-200 pb-3 mb-6`
- Paragraphes : `leading-relaxed` (≈1.5), `text-[#475467]`
- Tableaux : `th bg-[#e0e0e0] font-bold`, bordures fines, `overflow-x-auto`, montants `text-right tabular-nums`
- Boutons CTA table : `px-3 py-1.5 text-sm font-semibold rounded-md bg-[#066833] text-white hover:bg-[#0A8A43]`

**CONTRAINTES**  
- **Aucune** cellule tarifaire modifiée vs document source
- Note frais techniques SOPECAM sous tableau pub — texte exact client
- Sémantique : `<main>`, `<section>`, `<footer>`, `scope="col"` sur `<th>`

**LIVRABLE**  
Page complète, belle, contenu exact, CTA visibles sur toutes les lignes produits (sans formulaire encore).

**VALIDATION**
- [ ] Comparaison ligne à ligne avec document source (texte + montants)
- [ ] Style conforme Annexe D (titres, tableaux, stats, contact)
- [ ] Section abonnement visuellement prioritaire
- [ ] Chaque ligne produit a un bouton CTA
- [ ] Mobile : tableaux scrollables, boutons touch-friendly (min 44px hauteur)

---

### PROMPT 2.4 — Vérifier l'isolation URL `/promote` (non-régression)

**RÔLE**  
Développeur next-journal-numerique — contrôle qualité.

**CONTEXTE**  
La page doit rester accessible **uniquement par URL directe**. Aucune découverte via navigation interne.

**TÂCHE**  
1. Exécuter grep sur `ct/next-journal-numerique` :
   - `href="/promote"`, `href='/promote'`, `` `/promote` ``, `router.push("/promote")`
   - Exclure `app/promote/**` et la doc
2. Vérifier absence de `/promote` dans :
   - `components/Header.tsx`, `Footer.tsx`
   - `src-pages/Home.tsx`
   - `lib/institutionalPages.tsx`, `lib/landing/landing-links.ts`
   - `app/sitemap.ts`, `app/robots.ts` (si existants)
3. Si le layout racine injecte Header/Footer, confirmer que `app/promote/layout.tsx` les bypass
4. Documenter dans `ct/documentation/sopecam-landing-isolation-checklist.md` le résultat du grep

**CONTRAINTES**  
- Ne pas ajouter de lien « discret » ou commenté pour tests — URL partagée manuellement uniquement

**VALIDATION**
- [ ] Zéro lien entrant vers `/promote` depuis le site CT
- [ ] Page non listée au sitemap
- [ ] Accès direct `/promote` OK

---

## Phase 3 — Sélection produit & formulaire (next-journal-numerique)

### PROMPT 3.1 — Parcours clic → souscription (sélection produit)

**RÔLE**  
Développeur next-journal-numerique UX — **optimiser le tunnel conversion**.

**CONTEXTE**  
Objectif : en **1 clic** sur « Souscrire » / « Demander cette offre », l'utilisateur passe à l'étape formulaire sans friction.

**RÉFÉRENCES**
- § Patterns CTA
- `SOPECAM_PRODUCTS` dans content.ts
- CDC parcours

**TÂCHE**  
1. **`SopecamPricingTable`** — clic bouton ou ligne :
   - `onSelectProduct(product)` remonte au parent
   - Ligne sélectionnée : `ring-2 ring-[#066833] bg-[#f0fff4]`
   - Colonne prix reste lisible ; badge « ✓ Sélectionné » sur la ligne active
2. **`PromoteStickyBar`** (mobile + desktop optionnel) :
   - Visible dès qu'un produit est sélectionné
   - Texte : `{productLabel} — {priceLabel}`
   - Bouton « Finaliser ma demande » → ouvre formulaire / scroll modal
3. **`PromoteLeadModal`** ou panneau latéral :
   - S'ouvre **immédiatement** au clic CTA (pas de page intermédiaire)
   - En-tête modal : récap produit + prix + bouton « Changer d'offre »
4. Scroll : si pas modal, `scrollIntoView({ behavior: 'smooth' })` vers `#formulaire-demande`

**Micro-copy conversion ( français )** :
- Sous le récap : « Sans paiement en ligne — un conseiller SOPECAM vous recontacte. »
- Rassurance : icône cadenas / check « Données transmises de forme sécurisée »

**CONTRAINTES**  
- Parcours ≤ 3 clics : arrivée → Souscrire → Envoyer ma demande
- Présentation / chiffres / presse : non sélectionnables

**VALIDATION**
- [ ] Clic « Souscrire » ouvre formulaire avec bon produit pré-rempli
- [ ] Sticky bar fonctionne sur mobile
- [ ] « Changer d'offre » reset sans perdre scroll position
- [ ] Parcours complet en ≤ 3 clics mesurable

---

### PROMPT 3.2 — Formulaire conversion (nom, email, téléphone)

**RÔLE**  
Développeur next-journal-numerique — formulaire **court, rassurant, orienté envoi**.

**CONTEXTE**  
Dernière étape du tunnel. Minimiser les champs, maximiser la clarté et le taux de complétion.

**TÂCHE**  
Créer `PromoteLeadForm.tsx` dans modal (`PromoteLeadModal`) :

| Champ | Règles | UX |
|---|---|---|
| Nom complet | min 2, required | Label visible, placeholder discret |
| Email | email valide, required | `type="email"`, autocomplete |
| Téléphone | min 8 chiffres, required | `type="tel"`, hint « Ex. +237 6 XX XX XX XX » |

**Bloc récap** (non éditable, au-dessus des champs) :
- Produit, catégorie, tarif indicatif
- Style encadré vert clair

**Bouton submit** :
- Libellé : **« Envoyer ma demande de souscription »**
- Pleine largeur, vert CT, hauteur min 48px
- Loader + texte « Envoi en cours… » pendant submit

**Écran succès** (remplace le formulaire dans la modal) :
- Icône check verte
- « Votre demande a bien été enregistrée »
- « Un accusé de réception vous a été envoyé par email »
- Bouton « Fermer » → reset modal (produit conservé ou reset selon choix UX documenté)

**CONTRAINTES**  
- Honeypot `companyWebsite`
- **Préférer modal** (focus conversion — une seule action à l'écran)
- Pas de champs superflus (entreprise, adresse, message libre — v2 seulement)

**VALIDATION**
- [ ] 3 champs seulement + récap produit
- [ ] Submit disabled sans produit sélectionné
- [ ] Écran succès clair post-envoi
- [ ] Accessibilité : labels, focus trap modal, Escape ferme

---

### PROMPT 3.3 — Route API next-journal-numerique + branchement submit

**RÔLE**  
Développeur fullstack.

**CONTEXTE**  
Le navigateur ne appelle pas Strapi directement ; proxy server-side avec token si nécessaire.

**RÉFÉRENCES**
- `ct/next-journal-numerique/lib/strapi.ts` — `fetchAbonnementAPI`
- `strapi-abonnement-numerique` route `POST /api/subscription-leads/submit`
- `abonnement/app/api/strapi/[...path]/route.ts` (alternative — **préférer route dédiée next-journal-numerique**)

**TÂCHE**  
1. Créer `ct/next-journal-numerique/app/api/promote/subscription-lead/route.ts` :
   - POST only
   - Valide body (zod)
   - Forward vers `${ABONNEMENT_API_URL}/api/subscription-leads/submit`
   - Forward IP (`x-forwarded-for`) pour rate limit
   - Retourne `{ ok, referenceId }` ou erreur normalisée
2. Brancher `PromoteLeadForm` → fetch `/api/promote/subscription-lead`
3. Écran succès :
   - Message : demande enregistrée, email de confirmation envoyé
   - Pas de redirection hors page

**CONTRAINTES**  
- Ne pas exposer `STRAPI_API_TOKEN` / secrets au client.
- Gérer timeout et erreur réseau (message utilisateur générique).

**LIVRABLE**  
Parcours complet front → Strapi → BD.

**VALIDATION**
- [ ] Demande visible dans Strapi admin
- [ ] Emails partent via mailer strapi-abonnement-numerique (prompt 1.3)
- [ ] Erreurs API affichées proprement

---

### PROMPT 3.4 — Finitions conversion & revue visuelle

**RÔLE**  
Développeur next-journal-numerique + revue UX — **beauté + clarté action**.

**CONTEXTE**  
Dernière passe avant recette : la page doit être **belle**, fidèle au document, et **évidente** pour souscrire.

**TÂCHE**  
1. **Hover / focus** : tous les CTA avec transition 150ms, focus ring accessible
2. **Typographie** : titres sections en sans-serif bold ; corps Inter/system ; chiffres stats en `tabular-nums`
3. **Espacement** : min 32px entre sections ; tableaux respirent (padding cellules `px-3 py-2.5`)
4. **Mobile** :
   - Hero + 1 CTA visible sans scroll
   - Sticky bar ne masque pas le bouton submit du modal
   - Tableaux : hint « Faites glisser → » sous le premier tableau sur mobile
5. **Test parcours** : enregistrer screencast ou checklist :
   - Arrivée → clic « Voir les offres d'abonnement » → scroll OK
   - Clic « Souscrire » sur Pack Premium annuel → modal → submit → succès
6. **Revue contenu** : diff textuel vs Annexe A — **zéro écart** sur tarifs et libellés

**CONTRAINTES**  
- Ne pas sacrifier la fidélité documentaire pour le design (pas de suppression de colonnes tableau)
- Ne pas ajouter de popups intrusifs (1 modal formulaire max)

**VALIDATION**
- [ ] Revue visuelle « premium institutionnel » validée
- [ ] Parcours conversion ≤ 3 clics vérifié
- [ ] Contenu tarifaire 100 % conforme source
- [ ] Capture mobile + desktop archivées pour recette

---

## Phase 4 — Admin abonnement

### PROMPT 4.1 — API admin : lister et mettre à jour les leads

**RÔLE**  
Développeur Strapi + abonnement.

**CONTEXTE**  
L'admin abonnement consomme Strapi via proxy existant.

**RÉFÉRENCES**
- `abonnement/lib/api.ts` (patterns CRUD)
- `abonnement/app/api/strapi/[...path]/route.ts`
- Permissions Strapi : token admin read/update sur `subscription-lead`

**TÂCHE**  
**strapi-abonnement-numerique** :
- Route admin optionnelle `GET /subscription-leads` (pagination, filtre status) — **auth token Strapi admin uniquement**
- Route `PATCH /subscription-leads/:documentId/status` — body `{ status, adminNotes? }`

**abonnement** :
- Fonctions `listSubscriptionLeads`, `updateSubscriptionLeadStatus` dans `lib/subscription-leads.ts`

**CONTRAINTES**  
- Pas de delete (audit trail).
- Pas d'exposition publique des listes.

**LIVRABLE**  
API admin testable via token.

**VALIDATION**
- [ ] Liste paginée OK
- [ ] Update statut + notes OK
- [ ] Public ne peut pas lister

---

### PROMPT 4.2 — Page admin « Demandes SOPECAM »

**RÔLE**  
Développeur abonnement — UI admin.

**CONTEXTE**  
Gestion manuelle des demandes reçues depuis la landing.

**RÉFÉRENCES**
- `abonnement/app/admin/abonnes/page.tsx` (table + filtres)
- `abonnement/components/AdminSidebar.tsx`
- Email admin contient lien vers cette page

**TÂCHE**  
1. Créer `abonnement/app/admin/demandes-sopecam/page.tsx`
2. Créer `abonnement/components/pages/admin/AdminSubscriptionLeads.tsx` :
   - Table : date, nom, email, téléphone, produit, prix, statut
   - Filtres : statut (pending par défaut), recherche email/nom
   - Clic ligne → panneau détail ou `/admin/demandes-sopecam/[id]`
   - Actions : changer statut (select), champ notes admin, bouton Enregistrer
3. Ajouter entrée sidebar : **Demandes SOPECAM** (icône `Inbox` ou `FileText`)

**CONTRAINTES**  
- Réservé admin connecté (layout existant).
- Montant affiché = `priceLabel` (texte), pas calcul.

**LIVRABLE**  
Page admin fonctionnelle bout en bout.

**VALIDATION**
- [ ] Liste affiche les leads de test
- [ ] Changement statut persisté
- [ ] Lien sidebar OK

---

### PROMPT 4.3 — Fiche détail lead (optionnel mais recommandé)

**RÔLE**  
Développeur abonnement.

**TÂCHE**  
Créer `abonnement/app/admin/demandes-sopecam/[documentId]/page.tsx` :
- Toutes les infos lead
- Historique statut (si champ `status` seul, afficher date soumission + statut actuel)
- Boutons : Contacter (mailto), Marquer converti / rejeté
- Lien retour liste

**VALIDATION**
- [ ] Détail complet
- [ ] Actions statut depuis fiche

---

## Phase 5 — Finitions, SEO, recette

### PROMPT 5.1 — Metadata, noindex, performance, accessibilité

**RÔLE**  
Développeur next-journal-numerique.

**TÂCHE**  
1. `metadata.robots` : `{ index: false, follow: false }` — page volontairement non référencée
2. Pas de JSON-LD Product/Offer agressif (page commerciale interne) — optionnel : `WebPage` minimal sans rich snippets catalogue
3. Images logo : `priority`, dimensions fixes (anti CLS)
4. Lighthouse : contrastes tableaux, focus visible boutons
5. `prefers-reduced-motion` : pas d'animations agressives
6. Re-grep isolation `/promote` (prompt 2.4)

**VALIDATION**
- [ ] `npm run build` next-journal-numerique OK
- [ ] Pas de régression ESLint

---

### PROMPT 5.2 — Document de recette M12

**RÔLE**  
QA / lead dev.

**TÂCHE**  
Créer `ct/documentation/sopecam-landing-test-report.md` :

| ID | Scénario |
|---|---|
| SL-01 | `/promote` charge sans Header/Footer CT |
| SL-01b | Aucun lien site vers `/promote` (grep OK) |
| SL-01c | `robots` noindex présent |
| SL-02 | Contenu intégral verbatim (texte + montants vs Annexe A) |
| SL-02b | Style conforme Annexe D (titres, tableaux, stats, contact) |
| SL-03 | Hero : CTA « Voir les offres d'abonnement » scroll OK |
| SL-04 | Section abonnement visuellement prioritaire + boutons « Souscrire » |
| SL-05 | Clic « Souscrire » → modal formulaire avec récap produit |
| SL-06 | Parcours complet ≤ 3 clics jusqu'à envoi |
| SL-07 | Validation champs obligatoires |
| SL-08 | Soumission OK → lead en BD |
| SL-09 | Email admin `mimb.nout@gmail.com` (mailer strapi-abonnement-numerique) |
| SL-10 | Accusé client (format `sendTransactionalEmail`) |
| SL-11 | Sticky bar mobile si produit sélectionné |
| SL-12 | Admin liste + changement statut |
| SL-13 | Rate limit / honeypot |
| SL-14 | Mobile : tableaux scrollables + CTA touch 44px |
| SL-15 | productCode invalide rejeté |

**LIVRABLE**  
Checklist avec colonnes Résultat / Erreur.

---

### PROMPT 5.3 — Déploiement & variables d'environnement

**RÔLE**  
DevOps.

**TÂCHE**  
Mettre à jour :
- `ct/next-journal-numerique/.env.example` — commentaire route sopecam (aucun flag requis si toujours actif)
- `strapi-abonnement-numerique/.env.example` — `SOPECAM_LEAD_NOTIFY_EMAIL`, `ABONNEMENT_ADMIN_URL` (SMTP déjà documenté — réutiliser config abonnement existante)
- `ct/DEPLOY.md` — section « Landing Promote `/promote` » (rebuild next-journal-numerique + strapi-abonnement-numerique)

VPS :
- Rebuild `next-journal-numerique` et redémarrer `strapi` (strapi-abonnement-numerique)
- Vérifier mailer opérationnel : config `platform-setting` ou test via abonnement admin (paramètres email / `POST /api/email-tester/test`)

**VALIDATION**
- [ ] Prod : soumission test depuis `:444/promote`
- [ ] Emails reçus via provider mailer configuré (Gmail/MailerSend/Resend)

---

## Annexe A — Catalogue produits (source métier)

> À recopier dans `sopecam-product-catalog.ts` et `content.ts` au prompt 1.4 / 2.1.

### Produits presse (informatif — non sélectionnables)

- Cameroon Tribune
- Cameroon Business Today
- Cameroon Insider
- Nyanga
- Weekend Sports et Loisirs

### Prestations (sélectionnables — catégorie `prestation`)

| Code | Label |
|---|---|
| `PREST-COUVERTURE-MEDIA` | Couverture médiatique multimédia |
| `PREST-PUB-DIGITAL` | Publicités digitales (conception, réalisation créative) |
| `PREST-COM-EVENT` | Communication événementielle |
| `PREST-REPORTAGE-LIVE` | Reportages Lives |
| `PREST-OFFRES-SPECIALES` | Offres spéciales (faire-part, mariage, anniversaire, nécrologie) |

### Grille publicitaire Meta (catégorie `pub_meta`)

| Code | Format | CT | CBT/Insider | Duo CT/CBT | Duo Magazine |
|---|---|---|---|---|---|
| `PUB-BANDEAU-COUV-CT` | Bandeau couverture 1702×630 — 7j | 200 000 | — | 250 000 | 100 000 |
| `PUB-BANDEAU-COUV-CBT` | Bandeau couverture — CBT/Insider | 200 000 | — | — | — |
| `PUB-VISUEL-SIMPLE-CT` | Visuel simple 1080×1080 — CT | 150 000 | — | 200 000 | 80 000 |
| `PUB-VISUEL-SIMPLE-CBT` | Visuel simple — CBT/Insider | — | 150 000 | — | — |
| `PUB-VISUEL-EPINGlé-CT` | Visuel épinglé — CT | 200 000 | — | 250 000 | 100 000 |
| `PUB-VISUEL-LIEN-EPINGlé-CT` | Visuel avec lien épinglé — CT | 250 000 | — | 300 000 | 150 000 |
| `PUB-VIDEO-SIMPLE-CT` | Vidéo simple HD 720p 60s — CT | 200 000 | — | 250 000 | 100 000 |
| `PUB-VIDEO-EPINGLÉE-CT` | Vidéo épinglée — CT | 250 000 | — | 300 000 | 150 000 |
| `PUB-OFFRES-SPECIALES` | Offres spéciales (mariages, nécrologie…) | À négocier | 100 000 | — | 50 000 |
| `PUB-BANDEAU-HABILLAGE-CT` | Bandeau habillage 862×148 — CT | 200 000 | — | 400 000 | 150 000 |
| `PUB-PUBLI-REPORTAGE-CT` | Publi-reportage 3 min HD — CT | 300 000 | — | 650 000 | 250 000 |

> Frais techniques création SOPECAM : 50 000 FCFA (sauf offres spéciales / publi-reportage « À négocier »). Afficher en note sous tableaux, pas comme produit séparé.

### Tarifaire abonnement numérique (catégorie `abonnement`)

| Code | Produit | Prix (FCFA HT) |
|---|---|---|
| `ABO-NYANGA-UNE` | Nyanga — 1 édition | 225 |
| `ABO-PACK3T-UNE` | Pack3T (CT-CBT-CI) — 1 édition | 500 |
| `ABO-PACK2M-UNE` | Pack2M (NYANGA-WSL) — 1 édition | 200 |
| `ABO-PREMIUM-UNE` | Pack Premium — 1 édition | 500 |
| `ABO-NYANGA-MENSUEL` | Nyanga — mensuel | 4 500 |
| `ABO-NYANGA-TRIM` | Nyanga — trimestriel | 13 500 |
| `ABO-NYANGA-6M` | Nyanga — 6 mois | 26 000 |
| `ABO-NYANGA-ANNUEL` | Nyanga — annuel | 52 000 |
| `ABO-PACK3T-TRIM` | Pack3T — trimestriel | 6 500 |
| `ABO-PACK3T-6M` | Pack3T — 6 mois | 13 000 |
| `ABO-PACK3T-ANNUEL` | Pack3T — annuel | 26 000 |
| `ABO-PACK2M-TRIM` | Pack2M — trimestriel | 5 000 |
| `ABO-PACK2M-6M` | Pack2M — 6 mois | 10 000 |
| `ABO-PACK2M-ANNUEL` | Pack2M — annuel | 20 000 |
| `ABO-PREMIUM-TRIM` | Pack Premium — trimestriel | 50 000 |
| `ABO-PREMIUM-6M` | Pack Premium — 6 mois | 90 000 |
| `ABO-PREMIUM-ANNUEL` | Pack Premium — annuel | 100 000 |

> Reprendre les colonnes intermédiaires du tableau source (200, 500, 3 000, 4 000, 6 000, 10 000…) comme lignes distinctes si présentes dans le document papier — une ligne = un `productCode`.

### Contact (footer)

- Direction de la Production Numérique et du Marketing Digital
- www.sopecam.cm
- +237 6 99 52 52 03
- serviceclient@sopecam.cm
- 1218 Yaoundé, Cameroun

---

---

## Annexe D — Description technique mise en forme (référence client)

> Source : brief client — à respecter **à la lettre** pour la partie documentaire ; les **CTA conversion** s'ajoutent sans modifier le contenu tarifaire.

### Structure générale
- Disposition **verticale**, sections distinctes
- Largeur max **900px**, centré
- Fond blanc ou `#fafafa`, padding généreux

### Titres
- `<h1>` page : « Abonnement Cameroon Tribune »
- `<h2>` sections : **MAJUSCULES**, sans-serif, 1.5–2em, bordure basse fine
- `<h3>` sous-sections si nécessaire

### Paragraphes & listes
- Interligne ~1.5, aligné gauche ou justifié
- `<ul>` pour produits presse et prestations
- Icônes Lucide optionnelles sur listes (conversion : cartes prestations cliquables)

### Blocs chiffres clés
- Cartes `#f5f5f5`, chiffres en **gras**
- Grille flex/grid desktop → colonne mobile

### Tableaux tarifaires
- `<table>` HTML complet, en-têtes `<th>` fond `#e0e0e0`, gras
- Bordures fines, montants alignés à droite
- `overflow-x: auto` mobile
- **+ colonne Action** (ajout conversion) : boutons vert CT — ne pas fusionner ni supprimer colonnes tarifaires existantes

### Contact
- Bloc encadré en bas, fond contrasté léger
- Icônes téléphone / email / web

### Conversion (couche UX — sans altérer le texte officiel)
- Section `#tarifaire-abonnement` : fond/teinte + sous-titre incitatif (1 phrase additive)
- Boutons par ligne : « Souscrire » / « Demander cette offre »
- Modal formulaire post-clic
- Hero avec CTA scroll

### Responsive
- Media queries : titres réduits, tableaux scrollables, listes en colonne
- Contraste WCAG AA minimum

---

## Annexe B — Modèle email accusé client (brouillon)

**Sujet** : `Accusé de réception — Demande d'abonnement Cameroon Tribune`

**Heading** : `Demande enregistrée`

**Body** (variables `{{fullName}}`, `{{productLabel}}`, `{{priceLabel}}`, `{{submittedDate}}`) :

```
Bonjour {{fullName}},

Nous avons bien reçu votre demande concernant l'offre suivante :

• Produit : {{productLabel}}
• Tarif indicatif : {{priceLabel}}
• Date de la demande : {{submittedDate}}

Notre équipe commerciale SOPECAM / Cameroon Tribune vous contactera dans les meilleurs délais pour finaliser votre souscription.

Pour toute question :
Tél. +237 6 99 52 52 03
Email : serviceclient@sopecam.cm

Cordialement,
Direction de la Production Numérique et du Marketing Digital
SOPECAM — Cameroon Tribune
```

---

## Annexe C — Ordre d'exécution recommandé

```
0.1 → 0.2 → 1.1 → 1.4 → 1.2 → 1.3 → 2.1 → 2.2 → 2.3 → 2.4 → 3.1 → 3.2 → 3.3 → 3.4 → 4.1 → 4.2 → 4.3 → 5.1 → 5.2 → 5.3
```

**Critère de done global** : page **`/promote`** belle et **strictement conforme** au document SOPECAM (contenu + style Annexe D) ; parcours **évident pour cliquer et souscrire** (CTA, modal, ≤3 clics) ; emails via mailer strapi-abonnement-numerique ; admin opérationnel ; **aucun lien** depuis la navigation CT.

---

*Fin du fichier — `prompts-landing-sopecam-abonnement.md`*
