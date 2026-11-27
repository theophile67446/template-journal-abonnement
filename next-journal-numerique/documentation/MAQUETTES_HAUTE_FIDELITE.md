# MAQUETTES HAUTE FIDÉLITÉ
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-DESIGN-002  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document de référence UI — basé sur le code next-journal-numerique, abonnement et expo-abonnement-numerique  
**Complément** : [CHARTE_UX_UI_DESIGN_SYSTEM.md](CHARTE_UX_UI_DESIGN_SYSTEM.md) (tokens, typographie, composants)

> Toutes les maquettes utilisent les tokens réels : `#0A8A43` (vert CT), `#F21F26` (rouge CT),  
> `#1D2939` (anthracite), `#1FA9E1` (bleu), `Inter` (UI), `Merriweather` (articles).

---

## TABLE DES MATIÈRES

1. [Grille et breakpoints](#1-grille-et-breakpoints)
2. [Composants fondamentaux](#2-composants-fondamentaux)
3. [Site éditorial CT — Desktop](#3-site-éditorial-ct--desktop)
4. [Site éditorial CT — Mobile](#4-site-éditorial-ct--mobile)
5. [Portail abonné — Web](#5-portail-abonné--web)
6. [Application mobile](#6-application-mobile)
7. [États interactifs des composants](#7-états-interactifs-des-composants)
8. [Dashboard abonné](#8-dashboard-abonné)
9. [Responsive — Tableaux comparatifs](#9-responsive--tableaux-comparatifs)

---

## 1. GRILLE ET BREAKPOINTS

```
BREAKPOINTS
───────────
xs   : < 480px    (téléphone portrait bas de gamme)
sm   : 480–767px  (téléphone paysage / tablette portrait)
md   : 768–1023px (tablette paysage)
lg   : 1024–1279px (laptop)
xl   : 1280–1535px (desktop)
2xl  : ≥ 1536px   (grand écran)

COLONNES
────────────────────────────────────────────────────
xs/sm  │ 4 colonnes  │ gutter 16px │ margin 16px
md     │ 8 colonnes  │ gutter 24px │ margin 24px
lg/xl  │ 12 colonnes │ gutter 32px │ margin 32px
2xl    │ 12 colonnes │ gutter 32px │ max-width 1440px centré

CONTENEUR PRINCIPAL
────────────────────────────────────────────────────
        ◄─────────────────── 1440px max ───────────────────►
        ◄── 32px ──►◄──────── 1376px ────────────►◄── 32px ──►
```

---

## 2. COMPOSANTS FONDAMENTAUX

### 2.1 Header — 3 niveaux

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ NIVEAU 1 — TOPBAR                                            fond #1D2939   │
│ ◄─────────────────────────────── 1440px ─────────────────────────────────► │
│  Lun 26 Mai 2026 · WAT        ╱  📧 Abonnez-vous  │ 🔍 Recherche  [S'INSCRIRE]│
│  BLANC sur ANTHRACITE         ╱   text 12px                    bg #0A8A43  │
└─────────────────────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────────────────────┐
│ NIVEAU 2 — LOGO + ACTIONS                                    fond BLANC    │
│                                                                             │
│   [LOGO CT 140×56]          CAMEROON TRIBUNE         🔍  👤  🌙  📱        │
│                                                     search  user dark app  │
│   border-bottom: 1px #E4E7EC                                               │
└─────────────────────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────────────────────┐
│ NIVEAU 3 — NAVIGATION RUBRIQUES                              fond BLANC    │
│                                                                             │
│  [POLITIQUE]  [ÉCONOMIE]  [SOCIÉTÉ]  [SPORT]  [CULTURE]  [INTERNATIONAL]  │
│  ▔▔▔▔▔▔▔▔▔   (sous le nom de la rubrique active : trait 3px couleur rubr.) │
│  hover → couleur rubrique                                                  │
│  active → underline 3px + fontWeight 700                                   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Footer — 5 colonnes

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ FOOTER                                                      fond #101820   │
│                                                                             │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────┐ ┌──────┐│
│  │ [LOGO CT]    │ │ RUBRIQUES    │ │ SERVICES     │ │ LÉGAL    │ │RÉSEAUX││
│  │              │ │              │ │              │ │          │ │      ││
│  │ Cameroon     │ │ • Politique  │ │ • Kiosque PDF│ │ • CGU    │ │ [f]  ││
│  │ Tribune est  │ │ • Économie   │ │ • Abonnement │ │ • Conf.  │ │ [tw] ││
│  │ le quotidien │ │ • Société    │ │ • Newsletter │ │ • Mentions│ │ [ig] ││
│  │ de référence │ │ • Sport      │ │ • Emplois    │ │ • Contact│ │ [yt] ││
│  │ du Cameroun  │ │ • Culture    │ │ • Annonces   │ │          │ │      ││
│  │              │ │ • Interna.   │ │ • Appels d'o.│ │          │ │      ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────┘ └──────┘│
│ ─────────────────────────────────────────────────────────────────────────  │
│ © 2026 SOPECAM — Tous droits réservés · noreply@cameroun-tribune.cm        │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.3 Carte article — 3 variantes

```
── VARIANTE DEFAULT (grille standard) ─────────────────────────────
┌─────────────────────────────────┐
│ ┌─────────────────────────────┐ │
│ │  [IMAGE COVER 16:9]         │ │
│ │  ████████████████████████   │ │
│ └─────────────────────────────┘ │
│ [● ÉCONOMIE]  [🔒 PREMIUM]      │ ← badge rubrique + badge premium
│                                 │
│ Titre de l'article sur deux     │ ← Merriweather 18px bold
│ lignes maximum visible          │
│                                 │
│ Jean Dupont · 5 min · 12 mai    │ ← Inter 12px, gris #475467
└─────────────────────────────────┘

── VARIANTE FEATURED (hero accueil) ──────────────────────────────
┌───────────────────────────────────────────────────────────────────┐
│ ████████████████████████████████████████████████████████████████  │
│ ████████████████████████████████████████████████████████████████  │
│ ██████████  [IMAGE COVER 21:9]  ████████████████████████████████  │
│ ████████████████████████████████████████████████████████████████  │
│                                                                   │
│  Overlay gradient (transparent → #1D2939 80%)                    │
│                                                                   │
│  [● POLITIQUE]                                                    │
│  Grand titre de l'article en vedette                              │ ← 32px bold
│  sur deux lignes visibles                                         │
│  Chapeau court de l'article en sous-titre visible ici             │ ← 16px
│  Jean Dupont · 8 min · Aujourd'hui                                │
└───────────────────────────────────────────────────────────────────┘

── VARIANTE COMPACT (sidebar / liste) ────────────────────────────
┌────────────────────────────────────────────────────────────────┐
│ ┌──────────┐  [● SPORT]                                        │
│ │ [IMG 1:1]│  Titre article compact sur une ligne              │ ← 15px bold
│ │  80×80   │  Jean Dupont · 3 min                              │ ← 12px gris
│ └──────────┘                                                   │
└────────────────────────────────────────────────────────────────┘
```

---

## 3. SITE ÉDITORIAL CT — DESKTOP

### 3.1 Page d'accueil (1440px)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [HEADER 3 niveaux]                                                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ── HERO ZONE ─────────────────────────────────────────────────────────── │
│                                                                             │
│  ┌──────────────────────────────────────────┐  ┌──────────────────────────┐│
│  │  ARTICLE FEATURED (8 col)                │  │  ARTICLES SECONDAIRES    ││
│  │  [IMAGE 21:9]                            │  │  (4 col)                 ││
│  │  ████████████████████████████████████   │  │                          ││
│  │  ████ gradient overlay ████████████     │  │  ┌──────────────────────┐││
│  │                                          │  │  │ [IMG] TITRE ARTICLE 1││
│  │  [● POLITIQUE]                           │  │  │       3 min · Auteur ││
│  │  Titre principal de l'article vedette   │  │  └──────────────────────┘││
│  │  en deux lignes bien lisibles           │  │  ─────────────────────── ││
│  │  Chapeau court visible ici              │  │  ┌──────────────────────┐││
│  │  Jean Dupont · 8 min · 26 mai 2026      │  │  │ [IMG] TITRE ARTICLE 2││
│  └──────────────────────────────────────────┘  │  │       5 min · Auteur ││
│                                                 │  └──────────────────────┘││
│                                                 │  ─────────────────────── ││
│                                                 │  ┌──────────────────────┐││
│                                                 │  │ [IMG] TITRE ARTICLE 3││
│                                                 │  │       2 min · Auteur ││
│                                                 │  └──────────────────────┘││
│                                                 └──────────────────────────┘│
│                                                                             │
│  ── BREAKING NEWS TICKER ──────────────────────────────────────────────── │
│  │ 🔴 BREAKING │ Titre du breaking news qui défile en boucle ————————►    │
│                                                                             │
│  ── SECTION RUBRIQUE : ÉCONOMIE ─────── [Voir tout →] ──────────────────  │
│                          couleur accent : #1FA9E1                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ [IMG]        │  │ [IMG]        │  │ [IMG]        │  │ [IMG]        │  │
│  │ [● ÉCONOMIE] │  │ [● ÉCONOMIE] │  │ [●] [🔒]     │  │ [● ÉCONOMIE] │  │
│  │ Titre art 1  │  │ Titre art 2  │  │ Titre art 3  │  │ Titre art 4  │  │
│  │ 4 min · Aut  │  │ 3 min · Aut  │  │ 6 min · Aut  │  │ 2 min · Aut  │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                                             │
│  ── SECTION KIOSQUE ─────────── [Accéder au kiosque →] ─────────────────  │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │  fond #1D2939                                                        │  │
│  │  [COUV PDF]  Edition du 26 Mai 2026  ·  N° 14 823                   │  │
│  │  [120×160]   Disponible en lecture PDF                               │  │
│  │              [  Lire l'édition du jour  ]  ← bouton bg #0A8A43      │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ── SECTION POLITIQUE ─────────── [Voir tout →] ───────────────────────  │
│  (même structure × 4 articles — couleur accent #0A8A43)                   │
│                                                                             │
│  ── SECTION SPORT ─────────────── [Voir tout →] ───────────────────────  │
│  (même structure × 4 articles — couleur accent #E8C21A)                   │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│ [FOOTER 5 colonnes]                                                         │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Page article — Sans paywall (abonné connecté)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [HEADER]                                                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   ┌────────────────────────────────────────────┐  ┌─────────────────────┐ │
│   │  ARTICLE  (8 col)                          │  │  SIDEBAR  (4 col)   │ │
│   │                                            │  │                     │ │
│   │  [● ÉCONOMIE]  [🔒 PREMIUM]  [♥ Enregistrer] │  │  Articles liés     │ │
│   │                                            │  │  ─────────────────  │ │
│   │  Grand titre de l'article Merriweather     │  │  ┌─────────────────┐│ │
│   │  32px bold, couleur #1D2939                │  │  │[IMG] Titre court││ │
│   │                                            │  │  │ Auteur · 3 min  ││ │
│   │  Sous-titre / chapeau en 20px italic       │  │  └─────────────────┘│ │
│   │                                            │  │  ┌─────────────────┐│ │
│   │  Jean Dupont · 8 min de lecture · 26/05   │  │  │[IMG] Titre court││ │
│   │  [AVATAR 24px]                             │  │  │ Auteur · 5 min  ││ │
│   │                                            │  │  └─────────────────┘│ │
│   │  ┌────────────────────────────────────┐    │  │                     │ │
│   │  │  [IMAGE COVER  — 16:9]             │    │  │  ─────────────────  │ │
│   │  │  ██████████████████████████████    │    │  │  PARTAGER           │ │
│   │  │  ██████████████████████████████    │    │  │  [f] [tw] [wa] [🔗] │ │
│   │  └────────────────────────────────────┘    │  │                     │ │
│   │  Légende de la photo, 12px gris italique   │  │  ─────────────────  │ │
│   │                                            │  │  BARRE DE LECTURE   │ │
│   │  Corps de l'article en Merriweather        │  │  ━━━━━━━━━━━━░░░░   │ │
│   │  18px / line-height 1.75                   │  │  3 min restantes    │ │
│   │  Paragraphe 1 du texte de l'article.       │  │                     │ │
│   │  Le texte est lisible sur fond crème       │  │                     │ │
│   │  #F8F8F5 avec un max-width de 68ch.        │  └─────────────────────┘ │
│   │                                            │                          │
│   │  Paragraphe 2. Suite du texte de           │                          │
│   │  l'article avec toute sa richesse...       │                          │
│   │                                            │                          │
│   │  > Citation mise en exergue dans un        │                          │
│   │  > bloc blockquote avec border-left        │                          │
│   │  > 4px #0A8A43                             │                          │
│   │                                            │                          │
│   │  Fin de l'article. Corps complet visible.  │                          │
│   │                                            │                          │
│   │  ────────────────────────────────────────  │                          │
│   │  À PROPOS DE L'AUTEUR                      │                          │
│   │  [AVATAR 48px]  Jean Dupont                │                          │
│   │                 Journaliste économique     │                          │
│   └────────────────────────────────────────────┘                          │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│ [FOOTER]                                                                    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.3 Page article — Avec paywall (visiteur)

```
│   │  Corps de l'article. Premier paragraphe visible. Le visiteur peut      │
│   │  lire environ 3–4 lignes d'introduction avant que le paywall           │
│   │  s'affiche...                                                           │
│   │                                                                         │
│   │  ┌──────────────────────────────────────────────────────────────────┐  │
│   │  │  MASQUE GRADIENT (transparent → fond page)                       │  │
│   │  │  ████████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░                 │  │
│   │  └──────────────────────────────────────────────────────────────────┘  │
│   │  ┌──────────────────────────────────────────────────────────────────┐  │
│   │  │                    PAYWALL CARD                                  │  │
│   │  │              fond blanc, shadow-lg, rounded-xl                   │  │
│   │  │                                                                  │  │
│   │  │         🔒  Contenu réservé aux abonnés                          │  │
│   │  │                                                                  │  │
│   │  │  Cet article est réservé aux abonnés Cameroon Tribune.           │  │
│   │  │  Abonnez-vous pour accéder à l'intégralité des articles         │  │
│   │  │  premium et aux éditions PDF du journal.                        │  │
│   │  │                                                                  │  │
│   │  │  ┌───────────────────────────────────┐                          │  │
│   │  │  │    S'abonner — À partir de XX FCFA │  ← bg #0A8A43 blanc     │  │
│   │  │  └───────────────────────────────────┘                          │  │
│   │  │                                                                  │  │
│   │  │  Déjà abonné ?  [Se connecter]  ← lien #0A8A43                  │  │
│   │  └──────────────────────────────────────────────────────────────────┘  │
```

### 3.4 Page rubrique (ex. Économie)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [HEADER]                                                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  HERO RUBRIQUE — fond gradient #1FA9E1 → #0A8A43 (couleur rubrique)        │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  ÉCONOMIE                                        texte BLANC        │   │
│  │  Actualités économiques du Cameroun et d'Afrique                   │   │
│  │  ───── animation stagger slide-up ─────                            │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  FILTRES : [Tous ▼]  [Cette semaine ▼]  [🔒 Premium seulement]             │
│                                                                             │
│  ┌──────────────────────────────────────────┐  ┌──────────────────────────┐│
│  │  ARTICLE VEDETTE (8 col)                 │  │  TOP ARTICLES (4 col)    ││
│  │  [IMG 16:9]                              │  │                          ││
│  │  Titre article vedette — 24px            │  │  1. Titre court · 3 min  ││
│  │  Chapeau · Auteur · 26 mai               │  │  2. Titre court · 5 min  ││
│  │                                          │  │  3. Titre court · 2 min  ││
│  └──────────────────────────────────────────┘  │  4. Titre court · 4 min  ││
│                                                 └──────────────────────────┘│
│                                                                             │
│  GRILLE ARTICLES (12 col = 4×3 articles + pagination)                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐                  │
│  │ [IMG]    │  │ [IMG]    │  │ [IMG]    │  │ [IMG]    │                  │
│  │ Titre 1  │  │ Titre 2  │  │ Titre 3  │  │ Titre 4  │                  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘                  │
│  ... (3 lignes)                                                             │
│                                                                             │
│  [← Précédent]  1  [2]  3  4  [Suivant →]                                 │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│ [FOOTER]                                                                    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.5 Page Kiosque PDF

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [HEADER]                                                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  KIOSQUE NUMÉRIQUE — fond #1D2939                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  📰  Kiosque Numérique                              texte BLANC     │   │
│  │  Accédez aux éditions PDF de Cameroon Tribune                       │   │
│  │  Dernière édition : Lundi 26 Mai 2026 — N° 14 823                   │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ÉDITION DU JOUR                                                            │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │  ┌──────────┐  CAMEROON TRIBUNE — Lundi 26 Mai 2026                  │  │
│  │  │ [COUV    │  N° 14 823 · 16 pages                                  │  │
│  │  │  PDF     │                                                         │  │
│  │  │ 120×160] │  ─────────────────────────────────────────────────     │  │
│  │  └──────────┘  [  📖 Lire en ligne  ]  [  ⬇ Télécharger PDF  ]      │  │
│  │                 bg #0A8A43             bg #1FA9E1                     │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
│  ARCHIVES — [Sélectionner le mois ▼]  [2026 ▼]                             │
│                                                                             │
│  MAI 2026                                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ [COUV]   │  │ [COUV]   │  │ [COUV]   │  │ [COUV]   │  │ [COUV]   │    │
│  │ 26 mai   │  │ 25 mai   │  │ 24 mai   │  │ 23 mai   │  │ 22 mai   │    │
│  │ N°14 823 │  │ N°14 822 │  │ N°14 821 │  │ N°14 820 │  │ N°14 819 │    │
│  │ [Lire]   │  │ [Lire]   │  │ [Lire]   │  │ [Lire]   │  │ [Lire]   │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│ [FOOTER]                                                                    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. SITE ÉDITORIAL CT — MOBILE

### 4.1 Page d'accueil mobile (375px)

```
┌─────────────────────┐  375px
│ ≡  [LOGO CT]    🔍 👤│  Header mobile compact (64px)
│─────────────────────│  border-bottom
│                     │
│ HERO (pleine largeur)│
│ ┌───────────────────┐│
│ │ [IMAGE 16:9]      ││
│ │ ███████████████   ││
│ │ ███████████████   ││
│ │ ───────gradient───││
│ │ [● POLITIQUE]     ││
│ │ Titre article sur ││  24px bold
│ │ deux lignes max   ││
│ │ Auteur · 8 min    ││  12px
│ └───────────────────┘│
│                     │
│ 🔴 BREAKING  ────── │  ticker scroll
│                     │
│ ─── ÉCONOMIE ─── → │
│ ┌───────────────────┐│
│ │[IMG] Titre art 1  ││  compact card
│ │ Auteur · 3 min    ││
│ └───────────────────┘│
│ ┌───────────────────┐│
│ │[IMG] Titre art 2  ││
│ │ Auteur · 5 min    ││
│ └───────────────────┘│
│ [Voir tout Économie] │  lien #1FA9E1
│                     │
│ ─── POLITIQUE ── →  │
│ (même structure)    │
│                     │
│ ─── KIOSQUE ─────── │
│ ┌───────────────────┐│
│ │ fond #1D2939      ││
│ │ [COUV] Ed. du jour││
│ │ [Lire le journal] ││
│ └───────────────────┘│
│                     │
│ [FOOTER réduit]     │
│  Rubriques | Légal  │
└─────────────────────┘
```

### 4.2 Page article mobile avec paywall

```
┌─────────────────────┐
│ ← [LOGO]        🔍  │
│─────────────────────│
│ [IMAGE COVER 16:9]  │
│ ██████████████████  │
│                     │
│ [● ÉCONOMIE] [🔒]   │
│                     │
│ Titre de l'article  │  24px bold Merriweather
│ sur deux lignes     │
│                     │
│ [AVATAR] Jean D.    │  auteur + méta
│ 8 min · 26/05/2026  │
│ ─────────────────── │
│                     │
│ Premier paragraphe  │  18px Merriweather
│ visible du texte    │  line-height 1.75
│ de l'article...     │
│                     │
│ ─────────gradient── │
│                     │
│ ┌─────────────────┐ │
│ │ 🔒 Contenu      │ │  paywall card
│ │ réservé abonnés │ │
│ │                 │ │
│ │ [S'ABONNER]     │ │  bg #0A8A43
│ │                 │ │
│ │ Déjà abonné ?   │ │
│ │ [Se connecter]  │ │
│ └─────────────────┘ │
└─────────────────────┘
```

---

## 5. PORTAIL ABONNÉ — WEB

### 5.1 Page de connexion

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [HEADER simplifié]                                                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   ◄─────────────── centré max-width 480px ──────────────────►              │
│                                                                             │
│   ┌───────────────────────────────────────────────────────────┐            │
│   │  CARD — fond blanc, shadow-xl, rounded-2xl, padding 32px  │            │
│   │                                                           │            │
│   │         [LOGO CT 140×56]   ← centré                       │            │
│   │                                                           │            │
│   │  ─────────────────────────────────────────               │            │
│   │                                                           │            │
│   │  Connexion                                    28px bold   │            │
│   │  Saisissez vos identifiants pour accéder à    14px gris   │            │
│   │  votre espace sécurisé.                                   │            │
│   │  ─────────────────────────────────────────               │            │
│   │                                                           │            │
│   │  ADRESSE E-MAIL                          10px ALL CAPS    │            │
│   │  ┌──────────────────────────────────┐                    │            │
│   │  │ ✉  nom@cameroun-tribune.cm       │  44px hauteur      │            │
│   │  └──────────────────────────────────┘  border #E4E7EC    │            │
│   │                                                           │            │
│   │  MOT DE PASSE               Identifiant oublié ?          │            │
│   │  ┌──────────────────────┐   12px #0A8A43                  │            │
│   │  │ 🔒  ••••••••      👁 │  44px hauteur                   │            │
│   │  └──────────────────────┘                                 │            │
│   │                                                           │            │
│   │  ☑ Rester connecté durant cette session   checkbox custom │            │
│   │                                                           │            │
│   │  ┌───────────────────────────────────────┐               │            │
│   │  │     Se connecter au portail           │  bg #0A8A43   │            │
│   │  └───────────────────────────────────────┘  48px h       │            │
│   │                                                           │            │
│   └───────────────────────────────────────────────────────────┘            │
│                                                                             │
│   ┌───────────────────────────────────────────────────────────┐            │
│   │  🛡 SÉCURITÉ INSTITUTIONNELLE — fond surfaceMuted         │            │
│   │  Vos transactions et sessions de lecture sont cryptées.   │            │
│   └───────────────────────────────────────────────────────────┘            │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Page de connexion — Mode 2FA (admin)

```
│   │  ← Retour                              14px gris         │            │
│   │                                                           │            │
│   │  Vérification 2FA                      28px bold         │            │
│   │  Saisissez le code à 6 chiffres depuis votre             │            │
│   │  application d'authentification.       14px gris         │            │
│   │                                                           │            │
│   │  🔑 jean.dupont@sopecam.cm             email confirmé    │            │
│   │                                                           │            │
│   │  ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐             │            │
│   │  │ 1  │ │ 2  │ │ 3  │ │ 4  │ │ 5  │ │ 6  │  44×48px   │            │
│   │  └────┘ └────┘ └────┘ └────┘ └────┘ └────┘  centred    │            │
│   │           focus → border #0A8A43                         │            │
│   │           error → border #ef4444                         │            │
│   │                                                           │            │
│   │  ┌───────────────────────────────────────┐               │            │
│   │  │           Vérifier le code            │               │            │
│   │  └───────────────────────────────────────┘               │            │
```

### 5.3 Dashboard abonné (espace-abonne)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [HEADER]                                                                    │
├────────────────────┬────────────────────────────────────────────────────────┤
│ SIDEBAR (240px)    │  CONTENU PRINCIPAL                                     │
│ fond surfaceMuted  │                                                        │
│                    │  Bonjour, Jean Dupont                       28px bold  │
│ [AVATAR 48px]      │  Lundi 26 Mai 2026 · 09:42                 14px gris  │
│ Jean Dupont        │  ─────────────────────────────────────────────────    │
│ Articles Numér.    │                                                        │
│ Expire 31/12/26    │  ┌──────────────────────┐ ┌─────────────────────────┐ │
│ ─────────────────  │  │  MON ABONNEMENT       │ │  LECTURE                │ │
│                    │  │  ─────────────────   │ │  ─────────────────────  │ │
│ 🏠 Accueil    ●    │  │  Formule :            │ │  Articles lus ce mois  │ │
│ 📰 Mes lectures    │  │  Articles Numériques  │ │  ████████░░  23/∞      │ │
│ 📄 Éditions PDF    │  │                       │ │                         │ │
│ 🔖 Favoris         │  │  Statut : ✅ Actif    │ │  Temps total : 4h 23m  │ │
│ 👤 Mon profil      │  │                       │ │                         │ │
│ 🔒 Sécurité        │  │  Expire le :          │ │  Article en cours :    │ │
│                    │  │  31 décembre 2026     │ │  "Titre article..."    │ │
│ ─────────────────  │  │                       │ │  ━━━━━░░░░░  62%       │ │
│                    │  │  [Renouveler]         │ │  [Reprendre →]         │ │
│ [→ Déconnexion]    │  └──────────────────────┘ └─────────────────────────┘ │
│                    │                                                        │
│                    │  DERNIERS ARTICLES LUS                                 │
│                    │  ──────────────────────────────────────────────────   │
│                    │  ┌───────────────────────────────────────────────┐    │
│                    │  │ [IMG 80px] Titre article · 26/05 · 62% lu     │    │
│                    │  │            [● ÉCONOMIE]  [Reprendre →]        │    │
│                    │  └───────────────────────────────────────────────┘    │
│                    │  ┌───────────────────────────────────────────────┐    │
│                    │  │ [IMG 80px] Titre article · 25/05 · 100% ✓    │    │
│                    │  │            [● POLITIQUE]                      │    │
│                    │  └───────────────────────────────────────────────┘    │
│                    │                                                        │
└────────────────────┴────────────────────────────────────────────────────────┘
```

### 5.4 Page Sécurité — Changement de mot de passe

```
│  CARD — Changer le mot de passe         ← icon 🔒 + titre 16px bold      │
│  ─────────────────────────────────────────────────────────────────────   │
│  Le mot de passe actuel est vérifié côté serveur. Le nouveau mot          │
│  de passe doit contenir au moins 8 caractères, une majuscule              │
│  et un chiffre.                             14px gris                     │
│                                                                           │
│  MOT DE PASSE ACTUEL                                                      │
│  ┌───────────────────────────────────────────────────────────┐           │
│  │  Votre mot de passe actuel                             👁  │           │
│  └───────────────────────────────────────────────────────────┘           │
│                                                                           │
│  NOUVEAU MOT DE PASSE                                                     │
│  ┌───────────────────────────────────────────────────────────┐           │
│  │  Minimum 8 caractères                                  👁  │           │
│  └───────────────────────────────────────────────────────────┘           │
│                                                                           │
│  ─── Force ───────────────────────────────                               │
│  ████ ████ ████ ░░░░    Bon   ← 3 barres colorées                        │
│                                                                           │
│  CONFIRMATION                                                             │
│  ┌───────────────────────────────────────────────────────────┐           │
│  │  Retapez le nouveau mot de passe                       👁  │           │
│  └───────────────────────────────────────────────────────────┘           │
│                                                                           │
│  Critères requis :                                                        │
│  ✅ Au moins 8 caractères       ← vert #22c55e si OK                     │
│  ⚪ Une lettre majuscule        ← gris si non rempli                     │
│  ⚪ Un chiffre                                                            │
│                                                                           │
│  ┌────────────────────────────────────┐                                  │
│  │  ℹ  Vous ne pouvez pas réutiliser  │  ← fond surfaceMuted            │
│  │  l'un de vos 3 derniers mots...    │                                  │
│  └────────────────────────────────────┘                                  │
│                                                                           │
│  ┌───────────────────────────────────────────────────────────┐           │
│  │           Mettre à jour le mot de passe                   │  bg green │
│  └───────────────────────────────────────────────────────────┘           │
```

---

## 6. APPLICATION MOBILE

### 6.1 Écran de connexion (375×812px)

```
┌─────────────────────┐
│                     │  status bar
│  ← [PageHeader]     │  "Connexion"
│─────────────────────│
│                     │
│   [LOGO CT 140×56]  │  centré
│                     │
│  ┌─────────────────┐│  CARD
│  │                 ││
│  │ Connexion       ││  28px bold
│  │ Saisissez vos   ││  14px gris
│  │ identifiants... ││
│  │─────────────────││
│  │                 ││
│  │ ADRESSE E-MAIL  ││  10px ALL CAPS
│  │ ┌─────────────┐ ││
│  │ │✉ email...   │ ││  44px border
│  │ └─────────────┘ ││
│  │                 ││
│  │ MOT DE PASSE    ││
│  │ [Identif. oublié?]  12px primary
│  │ ┌─────────────┐ ││
│  │ │🔒 ••••••• 👁│ ││
│  │ └─────────────┘ ││
│  │                 ││
│  │ ☑ Rester conn.  ││
│  │                 ││
│  │ ┌─────────────┐ ││
│  │ │Se connecter ││ ││  bg #0A8A43
│  │ └─────────────┘ ││
│  └─────────────────┘│
│                     │
│ ┌───────────────────┐│  security box
│ │🛡 SÉCURITÉ INSTIT.││
│ │ Vos transactions  ││
│ │ sont cryptées.    ││
│ └───────────────────┘│
└─────────────────────┘
```

### 6.2 Écran Accueil abonné

```
┌─────────────────────┐
│ [Accueil]     🔔    │  PageHeader
│─────────────────────│
│                     │
│  ┌─────────────────┐│  HERO
│  │ Bonjour Jean !  ││  18px bold
│  │ Votre espace    ││  14px gris
│  │ abonné          ││
│  └─────────────────┘│
│                     │
│  ┌─────────────────┐│  CARD abonnement
│  │ MON ABONNEMENT  ││
│  │ ──────────────  ││
│  │ Articles Numér. ││  16px bold
│  │ ✅ Actif        ││
│  │ Expire 31/12/26 ││  13px gris
│  │                 ││
│  │ [Voir détails→] ││  lien primary
│  └─────────────────┘│
│                     │
│  ┌─────────────────┐│  CARD lecture
│  │ EN COURS        ││
│  │ ──────────────  ││
│  │ "Titre article" ││  compact
│  │ ━━━━━░░░ 62%    ││  progress bar
│  │ [Reprendre →]   ││
│  └─────────────────┘│
│                     │
│  ┌─────────────────┐│  CARD dernières lectures
│  │ RÉCENTS         ││
│  │ • Art. 1 · ✓    ││
│  │ • Art. 2 · ✓    ││
│  │ [Voir tout →]   ││
│  └─────────────────┘│
│                     │
├─────────────────────┤
│ 🏠     📰    👤  🔔 │  tab bar
└─────────────────────┘
```

### 6.3 Écran Sécurité mobile

```
┌─────────────────────┐
│ ← Sécurité          │  PageHeader + back
│─────────────────────│
│                     │
│ ┌─────────────────┐ │  HERO
│ │ Réinitialisation│ │
│ │ Définissez un   │ │
│ │ nouveau mot de  │ │
│ │ passe sécurisé. │ │
│ └─────────────────┘ │
│                     │
│ ┌─────────────────┐ │  CARD
│ │ 🔒 Changer mdp  │ │
│ │ ─────────────── │ │
│ │                 │ │
│ │ [ERREUR BOX]    │ │  ← si erreur
│ │ ⚠ Message err.  │ │  fond rouge clair
│ │                 │ │
│ │ MOT DE PASSE    │ │
│ │ ACTUEL          │ │  10px ALL CAPS
│ │ ┌─────────────┐ │ │
│ │ │•••••••••  👁│ │ │
│ │ └─────────────┘ │ │
│ │                 │ │
│ │ NOUVEAU MDP     │ │
│ │ ┌─────────────┐ │ │
│ │ │Min 8 car. 👁│ │ │
│ │ └─────────────┘ │ │
│ │                 │ │
│ │ ██ ██ ██ ░░░░   │ │  force (3 barres)
│ │ Force : Bon     │ │  vert #22c55e
│ │                 │ │
│ │ CONFIRMATION    │ │
│ │ ┌─────────────┐ │ │
│ │ │Retapez...👁 │ │ │
│ │ └─────────────┘ │ │
│ │                 │ │
│ │ Critères :      │ │  12px bold
│ │ ✅ 8 caractères │ │  vert si OK
│ │ ⚪ Majuscule    │ │  gris si NON
│ │ ⚪ Chiffre      │ │
│ │                 │ │
│ │ ┌─────────────┐ │ │
│ │ │ℹ 3 derniers│ │ │  historyNote
│ │ │ mots de passe││ │  fond muted
│ │ └─────────────┘ │ │
│ │                 │ │
│ │ [Mettre à jour] │ │  bg primary
│ └─────────────────┘ │
│                     │
│ ┌─────────────────┐ │  CARD conseils
│ │ 🛡 Conseils     │ │
│ │ ✓ Mot de passe  │ │
│ │   unique/service│ │
│ │ ✓ Maj+chiffres  │ │
│ │ ✓ Ne pas partag.│ │
│ │ ✓ Changer rég.  │ │
│ └─────────────────┘ │
└─────────────────────┘
```

---

## 7. ÉTATS INTERACTIFS DES COMPOSANTS

### 7.1 Bouton — 5 états

```
DEFAULT     HOVER       LOADING     DISABLED    DESTRUCTIVE
┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐
│ Libellé │ │ Libellé │ │ ⟳ ...   │ │ Libellé │ │ Suppr.  │
└─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘
bg #0A8A43  bg #066833   bg #0A8A43  bg #9CA3AF  bg #F21F26
text blanc  text blanc   text blanc  text blanc  text blanc
            ↓ opacity    spinner     opacity 50% hover #C9171D
            0.9          animate
```

### 7.2 Champ de formulaire — 4 états

```
DEFAULT              FOCUS                ERROR                SUCCESS
┌────────────────┐   ┌────────────────┐   ┌────────────────┐   ┌────────────────┐
│ Placeholder... │   │ Valeur saisie  │   │ Valeur erreur  │   │ Valeur valid.  │
└────────────────┘   └────────────────┘   └────────────────┘   └────────────────┘
border #E4E7EC       border #0A8A43       border #ef4444       border #22c55e
bg blanc             bg blanc             bg #fef2f2            bg blanc
                     ring 2px #0A8A43     ⚠ Message d'erreur   ✓ (icône)
                                          12px #b91c1c
```

### 7.3 Badge rubrique

```
● POLITIQUE   ● ÉCONOMIE   ● SOCIÉTÉ   ● SPORT   ● CULTURE   ● INTERNATIONAL
bg #0A8A43   bg #1FA9E1   bg #475467  bg #E8C21A bg #8B5CF6  bg #F59E0B
text blanc   text blanc   text blanc  text dark  text blanc   text blanc
8px radius   padding 4x8  11px font   11px font  11px font    11px font
```

### 7.4 Badge premium / statuts

```
🔒 PREMIUM    ✅ ACTIF    ❌ EXPIRÉ   ⚠️ EN EXPIR.  🔒 SUSPENDU
bg #F21F26    bg #22c55e  bg #9CA3AF  bg #F59E0B    bg #6B7280
text blanc    text blanc  text blanc  text blanc    text blanc
```

### 7.5 Card — États hover

```
DEFAULT                         HOVER
┌───────────────────────────┐   ┌───────────────────────────┐
│ [IMAGE]                   │   │ [IMAGE légèrement zoomé]  │
│                           │   │                           │
│ [● RUB]  Titre article    │   │ [● RUB]  Titre article    │
│ Auteur · 3 min            │   │ Auteur · 3 min            │
└───────────────────────────┘   └───────────────────────────┘
shadow-sm                        shadow-lg
                                 transform: translateY(-2px)
                                 transition: 0.25s ease-out
```

### 7.6 Indicateur de force du mot de passe

```
FAIBLE (score 1)   MOYEN (score 2)    BON (score 3)     EXCELLENT (score 4)
████░░░░           ████████░░░░       ████████████░░   ████████████████
bg #ef4444         bg #f59e0b         bg #22c55e        bg #16a34a
"Faible"           "Moyen"            "Bon"             "Excellent"
```

---

## 8. DASHBOARD ABONNÉ

### 8.1 Vue d'ensemble responsive

```
DESKTOP (≥1024px)           TABLET (768–1023px)         MOBILE (<768px)
───────────────────────     ───────────────────────     ───────────────────
┌──sidebar──┬──main──┐      ┌────────────────────┐      ┌──────────────────┐
│ 240px     │        │      │ Header + nav top    │      │ Header + menu ≡  │
│           │ Cards  │      ├────────────────────┤      │                  │
│ Navigation│ en     │      │ Cards en grille 2  │      │ Cards en         │
│ visible   │ grille │      │ colonnes            │      │ liste 1 colonne  │
│           │ 3 col  │      │                    │      │                  │
└───────────┴────────┘      └────────────────────┘      └──────────────────┘
```

### 8.2 KPIs cards

```
┌─────────────────────────┐   ┌─────────────────────────┐
│  MON ABONNEMENT          │   │  LECTURE                 │
│  ─────────────────────  │   │  ─────────────────────   │
│  Formule                 │   │  Articles lus ce mois    │
│  Articles Numériques     │   │  ████████████░░░  23     │
│                          │   │                          │
│  Statut : ✅ Actif        │   │  Temps total : 4h 23min  │
│  Expire : 31/12/2026     │   │                          │
│                          │   │  Article en cours :      │
│  ░░░░░░░░░░░░░░ 68%     │   │  "Titre article…"        │
│  ← temps restant         │   │  ━━━━━━━░░░░  62%        │
│                          │   │  [Reprendre la lecture→] │
│  [Renouveler →]          │   └─────────────────────────┘
└─────────────────────────┘

┌─────────────────────────┐   ┌─────────────────────────┐
│  MES FAVORIS             │   │  NOTIFICATIONS           │
│  ─────────────────────  │   │  ─────────────────────   │
│  [IMG] Titre art 1       │   │  🔔 Activées             │
│  [IMG] Titre art 2       │   │                          │
│  [IMG] Titre art 3       │   │  Nouvelle édition :      │
│                          │   │  Lun 26 Mai ✓ (08:14)   │
│  +12 articles            │   │  Sam 25 Mai ✓ (08:09)   │
│  [Voir mes favoris →]    │   │  Ven 24 Mai ✓ (08:21)   │
└─────────────────────────┘   └─────────────────────────┘
```

---

## 9. RESPONSIVE — TABLEAUX COMPARATIFS

### 9.1 Grille d'articles selon breakpoint

| Breakpoint | Colonnes | Articles/ligne | Variante carte |
|---|---|---|---|
| `xs` (< 480px) | 1 | 1 | Compact liste |
| `sm` (480–767px) | 2 | 2 | Compact |
| `md` (768–1023px) | 2–3 | 2–3 | Default |
| `lg` (1024–1279px) | 3–4 | 3–4 | Default |
| `xl` (≥ 1280px) | 4 | 4 | Default + featured |

### 9.2 Navigation selon breakpoint

| Breakpoint | Navigation |
|---|---|
| `xs/sm` | Menu hamburger ≡ → drawer overlay |
| `md` | Navigation top condensée |
| `lg/xl` | Header 3 niveaux complet |

### 9.3 Sidebar abonné selon breakpoint

| Breakpoint | Sidebar |
|---|---|
| `xs/sm/md` | Barre de navigation en bas (tab bar) |
| `lg/xl` | Sidebar gauche 240px fixe |

### 9.4 Typographie responsive

| Élément | Mobile | Tablet | Desktop |
|---|---|---|---|
| Titre hero | 24px | 28px | 32px |
| Titre article | 22px | 26px | 32px |
| Corps article | 16px | 17px | 18px |
| Titre rubrique | 20px | 24px | 28px |
| Label nav | 13px | 14px | 14px |

---

*CT-DOC-DESIGN-002 — Maquettes Haute Fidélité — Mai 2026*  
*Basé sur le code source next-journal-numerique, abonnement et expo-abonnement-numerique*  
*Tokens de design : [CHARTE_UX_UI_DESIGN_SYSTEM.md](CHARTE_UX_UI_DESIGN_SYSTEM.md)*
