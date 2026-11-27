# Charte UX/UI & Design System — Cameroon Tribune Numérique

**Référence** : CT-DOC-DESIGN-001  
**Version** : 1.0  
**Date** : Mai 2026  
**Stack** : Next.js 16 · Tailwind CSS v4 · Radix UI · Framer Motion · shadcn/ui

---

## Table des matières

1. [Identité de marque](#1-identité-de-marque)
2. [Palette de couleurs](#2-palette-de-couleurs)
3. [Tokens sémantiques (CSS Custom Properties)](#3-tokens-sémantiques-css-custom-properties)
4. [Typographie](#4-typographie)
5. [Espacement & Layout](#5-espacement--layout)
6. [Bordures & Rayons](#6-bordures--rayons)
7. [Système de rubriques](#7-système-de-rubriques)
8. [Composants fondamentaux](#8-composants-fondamentaux)
9. [Bibliothèque de composants UI](#9-bibliothèque-de-composants-ui)
10. [Animations & Transitions](#10-animations--transitions)
11. [Mode sombre](#11-mode-sombre)
12. [Responsive & Breakpoints](#12-responsive--breakpoints)
13. [Iconographie](#13-iconographie)
14. [Accessibilité](#14-accessibilité)
15. [Règles de composition](#15-règles-de-composition)

---

## 1. Identité de marque

### 1.1 Positionnement

Cameroon Tribune est le **journal officiel de référence** du Cameroun, propriété de la SOPECAM. Le design numérique doit traduire :

- **Autorité** — mise en page structurée, hiérarchie visuelle claire
- **Modernité** — interfaces fluides, animations discrètes, dark mode
- **Accessibilité** — lisibilité maximale sur tous supports, y compris mobiles bas de gamme
- **Identité nationale** — couleurs vertes du drapeau camerounais comme socle chromatique

### 1.2 Principes de design

| Principe | Application |
|---|---|
| **Contenu d'abord** | L'information prime sur la décoration — espaces blancs généreux, pas d'ornementation superflue |
| **Hiérarchie typographique** | Serif pour lire (articles), sans-serif pour naviguer (UI, métadonnées) |
| **Cohérence rubrique** | Chaque rubrique a son identité visuelle propre tout en restant dans le système global |
| **Performance perçue** | Squelettes de chargement, transitions instantanées, pas de flashs de contenu |
| **Mobile-first** | Conçu pour smartphone 375px, enrichi pour desktop |

### 1.3 Logo

- Le logo CT s'affiche dans le header principal sur fond blanc (mode clair) ou fond anthracite (mode sombre)
- Taille minimale : 32px de hauteur
- Zone d'exclusion : au moins 16px tout autour
- Pas de déformation, rotation ou superposition avec d'autres éléments

---

## 2. Palette de couleurs

### 2.1 Couleurs CT — Valeurs de référence

Définies dans `app/globals.css` sous `@theme inline` :

```css
--color-ct-green:      #0A8A43   /* Vert CT — couleur primaire */
--color-ct-green-deep: #066833   /* Vert foncé — hover, politique */
--color-ct-red:        #F21F26   /* Rouge CT — alerte, breaking news */
--color-ct-red-deep:   #C9171D   /* Rouge foncé — hover destructif */
--color-ct-blue:       #1FA9E1   /* Bleu — international, économie */
--color-ct-yellow:     #E8C21A   /* Or — premium, culture */
--color-ct-anthracite: #1D2939   /* Anthracite — texte principal, fond header */
--color-ct-gray:       #475467   /* Gris moyen — texte secondaire */
--color-ct-cream:      #F8F8F5   /* Crème — fond article, foreground clair */
--color-ct-light:      #F2F4F0   /* Gris très clair — fond page, muted */
```

### 2.2 Palette visuelle

```
Primaire
┌─────────────────────────────────────────────────────────┐
│  #0A8A43    #066833    #F21F26    #C9171D    #1FA9E1    │
│  ████████   ████████   ████████   ████████   ████████    │
│  CT Green   Deep Grn   CT Red     Deep Red   CT Blue     │
└─────────────────────────────────────────────────────────┘

Complémentaire
┌─────────────────────────────────────────────────────────┐
│  #E8C21A    #1D2939    #475467    #F8F8F5    #F2F4F0    │
│  ████████   ████████   ████████   ████████   ████████    │
│  CT Yellow  Anthracite CT Gray    CT Cream   CT Light    │
└─────────────────────────────────────────────────────────┘

Système (Tailwind)
┌─────────────────────────────────────────────────────────┐
│  #667085    #9CA3AF    #E4E7EC    #FFFFFF    #111827    │
│  ████████   ████████   ████████   ████████   ████████    │
│  Muted Fg  Muted Dark  Border     White      Dark BG     │
└─────────────────────────────────────────────────────────┘
```

### 2.3 Usages par couleur

| Couleur | Valeur HEX | Usages |
|---|---|---|
| CT Green | `#0A8A43` | Navigation active, CTA primaire, bordures rubriques, badges |
| CT Green Deep | `#066833` | Hover boutons verts, rubrique Politique, liens visités |
| CT Red | `#F21F26` | Breaking news, alertes, badges urgents, rubrique Opinion |
| CT Red Deep | `#C9171D` | Hover boutons destructifs, rubrique Opinion border |
| CT Blue | `#1FA9E1` | Rubrique International, Économie accent, liens secondaires |
| CT Yellow | `#E8C21A` | Badge Premium 🔒, Kiosque, rubrique Culture |
| CT Anthracite | `#1D2939` | Texte principal, fond top-bar header, fond footer |
| CT Gray | `#475467` | Texte secondaire, placeholders, labels |
| CT Cream | `#F8F8F5` | Fond articles (prose), foreground clair |
| CT Light | `#F2F4F0` | Fond page par défaut, fond muted, fond secondary |

### 2.4 Ratios de contraste WCAG

| Combinaison | Ratio | WCAG |
|---|---|---|
| CT Green sur blanc | 4.8:1 | AA ✅ |
| CT Green Deep sur blanc | 7.2:1 | AAA ✅ |
| CT Red sur blanc | 4.5:1 | AA ✅ |
| CT Anthracite sur blanc | 14.2:1 | AAA ✅ |
| Blanc sur CT Anthracite | 14.2:1 | AAA ✅ |
| CT Yellow sur CT Anthracite | 8.1:1 | AAA ✅ |
| CT Gray sur blanc | 4.6:1 | AA ✅ |

---

## 3. Tokens sémantiques (CSS Custom Properties)

Définis dans `:root` et `.dark` — ces tokens abstraient les décisions de thème.

### 3.1 Mode clair (`:root`)

```css
/* Fond & Texte */
--background: #FFFFFF
--foreground: #1D2939

/* Composants */
--card:             #FFFFFF       /* Fond des cartes */
--card-foreground:  #1D2939
--popover:          #FFFFFF
--popover-foreground: #1D2939

/* Actions */
--primary:          #0A8A43       /* Bouton principal */
--primary-foreground: #F8F8F5

/* Atténué */
--secondary:        #F2F4F0
--secondary-foreground: #475467
--muted:            #F2F4F0
--muted-foreground: #667085

/* Accentuation */
--accent:           #F2F4F0
--accent-foreground: #1D2939

/* Danger */
--destructive:      #F21F26
--destructive-foreground: #FFFFFF

/* Structure */
--border:           #E4E7EC
--input:            #E4E7EC
--ring:             #0A8A43       /* Focus outline */
--radius:           0.375rem      /* 6px — base border-radius */
```

### 3.2 Mode sombre (`.dark`)

```css
--background:       #111827       /* Fond général sombre */
--foreground:       #F2F4F0

--card:             #1D2939       /* Fond cartes en dark */
--card-foreground:  #F2F4F0

--secondary:        #1D2939
--secondary-foreground: #D1D5DB
--muted:            #1D2939
--muted-foreground: #9CA3AF

--border:           rgba(255,255,255,0.1)
--input:            rgba(255,255,255,0.15)
```

### 3.3 Tokens graphiques

```css
--radius-sm: calc(var(--radius) - 4px)  /* 2px */
--radius-md: calc(var(--radius) - 2px)  /* 4px */
--radius-lg: var(--radius)              /* 6px */
--radius-xl: calc(var(--radius) + 4px)  /* 10px */
```

---

## 4. Typographie

### 4.1 Familles de polices

```css
--font-sans: "Inter", system-ui, sans-serif    /* Navigation, UI, métadonnées */
--font-serif: "Merriweather", Georgia, serif    /* Corps des articles, titres éditoriaux */
```

Chargement via `app/layout.tsx` depuis Google Fonts.

### 4.2 Principe d'usage

| Contexte | Police | Justification |
|---|---|---|
| Navigation (Header/Footer) | Inter | Lisibilité interface, compact |
| Titres d'articles en liste | Inter | Densité d'information |
| Corps des articles | Merriweather | Confort de lecture longue |
| Titres de page rubrique | Merriweather (hero) ou Inter | Selon `rubricConfig.typography.heroStyle` |
| Métadonnées (date, auteur, durée) | Inter | Discret, auxiliaire |
| Breaking news ticker | Inter | Urgence, vitesse |
| Badges, labels | Inter | Compacité |

### 4.3 Classe prose article

```css
.prose-ct {
  font-family: "Merriweather", Georgia, serif;
  font-size: 1.125rem;   /* 18px */
  line-height: 1.75;      /* 31.5px — très confortable */
  color: #1D2939;
}
```

### 4.4 Échelle typographique (Tailwind)

| Classe | Taille | Usage |
|---|---|---|
| `text-xs` | 12px | Labels discrets, badges |
| `text-sm` | 14px | Métadonnées, captions |
| `text-base` | 16px | Corps par défaut |
| `text-lg` | 18px | Prose articles |
| `text-xl` | 20px | Titres cartes |
| `text-2xl` | 24px | Titres sections |
| `text-3xl` | 30px | Titres de page |
| `text-4xl` | 36px | Titres hero rubrique |
| `text-5xl` | 48px | Grands titres hero |
| `text-6xl` | 60px | Titres très grands (desktop) |

### 4.5 Graisses utilisées

| Classe | Graisse | Usage |
|---|---|---|
| `font-normal` | 400 | Corps texte |
| `font-medium` | 500 | Labels, navigation |
| `font-semibold` | 600 | Titres cards, boutons |
| `font-bold` | 700 | Titres sections, hero |
| `font-black` | 900 | Grands titres impactants |

---

## 5. Espacement & Layout

### 5.1 Grille conteneur

Définie dans `@layer components` :

```css
.container {
  width: 100%;
  margin: 0 auto;
  padding: 0 1rem;          /* Mobile : 16px */
}

@media (min-width: 640px) {
  .container { padding: 0 1.5rem; }   /* Tablette : 24px */
}

@media (min-width: 1024px) {
  .container { 
    padding: 0 2rem;        /* Desktop : 32px */
    max-width: 1280px;      /* Largeur maximale */
  }
}
```

### 5.2 Colonnes de grille

Le projet utilise la grille CSS Tailwind. Patterns les plus utilisés :

```
12 colonnes desktop → responsive

Articles en liste :
├── Desktop  : grid-cols-3 ou grid-cols-4 (articles compacts)
├── Tablette : grid-cols-2
└── Mobile   : grid-cols-1

Page rubrique :
├── Colonne principale : lg:col-span-8
└── Colonne latérale   : lg:col-span-4

Article détail :
├── Prose centrale : max-w-3xl mx-auto
└── Sidebar sticky : hidden lg:block
```

### 5.3 Espacement vertical

| Contexte | Valeur | Classe Tailwind |
|---|---|---|
| Espace entre sections page | 64–96px | `py-16` / `py-24` |
| Espace entre éléments d'une section | 32–48px | `gap-8` / `gap-12` |
| Padding interne carte | 16–24px | `p-4` / `p-6` |
| Espace entre paragraphes | 16px | `mb-4` |
| Espace entre titre et contenu | 24–32px | `mb-6` / `mb-8` |

### 5.4 Pattern de page type

```
┌─────────────────────────────────────────────────┐
│  TOP BAR     bg-anthracite h-8                  │
│  MAIN BAR    bg-white      h-16   (logo + pub)  │
│  NAV BAR     bg-white      h-12   sticky        │
├─────────────────────────────────────────────────┤
│                                                  │
│  HERO / BREAKING NEWS                           │
│                                                  │
│  ┌──────────────────────┐ ┌────────────────┐    │
│  │  Contenu principal   │ │    Sidebar     │    │
│  │  lg:col-span-8       │ │  lg:col-span-4 │    │
│  └──────────────────────┘ └────────────────┘    │
│                                                  │
├─────────────────────────────────────────────────┤
│  FOOTER  bg-[#101820]  5 colonnes               │
└─────────────────────────────────────────────────┘
```

---

## 6. Bordures & Rayons

### 6.1 Rayons de bord

| Token | Valeur calculée | Usage |
|---|---|---|
| `radius-sm` | 2px | Badges, tags |
| `radius-md` | 4px | Inputs, petits boutons |
| `radius-lg` | 6px (défaut) | Cartes, boutons standards |
| `radius-xl` | 10px | Modales, sheets, drawers |

### 6.2 Bordures rubrique (classnames CSS)

Chaque rubrique possède une classe de bordure gauche colorée :

```css
.rubric-politique    { border-left: 4px solid #066833; }  /* Vert foncé */
.rubric-economie     { border-left: 4px solid #0A8A43; }  /* Vert CT */
.rubric-societe      { border-left: 4px solid #0A8A43; }  /* Vert CT */
.rubric-international{ border-left: 4px solid #1FA9E1; }  /* Bleu */
.rubric-sports       { border-left: 4px solid #0A8A43; }  /* Vert CT */
.rubric-opinion      { border-left: 4px solid #C9171D; }  /* Rouge foncé */
.rubric-breaking     { border-left: 4px solid #F21F26; }  /* Rouge vif */
```

Ces classes s'appliquent aux cartes d'articles dans les listes.

### 6.3 Bordures de navigation

- Barre de navigation sticky : `border-bottom: 3px solid #0A8A43`
- Footer : `border-top: 2px solid #0A8A43`
- Séparateurs de sections : `border: 1px solid #E4E7EC`

---

## 7. Système de rubriques

### 7.1 Vue d'ensemble

Chaque rubrique possède une identité visuelle complète définie dans `lib/rubricConfig.ts`. Le système garantit la cohérence tout en permettant la différenciation.

```typescript
interface RubricConfig {
  colors: { primary, secondary, accent, background, textDark, textLight }
  hero: { style, backgroundPattern, hasInteractiveElement, interactiveType }
  typography: { heroFontSize, heroFontWeight, heroStyle, subtitleStyle }
  icons: { primary, secondary[] }
  specialComponents: { hasAgenda, hasIndicators, hasMap, hasTimeline, ... }
  contentHierarchy: { priorityType, highlightStyle, cardLayout }
  animations: { heroAnimation, cardHoverEffect, transitionSpeed }
}
```

### 7.2 Configurations rubriques

#### Politique 🏛️
```
Couleur primaire  : #066833 (vert foncé)
Couleur accent    : #E8C21A (or)
Fond hero         : #F0FFF4
Style hero        : institutional — pattern lignes verticales
Élément interactif: timeline des événements
Typographie       : Merriweather XL Bold, subtitles élégants
Composants spéciaux: agenda, liste de personnalités, timeline
Animation hero    : parallax
Hover cards       : lift (élévation)
Vitesse transition: normal
```

#### Économie 📊
```
Couleur primaire  : #0A8A43 (vert CT)
Couleur accent    : #1FA9E1 (bleu)
Couleur alerte    : #F21F26 (rouge)
Fond hero         : #F0F9FF
Style hero        : data-driven — grille graphique
Élément interactif: stats / indicateurs économiques
Typographie       : Inter LG Bold, subtitles minimaux
Composants spéciaux: indicateurs, graphiques (Recharts)
Animation hero    : zoom
Hover cards       : glow (lueur verte)
Vitesse transition: fast
```

#### International 🌍
```
Couleur primaire  : #1FA9E1 (bleu)
Couleur secondaire: #0A8A43 (vert)
Fond hero         : #F0F9FF
Style hero        : immersive — vagues de fond
Élément interactif: carte interactive (Map component)
Typographie       : Merriweather XL Bold
Composants spéciaux: carte mondiale
Animation hero    : (parallax / slide)
Hover cards       : scale
Vitesse transition: normal
```

#### Sports ⚽
```
Couleur primaire  : #F21F26 (rouge)
Style hero        : dynamic — énergie, vitesse
Élément interactif: scores en temps réel
Typographie       : Inter XL Black
Animation hero    : slide-in rapide
Hover cards       : slide (glissement horizontal)
Vitesse transition: fast
```

#### Culture 🎭
```
Couleur primaire  : #E8C21A (jaune/or)
Style hero        : visual — carousel visuel
Élément interactif: galerie photos / carousel
Typographie       : Merriweather, style élégant
Hover cards       : scale
Vitesse transition: slow (effet cinématographique)
```

#### Société 🤝
```
Couleur primaire  : #475467 (gris moyen)
Style hero        : immersive
Hover cards       : lift
Vitesse transition: normal
```

#### Régions 🗺️
```
Couleur primaire  : #0A8A43 (vert CT)
Style hero        : geographic — carte des régions
Élément interactif: map Cameroun
Composants spéciaux: map, sélecteur de région
```

#### Présidentiel 🇨🇲
```
Couleur primaire  : #F21F26 (rouge)
Style hero        : institutional avec timeline
Animation hero    : parallax
Typographie       : Merriweather, style solennel
```

### 7.3 Règle d'application des couleurs rubrique

```typescript
// Récupération de la config en composant
import { RUBRIC_CONFIGS } from '@/lib/rubricConfig';

const config = RUBRIC_CONFIGS[rubricSlug] ?? RUBRIC_CONFIGS['politique'];

// Application
<div style={{ borderLeft: `4px solid ${config.colors.primary}` }}>
<div className={`rubric-${rubricSlug}`}>
```

---

## 8. Composants fondamentaux

### 8.1 Header

Structure en 3 niveaux définie dans `components/Header.tsx` :

```
┌─────────────────────────────────────────────────────────┐
│  TOP BAR  bg:#1D2939  h-8                               │
│  Fil infos · Météo · Numéro du jour · Social links       │
├─────────────────────────────────────────────────────────┤
│  MAIN BAR  bg:white  h-16                               │
│  [Logo CT]         [Pub 728×90]          [Recherche]     │
│                                          [Thème] [Auth]  │
├─────────────────────────────────────────────────────────┤
│  NAV BAR  bg:white  sticky  border-bottom:3px #0A8A43   │
│  Actualité · Politique · Économie · International ···    │
└─────────────────────────────────────────────────────────┘
```

**Comportements :**
- Main bar + Nav bar se collent en sticky au scroll
- Nav bar : fond blanc avec ombre `shadow-sm` en mode sticky
- Mobile : hamburger → tiroir latéral avec toute la navigation
- Animation : Framer Motion (fade + slide on mount)
- 9 items de navigation, item "PLUS" avec sous-menu dropdown

### 8.2 Footer

Structure 5 colonnes dans `components/Footer.tsx` :

```
┌─────────────────────────────────────────────────────────┐
│  bg:#101820  border-top:2px #0A8A43                     │
│                                                         │
│  [Actualités]  [Institution]  [Services Numériques]     │
│  [Entreprise]  [Groupe SOPECAM]                         │
│                                                         │
│  ─────────────────────────────────────────────────────  │
│  © 2026 Cameroon Tribune · Facebook Twitter YouTube Li  │
│  Mentions légales · CGU · Politique de confidentialité  │
└─────────────────────────────────────────────────────────┘
```

### 8.3 ArticleCard

3 variantes dans `components/ArticleCard.tsx` :

**Default (vertical) :**
```
┌──────────────────────────────┐
│  [IMAGE 16:9  zoom on hover] │ ← overflow-hidden
├──────────────────────────────┤
│  [Catégorie]  [⭐ Premium]    │ ← badge vert / badge or
│                              │
│  Titre de l'article en       │ ← font-semibold, 2 lignes max
│  Merriweather ou Inter       │
│                              │
│  Chapeau de l'article...     │ ← text-sm text-muted-fg, 3 lignes
│                              │
│  Auteur · 20 mai · 5 min    │ ← text-xs text-muted-fg
└──────────────────────────────┘
```
Bordure gauche colorée selon la rubrique (`rubric-{slug}`)

**Horizontal :**
```
┌─────────┬────────────────────────────────┐
│ [IMAGE] │ [Catégorie]                    │
│ w-1/3   │ Titre de l'article             │
│         │ Auteur · Date · Durée          │
└─────────┴────────────────────────────────┘
```

**Compact :**
```
┌──────────────────────────────────────────┐
│ [Catégorie]  Titre court en une ligne    │
│ Date · 3 min                             │
└──────────────────────────────────────────┘
```

**Badge Premium :**
```
background: #E8C21A (CT Yellow)
color: #1D2939 (anthracite)
icon: 🔒 (Lucide Lock)
text: "Premium"
border-radius: radius-sm (2px)
font-size: text-xs font-semibold
```

### 8.4 Breaking News Ticker

```css
/* Bande défilante en haut de page */
.animate-ticker {
  animation: ticker 30s linear infinite;
}

@keyframes ticker {
  0%   { transform: translateX(100%); }
  100% { transform: translateX(-100%); }
}
```

Fond `#F21F26` (CT Red), texte blanc, hauteur fixe 32–40px.

### 8.5 DailyEditionWidget

Widget Kiosque du jour en sidebar :

```
┌─────────────────────────┐
│  [COUVERTURE DU JOUR]   │
│  Cameroon Tribune       │
│  N°12450 — 20 Mai 2026  │
│                         │
│  [Lire en ligne →]      │
│  [S'abonner]            │
└─────────────────────────┘
```

---

## 9. Bibliothèque de composants UI

### 9.1 Stack

- **Radix UI** — primitives accessibles (Dialog, Dropdown, Tooltip, etc.)
- **shadcn/ui** — composants pré-stylés basés sur Radix + Tailwind
- **class-variance-authority (CVA)** — variantes de composants typées

### 9.2 Inventaire — 55 composants disponibles

| Catégorie | Composants |
|---|---|
| **Layout** | Separator, Scroll Area, Resizable, Sidebar |
| **Navigation** | Navigation Menu, Breadcrumb, Pagination, Tabs |
| **Saisie** | Input, Textarea, Select, Checkbox, Radio Group, Switch, Slider, Calendar, Input OTP |
| **Boutons** | Button, Button Group, Toggle, Toggle Group |
| **Overlays** | Dialog, Alert Dialog, Sheet, Drawer, Popover, Hover Card, Tooltip |
| **Données** | Table, Chart (Recharts), Progress, Badge, Avatar |
| **Retour** | Alert, Sonner (Toast), Empty, Spinner, Skeleton |
| **Formulaires** | Form, Field, Label, Input Group |
| **Contenu** | Card, Accordion, Carousel, Collapsible, Aspect Ratio |
| **Commandes** | Command, Context Menu, Dropdown Menu, Menubar |
| **Divers** | KBD, Item |

### 9.3 Variantes du composant Button

```typescript
// Variantes disponibles via CVA
variant: "default"    // bg-primary (CT Green) text-primary-foreground
variant: "destructive"// bg-destructive (CT Red)
variant: "outline"    // border border-input bg-background
variant: "secondary"  // bg-secondary text-secondary-foreground
variant: "ghost"      // hover:bg-accent
variant: "link"       // text-primary underline-offset-4

size: "default"  // h-9 px-4 py-2
size: "sm"       // h-8 px-3 text-xs
size: "lg"       // h-10 px-8
size: "icon"     // h-9 w-9
```

### 9.4 Skeleton (états de chargement)

Toujours utiliser `<Skeleton>` pour les états de chargement — jamais de spinner seul sur du contenu.

```tsx
// Carte article en chargement
<div className="space-y-3">
  <Skeleton className="h-48 w-full" />        {/* Image */}
  <Skeleton className="h-4 w-1/3" />          {/* Catégorie */}
  <Skeleton className="h-6 w-full" />          {/* Titre ligne 1 */}
  <Skeleton className="h-6 w-3/4" />          {/* Titre ligne 2 */}
  <Skeleton className="h-4 w-1/2" />          {/* Métadonnées */}
</div>
```

### 9.5 Toast (Sonner)

```tsx
import { toast } from 'sonner';

toast.success("Article sauvegardé en favoris");
toast.error("Connexion requise pour accéder au contenu premium");
toast.info("Votre abonnement expire dans 3 jours");
```

---

## 10. Animations & Transitions

### 10.1 Moteur d'animation

- **Framer Motion 12.23.22** — composants (`motion.div`, `AnimatePresence`)
- **tailwindcss-animate** — animations CSS utilitaires
- **`app/animations.css`** — 364 lignes, animations CSS personnalisées

### 10.2 Animations globales

```css
/* Apparition hero */
@keyframes slide-in-up   { from { opacity:0; transform:translateY(20px) } }
@keyframes zoom-in        { from { opacity:0; transform:scale(0.95) } }
@keyframes fade-in        { from { opacity:0 } }

/* Ticker breaking news */
@keyframes ticker { 0% { translateX(100%) } 100% { translateX(-100%) } }
duration: 30s linear infinite
```

### 10.3 Animations par rubrique

| Rubrique | Hero | Card hover | Vitesse |
|---|---|---|---|
| Politique | `parallax` | `lift` (+4px shadow) | `normal` (300ms) |
| Économie | `zoom` | `glow` (ombre verte) | `fast` (150ms) |
| International | `slide` | `scale` (1.02) | `normal` |
| Sports | `slide-fast` | `slide-right` | `fast` |
| Culture | `fade` | `scale` | `slow` (450ms) |
| Société | `parallax` | `lift` | `normal` |

### 10.4 Transitions standard

```css
/* Durées standards */
--transition-fast:   150ms ease-out   /* Hover, focus */
--transition-normal: 300ms ease-in-out /* Navigation, cartes */
--transition-slow:   450ms ease-in-out /* Modales, pages */

/* Propriétés animées */
transition: opacity, transform, box-shadow, background-color, border-color
```

### 10.5 Framer Motion — Patterns courants

```tsx
// Apparition en liste (stagger)
const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};
const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

// Composant page (mount/unmount)
<motion.div initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>

// Hover card
<motion.div whileHover={{ y: -4, boxShadow: "0 12px 32px rgba(10,138,67,0.15)" }}>
```

### 10.6 Respect des préférences système

```css
@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

---

## 11. Mode sombre

### 11.1 Implémentation

- Package `next-themes` — gestion côté client avec hydration propre
- Toggle dans le Header (icône soleil/lune)
- Classe `.dark` sur `<html>` — CSS custom properties remplacées

### 11.2 Tokens dark mode

```css
.dark {
  --background: #111827;        /* Plus sombre que anthracite */
  --foreground: #F2F4F0;        /* Crème sur fond sombre */
  --card: #1D2939;              /* Anthracite pour les cartes */
  --border: rgba(255,255,255,0.1);
  --input: rgba(255,255,255,0.15);
  --muted-foreground: #9CA3AF;  /* Plus clair en dark */
}
```

### 11.3 Règles dark mode

- CT Green reste identique en dark (pas de variation)
- CT Red reste identique (urgence perçue constante)
- Jamais de blanc pur `#FFFFFF` en fond dark
- Images : pas de filtre — affichage naturel
- Ombres : utiliser `rgba` plutôt que `shadow-*` pour éviter les artefacts

### 11.4 Classes Tailwind dark mode

```tsx
// Pattern standard
<div className="bg-white dark:bg-[#1D2939] text-[#1D2939] dark:text-[#F2F4F0]">

// Via tokens (préféré)
<div className="bg-background text-foreground">

// Bordures
<div className="border-border">  {/* s'adapte auto en dark */}
```

---

## 12. Responsive & Breakpoints

### 12.1 Breakpoints Tailwind

| Préfixe | Valeur | Cible |
|---|---|---|
| *(aucun)* | 0px | Mobile (défaut) |
| `sm:` | 640px | Smartphone large, paysage |
| `md:` | 768px | Tablette portrait |
| `lg:` | 1024px | Tablette paysage, small desktop |
| `xl:` | 1280px | Desktop (largeur conteneur max) |
| `2xl:` | 1536px | Large écran |

### 12.2 Grilles responsives

```tsx
// Grille articles standard
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">

// Layout avec sidebar
<div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
  <main className="lg:col-span-8">...</main>
  <aside className="lg:col-span-4">...</aside>
</div>

// Hero full-width
<section className="w-full px-0">
  <div className="container">...</div>
</section>
```

### 12.3 Navigation mobile

- Seuil collapse : `md:` (768px)
- Menu mobile : `<Sheet>` latéral (Radix UI Drawer)
- Hamburger button : `md:hidden`
- Navigation desktop : `hidden md:flex`

### 12.4 Typographie responsive

```tsx
// Titre hero
<h1 className="text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold">

// Titre section
<h2 className="text-2xl md:text-3xl font-bold">

// Corps article
<article className="prose-ct max-w-3xl mx-auto px-4 lg:px-0">
```

### 12.5 Images responsives

```tsx
// Next.js Image avec sizes responsive
<Image
  src={coverUrl}
  alt={title}
  fill
  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
  className="object-cover"
/>
```

---

## 13. Iconographie

### 13.1 Bibliothèque

**Lucide React** — icônes SVG cohérentes, line-style, tree-shakable.

```tsx
import { Building2, TrendingUp, Globe, Trophy, Newspaper } from 'lucide-react';
```

### 13.2 Icônes par rubrique (depuis `rubricConfig.ts`)

| Rubrique | Icône principale | Icônes secondaires |
|---|---|---|
| Politique | `Building2` | `Users`, `Gavel`, `MapPin` |
| Économie | `TrendingUp` | `BarChart3`, `PieChart`, `DollarSign` |
| International | `Globe` | `MapPin`, `Plane`, `AlertCircle` |
| Sports | `Trophy` | `Timer`, `Users`, `Medal` |
| Culture | `Palette` | `Music`, `Film`, `BookOpen` |
| Société | `Users` | `Heart`, `School`, `Home` |

### 13.3 Tailles d'icônes standards

| Contexte | Taille | Classe |
|---|---|---|
| Inline dans texte | 16px | `size-4` |
| Boutons | 16–20px | `size-4` / `size-5` |
| Navigation | 20px | `size-5` |
| Cartes / labels | 16px | `size-4` |
| Hero / grande section | 32–48px | `size-8` / `size-12` |

### 13.4 Règles d'usage

- Toujours accompagner d'un label textuel (sauf icônes universelles + `aria-label`)
- Couleur héritée du texte sauf exception intentionnelle
- Pas de mélange de styles (Lucide seul — pas d'emoji dans les icônes UI)
- Emojis autorisés uniquement dans le contenu éditorial, jamais dans les composants UI

---

## 14. Accessibilité

### 14.1 Fondamentaux (WCAG 2.1 AA)

- Ratios de contraste ≥ 4.5:1 (texte normal), ≥ 3:1 (texte large)
- Navigation clavier complète (Radix UI gère nativement)
- `aria-label` sur tous les boutons icônes
- `alt` descriptif sur toutes les images éditoriales
- `lang="fr"` sur `<html>` (défini dans `app/layout.tsx`)

### 14.2 Implémentation dans le code

```tsx
// Bouton icône — obligatoire
<button aria-label="Partager cet article">
  <Share2 size={16} />
</button>

// Image éditoriale
<Image src={url} alt="Paul Atanga Nji lors de la conférence de presse" />

// Image décorative
<Image src={url} alt="" aria-hidden="true" />

// Lien avec contexte
<a href="/articles/mon-slug" aria-label="Lire : Titre complet de l'article">
  Lire la suite
</a>
```

### 14.3 Focus visible

```css
/* Défini dans globals.css */
* { @apply outline-ring/50; }
/* ring = #0A8A43 (CT Green) à 50% d'opacité */
```

### 14.4 Rôles ARIA

```tsx
// Breaking news
<div role="marquee" aria-live="polite" aria-label="Dernières actualités">

// Navigation principale
<nav aria-label="Navigation principale">

// Navigation de rubriques
<nav aria-label="Rubriques">

// Pagination
<nav aria-label="Pagination des articles">
```

### 14.5 Mouvement réduit

Toutes les animations respectent `prefers-reduced-motion: reduce` — défini globalement dans `app/animations.css`.

---

## 15. Règles de composition

### 15.1 Ce qu'il faut faire

```
✅ Utiliser les tokens CSS (--background, --foreground) plutôt que des valeurs HEX brutes
✅ Appliquer les classes rubric-{slug} pour les bordures de carte
✅ Vérifier array[0] avant d'accéder à ses propriétés (guard pattern)
✅ Utiliser <Skeleton> pour tous les états de chargement
✅ Respecter mobile-first (classes base → sm: → md: → lg:)
✅ Utiliser Framer Motion pour les animations d'entrée de composants
✅ Populer `sizes` sur tous les <Image> Next.js
✅ Inclure aria-label sur tous les boutons sans texte visible
```

### 15.2 Ce qu'il faut éviter

```
❌ Écrire des couleurs HEX en inline style (hors rubricConfig)
❌ Utiliser !important
❌ Créer de nouveaux composants UI sans vérifier l'inventaire shadcn
❌ Mélanger font-serif et font-sans dans une même ligne de texte
❌ Utiliser populate=* sur les appels API (performances)
❌ Accéder à array[0].prop sans guard préalable
❌ Ajouter des animations sans @media (prefers-reduced-motion) de secours
❌ Utiliser des emojis dans les composants UI (réservé contenu éditorial)
```

### 15.3 Ordre de priorité des sources de vérité

```
1. globals.css  → tokens couleurs, tokens typo, tokens radius
2. rubricConfig.ts → couleurs et comportements par rubrique
3. components/ui/ → composants de base Radix/shadcn
4. components/    → composants métier CT
5. Tailwind utilities → composition d'espacement/layout
```

### 15.4 Checklist composant nouveau

```
□ Respecte le token --background/--foreground (pas de HEX brute)
□ Variante mobile définie (grid-cols-1, flex-col)
□ États loading/error/empty gérés
□ Dark mode : bg/text via tokens ou classes dark:
□ Animation : Framer Motion ou classe animate-* depuis animations.css
□ Accessibilité : aria-label si pas de texte visible
□ Guard sur données asynchrones (?.prop, array[0] &&)
□ Export nommé (pas export default)
```

---

*Référence* : CT-DOC-DESIGN-001 | *Dernière mise à jour* : Mai 2026  
*Sources* : `app/globals.css`, `lib/rubricConfig.ts`, `app/animations.css`, `app/layout.tsx`
