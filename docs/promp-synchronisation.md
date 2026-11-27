# Prompts de synchronisation CT ↔ next-abonnement-numerique

> **Fichier** : `promp-synchronisation.md` (racine monorepo)  
> **Objectif** : prompts structurés, modulaires et exécutables un par un pour implémenter la communication unifiée entre **Cameroon Tribune** (`ct/`) et **next-abonnement-numerique** (`abonnement/`, `strapi-abonnement-numerique/`, `expo-abonnement-numerique/`).  
> **Règle d'usage** : exécuter **un seul prompt à la fois**. Ne passer au suivant qu'après validation du livrable.

---

## Guide d'utilisation

| Principe | Application |
|---|---|
| **Un prompt = une micro-tâche** | Ne pas fusionner deux prompts ; éviter les réponses spéculatives |
| **Lire avant d'agir** | Chaque prompt liste des fichiers à lire ; l'agent doit les ouvrir |
| **Ne pas inventer** | Si un endpoint ou un champ n'existe pas, le signaler et proposer un diff minimal |
| **Minimiser le scope** | Pas de refactor hors périmètre du prompt |
| **Valider** | Chaque prompt a une checklist ; cocher avant de continuer |
| **Commits** | Un commit par prompt validé (message en français, impératif) |

### Template interne de chaque prompt

```
RÔLE → CONTEXTE → RÉFÉRENCES → TÂCHE → CONTRAINTES → LIVRABLE → VALIDATION
```

### Projets concernés

| Alias | Chemin | Rôle |
|---|---|---|
| **next-journal-numerique** | `ct/next-journal-numerique/` | Site public CT |
| **strapi-journal-numerique** | `ct/strapi-journal-numerique/` | CMS éditorial Strapi (:1338) |
| **react-dashboard-journal-numerique** | `ct/react-dashboard-journal-numerique/` | Admin rédaction |
| **abonnement** | `abonnement/` | Portail web abonné + admin (:443) |
| **strapi-abonnement-numerique** | `strapi-abonnement-numerique/` | Backend abonnements Strapi (:1337) |
| **expo-abonnement-numerique** | `expo-abonnement-numerique/` | App Expo abonné + admin |

### État actuel (baseline — ne pas supposer autre chose)

