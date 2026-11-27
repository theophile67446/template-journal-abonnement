# CONTEXT IA — next-journal-numerique
# CT-DIGITAL-2026 — Site éditorial Cameroon Tribune

## PROJET
Application Next.js — site éditorial public de Cameroon Tribune (SOPECAM).
Sert tous les lecteurs (abonnés et visiteurs). Données depuis strapi-journal-numerique via Strapi v5 REST API.

## STACK
- Next.js 16.2.6 — App Router, Server Components, SSR/SSG
- React 19.2.4 + TypeScript 5
- Tailwind CSS v4 — @theme inline dans app/globals.css (PAS de tailwind.config.js)
- Framer Motion 12 — animations, transitions
- Radix UI + shadcn/ui — 55 composants dans components/ui/
- Lucide React — icônes SVG
- Strapi v5.46.0 REST API (strapi-journal-numerique) — données éditoriales
- MySQL 8.0 (via Strapi, jamais en accès direct)

## ARCHITECTURE
```
app/                → Routes Next.js (Server Components par défaut)
  layout.tsx        → RootLayout : Header + Footer + Providers
  page.tsx          → Accueil
  [rubrique]/       → Pages rubriques dynamiques
  articles/[slug]/  → Pages article
  kiosque/          → Kiosque PDF + archives
  search/           → Recherche
src-pages/          → Composants page côté client (logique UI)
components/
  Header.tsx        → Navigation 3 niveaux
  Footer.tsx        → 5 colonnes, fond #101820
  ArticleCard.tsx   → 3 variantes : default, featured, compact
  ui/               → shadcn/ui (Dialog, Badge, Tabs, Accordion...)
lib/
  rubricConfig.ts   → 8 rubriques : couleurs, héros, animations
  hooks.ts          → useArticles, useRubric, useEditions...
  utils.ts
```

## CONVENTIONS ABSOLUES

### Tailwind v4
- JAMAIS de tailwind.config.js — les tokens sont dans app/globals.css sous @theme inline
- Tokens disponibles : var(--color-ct-green), var(--color-ct-red), var(--color-ct-blue)...
- Classes Tailwind générées depuis ces tokens : bg-ct-green, text-ct-red, etc.

### Next.js App Router
- Server Components PAR DÉFAUT — ajouter "use client" uniquement si hooks/état/effets requis
- fetch() dans les Server Components avec Authorization: Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}
- STRAPI_JOURNAL_NUMERIQUE_API_TOKEN est une variable serveur uniquement — ne jamais l'exposer au client
- Utiliser next: { revalidate: 3600 } pour le cache des pages éditoriales
- notFound() si 404 Strapi, generateMetadata() pour les SEO dynamiques

