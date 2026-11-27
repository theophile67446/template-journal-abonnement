# CONTEXT IA — abonnement
# CT-DIGITAL-2026 — Portail Abonné Cameroon Tribune

## PROJET
Application Next.js — portail abonné de Cameroon Tribune (SOPECAM).
Authentification abonnés et admins, lecture d'articles et d'éditions PDF, gestion d'abonnements.
Données via strapi-abonnement-numerique (Strapi v5, PostgreSQL, port :1337) et strapi-journal-numerique (Strapi v5, MySQL, port :1338).

## STACK
- Next.js (App Router) — Server Components, route handlers
- React + TypeScript 5
- Tailwind CSS v4 — @theme inline dans app/globals.css (PAS de tailwind.config.js)
- jose — JWT HS256, cookie httpOnly `ct-session`
- Radix UI + shadcn/ui — composants UI
- Lucide React — icônes SVG
- Port d'écoute : 443

## ARCHITECTURE
```
app/
  layout.tsx            → RootLayout + Providers
  page.tsx              → landing / redirection
  connexion/            → login page (abonné + admin)
  inscription/          → création de compte
  first-login/          → mustChangePassword redirect
  changer-mot-de-passe/ → changement mdp forcé
  mot-de-passe-oublie/  → demande reset
  reinitialiser-mot-de-passe/ → reset par token/code
  (user)/               → groupe authentifié abonné
    layout.tsx          → guard session + mustChangePassword
    espace-abonne/
      page.tsx          → dashboard abonné
      abonnement/       → gestion abonnement
      appareils/        → gestion appareils
      facturation/      → factures
      kiosque/          → éditions PDF
      lecture/          → lecture article
      notifications/    → préférences notifications
      profil/           → profil utilisateur
      recherche/        → recherche articles
      support/          → tickets support
  admin/                → groupe admin
  api/                  → route handlers Next.js
    auth/   reader/   strapi/   devices/
    push/   analytics/   platform-state/
    errors/   health/   client-ip/   upload/
components/
  UserSidebar.tsx       → navigation abonné
  AdminSidebar.tsx      → navigation admin
  ui/                   → shadcn/ui
  pages/  user/  admin/
lib/
  session.ts            → JWT HS256 + cookie ct-session
  api.ts                → fetch helpers vers strapi-abonnement-numerique
  data.ts               → fetch helpers vers strapi-journal-numerique
```

## CONVENTIONS ABSOLUES

### Session — lib/session.ts
```typescript
export interface SessionPayload {
  userId: string;
  email: string;
  accountType: "admin" | "subscriber";
  role?: string;
  mustChangePassword?: boolean;
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("ct-session")?.value;
  if (!token) return null;
  return verifySession(token);
}

export async function createSession(payload: Omit<SessionPayload, "iat" | "exp">): Promise<string>
export async function verifySession(token: string): Promise<SessionPayload | null>
```
- Cookie `ct-session` : httpOnly, Secure, SameSite:Lax, 30 jours, JWT HS256 (jose)
- Refresh si moins de 7 jours restants
- Si `mustChangePassword === true` → redirect `/changer-mot-de-passe`

### Appels strapi-abonnement-numerique (route handlers uniquement)
```typescript
const session = await getSession();
const res = await fetch(`${process.env.STRAPI_ABONNEMENT_NUMERIQUE_URL}/api/[endpoint]`, {
  headers: {
    Authorization: `Bearer ${process.env.STRAPI_ABONNEMENT_NUMERIQUE_API_TOKEN}`,
    "X-Account-Id": session.userId,
    "X-Account-Type": session.accountType,
    "Content-Type": "application/json",
  },
});
```

### Fetch strapi-journal-numerique (Server Component)
```typescript
const res = await fetch(
  `${process.env.NEXT_PUBLIC_STRAPI_URL}/api/articles?populate[0]=author&populate[1]=rubric`,
  {
    headers: { Authorization: `Bearer ${process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}` },
    next: { revalidate: 3600 },
  }
);
const { data } = await res.json();
// data[i].documentId — PAS data[i].id
```

### Protection de route
```typescript
// layout.tsx du groupe (user)
const session = await getSession();
if (!session) redirect("/connexion");
if (session.mustChangePassword) redirect("/changer-mot-de-passe");
```