- **Utilisateur abonné** : table `subscriber` dans `strapi-abonnement-numerique` (source de vérité unique).
- **Session abonnement** : cookie JWT `ct-session` (`abonnement/lib/session.ts`).
- **Session next-journal-numerique** : cookie HMAC séparé `ct_front_session` (`ct/next-journal-numerique/app/api/auth/login/route.ts`).
- **Login premium CT** : modal `PremiumLoginModal` → `POST /api/auth/login` next-journal-numerique (proxy vers `strapi-abonnement-numerique/api/auth/login`).
- **Vérification next-abonnement-numerique** : `useSubscriberSession` — `isSubscribed` si `accountStatus === "actif"` (logique simplifiée, pas encore le statut d'abonnement réel).
- **Page compte CT** : `ct/next-journal-numerique/src-pages/UserAccount.tsx` — **données mock**.
- **Page next-abonnement-numerique** : `ct/next-journal-numerique/src-pages/Subscription.tsx` — vitrine locale, pas le tunnel de paiement Strapi.
- **Login Header CT** : liens vers `/connexion` (page locale next-journal-numerique, pas abonnement).
- **Espace abonné web** : `abonnement/app/(user)/espace-abonne/*` (kiosque PDF, profil, facturation…).
- **Pas de `returnUrl`** standardisé entre CT et abonnement aujourd'hui.

### Architecture cible (vision finale)

```mermaid
flowchart LR
  FCT[next-journal-numerique] -->|redirect login + returnUrl| ABO[abonnement /connexion]
  ABO -->|session ct-session| BAB[strapi-abonnement-numerique]
  FCT -->|bootstrap session SSO| ABO
  FCT -->|articles premium| BAB
  FCT -->|favoris historique| BCT[strapi-journal-numerique ou strapi-abonnement-numerique]
  MOB[expo-abonnement-numerique] -->|returnUrl → Linking.openURL| ABO
  ABO -->|menu Édition numérique| FCT
```

**Résultat attendu** : un abonné connecté sur abonnement est reconnu sur CT ; un seul parcours d'abonnement (articles + PDF) ; landing page publique sur abonnement ; options « compte CT » regroupées sous **Édition numérique**.

---

## Phase 0 — Audit et conventions

### PROMPT 0.1 — Cartographier l'existant auth & session

**RÔLE**  
Tu es un architecte logiciel senior. Tu analyses le code existant sans le modifier.

**CONTEXTE**  
Avant toute implémentation SSO CT ↔ abonnement, il faut documenter précisément les cookies, routes auth et flux premium actuels.

**RÉFÉRENCES (lire obligatoirement)**  
- `abonnement/lib/session.ts`  
- `abonnement/app/api/auth/login/route.ts` (ou équivalent)  
- `abonnement/components/pages/LoginPage.tsx`  
- `ct/next-journal-numerique/app/api/auth/login/route.ts`  
- `ct/next-journal-numerique/app/api/auth/session/route.ts`  
- `ct/next-journal-numerique/app/api/auth/logout/route.ts`  
- `ct/next-journal-numerique/lib/premiumAuth.ts`  
- `ct/next-journal-numerique/components/PremiumLoginModal.tsx`  
- `ct/next-journal-numerique/components/Header.tsx` (liens connexion)  
- `strapi-abonnement-numerique/src/api/auth/controllers/auth.ts`  
- `expo-abonnement-numerique/lib/api.ts` (login)  
- `expo-abonnement-numerique/contexts/app-context.tsx`

**TÂCHE**  
Produire un tableau markdown : pour chaque projet, lister cookie(s), durée, algorithme, routes login/logout/session, et écarts avec l'objectif « session partagée ».

**CONTRAINTES**  
- Lecture seule ; aucune modification de fichier.  
- Citer les chemins de fichiers réels trouvés.  
- Signaler les domaines/ports prod (`DEPLOY.md`, `.env.example`).

**LIVRABLE**  
Section « Audit Phase 0 » ajoutée en commentaire dans ce fichier **ou** fichier `docs/sync-audit-phase0.md` si trop long.

**VALIDATION**  
- [x] Les deux cookies (`ct-session` vs `ct_front_session`) sont documentés  
- [x] Le flux `PremiumLoginModal` est tracé bout en bout  
- [x] Les écarts `isSubscribed` vs statut abonnement réel sont identifiés  

> **Livrable Phase 0.1** : [`docs/sync-audit-phase0.md`](docs/sync-audit-phase0.md)

---

### PROMPT 0.2 — Définir le contrat `returnUrl` et domaines cookies

**RÔLE**  
Tu es un architecte sécurité web spécialisé Next.js / cookies cross-subdomain.

**CONTEXTE**  
CT et abonnement peuvent être sur le même domaine parent (`*.cameroon-tribune.cm`) ou des sous-domaines distincts. Le contrat `returnUrl` doit être sécurisé (anti open-redirect).

**RÉFÉRENCES**  
- Livrable PROMPT 0.1  
- `ct/DEPLOY.md`  
- `abonnement/.env.example`  
- `ct/next-journal-numerique/.env.example`

**TÂCHE**  
Rédiger une spec technique (1 page max) définissant :  
1. Nom du paramètre : `returnUrl` (query string).  
2. Format : URL absolue ou chemin relatif ; whitelist des origines autorisées.  
3. Stratégie cookie partagé : `Domain=.cameroon-tribune.cm`, `SameSite=Lax`, `Secure` en prod.  
4. Comportement mobile : `Linking.openURL(returnUrl)` après login web.  
5. Nom unique de cookie cible : **`ct-session`** (suppression progressive de `ct_front_session`).

**CONTRAINTES**  
- Pas d'implémentation ; spec uniquement.  
- Interdire les redirects vers domaines non whitelistés.  
- Prévoir le cas dev local (ports différents : proxy ou token échange court).

**LIVRABLE**  
Bloc « Spec returnUrl & SSO » dans ce fichier (section ci-dessous, à compléter par l'agent).

**VALIDATION**  
- [x] Whitelist domaines documentée  
- [x] Stratégie dev vs prod documentée  
- [x] Plan de dépréciation `ct_front_session` documenté  

> **Livrable Phase 0.2** : Annexe A ci-dessous (spec complète).

---

## Phase 1 — Session unifiée (SSO abonné)

### PROMPT 1.1 — Endpoint bootstrap session CT depuis abonnement

**RÔLE**  
Tu es développeur backend Next.js + Strapi.

**CONTEXTE**  
Après login sur abonnement, CT doit reconnaître l'utilisateur sans second login. Abonnement détient déjà `ct-session` valide.

**RÉFÉRENCES**  
- Spec Phase 0.2  
- `abonnement/lib/session.ts`  
- `strapi-abonnement-numerique/src/api/auth/controllers/auth.ts`  
- `ct/next-journal-numerique/app/api/auth/session/route.ts`

**TÂCHE**  
Créer `abonnement/app/api/auth/sso-bootstrap/route.ts` :  
- **GET** authentifié (cookie `ct-session` présent, `accountType === subscriber`).  
- Retourne JSON : `{ ok, subscriber: { id, email, name, accountStatus }, subscription: { status, planCode, coversDigital, coversPdf, expiresAt } }`.  
- Appelle `strapi-abonnement-numerique` pour le statut d'abonnement actif (pas seulement `accountStatus`).  
- Headers : `Cache-Control: no-store`.

**CONTRAINTES**  
- Pas de token exposé au client en clair dans l'URL (sauf flux dev documenté).  
- Réutiliser les helpers existants (`lib/api.ts`, proxy Strapi).  
- Typer la réponse TypeScript.

**LIVRABLE**  
Route + types dans `abonnement/lib/types/sso.ts` (ou fichier existant approprié).

**VALIDATION**  
- [x] `GET /api/auth/sso-bootstrap` implémenté (`abonnement/app/api/auth/sso-bootstrap/route.ts`)  
- [x] Types `abonnement/lib/types/sso.ts` + logique entitlements `lib/subscription-entitlements.ts`  
- [x] 401 sans session · 403 admin / mustChangePassword · pas de token Strapi dans la réponse  
- [ ] Test manuel `curl` avec cookie `ct-session` abonné (nécessite instance locale)

---

### PROMPT 1.2 — Remplacer la session next-journal-numerique par reconnaissance SSO

**RÔLE**  
Tu es développeur next-journal-numerique Next.js App Router.

**CONTEXTE**  
`ct_front_session` doit être remplacé par une session alignée sur abonnement.

**RÉFÉRENCES**  
- PROMPT 1.1  
- `ct/next-journal-numerique/app/api/auth/*`  
- `ct/next-journal-numerique/lib/premiumAuth.ts`  
- Spec cookie partagé Phase 0.2

**TÂCHE**  
1. Créer `ct/next-journal-numerique/app/api/auth/sso/route.ts` :  
   - En prod (même domaine parent) : lire cookie `ct-session` si présent sur la requête.  
   - Sinon : appeler `ABONNEMENT_URL/api/auth/sso-bootstrap` avec credentials `include` (CORS configuré) ou échange server-to-server avec secret `SSO_SHARED_SECRET`.  
2. Mettre à jour `GET /api/auth/session` pour utiliser ce flux.  
3. Mettre à jour `POST /api/auth/logout` pour invalider **les deux** cookies (`ct-session` + legacy `ct_front_session`).  
4. Déprécier `POST /api/auth/login` direct (garder pour modal premium — Phase 3).

**CONTRAINTES**  
- `SESSION_SECRET` identique entre abonnement et next-journal-numerique en prod (variable documentée).  
- Diff minimal ; pas de refactor des pages.  
- Commenter la dépréciation de `ct_front_session`.

**LIVRABLE**  
Routes auth next-journal-numerique mises à jour + entrée `.env.example`.

**VALIDATION**  
- [x] `GET /api/auth/sso` + `GET /api/auth/session` : résolution `ct-session` → bootstrap → legacy `ct_front_session`  
- [x] `POST /api/auth/logout` efface `ct-session` + `ct_front_session` + appel logout abonnement  
- [x] `POST /api/auth/login` marqué déprécié (PremiumLoginModal Phase 3)  
- [x] `.env.example` : `SESSION_SECRET`, `ABONNEMENT_URL`, `SSO_SHARED_SECRET`  
- [x] Tests manuels documentés dans `app/api/auth/sso/route.ts`  
- [ ] Test E2E : abonné connecté (cookie partagé ou SSO consume Phase 1.3) → `authenticated: true`  

---

### PROMPT 1.3 — Config CORS et cookies cross-app (prod + dev)

**RÔLE**  
Tu es DevOps / développeur full-stack.

**CONTEXTE**  
Les apps sont sur ports/domaines différents en dev et prod.

**RÉFÉRENCES**  
- `ct/DEPLOY.md`  
- `abonnement/next.config.ts`  
- `ct/next-journal-numerique/next.config.ts`

**TÂCHE**  
1. Documenter et configurer les variables :  
   - `NEXT_PUBLIC_ABONNEMENT_URL` (next-journal-numerique)  
   - `NEXT_PUBLIC_CT_URL` (abonnement)  
   - `SESSION_SECRET` (partagé)  
   - `SSO_SHARED_SECRET` (server-to-server dev)  
2. Headers CORS sur `abonnement` pour `next-journal-numerique` origin (route sso-bootstrap + credentials).  
3. Mettre à jour `ct/DEPLOY.md` (section sync).

**CONTRAINTES**  
- Ne pas casser le déploiement Docker existant.  
- Dev local : solution explicite (proxy Next rewrite ou token one-time).

**LIVRABLE**  
`.env.example` mis à jour (abonnement + next-journal-numerique) + section DEPLOY.

**VALIDATION**  
- [x] `abonnement/.env.example` + `ct/next-journal-numerique/.env.example` (SESSION_SECRET, URLs, SSO_*)  
- [x] CORS credentials sur `abonnement/api/auth/sso-bootstrap` (`lib/sso-cors.ts`, OPTIONS + GET)  
- [x] `COOKIE_DOMAIN` optionnel sur cookie `ct-session` (`abonnement/lib/session.ts`)  
- [x] Proxy dev next-journal-numerique `/api/abonnement-proxy/*` → abonnement (`next.config.ts`)  
- [x] Section « Synchronisation CT ↔ Abonnement » dans `ct/DEPLOY.md`  
- [ ] Build Docker : échecs préexistants (AdminSubscriberForm abonnement, fonts next-journal-numerique) — non liés SSO  

---

## Phase 2 — Redirection login avec `returnUrl`

### PROMPT 2.1 — Utilitaire `buildAbonnementLoginUrl` côté next-journal-numerique

**RÔLE**  
Tu es développeur React/TypeScript.

**CONTEXTE**  
Tous les boutons « Connexion » / « Mon compte » sur CT doivent pointer vers abonnement avec retour.

**RÉFÉRENCES**  
- Spec `returnUrl` Phase 0.2  
- `ct/next-journal-numerique/components/Header.tsx`  
- `ct/next-journal-numerique/components/Footer.tsx`  
- `ct/next-journal-numerique/lib/` (créer utilitaire)

**TÂCHE**  
1. Créer `ct/next-journal-numerique/lib/abonnementLinks.ts` :  
   ```ts
   buildLoginUrl(returnPath?: string): string
   buildSubscriptionUrl(): string
   buildAccountUrl(): string
   ```  
   - `returnPath` = pathname + search actuel encodé.  
   - Base = `NEXT_PUBLIC_ABONNEMENT_URL`.  
2. Remplacer les `href="/connexion"` et `/account` par ces helpers (Header, Footer, CTAs kiosque, Subscription).  
3. Supprimer ou rediriger `ct/next-journal-numerique/app/connexion` → abonnement (redirect 302).

**CONTRAINTES**  
- URLs externes : utiliser `<a>` ou `window.location`, pas `<Link>` Next interne.  
- Encoder correctement `returnUrl`.  
- Ne pas modifier le style des boutons.

**LIVRABLE**  
Utilitaire + Header/Footer mis à jour + redirect `/connexion`.

**VALIDATION**  
- [x] `lib/abonnementLinks.ts` : `buildLoginUrl`, `buildSubscriptionUrl`, `buildAccountUrl`  
- [x] `lib/returnUrl.ts` : `validateReturnUrl` (whitelist + rejet `https://evil.com`)  
- [x] Header, Footer, Subscription : liens `<a>` vers abonnement avec `returnUrl`  
- [x] `/connexion` → redirect abonnement · `/account` → espace abonné  
- [ ] Test manuel navigateur depuis `/article/foo`  

---

### PROMPT 2.2 — Support `returnUrl` sur la page connexion abonnement

**RÔLE**  
Tu es développeur abonnement Next.js.

**CONTEXTE**  
Après login réussi, l'utilisateur doit revenir sur la page CT d'origine.

**RÉFÉRENCES**  
- `abonnement/components/pages/LoginPage.tsx`  
- `abonnement/contexts/AppContext.tsx` (post-login redirect)  
- Spec `returnUrl` Phase 0.2

**TÂCHE**  
1. Lire `returnUrl` depuis `useSearchParams()`.  
2. Valider contre whitelist (`NEXT_PUBLIC_CT_URL` + origines autorisées).  
3. Après login abonné réussi (et après `mustChangePassword` / `first-login` si applicable) :  
   - Si `returnUrl` valide → `window.location.href = returnUrl` (externe CT).  
   - Sinon → comportement actuel (`/espace-abonne`).  
4. Conserver compatibilité paramètre existant `redirect` (alias ou migration).

**CONTRAINTES**  
- Ne pas bypasser `mustChangePassword`.  
- Admin login : ignorer `returnUrl` (reste sur admin).  
- Logger les tentatives de redirect invalides (warn).

**LIVRABLE**  
`LoginPage.tsx` + helper `lib/returnUrl.ts` (validate + sanitize).

**VALIDATION**  
- [x] `abonnement/lib/returnUrl.ts` : `validateReturnUrl`, `validateInternalRedirect`, `resolvePostLoginNavigation`  
- [x] `LoginPage.tsx` : lit `returnUrl` + legacy `redirect`, redirect externe via `window.location`  
- [x] `mustChangePassword` → `/changer-mot-de-passe` · admin → `/admin` (returnUrl ignoré)  
- [ ] Test manuel navigateur : login CT article → retour article  

---

### PROMPT 2.3 — Mobile : ouvrir `returnUrl` dans le navigateur

**RÔLE**  
Tu es développeur Expo/React Native.

**CONTEXTE**  
L'app mobile CT (abonnement) doit supporter le même flux : login web → retour deep link ou URL CT.

**RÉFÉRENCES**  
- `expo-abonnement-numerique/app/connexion.tsx` (ou équivalent)  
- `expo-abonnement-numerique/app.json` (scheme, associated domains)  
- `expo-abonnement-numerique/lib/config.ts`

**TÂCHE**  
1. Accepter param `returnUrl` sur l'écran connexion (query ou route params).  
2. Après login :  
   - Si `returnUrl` pointe vers le site CT public → `Linking.openURL(returnUrl)`.  
   - Sinon navigation interne habituelle.  
3. Documenter le flux dans `expo-abonnement-numerique/README.md`.

**CONTRAINTES**  
- SecureStore session inchangé côté API Strapi.  
- Pas de WebView login custom (utiliser flux existant ou browser).  
- Tester sur Android + iOS.

**LIVRABLE**  
Écran connexion mobile + doc.

**VALIDATION**  
- [x] `app/connexion.tsx` : `returnUrl` + `Linking.openURL` (CT whitelist)  
- [x] `lib/returnUrl.ts`, `lib/deep-link.ts`, `lib/config.ts`  
- [x] Session SecureStore inchangée (login Strapi avant navigation)  
- [x] `expo-abonnement-numerique/README.md` documenté (tests Android/iOS)  
- [ ] Test manuel device : navigateur CT + retour app connectée  

---

## Phase 3 — Articles premium (modal + API + statut abonnement)

### PROMPT 3.1 — API statut abonnement pour next-journal-numerique

**RÔLE**  
Tu es développeur strapi-abonnement-numerique + next-journal-numerique.

**CONTEXTE**  
`isSubscribed` ne doit plus se baser uniquement sur `accountStatus === "actif"`. Il faut vérifier un abonnement **actif** couvrant les articles numériques.

**RÉFÉRENCES**  
- `strapi-abonnement-numerique/src/api/subscription/` (schema)  
- `strapi-abonnement-numerique/src/api/subscription-offer/`  
- `expo-abonnement-numerique/lib/helpers.ts` (`deriveEffectiveSubscriptionStatus`)  
- `ct/next-journal-numerique/lib/premiumAuth.ts`

**TÂCHE**  
1. Exposer endpoint (ou enrichir sso-bootstrap) :  
   `GET /api/subscribers/me/entitlements` ou champ dans bootstrap :  
   `{ digitalArticles: boolean, pdfEditions: boolean, status: 'actif'|'expire'|'aucun', expiresAt }`.  
2. Règle : `digitalArticles = true` si subscription active ET offre inclut accès articles (champ offre à identifier dans le schema).  
3. Mettre à jour `ct/next-journal-numerique/app/api/auth/session` pour retourner `entitlements`.  
4. Mettre à jour `useSubscriberSession` : `canReadPremium = entitlements.digitalArticles`.

**CONTRAINTES**  
- Réutiliser la logique mobile si elle existe (alignement dates début/fin).  
- Pas de duplication de règles métier : préférer un service Strapi partagé.  
- Réponse cache `no-store`.

**LIVRABLE**  
Endpoint strapi-abonnement-numerique + hook next-journal-numerique mis à jour.

**VALIDATION**  
- [x] `GET /api/subscribers/me/entitlements` (strapi-abonnement-numerique, logique alignée mobile)  
- [x] `sso-bootstrap` + `GET next-journal-numerique/api/auth/session` → champ `entitlements`  
- [x] `useSubscriberSession.canReadPremium` · `Article.tsx` utilise `canReadPremium`  
- [ ] Compte expiré → message approprié (Phase 3.2)  

---

### PROMPT 3.2 — Article premium : paywall + modal login + message abonnement

**RÔLE**  
Tu es développeur next-journal-numerique UX.

**CONTEXTE**  
Conserver le modal login sur article premium ; après auth, afficher la suite ou inviter à s'abonner.

**RÉFÉRENCES**  
- `ct/next-journal-numerique/src-pages/Article.tsx`  
- `ct/next-journal-numerique/components/PremiumLoginModal.tsx`  
- `ct/next-journal-numerique/lib/premiumAuth.ts`  
- PROMPT 3.1 (entitlements)

**TÂCHE**  
1. Si non connecté et article `isPremium` : tronquer le corps + CTA « Se connecter pour lire la suite » → ouvre modal (comportement actuel).  
2. Modal : conserver `POST /api/auth/login` (email/password) OU bouton « Se connecter via mon espace » → `buildLoginUrl(currentPath)`.  
3. Si connecté + `canReadPremium` : afficher corps complet.  
4. Si connecté + `!canReadPremium` : message convivial + lien `buildSubscriptionUrl()` vers landing abonnement (ancre `#forfaits`).  
5. Retirer tout mock de statut abonné dans Article.tsx.

**CONTRAINTES**  
- Pas de flash de contenu premium (attendre `sessionLoading`).  
- Copy en français, ton institutionnel CT.  
- Accessibilité modal (focus trap, ESC).

**LIVRABLE**  
`Article.tsx` + `PremiumLoginModal.tsx` + composant `PremiumPaywall.tsx` (extrait si > 50 lignes).

**VALIDATION**  
- [x] `PremiumPaywall.tsx` : variantes loading / login / subscribe  
- [x] `PremiumLoginModal` : login legacy + `buildLoginUrl` · ESC · focus trap  
- [x] `Article.tsx` : anti-flash `sessionLoading` · `canReadPremium`  
- [x] Connecté sans droits → message + `buildSubscriptionUrl()#forfaits`  
- [ ] Tests manuels navigateur (visiteur, abonné actif, expiré)  

---

### PROMPT 3.3 — Déconnexion synchronisée depuis CT

**RÔLE**  
Tu es développeur full-stack.

**CONTEXTE**  
Logout sur CT doit déconnecter aussi sur abonnement (session partagée).

**RÉFÉRENCES**  
- PROMPT 1.2  
- `abonnement/app/api/auth/logout/route.ts`  
- `ct/next-journal-numerique/components/Header.tsx`

**TÂCHE**  
1. `POST next-journal-numerique/api/auth/logout` : effacer cookies CT + appeler `POST abonnement/api/auth/logout` (server-side) ou invalider cookie partagé domaine parent.  
2. Bouton déconnexion Header CT (si présent) utilise ce flux.  
3. Option : redirect post-logout vers la page courante ou accueil CT.

**CONTRAINTES**  
- Idempotent (double logout OK).  
- Ne pas déconnecter un admin abonnement depuis CT.

**LIVRABLE**  
Routes logout alignées + Header.

**IMPLÉMENTATION**  
- [x] `POST next-journal-numerique/api/auth/logout` — efface cookies CT, propage vers abonnement si `accountType === subscriber`, redirect optionnel  
- [x] `lib/auth-client.ts` — `performClientLogout` (idempotent)  
- [x] `Header.tsx` — Mon compte + Déconnexion (desktop + drawer mobile) via `useSubscriberSession`  
- [x] Garde admin : pas de propagation logout abonnement pour sessions non-abonné  

**VALIDATION** (tests manuels navigateur)  
- [ ] Logout CT → refresh abonnement = déconnecté  
- [ ] Logout abonnement → refresh CT = déconnecté  

---

## Phase 4 — Transfert « Mon compte CT » → Édition numérique (abonnement)

### PROMPT 4.1 — Inventaire des options `UserAccount` CT à migrer

**RÔLE**  
Tu es analyste produit + développeur.

**CONTEXTE**  
`UserAccount.tsx` contient des onglets mock à transférer vers abonnement.

**RÉFÉRENCES**  
- `ct/next-journal-numerique/src-pages/UserAccount.tsx`  
- `ct/next-journal-numerique/app/account/page.tsx`  
- `ct/next-journal-numerique/src-pages/Favorites.tsx`  
- `ct/next-journal-numerique/hooks/useFavorites.ts`  
- `ct/next-journal-numerique/hooks/useReadingHistory.ts`  
- `abonnement/components/UserSidebar.tsx`

**TÂCHE**  
Produire un tableau de correspondance :

| Option CT actuelle | Destination abonnement | Source données cible | Priorité |
|---|---|---|---|
| Profil | espace-abonne/profil | strapi-abonnement-numerique subscriber | P0 |
| Abonnement | espace-abonne/abonnement | subscription | P0 |
| Articles sauvegardés | **nouveau** édition numérique / favoris | strapi-journal-numerique ou strapi-abonnement-numerique | P1 |
| Historique lecture | **nouveau** édition numérique / historique | idem | P1 |
| … | … | … | … |

**CONTRAINTES**  
- Lecture seule.  
- Distinguer « déjà implémenté abonnement » vs « à créer ».

**LIVRABLE**  
Tableau markdown (section ou `docs/sync-migration-compte.md`).

**IMPLÉMENTATION**  
- [x] Tableau dans `docs/sync-migration-compte.md` (mock vs fonctionnel, prompts 4.2–5.3)

**VALIDATION**  
- [x] Tous les onglets UserAccount listés  
- [x] Chaque ligne a une destination claire  

**Note** : favoris/historique doivent être **fonctionnels** (persistance compte) — voir Phases 5.1–5.3 ; aujourd’hui seuls `/favorites` + `useFavorites` (localStorage) sont réels sur CT.

---

### PROMPT 4.2 — Menu « Édition numérique » dans abonnement (web)

**RÔLE**  
Tu es développeur UI abonnement.

**CONTEXTE**  
Regrouper l'accès aux fonctionnalités CT (articles premium, favoris, historique) sous un menu dédié.

**RÉFÉRENCES**  
- Inventaire PROMPT 4.1  
- `abonnement/components/UserSidebar.tsx`  
- `abonnement/app/(user)/espace-abonne/`  
- Charte UI abonnement (`globals.css`, composants existants)

**TÂCHE**  
1. Ajouter section sidebar **Édition numérique** avec entrées :  
   - « Lire sur Cameroon Tribune » → lien externe `NEXT_PUBLIC_CT_URL`  
   - « Mes favoris » → `/espace-abonne/edition-numerique/favoris`  
   - « Mon historique » → `/espace-abonne/edition-numerique/historique`  
   - « Préférences de lecture » → `/espace-abonne/edition-numerique/preferences` (placeholder si besoin)  
2. Créer layout + pages stub avec empty state « Bientôt synchronisé » **uniquement** si backend pas prêt ; sinon brancher (Phase 5).  
3. Rediriger `ct/next-journal-numerique/account` → `buildAccountUrl()` (abonnement profil ou hub édition numérique).

**CONTRAINTES**  
- Français UI.  
- Icônes Lucide cohérentes.  
- Mobile responsive (sidebar existante).

**LIVRABLE**  
Sidebar + routes + redirect account CT.

**IMPLÉMENTATION**  
- [x] `UserSidebar.tsx` — section **Édition numérique** (4 entrées + lien externe CT)  
- [x] Routes `/espace-abonne/edition-numerique/{favoris,historique,preferences}` + placeholder Phase 5  
- [x] `lib/ct-links.ts` — `NEXT_PUBLIC_CT_URL`  
- [x] Redirect CT `/account` → `buildAccountUrl()` (déjà PROMPT 2.1)

**VALIDATION** (tests manuels navigateur)  
- [ ] Navigation visible pour abonné connecté  
- [ ] `/account` sur CT redirige vers abonnement  
- [ ] Lien retour vers site CT fonctionne  

---

### PROMPT 4.3 — Menu « Édition numérique » dans expo-abonnement-numerique

**RÔLE**  
Tu es développeur Expo.

**CONTEXTE**  
Parité mobile avec le menu web.

**RÉFÉRENCES**  
- PROMPT 4.2  
- `expo-abonnement-numerique/app/(subscriber)/(tabs)/`  
- Navigation layout mobile

**TÂCHE**  
1. Ajouter entrée « Édition numérique » dans le profil ou nouvel onglet/stack.  
2. Sous-écrans : Favoris, Historique, Lien vers CT (open URL).  
3. Aligner les labels avec le web.

**CONTRAINTES**  
- Pas de nouvelle dépendance navigation si évitable.  
- Réutiliser styles existants.

**LIVRABLE**  
Écrans mobile + navigation.

**IMPLÉMENTATION**  
- [x] Entrée **Édition numérique** dans `compte.tsx` (hub menu)  
- [x] Hub + sous-écrans : favoris, historique, préférences (placeholder Phase 5)  
- [x] « Lire sur Cameroon Tribune » → `Linking.openURL(CT_PUBLIC_BASE_URL)`  
- [x] Labels alignés web (PROMPT 4.2)

**VALIDATION** (tests manuels appareil / simulateur)  
- [ ] Parcours accessible en 2 taps depuis l'accueil  
- [ ] Lien CT ouvre le navigateur  

---

## Phase 5 — Persistance données CT (favoris, historique)

### PROMPT 5.1 — Modèle de données `subscriber-content` dans strapi-abonnement-numerique

**RÔLE**  
Tu es développeur Strapi v5.

**CONTEXTE**  
Favoris et historique sont en localStorage sur next-journal-numerique ; ils doivent être persistés par compte abonné.

**RÉFÉRENCES**  
- `ct/next-journal-numerique/hooks/useFavorites.ts`  
- `ct/next-journal-numerique/hooks/useReadingHistory.ts`  
- `strapi-abonnement-numerique/src/api/subscriber/` (schema)  
- Patterns existants Strapi v5 (`documentId`)

**TÂCHE**  
Créer content-type `subscriber-activity` (ou 2 types `favorite`, `reading-history`) :  
- Relations : `subscriber` (manyToOne)  
- Champs favori : `articleSlug`, `articleTitle`, `rubricSlug`, `savedAt`  
- Champs historique : `articleSlug`, `progress`, `readAt`, `articleTitle`  
- Permissions : lecture/écriture authentifiée via middleware existant (`X-Account-Id`).  
- Seed : vide.

**CONTRAINTES**  
- Pas de duplicate articles (unique `[subscriber, articleSlug]`).  
- Pas de populate lourd (slugs seulement ; CT résout le contenu).

**LIVRABLE**  
Schema Strapi + routes + permissions publiques désactivées.

**IMPLÉMENTATION**  
- [x] `subscriber-favorite` + `subscriber-reading-history` (Strapi v5, `subscriberId` + slugs)  
- [x] Routes `/api/subscriber-favorites/me` (+ sync, delete) et `/api/subscriber-reading-histories/me` (+ sync, clear)  
- [x] Déduplication favoris applicative ; historique upsert par `articleSlug`  
- [x] `auth-check.ts` + `subscriber-cascade.ts` mis à jour  

**VALIDATION** (tests manuels Postman + rebuild Strapi)  
- [ ] CRUD via Postman avec headers compte abonné  
- [ ] Types générés à jour (`npm run build` strapi-abonnement-numerique)  

---

### PROMPT 5.2 — API proxy favoris/historique sur abonnement

**RÔLE**  
Tu es développeur abonnement Next.js.

**CONTEXTE**  
Le next-journal-numerique et le menu édition numérique consomment les mêmes APIs.

**RÉFÉRENCES**  
- PROMPT 5.1  
- `abonnement/app/api/strapi/[...path]/route.ts`

**TÂCHE**  
Créer routes dédiées (plus ergonomiques) :  
- `GET/POST/DELETE /api/reader/favorites`  
- `GET/POST /api/reader/history`  
Proxy vers Strapi avec session abonné.  
Migrer `useFavorites` et `useReadingHistory` next-journal-numerique pour appeler ces routes si session active, fallback localStorage si visiteur anonyme.

**CONTRAINTES**  
- Migration douce : à la connexion, merger localStorage → serveur (one-shot).  
- Gérer les conflits (union des slugs).

**LIVRABLE**  
Routes abonnement + hooks CT mis à jour + migration client.

**IMPLÉMENTATION**  
- [x] `abonnement/app/api/reader/favorites` + `history` (session `ct-session` → Strapi)  
- [x] Proxy CT `next-journal-numerique/app/api/reader/*` → abonnement  
- [x] `useFavorites` + `useReadingHistory` : API si connecté, localStorage sinon, merge one-shot  

**VALIDATION** (tests manuels navigateur)  
- [ ] Favori ajouté sur CT visible dans espace abonnement  
- [ ] Déconnexion/reconnexion : données persistées  
- [ ] Visiteur anonyme : localStorage toujours OK  

---

### PROMPT 5.3 — Pages favoris/historique fonctionnelles (web abonnement)

**RÔLE**  
Tu es développeur abonnement UI.

**CONTEXTE**  
Remplacer les stubs Phase 4.2 par des listes réelles.

**RÉFÉRENCES**  
- PROMPT 5.2  
- `ct/next-journal-numerique/src-pages/Favorites.tsx` (inspiration UI)  
- `abonnement/lib/data.ts` (fetch strapi-journal-numerique pour métadonnées articles optionnel)

**TÂCHE**  
1. Pages `/espace-abonne/edition-numerique/favoris` et `.../historique`.  
2. Liste avec lien vers `NEXT_PUBLIC_CT_URL/article/{slug}`.  
3. Actions : retirer favori, effacer historique.  
4. Empty states soignés.

**CONTRAINTES**  
- Fetch métadonnées article via `strapi-journal-numerique` API publique (titre, image) si slug connu ; sinon fallback titre stocké.  
- Pas de block si strapi-journal-numerique down (afficher slug).

**LIVRABLE**  
Deux pages fonctionnelles.

**IMPLÉMENTATION**  
- [x] `EditionNumeriqueFavoris` + `EditionNumeriqueHistorique` (listes réelles via `/api/reader/*`)  
- [x] Liens `getCtArticleUrl(slug)` → `NEXT_PUBLIC_CT_URL/article/{slug}`  
- [x] Actions : retirer favori, effacer historique (AlertDialog)  
- [x] Métadonnées optionnelles `lib/ct-articles.ts` + `/api/reader/articles-meta` (fallback titre stocké)  
- [x] Empty states `EditionNumeriqueEmptyState`

**VALIDATION** (tests manuels navigateur)  
- [ ] CRUD favoris depuis la page abonnement  
- [ ] Liens ouvrent l'article sur CT  

---

## Phase 6 — Landing page abonnement (migration `/subscription`)

### PROMPT 6.1 — Audit page Subscription CT à migrer

**RÔLE**  
Tu es analyste produit.

**CONTEXTE**  
La page `/subscription` de next-journal-numerique devient la landing publique d'abonnement.

**RÉFÉRENCES**  
- `ct/next-journal-numerique/src-pages/Subscription.tsx`  
- `ct/next-journal-numerique/app/subscription/page.tsx`  
- `abonnement/app/page.tsx` (landing actuelle)  
- `strapi-journal-numerique/scripts/data/subscription-plans.js`  
- `strapi-abonnement-numerique` subscription-offer schema

**TÂCHE**  
Lister : sections UI à reprendre, sources de données (plans CT vs offres Strapi abonnement), CTAs, témoignages, FAQ, footer.  
Recommander : **source de vérité tarifs = strapi-abonnement-numerique** ; strapi-journal-numerique plans = vitrine seulement si diverge.

**CONTRAINTES**  
- Lecture seule.

**LIVRABLE**  
Document de migration landing (sections + mapping données).

**VALIDATION**  
- [x] Chaque section Subscription.tsx a un destinataire — `docs/sync-migration-landing.md` § Inventaire  
- [x] Source de vérité prix identifiée — **strapi-abonnement-numerique** `subscription-offers.priceNum` ; strapi-journal-numerique plans = vitrine  

**LIVRABLE** : `docs/sync-migration-landing.md`

---

### PROMPT 6.2 — Route publique `/abonnement` (landing) sur projet abonnement

**RÔLE**  
Tu es développeur Next.js abonnement + UX.

**CONTEXTE**  
Créer une landing complète accessible sans connexion.

**RÉFÉRENCES**  
- Audit PROMPT 6.1  
- `ct/next-journal-numerique/src-pages/Subscription.tsx` (design à adapter)  
- `abonnement/components/` (composants réutilisables)  
- `strapi-abonnement-numerique` API `subscription-offers`  
- `strapi-abonnement-numerique` API `editions` (cartes kiosque)

**TÂCHE**  
Créer `abonnement/app/abonnement/page.tsx` (ou remplacer `app/page.tsx` si pertinent) :  
1. **Hero** + proposition de valeur CT + abonnement.  
2. **Forfaits** : cards dynamiques depuis `subscription-offers` (prix, durée, avantages digital/pdf).  
3. **Éditions** : carrousel ou grille PDF (dernières éditions).  
4. **Articles premium** : 3–6 teasers depuis `strapi-journal-numerique` articles `isPremium=true` (fetch server-side).  
5. **CTAs** : « S'abonner » → `/inscription` ou `/espace-abonne/abonnement` ; « Se connecter » → `/connexion`.  
6. **FAQ** + **témoignages** (reprendre contenu Subscription.tsx).  
7. **Footer riche** : liens CT, contact, légal, réseaux, apps.

**CONTRAINTES**  
- Server Components pour data fetching.  
- SEO : metadata + Open Graph.  
- Responsive mobile-first.  
- Français.

**LIVRABLE**  
Landing page complète + composants sectionnels dans `components/landing/`.

**VALIDATION**  
- [x] Page accessible sans auth — `app/abonnement/page.tsx` hors layout `(user)`  
- [x] Données offres réelles Strapi — `lib/landing-data.ts` → `subscription-offers` + fallback seed  
- [x] CTAs mènent au tunnel inscription/paiement existant — `buildSubscribeUrl` / `buildEditionPurchaseUrl`  
- [x] Lighthouse SEO basique OK — metadata + Open Graph + JSON-LD Product/Offer  

**LIVRABLE** : `app/abonnement/page.tsx` + `components/landing/*` + `lib/landing-data.ts`

---

### PROMPT 6.3 — Redirections CT `/subscription` → landing abonnement

**RÔLE**  
Tu es développeur next-journal-numerique.

**CONTEXTE**  
Éviter la duplication ; CT renvoie vers la landing abonnement.

**RÉFÉRENCES**  
- PROMPT 6.2  
- `ct/next-journal-numerique/lib/abonnementLinks.ts`  
- Liens internes vers `/subscription` (grep)

**TÂCHE**  
1. `buildSubscriptionUrl()` pointe vers `{ABONNEMENT_URL}/abonnement`.  
2. Remplacer `app/subscription/page.tsx` par redirect 308 permanent.  
3. Grep + remplacer liens `/subscription` dans next-journal-numerique.

**CONTRAINTES**  
- Préserver les ancres (`#forfaits`) si utilisées par paywall.  
- Pas de suppression du fichier Subscription.tsx tant que redirect non validé (archiver en `_deprecated` optionnel).

**LIVRABLE**  
Redirect + liens mis à jour.

**VALIDATION**  
- [x] `next-journal-numerique/subscription` → landing abonnement — `permanentRedirect` + `resolveLegacySubscriptionRedirect`  
- [x] Paywall article lien abonnement OK — `buildSubscriptionOffersUrl()` (`#forfaits`)  

**LIVRABLE** : redirect `app/subscription/page.tsx` + `app/abonnement/page.tsx` + liens `buildSubscriptionUrl()`  

---

### PROMPT 6.4 — Écran landing abonnement sur expo-abonnement-numerique

**RÔLE**  
Tu es développeur Expo.

**CONTEXTE**  
Parité : landing accessible avant connexion sur mobile.

**RÉFÉRENCES**  
- PROMPT 6.2 (structure sections)  
- `expo-abonnement-numerique/app/` routing public

**TÂCHE**  
1. Écran public `/(public)/abonnement` ou équivalent.  
2. Sections allégées : forfaits, éditions, CTA inscription/connexion.  
3. Fetch mêmes APIs que web (offers, editions).  
4. Lien « Voir sur le web » pour footer complet si trop long.

**CONTRAINTES**  
- Réutiliser `lib/api.ts`.  
- Performance : pas de scroll infini lourd.

**LIVRABLE**  
Écran mobile landing.

**VALIDATION**  
- [x] Accessible sans login — `app/abonnement.tsx` hors layout `(subscriber)`  
- [x] CTA mène à inscription/connexion mobile — `S'abonner` → `/connexion?returnUrl=…` ; création compte → web  

**LIVRABLE** : `expo-abonnement-numerique/app/abonnement.tsx` + `fetchPublicLandingData()` dans `lib/api.ts`  

---

## Phase 7 — Hub abonnement unifié (digital + PDF)

### PROMPT 7.1 — Dashboard espace abonné : deux piliers

**RÔLE**  
Tu es développeur produit abonnement.

**CONTEXTE**  
L'utilisateur gère depuis une interface : abonnement articles CT + abonnement/kiosque PDF.

**RÉFÉRENCES**  
- `abonnement/app/(user)/espace-abonne/page.tsx`  
- `abonnement/app/(user)/espace-abonne/abonnement/page.tsx`  
- PROMPT 3.1 (entitlements)

**TÂCHE**  
Refondre le dashboard abonné :  
1. Carte **Édition numérique** : statut accès articles, lien CT, raccourci favoris.  
2. Carte **Journal PDF** : statut kiosque, dernière édition, bouton lire.  
3. Si un seul pilier actif : CTA pour compléter l'autre (upsell).  
4. Données depuis entitlements + subscription existante.

**CONTRAINTES**  
- Pas de mock.  
- Gérer org B2B (si `organizationId` présent, copy adapté).

**LIVRABLE**  
Dashboard espace-abonne mis à jour.

**VALIDATION**  
- [x] Abonné combiné voit les deux piliers — `DashboardHubPillars` + `resolveOfferEntitlements` (offre intégrale)  
- [x] Abonné PDF seul voit upsell articles — upsell « Ajouter l'accès articles » si `pdfEditions` sans `digitalArticles`  
- [x] Liens fonctionnels — CT, favoris, kiosque, lecture édition, `/espace-abonne/abonnement`  

**LIVRABLE** : `UserDashboard.tsx` + `DashboardHubPillars.tsx` + `lib/subscriber-hub.ts` + `lib/offer-entitlements.ts`

---

## Phase 8 — Tests, sécurité, déploiement

### PROMPT 8.1 — Tests E2E parcours critiques

**RÔLE**  
Tu es QA automation engineer.

**CONTEXTE**  
Valider les parcours de synchronisation bout en bout.

**RÉFÉRENCES**  
- Tous les livrables phases 1–7

**TÂCHE**  
Rédiger et exécuter (Playwright ou checklist manuelle) :  
1. Visiteur CT → login abonnement returnUrl → article premium complet si abonné.  
2. Logout CT → session abonnement morte.  
3. Favori CT → visible abonnement.  
4. `/subscription` CT → landing abonnement.  
5. Mobile returnUrl navigateur.

**CONTRAINTES**  
- Documenter les commandes et prérequis seed.  
- Captures ou logs en cas d'échec.

**LIVRABLE**  
`docs/sync-e2e-checklist.md` + résultats.

**VALIDATION**  
- [ ] 5 parcours passent en dev  
- [x] 5 parcours passent en staging/prod (smoke API VPS 2026-06-10, voir `docs/sync-e2e-checklist.md`)

---

### PROMPT 8.2 — Revue sécurité SSO & returnUrl

**RÔLE**  
Tu es ingénieur sécurité applicative.

**CONTEXTE**  
Le SSO et returnUrl sont des surfaces d'attaque (open redirect, fixation session).

**RÉFÉRENCES**  
- `abonnement/lib/returnUrl.ts`  
- Routes auth phases 1–3

**TÂCHE**  
Audit : open redirect, cookie flags, CSRF login, rate limit, secret rotation.  
Corriger les findings P0/P1 uniquement.

**CONTRAINTES**  
- Diff minimal sur findings.  
- Pas de scope creep.

**LIVRABLE**  
Rapport + correctifs.

**VALIDATION**  
- [x] returnUrl evil.com rejeté  
- [x] Cookies Secure + HttpOnly + SameSite en prod  
- [x] SESSION_SECRET documenté comme obligatoire (`docs/sync-security-audit.md`, `ct/DEPLOY.md`)

---

### PROMPT 8.3 — Mise à jour DEPLOY.md et variables prod

**RÔLE**  
Tu es DevOps.

**CONTEXTE**  
La sync nécessite des variables cohérentes sur le VPS Docker.

**RÉFÉRENCES**  
- `ct/DEPLOY.md`  
- PROMPT 1.3

**TÂCHE**  
Mettre à jour DEPLOY avec :  
- `SESSION_SECRET` partagé next-journal-numerique + abonnement  
- `NEXT_PUBLIC_ABONNEMENT_URL`, `NEXT_PUBLIC_CT_URL`  
- `SSO_SHARED_SECRET` (dev)  
- Cookie `Domain` si applicable  
- Ordre de déploiement (strapi-abonnement-numerique → abonnement → next-journal-numerique)

**LIVRABLE**  
DEPLOY.md section « Synchronisation CT ↔ Abonnement ».

**VALIDATION**  
- [x] `docker compose pull` + restart documenté (`ct/DEPLOY.md` § Synchronisation)  
- [x] Rollback documenté  

---

## Annexe A — Spec returnUrl & SSO (Phase 0.2)

> Spec technique normative pour la synchronisation CT ↔ Abonnement. Référence : [`docs/sync-audit-phase0.md`](docs/sync-audit-phase0.md).

### A.1 Paramètre `returnUrl`

| Règle | Valeur |
|---|---|
| **Nom** | `returnUrl` (query string, camelCase) |
| **Où** | `{ABONNEMENT_BASE}/connexion?returnUrl=...` |
| **Encodage** | `encodeURIComponent` côté émetteur (next-journal-numerique, mobile) |
| **Alias legacy** | `redirect` — réservé aux **chemins internes abonnement** (`/espace-abonne`, `/invitation-organisation/...`). Ne pas l'utiliser pour CT. |
| **Priorité post-login** | 1) `mustChangePassword` → `/changer-mot-de-passe` (ignorer returnUrl) · 2) 2FA en cours · 3) `returnUrl` valide · 4) fallback `/espace-abonne` |

