# GitHub Copilot Instructions — abonnement
# CT-DIGITAL-2026 — Portail Abonné Cameroon Tribune

## PROJET
Application Next.js — portail abonné de Cameroon Tribune (SOPECAM).
Authentification abonnés et admins, lecture d'articles et d'éditions PDF, gestion d'abonnements.
Données via back-abonnement (Strapi v5, PostgreSQL, port :1337) et back-ct (Strapi v5, MySQL, port :1338).

## STACK
- Next.js (App Router) — Server Components, route handlers
- React + TypeScript 5
- Tailwind CSS v4 — @theme inline dans app/globals.css
- jose — JWT HS256, cookie httpOnly `ct-session`
- Radix UI + shadcn/ui, Lucide React
- Port d'écoute : 443

## ARCHITECTURE
```
app/
  connexion/ inscription/ first-login/
  changer-mot-de-passe/ mot-de-passe-oublie/ reinitialiser-mot-de-passe/
  (user)/espace-abonne/
    page.tsx (dashboard)
    abonnement/ appareils/ facturation/ kiosque/
    lecture/ notifications/ profil/ recherche/ support/
  admin/
  api/ (route handlers — auth, reader, strapi, devices, push...)
components/
  UserSidebar.tsx / AdminSidebar.tsx / ui/
lib/
  session.ts  api.ts  data.ts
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

// Lecture session (Server Component)
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("ct-session")?.value;
  if (!token) return null;
  return verifySession(token);
}
```
- Cookie `ct-session` : httpOnly, Secure, SameSite:Lax, 30 jours, JWT HS256 (jose)
- Si `mustChangePassword === true` → redirect `/changer-mot-de-passe`

### Appels back-abonnement (route handlers uniquement)
```typescript
const session = await getSession();
const res = await fetch(`${process.env.BACK_ABONNEMENT_URL}/api/[endpoint]`, {
  headers: {
    Authorization: `Bearer ${process.env.BACK_ABONNEMENT_API_TOKEN}`,
    "X-Account-Id": session.userId,
    "X-Account-Type": session.accountType,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(data),
  method: "POST",
});
```

### Fetch back-ct (Server Component)
```typescript
const res = await fetch(
  `${process.env.NEXT_PUBLIC_STRAPI_URL}/api/articles?populate[0]=author&populate[1]=rubric`,
  {
    headers: { Authorization: `Bearer ${process.env.CT_STRAPI_API_TOKEN}` },
    next: { revalidate: 3600 },
  }
);
const { data } = await res.json();
// data[i].documentId — PAS data[i].id
```

### Protection de route
```typescript
// layout.tsx du groupe (user)
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function UserLayout({ children }) {
  const session = await getSession();
  if (!session) redirect("/connexion");
  if (session.mustChangePassword) redirect("/changer-mot-de-passe");
  return <>{children}</>;
}
```

## VARIABLES D'ENVIRONNEMENT
- `SESSION_SECRET` — clé JWT (serveur uniquement, jamais NEXT_PUBLIC_)
- `BACK_ABONNEMENT_URL` — URL back-abonnement
- `BACK_ABONNEMENT_API_TOKEN` — token Strapi back-abonnement (serveur uniquement)
- `NEXT_PUBLIC_STRAPI_URL` — URL back-ct (public)
- `CT_STRAPI_API_TOKEN` — token back-ct (serveur uniquement)

## CONTEXTE FONCTIONNEL

### Qui utilise ce projet ?
- **Abonnés CT** — lecture articles premium, kiosque PDF, gestion compte
- **Administrateurs SOPECAM** — tableau de bord `/admin` (abonnés, campagnes, analytics)
- **Service client** — tickets support et suivi abonnements

### Parcours utilisateurs clés
1. **Premier accès** : email SOPECAM → connexion → changer mdp → dashboard
2. **Quotidien** : dashboard → article ou kiosque → lecture
3. **Kiosque** : espace-abonne → kiosque → télécharger PDF
4. **Gestion** : abonnement, appareils, facturation, support

### Fonctionnalités
- Dashboard (statut, jours restants, dernière édition)
- Kiosque PDF, lecture articles premium
- Abonnement : statut, alertes J-30/J-7/J-1
- Appareils : liste et révocation à distance
- Facturation, support, profil/sécurité

## PHILOSOPHIE UX & DESIGN

### Positionnement
Portail institutionnel SOPECAM — design = **confiance** :
espace propre, hiérarchie claire, formulaires guidés, sécurité visible.

### Principes clés
- **Sécurité visible** : mustChangePassword non-contournable, appareils auditables
- **Guidage progressif** : messages d'erreur précis, onboarding étape par étape
- **Cohérence CT** : palette identique au site éditorial

### Couleurs et états
- CT Green `#0A8A43` : actions primaires (connexion, renouveler)
- CT Yellow `#E8C21A` : badge `ACTIF`, valeur premium
- CT Red `#F21F26` : alertes expiration, erreurs, `EXPIRÉ`
- `actif` → vert | `expiré` → rouge + CTA | `mustChangePassword` → bannière

## RÈGLES CRITIQUES — NE JAMAIS FAIRE
- Stocker le JWT dans localStorage — cookie httpOnly uniquement
- Appeler back-abonnement directement depuis le client
- Exposer SESSION_SECRET ou BACK_ABONNEMENT_API_TOKEN côté client
- Ignorer mustChangePassword — toujours vérifier et rediriger
- Utiliser id integer depuis Strapi — toujours documentId
- fetch() sans stratégie de cache
- Dupliquer la logique session (toujours lib/session.ts)
- populate: "*" (toujours populate sélectif)

## RELATIONS INTER-PROJETS
- back-abonnement (../back-abonnement) : données abonnés, auth, port :1337
- back-ct (../ct/back-ct) : données éditoriales, port :1338
- mobile-ab-ct (../mobile-ab-ct) : même back-abonnement, API mobile
- VPS : srv1603650.hstgr.cloud, Docker ct-net, Nginx → :443