### Next.js App Router
- Server Components PAR DÉFAUT — "use client" uniquement si hooks/état/effets
- Route handlers dans `app/api/` — proxy vers strapi-abonnement-numerique
- `generateMetadata()` pour SEO dynamique

## VARIABLES D'ENVIRONNEMENT
- `SESSION_SECRET` — clé JWT (serveur uniquement)
- `STRAPI_ABONNEMENT_NUMERIQUE_URL` — URL strapi-abonnement-numerique (ex: https://srv1603650.hstgr.cloud:1337)
- `STRAPI_ABONNEMENT_NUMERIQUE_API_TOKEN` — token Strapi strapi-abonnement-numerique (serveur uniquement)
- `NEXT_PUBLIC_STRAPI_URL` — URL strapi-journal-numerique (public)
- `STRAPI_JOURNAL_NUMERIQUE_API_TOKEN` — token strapi-journal-numerique (serveur uniquement)

## IDENTITÉ VISUELLE
- #0A8A43 CT Green (primaire), #F21F26 CT Red (alerte)
- #1FA9E1 CT Blue, #E8C21A CT Yellow (premium)
- #1D2939 CT Anthracite (fond header), #F8F8F5 CT Cream

## CONTEXTE FONCTIONNEL

### Qui utilise ce projet ?
- **Abonnés CT** — gèrent leur compte, lisent les articles premium et les éditions PDF
- **Administrateurs SOPECAM** — gèrent abonnés, campagnes, éditions, analytics depuis `/admin`
- **Service client** — consulte les tickets support et l'état des abonnements

### Parcours utilisateurs clés
1. **Premier accès** : email reçu de SOPECAM → connexion → `mustChangePassword` → changer mdp → dashboard
2. **Lecture quotidienne** : connexion → dashboard → article ou kiosque → lecture complète
3. **Kiosque** : espace-abonne → kiosque → sélectionner édition → télécharger PDF
4. **Gestion abonnement** : espace-abonne → abonnement → voir statut / renouveler
5. **Support** : espace-abonne → support → créer ticket → suivi

### Fonctionnalités du portail abonné
- **Dashboard** : statut abonnement, jours restants, dernière édition disponible
- **Kiosque** : liste et téléchargement des éditions PDF (selon formule souscrite)
- **Lecture** : articles premium sans paywall
- **Abonnement** : statut actif/expiré/suspendu, dates, alertes J-30/J-7/J-1
- **Appareils** : liste des appareils connectés, révocation à distance
- **Facturation** : historique des factures téléchargeables
- **Notifications** : préférences email et push
- **Support** : tickets et suivi de demandes
- **Profil / Sécurité** : données personnelles, changement mdp
- **Admin** : tableau de bord SOPECAM (abonnés, campagnes, analytics, éditions, logs)

### Formules d'abonnement supportées
- Lecteur inscrit (gratuit), Articles Numériques, Kiosque Numérique, Combiné, Corporate

## PHILOSOPHIE UX & DESIGN

### Positionnement
Portail institutionnel SOPECAM — sobre, fiable, accessible. Le design traduit la **confiance** :
espace propre, hiérarchie claire, pas de distraction visuelle, formulaires guidés pas à pas.

### Principes d'interaction
| Principe | Application concrète |
|---|---|
| **Sécurité visible** | `mustChangePassword` affiché clairement et non-contournable, liste des appareils auditable |
| **Guidage progressif** | Onboarding étape par étape, messages d'erreur précis et actionnables |
| **Cohérence CT** | Même palette que le site éditorial — famille visuelle SOPECAM unifiée |
| **Mobile-first** | Sidebar collapsible, formulaires tactiles, PDF adaptatifs |

### Couleurs dans le portail abonné
- CT Green `#0A8A43` : boutons d'action principaux (connexion, renouveler, télécharger)
- CT Yellow `#E8C21A` : badge statut `ACTIF`, mise en valeur premium
- CT Red `#F21F26` : alertes expiration (J-7, J-1), erreurs, statut `EXPIRÉ`
- CT Anthracite `#1D2939` : sidebar, header admin, texte principal
- Fond pages : `#F2F4F0` (CT Light), fond cartes : `#FFFFFF`

### États clés à représenter visuellement
- Abonnement `actif` → badge vert + date d'expiration visible
- Abonnement `expiré` → alerte rouge + CTA renouvellement proéminent
- Abonnement `suspendu` → message orange + contact admin
- `mustChangePassword` → bannière d'avertissement + redirect obligatoire non-contournable
- Session expirée → redirect transparent vers `/connexion`

### Typographie
- **Inter** : toute l'interface du portail — cohérence avec next-journal-numerique
- 14px métadonnées, 16px corps, 18px titres de section, 24px+ titres de page

## RÈGLES CRITIQUES — NE JAMAIS FAIRE
- ❌ Stocker le JWT dans localStorage — cookie httpOnly uniquement
- ❌ Appeler strapi-abonnement-numerique depuis le client — toujours via route handlers Next.js
- ❌ Exposer `SESSION_SECRET` ou `STRAPI_ABONNEMENT_NUMERIQUE_API_TOKEN` côté client
- ❌ Ignorer `mustChangePassword` — toujours vérifier et rediriger
- ❌ Utiliser `id` integer depuis Strapi — toujours `documentId`
- ❌ fetch() sans cache stratégie
- ❌ Dupliquer la logique session — toujours via `lib/session.ts`
- ❌ `populate: "*"` — toujours populate sélectif
- ❌ Créer un tailwind.config.js

## RÈGLES DE DÉPLOIEMENT — OBLIGATOIRES

### ⛔ RÈGLE ABSOLUE — Modifications directes sur le VPS
Toute modification effectuée directement sur le VPS dans `/opt/ct-build/front-current/`
(hors `docker-compose.yml` et fichiers `.env`) **DOIT être répercutée dans le code source local**
avant le prochain déploiement.

**Raison** : le déploiement remplace intégralement `/opt/ct-build/front-current/` par l'archive
des sources locales. Toute modification VPS non synchronisée localement sera **définitivement perdue**
au prochain rebuild — causant une régression silencieuse (ex. : régression d'une semaine vécue le 2026-06-26).

**Procédure de déploiement correcte** :
1. Toutes les modifications se font **localement** dans `abonnement/`
2. Créer l'archive : `tar --exclude='./node_modules' --exclude='./.next' --exclude='./.env*' -czf ct-nextjs-deploy.tgz .`
3. Uploader sur le VPS : `scp ct-nextjs-deploy.tgz root@srv1603650.hstgr.cloud:/opt/ct-build/`
4. Sur le VPS : `rm -rf front-current && mkdir front-current && tar -xzf ct-nextjs-deploy.tgz -C front-current`
5. Rebuild : `docker build -f front-current/Dockerfile -t nextjs-abonnement:latest --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 ./front-current`
6. Restart : `cd /opt/ct && docker compose up -d nextjs`

**Exceptions autorisées sur le VPS sans sync local** :
- `/opt/ct/.env` et `/opt/ct/front-current/.env` — variables d'environnement
- `/opt/ct/docker-compose.yml` — configuration des services Docker

## RELATIONS INTER-PROJETS
- strapi-abonnement-numerique (../strapi-abonnement-numerique) : données abonnés, auth, port :1337
- strapi-journal-numerique (../ct/strapi-journal-numerique) : données éditoriales, port :1338
- expo-abonnement-numerique (../expo-abonnement-numerique) : même strapi-abonnement-numerique, API mobile
- VPS : srv1603650.hstgr.cloud, Docker journal-numerique-net, Nginx → :443

## DOCUMENTATION COMPLÈTE
Voir ct/documentation/ pour les documents de référence :
- ARCHITECTURE_TECHNIQUE.md (CT-DOC-DEV-001)
- SPECIFICATION_API_BACKEND.md (CT-DOC-DEV-005)
- CAHIER_SECURITE_CONFORMITE.md (CT-DOC-SEC-001)
- DOCUMENTATION_UTILISATEUR.md (CT-DOC-USER-001)
- DIAGRAMMES_TECHNIQUES.md (CT-DOC-VIZ-001)
- PROMPT_IA_MASTER.md (CT-DOC-IA-001)
- MAQUETTES_HAUTE_FIDELITE.md (CT-DOC-DESIGN-002)