**Construction côté next-journal-numerique** (`buildLoginUrl`) :

```
returnUrl = encodeURIComponent(
  window.location.pathname + window.location.search + window.location.hash
)
// ou URL absolue : origin + path + search + hash
href = `${NEXT_PUBLIC_ABONNEMENT_URL}/connexion?returnUrl=${returnUrl}`
```

### A.2 Formats acceptés & validation (anti open-redirect)

Fonction normative : `validateReturnUrl(raw, { ctBaseUrl, abonnementBaseUrl, env }) → string | null`

| Format entrant | Traitement |
|---|---|
| Chemin relatif `/article/foo?x=1` | Résoudre → `{NEXT_PUBLIC_CT_URL}/article/foo?x=1` |
| URL absolue `https://www.cameroon-tribune.cm/...` | Vérifier hostname ∈ whitelist |
| Vide / absent | `null` → fallback abonnement |

**Rejets obligatoires** (retourner `null` + log warn) :

- Schémas : `javascript:`, `data:`, `vbscript:`, `blob:`
- Hostname hors whitelist
- URL avec credentials (`https://user@host`)
- Double slash protocol-relative `//evil.com`
- Encodages contournement (`%00`, `%2f%2f`, unicode homoglyphs) — normaliser via `decodeURIComponent` une fois puis re-valider
- Chemins internes abonnement passés en `returnUrl` (doivent utiliser `redirect`, pas `returnUrl`)

