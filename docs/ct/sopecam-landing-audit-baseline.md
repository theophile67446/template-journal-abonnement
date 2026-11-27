# Audit baseline — Landing SOPECAM `/promote`

| Attribut | Valeur |
|----------|--------|
| **Référence** | `CT-AUDIT-PROMOTE-001` |
| **Version** | 1.0.0 |
| **Date** | 2026-05-27 |
| **Statut** | 📋 Audit lecture seule (PROMPT 0.2) |
| **CDC associé** | `cahier-charges-landing-sopecam.md` |

---

## Table des matières

1. [Synthèse exécutive](#1-synthèse-exécutive)
2. [Mailer back-abonnement](#2-mailer-back-abonnement)
3. [Pattern recommandé — emails SOPECAM](#3-pattern-recommandé--emails-sopecam)
4. [Entité `subscription-lead`](#4-entité-subscription-lead)
5. [Proxy front-ct → back-abonnement](#5-proxy-front-ct--back-abonnement)
6. [Pattern admin liste](#6-pattern-admin-liste)
7. [Isolation page orpheline `/promote`](#7-isolation-page-orpheline-promote)
8. [Variables d'environnement](#8-variables-denvironnement)
9. [Checklist pré-implémentation](#9-checklist-pré-implémentation)

---

## 1. Synthèse exécutive

| Domaine | État actuel | Action requise |
|---------|-------------|----------------|
| Mailer Strapi | ✅ Opérationnel (`sendTransactionalEmail`) | Réutiliser tel quel |
| Content-type lead | ❌ Absent | Créer `subscription-lead` (Phase 1) |
| Route submit Strapi | ❌ Absente | Créer `POST /api/subscription-leads/submit` |
| Proxy front-ct | ⚠️ Pattern existant (`/api/auth/login`) | Créer `POST /api/promote/subscription-lead` |
| Page `/promote` | ❌ Absente | Créer `app/promote/` avec layout dédié |
| Admin demandes | ❌ Absente | Ajouter `/admin/demandes-sopecam` |
| Liens `/promote` | ✅ Aucun (grep 2026-05-27) | Maintenir isolation |

---

## 2. Mailer back-abonnement

**Fichier source** : `back-abonnement/src/utils/mailer.ts`

### 2.1 Signature `sendTransactionalEmail`

```typescript
export interface TransactionalEmailParams {
  to: string;
  toName?: string;
  subject: string;
  heading: string;
  body: string;          // texte brut ; sauts de ligne \n\n → paragraphes HTML
  cta?: {
    label: string;
    url: string;
  };
}

export interface EmailDispatchResult {
  provider: 'gmail' | 'mailersend' | 'resend';
  messageId: string | null;
}

export async function sendTransactionalEmail(
  params: TransactionalEmailParams & { provider?: 'gmail' | 'mailersend' | 'resend' }
): Promise<EmailDispatchResult>
```

**Comportement** :
- Construit un layout HTML institutionnel (header vert `#0f4d34`, titre doré « CAMEROON TRIBUNE », footer SOPECAM).
- Échappe le HTML dans `heading`, `body`, `cta` via `escapeHtml`.
- Délègue à `dispatchEmail` → `getMailConfig`.

### 2.2 Exemple copiable (pattern organization-invite)

Référence : `back-abonnement/src/api/organization-invite/services/organization-invite.ts` (l.247–262)

```typescript
import { sendTransactionalEmail } from '../../../utils/mailer';

try {
  await sendTransactionalEmail({
    to: email,
    toName: fullName,                    // optionnel
    subject: `[Promote] Nouvelle demande — ${productLabel}`,
    heading: 'Nouvelle demande de souscription',
    body:
      `Nom : ${fullName}\n\n` +
      `E-mail : ${email}\n\n` +
      `Téléphone : ${phone}\n\n` +
      `Produit : ${productLabel}\n\n` +
      `Prix : ${priceLabel ?? '—'}\n\n` +
      `Référence : ${referenceId}`,
    cta: {
      label: "Voir dans l'admin",
      url: `${process.env.ABONNEMENT_ADMIN_URL ?? process.env.FRONTEND_URL}/admin/demandes-sopecam`,
    },
  });
} catch (error) {
  strapi.log.warn(
    `[subscription-lead] Email non envoyé: ${error instanceof Error ? error.message : String(error)}`
  );
  // Ne pas rollback l'insertion lead — voir §3
}
```

**Accusé client** (2ᵉ appel, même pattern) :

```typescript
await sendTransactionalEmail({
  to: lead.email,
  toName: lead.fullName,
  subject: 'Accusé de réception — Demande d\'abonnement Cameroon Tribune',
  heading: 'Demande enregistrée',
  body:
    `Bonjour ${lead.fullName},\n\n` +
    `Nous avons bien reçu votre demande pour l'offre « ${lead.productLabel} »` +
    (lead.priceLabel ? ` (${lead.priceLabel})` : '') +
    `.\n\nNotre équipe commerciale vous contactera prochainement.\n\n` +
    `Date de la demande : ${submittedDate}\n\n` +
    `Cordialement,\nL'équipe Cameroon Tribune`,
});
```

### 2.3 Providers & configuration

| Provider | Sélection | Credentials (priorité DB → env) |
|----------|-----------|----------------------------------|
| `gmail` | Défaut si `mailProvider` absent | `platform-setting.gmailUser` / `gmailPassword` → `SMTP_EMAIL` / `SMTP_PASSWORD` |
| `mailersend` | `platform-setting.mailProvider = mailersend` | `mailersendApiKey`, `mailersendSenderEmail`, `mailersendSenderName` → env `MAILERSEND_*` |
| `resend` | `platform-setting.mailProvider = resend` | `resendApiKey`, `resendSenderEmail`, `resendSenderName` → env `RESEND_*` |

**Schéma DB** : `back-abonnement/src/api/platform-setting/content-types/platform-setting/schema.json`
- Champs : `mailProvider`, `gmailUser`, `gmailPassword`, `mailersendApiKey`, `mailersendSenderEmail`, `mailersendSenderName`, `resendApiKey`, `resendSenderEmail`, `resendSenderName`.

**Résolution** (`getMailConfig`, l.52–119) :
1. Lit `platform-setting` via `strapi.documents('api::platform-setting.platform-setting').findFirst()`.
2. Choisit le provider (`settings.mailProvider` ou `'gmail'`).
3. Pour chaque provider, **DB en priorité**, fallback `.env`.
4. Lance une `Error` explicite si credentials manquants.

### 2.4 Gestion des erreurs — patterns existants

| Contexte | Fichier | Comportement |
|----------|---------|--------------|
| Invitation org | `organization-invite.ts` | Insert OK → email en try/catch → `strapi.log.warn` → **retourne succès métier** |
| OTP signup | `auth/controllers/auth.ts` (l.624–643) | Email échoue → **502** au client, OTP conservé |
| **SOPECAM (recommandé)** | `subscription-lead-email.ts` (à créer) | **Comme organization-invite** : lead prioritaire, email best-effort |

### 2.5 Autres fonctions mailer (hors périmètre SOPECAM)

| Fonction | Usage |
|----------|-------|
| `sendWelcomeEmail` | Création abonné admin |
| `sendPasswordResetEmail` | Reset mot de passe |
| `sendSelfSignupWelcomeEmail` | Auto-inscription |
| `fetchEmailMetrics` | Campagnes / analytics |

---

## 3. Pattern recommandé — emails SOPECAM

### 3.1 ✅ À faire : import direct du mailer

```
back-abonnement/src/api/subscription-lead/
  services/
    subscription-lead.ts          ← logique submit + insert
    subscription-lead-email.ts      ← import { sendTransactionalEmail } from '../../../utils/mailer'
```

Appel depuis le service métier **après** `strapi.documents(...).create()` :

```typescript
// subscription-lead.ts (extrait)
const lead = await strapi.documents('api::subscription-lead.subscription-lead').create({ data });
await subscriptionLeadEmail.notifyAdminAndClient(strapi, lead);
return { ok: true, referenceId: lead.documentId };
```

### 3.2 ❌ Interdit pour la landing SOPECAM

| Anti-pattern | Fichier / route | Raison |
|--------------|-----------------|--------|
| HTTP `/api/email/subscriber-notification` | `back-abonnement/src/api/email/routes/email.ts` | Route publique (`auth: false`), conçue pour l'app abonnement |
| HTTP `/api/email/welcome` | idem | Idem |
| `abonnement/lib/welcome-email.ts` | `fetch("/api/strapi/api/email/...")` | Client browser → proxy abonnement → Strapi ; **front-ct ne doit pas utiliser ce chemin** |
| Nodemailer / SMTP direct dans front-ct | — | Secrets exposés, pas de layout unifié |

**Confirmation audit** : `abonnement/lib/welcome-email.ts` appelle exclusivement des routes HTTP Strapi via le proxy Next.js abonnement (`/api/strapi/api/email/*`). Ce mécanisme sert l'admin abonnement et l'espace abonné — **pas** la landing `/promote`.

Les routes `/api/email/*` utilisent elles-mêmes `sendTransactionalEmail` en interne (`email/controllers/email.ts`), mais ajoutent une couche HTTP inutile et exposent des endpoints publics. Pour SOPECAM, rester **in-process** côté Strapi.

### 3.3 Références d'appel direct mailer (copier le style)

| Fichier | Moment d'envoi |
|---------|----------------|
| `organization-invite/services/organization-invite.ts` | Post-`create` invitation |
| `auth/controllers/auth.ts` | Post-upsert OTP |
| `utils/notification-service.ts` | Notifications système |
| `edition/content-types/edition/lifecycles.ts` | Nouvelle édition |
| `config/cron-tasks.ts` | Rappels batch |

---

## 4. Entité `subscription-lead`

### 4.1 État actuel

**❌ N'existe pas** — recherche `**/subscription-lead/**` dans le monorepo : **0 fichier**.

Aucune collection Strapi, route, ni migration associée au 2026-05-27.

### 4.2 À créer (Phase 1 — PROMPT 1.x)

| Élément | Chemin prévu |
|---------|--------------|
| Content-type | `back-abonnement/src/api/subscription-lead/content-types/subscription-lead/schema.json` |
| Service submit | `back-abonnement/src/api/subscription-lead/services/subscription-lead.ts` |
| Service email | `back-abonnement/src/api/subscription-lead/services/subscription-lead-email.ts` |
| Controller | `back-abonnement/src/api/subscription-lead/controllers/subscription-lead.ts` |
| Route custom | `back-abonnement/src/api/subscription-lead/routes/01-subscription-lead.ts` |
| Catalogue whitelist | `back-abonnement/src/config/sopecam-product-catalog.ts` |
| Constante notify | `back-abonnement/src/config/sopecam-leads.ts` → `mimb.nout@gmail.com` |

**Schéma cible** : voir `cahier-charges-landing-sopecam.md` §6.

### 4.3 Pattern route custom (référence)

`back-abonnement/src/api/organization-invite/routes/01-organization-invite.ts` :

```typescript
export default {
  routes: [
    {
      method: 'POST',
      path: '/subscription-leads/submit',
      handler: 'subscription-lead.submit',
      config: { auth: false },
    },
  ],
};
```

**Rate limit** : ajouter `/api/subscription-leads/submit` dans `back-abonnement/config/middlewares.ts` (middleware `global::rate-limit`, fenêtre 15 min, max 5–10 req/IP — cf. `src/middlewares/rate-limit.ts`).

---

## 5. Proxy front-ct → back-abonnement

### 5.1 État actuel

| Composant | État |
|-----------|------|
| `fetchAbonnementAPI` | Existe dans `ct/front-ct/lib/strapi.ts` (l.63–88) — **privé**, non exporté |
| Usage actuel | Uniquement `getEditions` / kiosque (l.299+) |
| Route API promote | **Absente** — aucun `app/api/promote/` |
| Pattern proxy existant | `ct/front-ct/app/api/auth/login/route.ts` |

### 5.2 Pattern recommandé

**Route Next.js server-side** : `ct/front-ct/app/api/promote/subscription-lead/route.ts`

Modèle : `app/api/auth/login/route.ts` — fetch direct vers Strapi abonnement, **sans exposer de token au browser**.

```typescript
// Recommandation — structure type
import { NextRequest, NextResponse } from "next/server";

const ABONNEMENT_API_URL =
  process.env.BACK_ABONNEMENT_URL ||
  process.env.ABONNEMENT_API_URL ||
  "http://localhost:1337";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  // 1. Validation zod (fullName, email, phone, productCode, honeypot)
  // 2. Proxy server-to-server
  const upstream = await fetch(`${ABONNEMENT_API_URL}/api/subscription-leads/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15_000),
  });
  // 3. Mapper status (201 / 400 / 429 / 502)
}
```

### 5.3 Pourquoi pas `fetchAbonnementAPI` côté client ?

| Raison | Détail |
|--------|--------|
| Sécurité | Évite d'appeler Strapi depuis le browser |
| CORS | back-abonnement CORS autorise des origines fixes (`config/middlewares.ts`) — le proxy Next.js élimine les problèmes cross-origin |
| Validation | Honeypot + zod côté serveur Next.js avant forward |
| Cohérence | Même pattern que `/api/auth/login` |

**Option implémentation** : exporter `fetchAbonnementAPI` depuis `lib/strapi.ts` **ou** dupliquer le fetch inline dans la route (comme `login/route.ts`) — les deux sont acceptables ; `login` duplique volontairement pour rester autonome.

### 5.4 Flux complet

```
Browser POST /api/promote/subscription-lead
    → front-ct Route Handler (server)
    → POST {ABONNEMENT_API_URL}/api/subscription-leads/submit
    → Strapi service submit
    → insert subscription-lead
    → subscription-lead-email → sendTransactionalEmail × 2
    ← { ok: true, referenceId }
```

**Token Bearer** : route submit publique (`auth: false`) — **pas besoin** de `ABONNEMENT_API_TOKEN` pour la landing. Token requis uniquement pour les routes admin (`GET/PATCH` leads).

---

## 6. Pattern admin liste

### 6.1 Structure existante

| Élément | Fichier |
|---------|---------|
| Page Next.js | `abonnement/app/admin/abonnements/page.tsx` → délègue à composant |
| Composant liste | `abonnement/components/pages/admin/AdminSubscriptions.tsx` |
| Sidebar | `abonnement/components/AdminSidebar.tsx` — `NAV_SECTIONS` (l.27–63) |
| API client | `abonnement/lib/api.ts` — proxy `const PROXY = "/api/strapi/api"` |

### 6.2 Pattern AdminSubscriptions (à reproduire)

`AdminSubscriptions.tsx` fournit le modèle pour `AdminSubscriptionLeads.tsx` :

| Feature | Implémentation référence |
|---------|-------------------------|
| État filtres | `useState` : `search`, `statusFilter`, … |
| Données | `useApp()` → contexte global (subscriptions, subscribers) |
| Liste décorée | `useMemo` → jointure / mapping champs affichage |
| Recherche | Filtre client sur nom, email |
| Table | Cards + lignes, badges statut (`getStatusColor`) |
| Actions | Dropdown menu (voir, éditer, annuler) |
| Export | Bouton Download (optionnel v1) |

### 6.3 Adaptation SOPECAM

| Élément | Valeur cible |
|---------|--------------|
| Route page | `abonnement/app/admin/demandes-sopecam/page.tsx` |
| Composant | `abonnement/components/pages/admin/AdminSubscriptionLeads.tsx` |
| Sidebar | Ajouter entrée « Demandes SOPECAM » dans section **Gestion** (`AdminSidebar.tsx`) |
| RBAC | Mapper `id: "sopecam-leads"` → section `"subscriptions"` ou nouvelle section |
| Fetch API | `GET /api/strapi/api/subscription-leads?filters[status][$eq]=pending&sort=submittedAt:desc` |
| Màj statut | `PATCH /api/strapi/api/subscription-leads/:documentId` ou route custom `/status` |

**Proxy abonnement** : toutes les requêtes admin passent par `/api/strapi/api/*` (server-side token) — **ne pas** appeler Strapi depuis le browser avec un token en clair.

---

## 7. Isolation page orpheline `/promote`

### 7.1 Layout racine front-ct

**Fichier** : `ct/front-ct/app/layout.tsx`

```tsx
// Pas de Header ni Footer globaux
<body>
  <Providers>{children}</Providers>
</body>
```

Header/Footer sont ajoutés **page par page** — la landing `/promote` doit avoir son propre layout sans les importer.

### 7.2 Anti-pattern à éviter

**Fichier** : `ct/front-ct/app/welcome/page.tsx`

```tsx
import Header from "@/components/Header";
import Footer from "@/components/Footer";
// ...
<Header />
<LandingPage ... />
<Footer />
```

**Ne pas reproduire** pour `/promote`.

### 7.3 Layout recommandé

```
ct/front-ct/app/promote/
  layout.tsx     ← metadata robots noindex ; pas Header/Footer
  page.tsx       ← contenu landing SOPECAM
  components/    ← (Phase 2) sections, modal, formulaire
```

**Metadata** (`layout.tsx`) :

```typescript
export const metadata = {
  robots: { index: false, follow: false },
  title: "Abonnement Cameroon Tribune — Offre SOPECAM",
};
```

### 7.4 Checklist isolation — fichiers interdits pour liens `/promote`

Ne **jamais** ajouter `href="/promote"` (ou variantes) dans :

| Fichier | Risque |
|---------|--------|
| `ct/front-ct/components/Header.tsx` | Navigation globale |
| `ct/front-ct/components/Footer.tsx` | Pied de page + sitemap link |
| `ct/front-ct/src-pages/Home.tsx` | Page d'accueil |
| `ct/front-ct/lib/institutionalPages.tsx` | Pages institutionnelles + `/sitemap` |
| `ct/front-ct/lib/landing/landing-links.ts` | Liens landing (`/welcome#forfaits`) |
| `ct/front-ct/app/welcome/page.tsx` | Landing abonnement CT |
| `ct/front-ct/app/abonnement/page.tsx` | Page abonnement CT |
| `ct/front-ct/components/landing/*.tsx` | Composants landing existants |
| `ct/front-ct/lib/abonnementLinks.ts` | URLs tunnel abonnement |

### 7.5 Grep de non-régression

```bash
# Depuis ct/front-ct — attendu : 0 match hors app/promote/ et documentation
rg '/promote' --glob '!app/promote/**' --glob '!documentation/**'
```

**État baseline 2026-05-27** : ✅ **0 occurrence** de `/promote` dans `front-ct` (hors documentation).

### 7.6 SEO / sitemap

- Pas de fichier `sitemap.ts` dédié repéré dans `front-ct` au moment de l'audit.
- `/sitemap` est une page institutionnelle (`lib/institutionalPages.tsx` l.787+) — **ne pas y ajouter** `/promote`.
- `Footer.tsx` contient un lien vers `/sitemap` — la page sitemap ne doit pas lister `/promote`.

---

## 8. Variables d'environnement

### 8.1 front-ct

**Fichier référence** : `ct/front-ct/.env.example`

| Variable | Usage SOPECAM | Notes |
|----------|---------------|-------|
| `ABONNEMENT_API_URL` | URL Strapi back-abonnement pour proxy submit | Déjà documentée (l.21) ; défaut `http://localhost:1337` |
| `BACK_ABONNEMENT_URL` | Alias server-side (prioritaire dans `lib/strapi.ts`) | À ajouter en prod Docker si port interne différent |
| `ABONNEMENT_API_TOKEN` / `BACK_ABONNEMENT_API_TOKEN` | Optionnel pour submit public | Requis pour futures routes admin depuis front-ct si besoin |
| `NEXT_PUBLIC_ABONNEMENT_URL` | ❌ Non utilisé pour `/promote` | Tunnel abonnement séparé |

**Route Handler** (`login/route.ts`) utilise uniquement `ABONNEMENT_API_URL` — aligner `/api/promote/subscription-lead` sur la même convention.

### 8.2 back-abonnement

**Fichier référence** : `back-abonnement/.env.example`

| Variable | Usage SOPECAM | État |
|----------|---------------|------|
| `SMTP_EMAIL` | Fallback Gmail si DB vide | Présent (.env.example l.17) |
| `SMTP_PASSWORD` | Fallback Gmail | Présent |
| `MAILERSEND_API_KEY` | Fallback MailerSend | À configurer si provider = mailersend |
| `MAILERSEND_SENDER_EMAIL` | Expéditeur | Idem |
| `MAILERSEND_SENDER_NAME` | Nom expéditeur | Idem |
| `RESEND_API_KEY` | Fallback Resend | Optionnel |
| `FRONTEND_URL` | CORS + liens email admin | URL app abonnement (ex. Vercel) |
| `ABONNEMENT_ADMIN_URL` | CTA email admin (à ajouter) | Recommandé pour lien `/admin/demandes-sopecam` |

**Configuration effective** : en prod, les credentials mail sont généralement dans **platform-setting** (admin Strapi) — les variables `.env` servent de fallback (`getMailConfig`).

### 8.3 abonnement (admin)

Pas de variable spécifique SOPECAM — le proxy `/api/strapi` utilise le token server-side existant de l'app abonnement.

---

## 9. Checklist pré-implémentation

### Validation PROMPT 0.2

- [x] `sendTransactionalEmail` documenté avec exemple copiable
- [x] Interdiction appels HTTP email depuis front confirmée
- [x] Pattern proxy API recommandé (`/api/promote/subscription-lead` → Strapi submit)
- [x] Checklist isolation `/promote` listée

### Ordre d'exécution recommandé

1. **Phase 1** — back-abonnement : content-type + submit + email service + rate limit
2. **Phase 2** — front-ct : `app/promote/` layout orphelin + contenu SOPECAM
3. **Phase 3** — front-ct : route API proxy + modal formulaire
4. **Phase 4** — abonnement : admin `/admin/demandes-sopecam`
5. **Phase 5** — recette SL-01 → SL-15 + grep isolation

---

*Fin de l'audit baseline — `CT-AUDIT-PROMOTE-001` v1.0.0*  
*Prochaine étape : Phase 1 — PROMPT 1.1 (content-type `subscription-lead`)*