### Strapi v5
- TOUJOURS utiliser documentId (UUID string) — PAS id (integer)
- Réponse API : data.data[] ou data.data + data.meta.pagination
- URL de base : process.env.NEXT_PUBLIC_STRAPI_URL (ex: https://srv1603650.hstgr.cloud:1338)
- Populate sélectif : populate[0]=author&populate[1]=rubric (jamais populate=*)

## IDENTITÉ VISUELLE
Couleurs (définies dans globals.css) :
- #0A8A43  CT Green (primaire)
- #F21F26  CT Red (alerte, breaking)
- #1FA9E1  CT Blue (international, économie)
- #E8C21A  CT Yellow (premium, culture)
- #1D2939  CT Anthracite (texte, header fond)
- #F8F8F5  CT Cream (fond article)

Typographie :
- Inter : UI, navigation, métadonnées
- Merriweather : corps des articles (.prose-ct, 18px, line-height 1.75)

Rubriques (lib/rubricConfig.ts) — 8 rubriques avec couleur, heroVariant, animationStyle :
Politique (#0A8A43), Économie (#1FA9E1), Société (#475467), Sport (#E8C21A),
Culture (#8B5CF6), International (#F59E0B), Régions (#6B7280), Emploi (#4F46E5)

## PATTERNS DE CODE

### Fetch Strapi v5 (Server Component)
```typescript
const res = await fetch(
  `${process.env.NEXT_PUBLIC_STRAPI_URL}/api/articles?` +
  `filters[isPremium][$eq]=true&` +
  `populate[0]=author&populate[1]=rubric&populate[2]=cover&` +
  `pagination[limit]=25&sort=publishedDate:desc`,
  {
    headers: { Authorization: `Bearer ${process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}` },
    next: { revalidate: 3600 },
  }
);
const { data, meta } = await res.json();
// data[i].documentId — PAS data[i].id
```

### Composant avec animation Framer Motion
```typescript
"use client";
import { motion, useReducedMotion } from "framer-motion";

const shouldReduce = useReducedMotion();
const variants = {
  hidden: { opacity: 0, y: shouldReduce ? 0 : 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25 } },
};
```

### ArticleCard (réutilisation)
```typescript
<ArticleCard article={article} variant="default" />    // grille standard
<ArticleCard article={article} variant="featured" />   // hero plein largeur
<ArticleCard article={article} variant="compact" />    // sidebar / liste
```

## CONTEXTE FONCTIONNEL

### Qui utilise ce projet ?
- **Lecteurs publics** — accès libre aux articles non-premium, sans compte requis
- **Abonnés CT** — accès articles premium après authentification (portail abonné :443)
- **Rédaction CT** — le contenu publié dans strapi-journal-numerique s'affiche ici en temps réel

### Parcours utilisateurs clés
1. **Découverte** : accueil → rubrique → article → paywall (2 paragraphes gratuits + CTA)
2. **Abonné connecté** : accueil → article premium → lecture complète sans restriction
3. **Kiosque** : accueil → kiosque → édition PDF du jour (abonnés Kiosque uniquement)
4. **Recherche** : barre de recherche → résultats filtrés → article
5. **Breaking news** : ticker rouge défilant en haut → article `isBreaking: true`

### Fonctionnalités du site éditorial
- **8 rubriques** : Politique, Économie, Société, Sport, Culture, International, Régions, Emploi
- **Articles premium** : paywall inline — aperçu 2 paragraphes + CTA abonnement
- **Breaking news ticker** : bannière rouge défilante, badge `URGENT` sur les cartes
- **Kiosque PDF** : archives des éditions imprimées (abonnés Kiosque)
- **Gouvernement** : trombinoscope personnalités, fonctions, mandats, événements
- **Offres d'emploi / Appels d'offres** : types `job` et `tender`

### Logique paywall
- `isPremium: true` → Server Component affiche 2 paragraphes + CTA abonnement
- Vérification **serveur uniquement** — SEO préservé pour tous les articles premium
- Métadonnées complètes (titre, extrait, cover) accessibles même sur articles premium

## PHILOSOPHIE UX & DESIGN

### Positionnement (Charte CT-DOC-DESIGN-001)
Cameroon Tribune est le **journal officiel de référence** du Cameroun. L'interface traduit :
- **Autorité** — mise en page structurée, hiérarchie visuelle nette, zéro ornement superflu
- **Modernité** — animations discrètes, dark mode, skeleton loaders, transitions fluides
- **Accessibilité** — WCAG AA minimum sur toutes les combinaisons couleur/fond
- **Identité nationale** — vert camerounais `#0A8A43` comme socle chromatique universel

### Principes de design
| Principe | Application concrète |
|---|---|
| **Contenu d'abord** | L'information prime sur la décoration — espaces blancs généreux |
| **Mobile-first** | Conçu pour 375px, enrichi pour desktop — jamais l'inverse |
| **Performance perçue** | Skeleton loaders, transitions <250ms, pas de flash de contenu |
| **Hiérarchie typographique** | Serif pour lire (articles), sans-serif pour naviguer (UI) |

### Typographie — deux polices, deux rôles
- **Inter** : navigation, UI, métadonnées, breaking news — vitesse et compacité
- **Merriweather** : corps articles `.prose-ct` (18px, line-height 1.75) — lecture longue
- Ne jamais utiliser Inter dans la prose article, ni Merriweather dans la navigation

### Couleurs — sémantique stricte
- `#0A8A43` CT Green : CTA primaires, navigation active, bordures rubriques standard
- `#F21F26` CT Red : **breaking news uniquement** — valeur d'alerte préservée
- `#1FA9E1` CT Blue : rubriques International et Économie exclusivement
- `#E8C21A` CT Yellow : badge `PREMIUM 🔒` uniquement — signal fort de valeur abonnement
- `#1D2939` CT Anthracite : texte principal, header fond, footer fond

### Layout et structure de page
- Header 3 niveaux : top-bar anthracite (h-8) + main-bar blanc (h-16) + nav sticky (rubriques)
- Grille 12 colonnes, max-width 1280px — `lg:col-span-8` (contenu) + `lg:col-span-4` (sidebar)
- Footer 5 colonnes sur fond `#101820`
- ArticleCard : bordure gauche 4px colorée selon la rubrique — cohérence visuelle constante

### Animations (Framer Motion) — discrètes et utiles
- `duration: 0.25s`, `y: 16 → 0`, stagger `0.08s` entre children
- **Toujours** `useReducedMotion()` — accessibilité non-négociable
- Pas d'animation sur éléments urgents (breaking news, alertes)

## RÈGLES CRITIQUES — NE JAMAIS FAIRE
- ❌ Utiliser id (integer) depuis l'API Strapi — toujours documentId
- ❌ Créer un tailwind.config.js — les tokens sont dans globals.css
- ❌ Utiliser "use client" sans raison — Server Component par défaut
- ❌ Exposer STRAPI_JOURNAL_NUMERIQUE_API_TOKEN côté client (variable NEXT_PUBLIC_*)
- ❌ fetch() sans cache stratégie (toujours next: { revalidate } ou cache: "no-store")
- ❌ populate: "*" — trop lourd, toujours populate sélectif
- ❌ Styles inline — Tailwind uniquement
- ❌ Dupliquer rubricConfig — toujours importer depuis lib/rubricConfig.ts

## DOCUMENTATION COMPLÈTE
Voir ct/documentation/ pour les documents de référence :
- ARCHITECTURE_TECHNIQUE.md (CT-DOC-DEV-001)
- CHARTE_UX_UI_DESIGN_SYSTEM.md (CT-DOC-DESIGN-001)
- MAQUETTES_HAUTE_FIDELITE.md (CT-DOC-DESIGN-002)
- DOCUMENTATION_API.md (CT-DOC-DEV-003)
- PROMPT_IA_MASTER.md (CT-DOC-IA-001)
- DIAGRAMMES_TECHNIQUES.md (CT-DOC-VIZ-001)

## RELATIONS INTER-PROJETS
- strapi-journal-numerique (../strapi-journal-numerique) : Strapi v5, MySQL, :1338/api — source de données
- abonnement (../../abonnement) : portail abonné séparé (:443)
- expo-abonnement-numerique (../../expo-abonnement-numerique) : application mobile Expo
- VPS : srv1603650.hstgr.cloud, Docker journal-numerique-net, Nginx reverse proxy