**Whitelist production** (`ALLOWED_RETURN_ORIGINS`) :

| Origine | Usage |
|---|---|
| `https://www.cameroon-tribune.cm` | CT public (cible domaine) |
| `https://cameroon-tribune.cm` | CT apex |
| `https://abonnement.cameroon-tribune.cm` | Portail abonnement (si sous-domaine dédié) |
| `https://srv1603650.hstgr.cloud:444` | next-journal-numerique VPS actuel |
| `https://srv1603650.hstgr.cloud` | abonnement VPS (:443 implicite) |

**Whitelist développement** :

| Origine | Usage |
|---|---|
| `http://localhost:3000` | next-journal-numerique dev (port par défaut Next) |
| `http://127.0.0.1:3000` | idem |
| `http://localhost:3001` | abonnement dev |
| `http://127.0.0.1:3001` | idem |

Variables de config :

- `NEXT_PUBLIC_CT_URL` — base CT pour résolution chemins relatifs
- `NEXT_PUBLIC_ABONNEMENT_URL` — base abonnement pour liens login
- `ALLOWED_RETURN_ORIGINS` — liste CSV optionnelle (surcharge whitelist)

### A.3 Cookie session unifié : `ct-session`

| Attribut | Production (domaine `*.cameroon-tribune.cm`) | VPS transitoire (ports) | Développement |
|---|---|---|---|
| **Nom** | `ct-session` | `ct-session` | `ct-session` |
| **Émetteur** | **abonnement** Next.js uniquement | abonnement | abonnement |
| **Algorithme** | JWT HS256 (`jose`) — aligné `abonnement/lib/session.ts` | idem | idem |
| **Durée** | 30 jours ; refresh si < 7 j restants | idem | idem |
| **HttpOnly** | `true` | `true` | `true` |
| **Secure** | `true` | `true` | `false` (localhost HTTP) |
| **SameSite** | `Lax` | `Lax` | `Lax` |
| **Path** | `/` | `/` | `/` |
| **Domain** | `.cameroon-tribune.cm` | **non défini** (host-only) | non défini |

