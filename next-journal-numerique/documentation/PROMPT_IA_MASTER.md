# PROMPT IA MASTER
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-IA-001  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document vivant — mettre à jour à chaque évolution de la stack  
**Destinataires** : Développeurs, IA assistants (Claude Code, Copilot, Cursor, GPT-4)

> Ce document centralise les prompts prêts à l'emploi pour générer du code cohérent avec la plateforme CT.  
> Chaque prompt inclut le **contexte projet**, les **contraintes de stack**, et les **patterns à respecter**.

---

## TABLE DES MATIÈRES

1. [Bloc de contexte universel](#1-bloc-de-contexte-universel)
2. [Frontend — Next.js / CT éditorial](#2-frontend--nextjs--ct-éditorial)
3. [Backend — Strapi v5 / strapi-journal-numerique](#3-backend--strapi-v5--strapi-journal-numerique)
4. [Système d'abonnement — Next.js + Strapi](#4-système-dabonnement--nextjs--strapi)
5. [Application mobile — Expo / React Native](#5-application-mobile--expo--react-native)
6. [Base de données — MySQL / PostgreSQL](#6-base-de-données--mysql--postgresql)
7. [Infrastructure & DevOps](#7-infrastructure--devops)
8. [Sécurité & authentification](#8-sécurité--authentification)
9. [Prompts de diagnostic et débogage](#9-prompts-de-diagnostic-et-débogage)
10. [Variables de substitution](#10-variables-de-substitution)

---

## 1. BLOC DE CONTEXTE UNIVERSEL

Copiez ce bloc **au début de tout prompt** pour donner à l'IA le contexte complet du projet.

```
=== CONTEXTE PROJET — CT-DIGITAL-2026 ===

Tu travailles sur la plateforme numérique Cameroon Tribune (SOPECAM), composée de 5 apps :

1. next-journal-numerique (Next.js 16.2.6 + React 19 + Tailwind v4 + Framer Motion 12)
   → Site éditorial public. App Router. Composants serveur par défaut.
   → Tailwind v4 : pas de fichier tailwind.config — tokens via @theme inline dans globals.css
   → Radix UI + shadcn/ui (55 composants). Lucide React pour les icônes.
   → Données depuis strapi-journal-numerique via API REST Strapi (token côté serveur dans les Server Components)
   → Identité visuelle : rubriques dans lib/rubricConfig.ts (8 rubriques, couleurs, animations)

2. strapi-journal-numerique (Strapi v5.46.0 + MySQL 8.0)
   → CMS éditorial. 21 content types. Draft/publish uniquement sur Article.
   → documentId (UUID string) remplace l'integer id dans Strapi v5
   → Tous les controllers/services utilisent les factories par défaut de Strapi
   → API publique : tous les content types en lecture (find/findOne) sans auth

3. abonnement (Next.js 16 + PostgreSQL via Strapi strapi-abonnement-numerique)
   → Portail abonné. App Router. Authentification JWT custom (pas NextAuth).
   → Cookie httpOnly "ct-session" contenant un JWT HS256, expiry 30 jours
   → Session stockée dans lib/session.ts via jose (JWT edge-compatible)
   → Headers X-Account-Id et X-Account-Type propagés vers le back

4. strapi-abonnement-numerique (Strapi v5 + PostgreSQL)
   → CMS abonnements. Middlewares custom : global::auth-check + global::rate-limit
   → Passwords : bcrypt cost 12. Historique 3 derniers hashes dans passwordHistoryHashes (json)
   → Politique mot de passe : 8+ chars, 1 majuscule, 1 chiffre (assertPasswordPolicy)
   → mustChangePassword flag sur le subscriber + dans le payload JWT

5. expo-abonnement-numerique (React Native + Expo SDK 52 + Expo Router)
   → Application mobile abonnée. iOS + Android.
   → UI dans components/ct-ui (Button, Card, Hero, Screen)
   → Thème dans constants/theme.ts (Colors, Spacing, Radius)
   → Contexte global via contexts/app-context.tsx

Infrastructure : VPS Hostinger srv1603650.hstgr.cloud, Docker Compose, Nginx reverse proxy
Réseau Docker : journal-numerique-net (bridge), MySQL/Postgres jamais exposés à l'extérieur
SSL : Let's Encrypt via certbot
Déploiement : build Docker local puis docker compose up -d

CONTRAINTES ABSOLUES :
- Strapi v5 : utiliser documentId (string), pas id (integer)
- Tailwind v4 : pas de tailwind.config.js, tokens CSS dans globals.css
- Server Components par défaut dans Next.js — "use client" uniquement si interactivité requise
- Passwords : TOUJOURS bcrypt cost 12, JAMAIS stocker en clair
- Pas de SQL brut — toujours passer par l'ORM Strapi (entity service)
=== FIN CONTEXTE ===
```

---

## 2. FRONTEND — NEXT.JS / CT ÉDITORIAL

### 2.1 Créer une nouvelle page (Server Component)

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée une nouvelle page Next.js App Router pour {{NOM_PAGE}}.

Spécifications :
- Chemin : app/{{CHEMIN}}/page.tsx
- Composant serveur (pas de "use client")
- Données depuis Strapi strapi-journal-numerique via fetch() avec le token STRAPI_JOURNAL_NUMERIQUE_API_TOKEN (variable d'env serveur)
- URL Strapi : process.env.NEXT_PUBLIC_STRAPI_URL (ex: https://srv1603650.hstgr.cloud:1338)
- Utiliser documentId dans les appels API (Strapi v5)
- Gestion des erreurs : notFound() si 404, error boundary si erreur serveur
- Metadata dynamique avec generateMetadata()
- Style : Tailwind CSS v4 (tokens via var(--color-*) définis dans globals.css)
- Respect de la charte CT : couleurs primaires #0A8A43 (vert), #F21F26 (rouge), #1FA9E1 (bleu)

Contenu de la page :
{{DESCRIPTION_CONTENU}}

Composants déjà disponibles à réutiliser :
- components/Header.tsx, components/Footer.tsx
- components/ui/* (shadcn/ui — Dialog, Badge, Tabs, Accordion, etc.)
- src-pages/* si la page a une version client
```

### 2.2 Créer un composant React réutilisable

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée un composant React TypeScript pour {{NOM_COMPOSANT}}.

Spécifications :
- Fichier : components/{{NOM_COMPOSANT}}.tsx
- "use client" uniquement si nécessaire (interactions, état, useEffect)
- Props typées avec une interface TypeScript explicite
- Style : Tailwind CSS v4 uniquement (pas de style inline)
- Si animations : Framer Motion 12 (motion.div, variants, AnimatePresence)
- Icônes : Lucide React
- Accessible : aria-label, rôles ARIA si pertinent

Description du composant :
{{DESCRIPTION}}

Props attendues :
{{LISTE_PROPS}}

Comportement :
{{COMPORTEMENT}}
```

### 2.3 Créer un hook de données Strapi

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée un hook React personnalisé pour récupérer {{NOM_RESSOURCE}} depuis Strapi strapi-journal-numerique.

Spécifications :
- Fichier : lib/hooks.ts (ajouter à la liste existante)
- SWR ou fetch natif selon le contexte (SWR pour client, fetch pour server)
- URL de base : process.env.NEXT_PUBLIC_STRAPI_URL + "/api/{{ENDPOINT}}"
- Headers : Authorization: Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}
- Strapi v5 : réponse dans data.data (tableau) ou data.data (objet unique)
- Pagination : defaultLimit 25, maxLimit 100 (paramètre pagination[limit])
- Typage TypeScript complet des réponses

Content type cible : {{NOM_CONTENT_TYPE}}
Champs à récupérer : {{CHAMPS}}
Filtres nécessaires : {{FILTRES}}
Population (relations) : {{POPULATE}}
```

### 2.4 Créer une animation Framer Motion

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée une animation Framer Motion 12 pour {{ELEMENT}}.

Contraintes :
- Respecter prefers-reduced-motion (useReducedMotion hook)
- Utiliser variants pour les états (hidden / visible / exit)
- Stagger pour les listes : staggerChildren: 0.08
- Durées : rapide 0.15s, normale 0.25s, lente 0.4s
- Easing recommandé : [0.25, 0.46, 0.45, 0.94] (ease-out smooth)
- Pas d'animations layout shift (éviter width/height animés)

Type d'animation : {{TYPE}} (fade-in / slide-up / stagger-list / page-transition / hover-card)
Élément concerné : {{DESCRIPTION_ELEMENT}}
```

### 2.5 Configurer une nouvelle rubrique

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Ajoute une nouvelle entrée dans lib/rubricConfig.ts pour la rubrique "{{NOM_RUBRIQUE}}".

Structure existante de rubricConfig :
- slug : identifiant URL (kebab-case)
- label : nom affiché
- color : couleur principale (hex)
- bgColor : couleur de fond claire
- textColor : couleur de texte
- heroVariant : style de la page rubrique (default | featured | minimal)
- animationStyle : style d'animation (stagger | fade | slide)
- icon : composant Lucide React

Paramètres pour {{NOM_RUBRIQUE}} :
- Couleur souhaitée : {{COULEUR}}
- Style visuel : {{STYLE}}
- Articles associés dans Strapi : rubric.slug === "{{SLUG}}"
```

---

## 3. BACKEND — STRAPI V5 / strapi-journal-numerique

### 3.1 Créer un nouveau content type

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée un nouveau content type Strapi v5 pour {{NOM_CONTENT_TYPE}} dans strapi-journal-numerique.

Fichiers à générer :
1. src/api/{{kebab-name}}/content-types/{{kebab-name}}/schema.json
2. src/api/{{kebab-name}}/controllers/{{kebab-name}}.ts
3. src/api/{{kebab-name}}/services/{{kebab-name}}.ts
4. src/api/{{kebab-name}}/routes/{{kebab-name}}.ts

Règles Strapi v5 :
- kind: "collectionType" ou "singleType"
- draftAndPublish: false (sauf si justifié — seul Article l'utilise actuellement)
- Les controllers/services/routes utilisent les factories Strapi par défaut :
  controllers: { "api::name.name": createCoreController("api::name.name") }
  services: { "api::name.name": createCoreService("api::name.name") }
  routes: { "api::name.name": createCoreRouter("api::name.name") }
- Pas de logique custom sauf si explicitement demandé
- Types disponibles : string, text, richtext, email, integer, biginteger, decimal,
  boolean, date, datetime, uid, enumeration, json, media, relation, dynamiczone

Description du content type :
{{DESCRIPTION}}

Champs :
{{LISTE_CHAMPS}}

Relations :
{{RELATIONS}}
```

### 3.2 Ajouter une route custom à un content type existant

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Ajoute une route custom à l'API Strapi {{NOM_API}} dans strapi-journal-numerique.

Fichier à modifier : src/api/{{kebab-name}}/routes/{{kebab-name}}.ts

Structure Strapi v5 pour route custom :
```typescript
import { factories } from "@strapi/strapi";

export default factories.createCoreRouter("api::{{name}}.{{name}}", {
  config: {
    find: { middlewares: [] },
    findOne: { middlewares: [] },
  },
});
```

Ou routes entièrement custom :
```typescript
export default {
  routes: [
    {
      method: "GET",
      path: "/{{path}}",
      handler: "{{name}}.{{action}}",
      config: { auth: false },
    },
  ],
};
```

Route à ajouter :
- Méthode : {{METHOD}}
- Path : {{PATH}}
- Handler : {{HANDLER}}
- Auth requise : {{OUI/NON}}
- Description : {{DESCRIPTION}}
```

### 3.3 Créer un middleware Strapi

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée un middleware Strapi v5 pour strapi-journal-numerique.

Référence : les middlewares existants dans strapi-abonnement-numerique :
- src/middlewares/auth-check.ts → valide X-Account-Id + X-Account-Type
- src/middlewares/rate-limit.ts → 10 req/15min par IP+path, Map en mémoire

Fichier : src/middlewares/{{nom-middleware}}.ts

Structure Strapi v5 middleware :
```typescript
import type { Core } from "@strapi/strapi";

export default (config, { strapi }: { strapi: Core.Strapi }) => {
  return async (ctx, next) => {
    // logique avant
    await next();
    // logique après
  };
};
```

Enregistrement dans config/middlewares.ts :
```typescript
{
  name: "global::{{nom-middleware}}",
  config: { /* options */ },
}
```

But du middleware : {{DESCRIPTION}}
Paths concernés : {{PATHS}}
```

### 3.4 Créer un seed de données

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée un script de seed pour strapi-journal-numerique peuplant {{NOM_CONTENT_TYPE}}.

Référence : src/index.ts méthode register() ou un fichier src/seed/{{name}}.ts

Contraintes Strapi v5 :
- Utiliser strapi.documents("api::{{name}}.{{name}}").create({ data: {...} })
  (PAS strapi.entityService — déprécié en v5)
- Ne pas re-créer si l'entrée existe déjà (vérifier avant d'insérer)
- Utiliser publishedAt: new Date() pour publier immédiatement (si draftAndPublish)
- Tracer les opérations avec strapi.log.info()

Données à insérer :
{{DONNÉES_SEED}}
```

---

## 4. SYSTÈME D'ABONNEMENT — NEXT.JS + STRAPI

### 4.1 Créer une route API Next.js (strapi-abonnement-numerique)

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée une route API Next.js pour le portail abonnement.

Fichier : abonnement/app/api/{{chemin}}/route.ts

Patterns obligatoires :
1. Récupérer la session : import { getSession } from "@/lib/session"
   const session = await getSession(request)
   if (!session) return Response.json({ error: "Non autorisé" }, { status: 401 })

2. Appels vers strapi-abonnement-numerique (Strapi) :
   const res = await fetch(`${process.env.NEXT_PUBLIC_STRAPI_URL}/api/{{endpoint}}`, {
     headers: {
       Authorization: `Bearer ${process.env.STRAPI_API_TOKEN}`,
       "X-Account-Id": String(session.id),
       "X-Account-Type": session.accountType,
       "Content-Type": "application/json",
     },
     body: JSON.stringify({ data: { ... } }),
   })

3. Réponses standardisées :
   Succès : Response.json({ ok: true, data: ... })
   Erreur : Response.json({ ok: false, error: "Message" }, { status: XXX })

4. Validation des inputs avec Zod avant tout traitement

Route à créer :
- Méthode(s) : {{METHODS}}
- Endpoint Strapi appelé : {{STRAPI_ENDPOINT}}
- Session requise : {{OUI/NON}}
- Description : {{DESCRIPTION}}
- Validation : {{RÈGLES_VALIDATION}}
```

### 4.2 Créer un service strapi-abonnement-numerique (Strapi)

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée un service custom Strapi v5 dans strapi-abonnement-numerique pour {{NOM_FONCTIONNALITE}}.

Fichier : strapi-abonnement-numerique/src/api/{{name}}/services/{{name}}.ts

Patterns du projet :
- bcrypt : import bcrypt from "bcryptjs"; bcrypt.hash(password, 12)
- Récupérer un subscriber : 
  const results = await strapi.documents("api::subscriber.subscriber").findMany({
    filters: { email }, populate: ["*"]
  })
- Mettre à jour un subscriber :
  await strapi.documents("api::subscriber.subscriber").update({
    documentId: sub.documentId,
    data: { ... }
  })
- assertPasswordPolicy(password): vérifie 8+ chars, 1 maj, 1 chiffre — lancer Error si KO
- assertNotRecentlyUsed(password, passwordHistoryHashes): vérifie contre les 3 derniers hashes
- Emails : strapi.plugins["email"].services.email.send({ to, subject, html })

Fonctionnalité à implémenter :
{{DESCRIPTION_FONCTIONNALITE}}
```

### 4.3 Créer une page abonné Next.js

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée une page dans le portail abonné (app abonnement).

Fichier : abonnement/app/{{chemin}}/page.tsx

Patterns obligatoires :
1. Vérification de session côté serveur :
   import { getSession } from "@/lib/session"
   const session = await getSession()
   if (!session) redirect("/connexion")
   if (session.mustChangePassword) redirect("/changer-mot-de-passe")

2. Fetch des données côté serveur :
   const res = await fetch(`${process.env.NEXT_PUBLIC_STRAPI_URL}/api/...`, {
     headers: { Authorization: `Bearer ${process.env.STRAPI_API_TOKEN}` }
   })

3. Structure standard d'une page abonné :
   - PageHeader avec titre et bouton retour
   - Sections Card pour chaque bloc d'information
   - Actions via des Server Actions ou des route handlers

Page à créer :
{{DESCRIPTION_PAGE}}
Données affichées : {{DONNÉES}}
Actions disponibles : {{ACTIONS}}
```

---

## 5. APPLICATION MOBILE — EXPO / REACT NATIVE

### 5.1 Créer un écran mobile (screen)

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée un nouvel écran pour l'application mobile expo-abonnement-numerique.

Fichier : expo-abonnement-numerique/app/{{chemin}}.tsx (ou {{chemin}}/index.tsx)

Composants UI disponibles (components/ct-ui) :
- <Screen> → conteneur scrollable avec padding
- <Card> → carte avec ombre et padding
- <Hero title="" subtitle="" /> → en-tête de section
- <Button label="" onPress={} loading={} disabled={} />
- <PageHeader title="" back /> → barre de navigation

Thème (constants/theme.ts) :
- Colors.bg, Colors.text, Colors.textMuted, Colors.primary, Colors.accent
- Colors.border, Colors.surfaceMuted, Colors.success, Colors.error
- Spacing.xs/sm/md/lg/xl, Radius.sm/md/lg
- Icônes : @expo/vector-icons (Ionicons)

Contexte global (contexts/app-context.tsx) :
- const { user, login, logout, changePassword, resetPassword } = useApp()

Navigation (Expo Router) :
- useRouter() → router.push("/chemin"), router.replace("/chemin"), router.back()
- useLocalSearchParams<{ param?: string }>() pour les paramètres

Écran à créer :
{{DESCRIPTION_ECRAN}}
Données affichées : {{DONNÉES}}
Actions : {{ACTIONS}}
```

### 5.2 Ajouter une fonctionnalité au contexte global

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Ajoute la fonction {{NOM_FONCTION}} au contexte global de l'application mobile.

Fichier : expo-abonnement-numerique/contexts/app-context.tsx

Patterns existants :
- Les fonctions font des appels fetch vers le strapi-abonnement-numerique
- URL de base : process.env.EXPO_PUBLIC_API_URL
- Headers standard : { "Content-Type": "application/json" }
- Pour les endpoints authentifiés : inclure le token depuis le state/storage
- Retourner un objet { ok: boolean, error?: string, data?: any }
- Gestion des erreurs : try/catch, setError dans le state

Fonction à ajouter :
- Nom : {{NOM_FONCTION}}
- Paramètres : {{PARAMETRES}}
- Endpoint appelé : {{ENDPOINT}}
- Méthode HTTP : {{METHOD}}
- Corps de la requête : {{BODY}}
- Retour attendu : {{RETOUR}}
```

### 5.3 Créer un composant UI mobile réutilisable

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée un composant UI React Native pour l'application mobile.

Fichier : expo-abonnement-numerique/components/{{NomComposant}}.tsx

Contraintes React Native :
- Pas de div/span → View, Text, Pressable, ScrollView
- Styles via StyleSheet.create() uniquement
- Pas de Tailwind CSS — utiliser le thème Colors/Spacing/Radius
- Icônes : Ionicons de @expo/vector-icons
- Animations : React Native Animated API ou react-native-reanimated

Props interface TypeScript obligatoire.

Composant à créer :
{{DESCRIPTION}}
Props : {{PROPS}}
États internes : {{ETATS}}
```

---

## 6. BASE DE DONNÉES — MYSQL / POSTGRESQL

### 6.1 Écrire une requête SQL d'analyse

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Écris une requête SQL pour {{OBJECTIF}}.

Base de données : {{MYSQL_strapi-journal-numerique | POSTGRES_abonnement}}
ORM : Strapi v5 (Knex sous le capot)

Tables MySQL strapi-journal-numerique (générées par Strapi) :
- articles, articles_localizations (i18n), upload_files (médias)
- rubriques, authors, categories, kiosque_editions
- government_personalities, government_mandates, government_functions, government_events
- personalities, jobs, multimedia_items, fact_checks, tenders
- ad_packages, subscription_plans, promo_codes, institutional_pages
- breaking_news_s (single type), globals_s (single type), abouts_s (single type)

Tables PostgreSQL strapi-abonnement-numerique :
- subscribers (email, password, passwordHistoryHashes, failedLoginAttempts,
  lockedUntil, defaultPasswordHash, mustChangePassword, resetToken, 
  resetTokenExpiry, accountStatus, subscription, expiry, isActive, deletedAt)
- password_resets (tokenHash, method, status, expiresAt, usedAt,
  createdByAdmin, createdByAdminEmail, createdByAdminName)
- blacklists, renewal_intents, subscription_plans

Note : Dans Strapi v5, les tables ont un champ document_id (UUID) en plus de l'id (integer).

Requête à écrire :
{{DESCRIPTION_REQUETE}}
Filtres : {{FILTRES}}
Jointures nécessaires : {{JOINS}}
```

### 6.2 Ajouter un champ à un content type existant

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Ajoute le champ {{NOM_CHAMP}} au content type {{NOM_CT}} dans {{strapi-journal-numerique | strapi-abonnement-numerique}}.

Fichier à modifier : src/api/{{kebab-name}}/content-types/{{kebab-name}}/schema.json

Types de champs Strapi v5 disponibles :
  string, text, richtext, email, password, integer, biginteger, float, decimal,
  boolean, date, datetime, time, uid, enumeration, json, media, relation,
  dynamiczone, blocks, component

Propriétés importantes :
- "required": true/false
- "private": true (champ exclu des réponses API publiques — pour passwords, tokens)
- "unique": true
- "default": valeur par défaut
- "minLength"/"maxLength" pour strings
- "min"/"max" pour numbers

Champ à ajouter :
- Nom : {{NOM_CHAMP}}
- Type : {{TYPE}}
- Obligatoire : {{OUI/NON}}
- Privé : {{OUI/NON}}
- Valeur par défaut : {{DEFAUT}}
- Description : {{DESCRIPTION}}

Attention : Après modification du schema.json, redémarrer Strapi pour que la migration
soit appliquée automatiquement (Strapi v5 migrate à chaud).
```

---

## 7. INFRASTRUCTURE & DEVOPS

### 7.1 Modifier la configuration Docker Compose

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Modifie le docker-compose.yml de /opt/ct/ pour {{OBJECTIF}}.

Architecture actuelle :
- Réseau : journal-numerique-net (bridge interne)
- Services : nginx, next-journal-numerique, strapi-journal-numerique, mysql, nextjs, strapi, postgres
- Ports exposés : 80 (nginx), 443 (abonnement), 444 (CT), 1337 (back-abonnt), 1338 (strapi-journal-numerique)
- Volumes nommés : mysql_data, strapi_journal_numerique_uploads, postgres_data, strapi_uploads
- Toutes les variables sensibles dans /opt/ct/.env

Règles de sécurité :
- MySQL et Postgres ne doivent JAMAIS exposer de port vers l'extérieur
- Toutes les variables sensibles dans .env (jamais en dur dans docker-compose.yml)
- restart: unless-stopped sur tous les services applicatifs
- Les Strapi doivent attendre que leur BDD soit healthy avant de démarrer

Modification souhaitée :
{{DESCRIPTION_MODIFICATION}}
```

### 7.2 Créer un script de déploiement

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Crée un script bash de déploiement pour {{SERVICE}} sur le VPS.

Informations VPS :
- Hôte : srv1603650.hstgr.cloud
- Répertoire : /opt/ct/
- Repos sources : /tmp/strapi-journal-numerique, /tmp/next-journal-numerique, /tmp/strapi-abonnement-numerique, /tmp/next-abonnement-numerique
- Réseau : journal-numerique-net (interne)

Pattern de déploiement d'un service :
1. cd /tmp/{{repo}} && git pull
2. docker build -t {{image}}:latest . (avec --build-arg si NEXT_PUBLIC_* requis)
3. cd /opt/ct && docker compose up -d --no-deps {{service}}
4. docker compose restart nginx  # OBLIGATOIRE — IP Docker change à chaque recréation
5. docker image prune -f

⚠️  docker compose restart nginx est OBLIGATOIRE après chaque recréation de container
   car Nginx met en cache les IPs DNS Docker — sans restart → 502 Bad Gateway

Script à créer pour : {{SERVICE(S)}}
```

---

## 8. SÉCURITÉ & AUTHENTIFICATION

### 8.1 Implémenter un nouveau flux d'authentification

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Implémente {{NOM_FLUX}} dans le système d'abonnement.

Architecture d'authentification actuelle :
- JWT HS256 signé avec JWT_SECRET, expiry 30 jours
- Stocké dans cookie httpOnly "ct-session" (Secure, SameSite:Lax)
- Payload JWT : { id, email, name, accountType, mustChangePassword, ... }
- Session lue côté serveur : getSession() depuis lib/session.ts (jose library)
- Token invalidé côté client : DELETE /api/auth/logout (clear cookie)

Sécurité mot de passe :
- bcrypt.hash(password, 12) pour le stockage
- bcrypt.compare(input, stored) pour la vérification
- assertPasswordPolicy(p): p.length >= 8, /[A-Z]/.test(p), /\d/.test(p)
- assertNotRecentlyUsed(p, hashes): compare contre les 3 derniers hashes
- Après succès : mettre à jour passwordHistoryHashes (garder 3 derniers)

Rate limiting (strapi-abonnement-numerique uniquement) :
- global::rate-limit middleware : 10 req / 15 min / IP+path
- Store en mémoire (Map) — perdu au redémarrage
- Appliqué sur 14 endpoints sensibles définis dans config/middlewares.ts

Flux à implémenter :
{{DESCRIPTION_FLUX}}
Endpoints impliqués : {{ENDPOINTS}}
```

### 8.2 Ajouter une validation de sécurité

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Ajoute une validation de sécurité pour {{QUOI}} dans {{OÙ}}.

Checklist de sécurité obligatoire :
□ Inputs validés avec Zod avant tout traitement
□ Pas de SQL brut (utiliser l'ORM Strapi)
□ Paramètres URL et query string assainis (parseInt, trim, etc.)
□ Erreurs génériques vers le client (pas de stack trace)
□ Logging des tentatives suspectes (strapi.log.warn)
□ Headers de sécurité via Nginx (déjà configurés)
□ Pas de secret dans les logs
□ Rate limiting sur les endpoints sensibles

Validation à ajouter :
{{DESCRIPTION}}
```

---

## 9. PROMPTS DE DIAGNOSTIC ET DÉBOGAGE

### 9.1 Analyser un bug

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Analyse et corrige le bug suivant dans {{FICHIER / SERVICE}}.

Symptôme : {{DESCRIPTION_BUG}}

Comportement attendu : {{COMPORTEMENT_ATTENDU}}
Comportement observé : {{COMPORTEMENT_OBSERVE}}

Logs pertinents :
{{COLLER_LES_LOGS}}

Code concerné :
{{COLLER_LE_CODE}}

Points à vérifier en priorité :
1. Strapi v5 : est-ce qu'on utilise documentId (string) et non id (integer) ?
2. Tailwind v4 : les classes correspondent-elles aux tokens définis dans globals.css ?
3. Server Component : est-ce qu'on utilise des hooks (useState, useEffect) sans "use client" ?
4. Headers X-Account-Id/X-Account-Type : sont-ils transmis aux appels Strapi ?
5. Cookie session : est-il httpOnly ? SameSite correct ?
```

### 9.2 Optimiser les performances

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Optimise les performances de {{COMPOSANT / PAGE / ENDPOINT}}.

Contexte de performance :
- Next.js : préférer les Server Components (pas de JS côté client)
- Strapi v5 : utiliser les champs populate sélectifs (éviter populate: "*")
- Images : next/image avec sizes et priority sur les images above-the-fold
- Pagination : defaultLimit 25, ne jamais fetch plus de 100 entrées en une fois
- Cache Next.js : revalidate: 3600 pour les pages éditoriales peu changeantes
- Mobile : éviter les re-renders inutiles avec useMemo/useCallback

Code à optimiser :
{{CODE}}
```

### 9.3 Revue de code sécurité

```
=== CONTEXTE PROJET === [coller le bloc section 1]

Fais une revue de sécurité du code suivant.

Vérifier spécifiquement :
□ Injection SQL / NoSQL (utilisation ORM ?)
□ XSS (dangerouslySetInnerHTML ? sanitisation HTML ?)
□ CSRF (cookie SameSite ? tokens ?)
□ Secrets exposés (variables d'env dans le code client ?)
□ Mots de passe en clair (bcrypt utilisé ?)
□ Tokens de réinitialisation (stockés hachés ? expiry ?)
□ Rate limiting sur les endpoints sensibles ?
□ Validation des inputs (Zod ? types TypeScript ?)
□ Logs sans données sensibles ?
□ Erreurs sans stack trace vers le client ?

Code à auditer :
{{CODE}}
```

---

## 10. VARIABLES DE SUBSTITUTION

Liste de toutes les variables `{{...}}` utilisées dans ce document.

| Variable | Description | Exemples |
|---|---|---|
| `{{NOM_PAGE}}` | Nom de la page Next.js | `ArticleDetailed`, `KiosquePdf` |
| `{{CHEMIN}}` | Chemin du fichier dans app/ | `articles/[slug]`, `kiosque/archives` |
| `{{NOM_COMPOSANT}}` | Nom du composant React | `ArticleCard`, `AuthorBio` |
| `{{NOM_CONTENT_TYPE}}` | Nom du content type Strapi | `Article`, `KiosqueEdition` |
| `{{ENDPOINT}}` | Endpoint Strapi | `articles`, `kiosque-editions` |
| `{{DESCRIPTION}}` | Description fonctionnelle | Texte libre |
| `{{LISTE_PROPS}}` | Props TypeScript | `title: string; isPremium: boolean` |
| `{{COMPORTEMENT}}` | Comportement attendu | Texte libre |
| `{{NOM_RESSOURCE}}` | Ressource API ciblée | `articles`, `subscribers` |
| `{{CHAMPS}}` | Champs à récupérer | `title, slug, isPremium, author` |
| `{{FILTRES}}` | Filtres Strapi | `filters[isPremium][$eq]=true` |
| `{{POPULATE}}` | Relations à peupler | `author, rubric, cover` |
| `{{METHOD}}` | Méthode HTTP | `GET`, `POST`, `PUT`, `DELETE` |
| `{{PATH}}` | Chemin de route | `/subscribers/:id/renew` |
| `{{HANDLER}}` | Nom du handler Strapi | `subscriber.renew` |
| `{{NOM_FLUX}}` | Nom du flux auth | `Login 2FA`, `Reset par code` |
| `{{NOM_CHAMP}}` | Nom du champ BDD | `lastLoginAt`, `subscriptionTier` |
| `{{TYPE}}` | Type de champ Strapi | `datetime`, `boolean`, `json` |
| `{{SERVICE(S)}}` | Service(s) Docker | `strapi-journal-numerique next-journal-numerique` |
| `{{DONNÉES_SEED}}` | Données JSON pour le seed | `[{ title: "...", slug: "..." }]` |
| `{{NOM_FONCTION}}` | Nom de la fonction/méthode | `subscribeToNewsletter` |
| `{{PARAMETRES}}` | Signature de la fonction | `email: string, planId: number` |
| `{{RETOUR}}` | Type de retour | `{ ok: boolean; error?: string }` |
| `{{OBJECTIF}}` | Objectif de la tâche | Texte libre |

---

## ANNEXE — SNIPPETS DE RÉFÉRENCE RAPIDE

### Appel Strapi v5 (Next.js Server Component)

```typescript
// fetch côté serveur — token non exposé au client
const res = await fetch(
  `${process.env.NEXT_PUBLIC_STRAPI_URL}/api/articles?` +
  `populate[0]=author&populate[1]=rubric&populate[2]=cover&` +
  `filters[isPremium][$eq]=true&pagination[limit]=25`,
  {
    headers: { Authorization: `Bearer ${process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}` },
    next: { revalidate: 3600 },
  }
);
const { data } = await res.json();
// data[i].documentId (string UUID) — PAS data[i].id
```

### Session abonné (Next.js route handler)

```typescript
import { getSession } from "@/lib/session";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return Response.json({ error: "Non autorisé" }, { status: 401 });
  if (session.mustChangePassword)
    return Response.json({ error: "Changement de mot de passe requis" }, { status: 403 });
  // ...
}
```

### Écran mobile standard

```typescript
import { View } from "react-native";
import { Button, Card, Hero, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";

export default function MonEcran() {
  const { user } = useApp();
  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Titre" back />
      <Screen>
        <Hero title="Titre" subtitle="Sous-titre descriptif." />
        <Card>
          {/* contenu */}
          <Button label="Action" onPress={() => {}} />
        </Card>
      </Screen>
    </View>
  );
}
```

### Middleware Strapi v5 (strapi-abonnement-numerique pattern)

```typescript
export default (_config, { strapi }) => async (ctx, next) => {
  const accountId = ctx.request.headers["x-account-id"];
  if (!accountId) return ctx.unauthorized("X-Account-Id manquant");

  const [sub] = await strapi.documents("api::subscriber.subscriber").findMany({
    filters: { id: parseInt(accountId), deletedAt: { $null: true }, isActive: true },
  });
  if (!sub) return ctx.forbidden("Compte introuvable ou inactif");

  ctx.state.subscriber = sub;
  await next();
};
```

---

*CT-DOC-IA-001 — Prompt IA Master — Mai 2026*  
*À mettre à jour à chaque évolution de stack (version Next.js, Strapi, Expo, Tailwind)*