**Règle critique VPS** : sur `srv1603650.hstgr.cloud`, CT (`:444`) et abonnement (`:443`) sont des **origines différentes** — un cookie `Domain` ne suffit pas. En phase transitoire VPS : **échange SSO par token court** (§ A.4). En cible prod : héberger CT et abonnement sous le même domaine parent (`www` + `abonnement` sous-domaines) pour activer `Domain=.cameroon-tribune.cm`.

**Secret partagé** : une seule variable `SESSION_SECRET` (≥ 32 caractères), identique sur `abonnement` et `next-journal-numerique`, jamais exposée au client.

**Payload JWT** (inchangé) :

```ts
{ userId, email, accountType: "subscriber" | "admin", role?, mustChangePassword?, organizationId?, organizationRole? }
```

next-journal-numerique **ne crée plus** de cookie session après login ; il **lit** `ct-session` posé par abonnement ou consomme un token SSO (dev/VPS).

### A.4 Stratégie dev & VPS (ports différents) — échange SSO

Quand cookie cross-origin impossible :

```
1. next-journal-numerique redirige → abonnement/connexion?returnUrl=...
2. Login OK → abonnement crée ct-session (host abonnement)
3. abonnement génère token SSO one-time (TTL 60s, HMAC SESSION_SECRET + SSO_SHARED_SECRET)
4. Redirect → next-journal-numerique/api/auth/sso/consume?token=...&returnUrl=... (returnUrl re-validé)
5. next-journal-numerique pose ct-session miroir (même JWT) OU Set-Cookie via réponse redirect
6. Redirect final → returnUrl validé sur next-journal-numerique
```

| Endpoint (à implémenter Phase 1) | Rôle |
|---|---|
| `POST abonnement/api/auth/sso/issue` | Émet token + returnUrl signé (session requise) |
| `GET next-journal-numerique/api/auth/sso/consume` | Valide token, pose `ct-session`, redirect |

Variables : `SSO_SHARED_SECRET` (server-only), `SESSION_SECRET` (partagé).

### A.5 Comportement mobile (`expo-abonnement-numerique`)

| Cas | Comportement post-login |
|---|---|
| `returnUrl` absent | Navigation interne app (`/espace-abonne`) |
| `returnUrl` = chemin CT ou URL whitelist CT | `Linking.openURL(validatedUrl)` — ouvre le **navigateur système** |
| `returnUrl` = URL abonnement interne | Navigation in-app WebView ou `router.replace` si route expo existe |
| Session app | SecureStore inchangé ; **pas de cookie** — headers `X-Account-*` vers Strapi |

Le mobile transmet `returnUrl` à l'écran connexion ; après login Strapi + save SecureStore, si `returnUrl` pointe vers CT public → `Linking.openURL`.

### A.6 Dépréciation `ct_front_session`

| Phase | Action |
|---|---|
| **P1** (Phase 1.2) | next-journal-numerique `GET /api/auth/session` lit d'abord `ct-session`, sinon `ct_front_session` (compat) |
| **P2** (Phase 2–3) | `PremiumLoginModal` et login proxy n'écrivent plus `ct_front_session` ; redirect vers abonnement ou SSO consume |
| **P3** (Phase 3.3) | `POST /api/auth/logout` efface `ct-session` + `ct_front_session` ; appel logout abonnement |
| **P4** | Supprimer `signSession` HMAC, routes login next-journal-numerique dédiées, lecture `ct_front_session` |
| **P5** | Retirer variable / code mort ; durée audit 30j sans cookie legacy en prod |

**Critère de fin** : aucune requête prod ne lit ni n'écrit `ct_front_session`.

### A.7 Matrice environnements

| Env | CT | Abonnement | Mécanisme session CT |
|---|---|---|---|
| **Prod cible** | `www.cameroon-tribune.cm` | `abonnement.cameroon-tribune.cm` | Cookie `ct-session` `Domain=.cameroon-tribune.cm` |
| **VPS actuel** | `:444` | `:443` | SSO token exchange (§ A.4) |
| **Dev local** | `:3000` | `:3001` | SSO token exchange (§ A.4) |

### A.8 Checklist implémentation (référence prompts suivants)

- [ ] `lib/returnUrl.ts` dans abonnement (validate + resolve)
- [ ] `lib/abonnementLinks.ts` dans next-journal-numerique (buildLoginUrl)
- [ ] `LoginPage.tsx` : lire `returnUrl`, valider, redirect post-login
- [ ] `SESSION_SECRET` aligné + documenté `.env.example`
- [ ] Routes SSO issue/consume (dev/VPS)
- [ ] Cookie `Domain` activé uniquement si `COOKIE_DOMAIN=.cameroon-tribune.cm` en prod finale

---

## Annexe B — Ordre d'exécution recommandé

```
0.1 → 0.2 → 1.1 → 1.2 → 1.3 → 2.1 → 2.2 → 2.3
→ 3.1 → 3.2 → 3.3
→ 4.1 → 5.1 → 5.2 → 4.2 → 5.3 → 4.3
→ 6.1 → 6.2 → 6.3 → 6.4
→ 7.1 → 8.1 → 8.2 → 8.3
```

**Chemin critique** : Phase 1 (session) + Phase 2 (returnUrl) + Phase 3 (premium) avant le reste.

---

## Annexe C — Prompt générique (copier pour une sous-tâche non listée)

**RÔLE**  
[Décrire le rôle expert]

**CONTEXTE**  
[Pourquoi cette tâche, dans la sync CT ↔ abonnement]

**RÉFÉRENCES**  
- [Fichiers à lire]
- [Prompts prérequis validés]

**TÂCHE**  
[Une seule action observable]

**CONTRAINTES**  
- Diff minimal  
- Pas d'hallucination : vérifier les fichiers cités  
- Français UI  
- Ne pas commit sauf demande explicite  

**LIVRABLE**  
[Fichiers créés/modifiés listés]

**VALIDATION**  
- [ ] Critère mesurable 1  
- [ ] Critère mesurable 2  

---

*Dernière mise à jour : généré pour le monorepo Cameroon Tribune — synchronisation CT & next-abonnement-numerique.*
