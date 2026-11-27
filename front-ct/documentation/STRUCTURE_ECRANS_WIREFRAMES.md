# STRUCTURE DES ÉCRANS / WIREFRAMES
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-PROMO-006  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document de référence UX — à valider avant développement  

---

## CONVENTIONS

```
┌─────────────────┐   Bloc / section de page
│                 │
└─────────────────┘

[Bouton]           Bouton cliquable
[Bouton primaire]  Action principale (fond vert #0A8A43)
[Bouton secondaire] Action secondaire (bordure, transparent)

«Champ de saisie»  Input, textarea, select
⊕ / ⊘             Toggle actif / inactif
▼                  Dropdown / accordéon fermé
▲                  Dropdown / accordéon ouvert
░░░░               Image / média placeholder
////               Zone premium / verrouillée
···                Contenu tronqué / résumé
↗                  Lien externe
```

---

## COMPOSANTS PARTAGÉS

### A. HEADER (Desktop)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ┌──────────┐  Politique  Économie  Société  Sports  Présidentiel  Plus ▼   │
│  │ LOGO CT  │                                                                │
│  └──────────┘  CT Vérifie  Multimédia  Kiosque           [🔍]  [S'abonner] │
├─────────────────────────────────────────────────────────────────────────────┤
│  ⚡ BREAKING  ░░░ Texte alerte défilant de droite à gauche ░░░             │
└─────────────────────────────────────────────────────────────────────────────┘

Éléments :
• Logo CT — lien vers Accueil
• Niveau 1 nav : Politique | Économie | Société | Sports | Présidentiel | Plus ▼
• Niveau 2 nav : CT Vérifie | Multimédia | Kiosque
• Icône Recherche [🔍] — ouvre barre de recherche inline
• Bouton [S'abonner] — CTA primaire vert
• Si connecté : remplace [S'abonner] par [Avatar + Prénom ▼]
• Breaking News : bandeau rouge (#F21F26) — masqué si aucune alerte active
```

### B. HEADER (Mobile — ≤ 768px)

```
┌─────────────────────────────────────┐
│  [☰]    LOGO CT      [🔍]  [Abo]   │
├─────────────────────────────────────┤
│  ⚡ Texte alerte défilant ···       │
└─────────────────────────────────────┘

• [☰] ouvre le Drawer de navigation (Parcours UX — section 14)
• [Abo] bouton compact vert
```

### C. FOOTER

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ┌──────────────┐  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐ │
│  │  LOGO CT     │  │  Navigation   │  │  Services     │  │  Contact      │ │
│  │  © 2026      │  │  · Accueil    │  │  · Kiosque    │  │  📍 Yaoundé   │ │
│  │  SOPECAM     │  │  · Politique  │  │  · Abonnement │  │  📞 +237...   │ │
│  │              │  │  · Économie   │  │  · Emplois    │  │  ✉ contact@ct │ │
│  │  [f] [𝕏] [📷]│  │  · Société   │  │  · Publicité  │  │               │ │
│  └──────────────┘  └───────────────┘  └───────────────┘  └───────────────┘ │
├─────────────────────────────────────────────────────────────────────────────┤
│         Mentions légales · Politique de confidentialité · Plan du site      │
└─────────────────────────────────────────────────────────────────────────────┘
```

### D. BARRE DE RECHERCHE (Inline)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  [←]  «  Rechercher sur Cameroon Tribune...          »  [Rechercher]        │
└─────────────────────────────────────────────────────────────────────────────┘
         │
         (Saisie ≥ 3 caractères)
         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  Suggestions :                                                               │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │  📰  Titre article 1 — Politique                         23 mai     │    │
│  │  📰  Titre article 2 — Économie                          21 mai     │    │
│  │  👤  Nom personnalité                                              │    │
│  │  ─────────────────────────────────────────────────────────────────  │    │
│  │  Voir tous les résultats pour « [mot-clé] »  →                     │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## ÉCRAN 1 — ACCUEIL

```
HEADER
────────────────────────────────────────────────────────────────────────────────

┌─────────────────────────────────────────────────────┐ ┌──────────────────────┐
│                                                     │ │    ARTICLE HERO 2    │
│         ARTICLE HERO PRINCIPAL                      │ │  ░░░░░░░░░░░░░░░░░░ │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │ │  [POLITIQUE]         │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │ │  Titre article ···   │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │ │  23 mai              │
│                                                     │ ├──────────────────────┤
│  [ÉCONOMIE]  🔒 PREMIUM                             │ │    ARTICLE HERO 3    │
│  Titre principal long de l'article mis en avant     │ │  ░░░░░░░░░░░░░░░░░░ │
│  Chapeau résumant le contenu en 2 lignes ···        │ │  [SOCIÉTÉ]           │
│  Jean Dupont · 23 mai · 4 min                       │ │  Titre article ···   │
└─────────────────────────────────────────────────────┘ │  22 mai              │
                                                        └──────────────────────┘

────────────────────────────────────────────────────────────────────────────────
  ⚡ EN CONTINU — Dernières publications
────────────────────────────────────────────────────────────────────────────────

┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ ░░░░░░░░░░░░ │ │ ░░░░░░░░░░░░ │ │ ░░░░░░░░░░░░ │ │ ░░░░░░░░░░░░ │
│ [SPORT]      │ │ [POLITIQUE]  │ │ [SOCIÉTÉ] 🔒 │ │ [ÉCONOMIE]   │
│ Titre ···    │ │ Titre ···    │ │ Titre ···    │ │ Titre ···    │
│ 14h · 2 min  │ │ 13h · 3 min  │ │ 12h · 5 min  │ │ 11h · 2 min  │
└──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘

────────────────────────────────────────────────────────────────────────────────
  POLITIQUE  ── ── ── ── ── ── ── ── ── ── ── ── ── ── [Voir tout Politique →]
────────────────────────────────────────────────────────────────────────────────

┌─────────────────────────────────────────┐  ┌──────────────┐  ┌──────────────┐
│ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │
│ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │  │ [POLITIQUE]  │  │ [POLITIQUE]  │
│ Article politique principal — titre     │  │ Titre ···    │  │ Titre ···    │
│ Auteur · Date                           │  │ Date · min   │  │ Date · min   │
└─────────────────────────────────────────┘  └──────────────┘  └──────────────┘

────────────────────────────────────────────────────────────────────────────────
  BLOC KIOSQUE DU JOUR + CTA ABONNEMENT
────────────────────────────────────────────────────────────────────────────────

┌───────────────────────────────┐  ┌─────────────────────────────────────────┐
│  📰 ÉDITION DU JOUR           │  │   🌟 Accédez à tout le contenu CT       │
│  ┌─────┐  Cameroon Tribune    │  │                                         │
│  │░░░░░│  N° XXXX             │  │   Articles premium · Kiosque PDF        │
│  │░░░░░│  23 mai 2026         │  │   Archives depuis 1974                  │
│  │░░░░░│  32 pages            │  │                                         │
│  └─────┘                      │  │   [S'abonner — dès XXXF/mois]           │
│  [Voir le kiosque →]          │  │   [Voir les offres]                     │
└───────────────────────────────┘  └─────────────────────────────────────────┘

────────────────────────────────────────────────────────────────────────────────
  ÉCONOMIE  ── ── ── ── ── ── ── ── ── ── ── ── ── ── [Voir tout Économie →]
────────────────────────────────────────────────────────────────────────────────
[même structure que bloc Politique — 1 article principal + 2 secondaires]

────────────────────────────────────────────────────────────────────────────────
  🎬 MULTIMÉDIA — Dernières vidéos & podcasts
────────────────────────────────────────────────────────────────────────────────

┌──────────────────────┐  ┌──────────────────────┐  ┌──────────────────────┐
│  ░░░░░░░░░░░░░░░░░░  │  │  ░░░░░░░░░░░░░░░░░░  │  │  ░░░░░░░░░░░░░░░░░░  │
│  ▶ [▶ Play]          │  │  ▶ [▶ Play]          │  │  🎙 [▶ Écouter]      │
│  Titre vidéo ···     │  │  Titre vidéo ···     │  │  Titre podcast ···   │
│  12 min · Hier       │  │  8 min · 2 jours     │  │  25 min · 3 jours    │
└──────────────────────┘  └──────────────────────┘  └──────────────────────┘

────────────────────────────────────────────────────────────────────────────────
  PUBLICITÉ — Bannière leaderboard 970×90
────────────────────────────────────────────────────────────────────────────────

┌─────────────────────────────────────────────────────────────────────────────┐
│                        [ESPACE PUBLICITAIRE]                                │
└─────────────────────────────────────────────────────────────────────────────┘

FOOTER
```

**Blocs et comportements :**
- Hero principal : article mis en avant par la rédaction (champ `featured: true` dans Strapi)
- En continu : 4 derniers articles toutes rubriques, actualisation toutes les 5 min
- Blocs rubriques : affichés dans l'ordre de configuration du CMS (Global)
- Kiosque du jour : conditionnel — masqué si aucune édition publiée

---

## ÉCRAN 2 — PAGE RUBRIQUE

```
HEADER
────────────────────────────────────────────────────────────────────────────────

┌─────────────────────────────────────────────────────────────────────────────┐
│                    BANNIÈRE HÉROS RUBRIQUE                                  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░░░  POLITIQUE  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░░░  Actualité politique nationale ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
└─────────────────────────────────────────────────────────────────────────────┘

Accueil > Politique

────────────────────────────────────────────────────────────────────────────────
  Sous-rubriques :
  [Toutes]  [Assemblée Nationale]  [Partis Politiques]  [Élections]  [Sénat]
────────────────────────────────────────────────────────────────────────────────

┌──────────────────────────────────────────────────────────────────┐ ┌────────┐
│                     ARTICLE EN VEDETTE                           │ │SIDEBAR │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ │        │
│  [POLITIQUE] [ASSEMBLÉE NATIONALE]  🔒 PREMIUM                   │ │Tendance│
│  Titre long de l'article mis en vedette dans cette rubrique      │ │        │
│  Chapeau en 2-3 lignes résumant le contenu de l'article ···      │ │ 1. ··· │
│  Jean Dupont · 23 mai 2026 · 6 min de lecture                    │ │ 2. ··· │
└──────────────────────────────────────────────────────────────────┘ │ 3. ··· │
                                                                      │ 4. ··· │
┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │ 5. ··· │
│ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │               │        │
│ [POLITIQUE]  │  │ [POLITIQUE]  │  │ [POL.] 🔒    │               │────────│
│ Titre ···    │  │ Titre ···    │  │ Titre ···    │               │Pub 300 │
│ Auteur · 22h │  │ Auteur · 1j  │  │ Auteur · 2j  │               │  ×250  │
└──────────────┘  └──────────────┘  └──────────────┘               │        │
                                                                      │        │
┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │        │
│ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │               │        │
│ [POLITIQUE]  │  │ [POL.] 🔒    │  │ [POLITIQUE]  │               │        │
│ Titre ···    │  │ Titre ···    │  │ Titre ···    │               └────────┘
│ Auteur · 3j  │  │ Auteur · 4j  │  │ Auteur · 5j  │
└──────────────┘  └──────────────┘  └──────────────┘

────────────────────────────────────────────────────────────────────────────────
                    [Charger plus d'articles]
────────────────────────────────────────────────────────────────────────────────

FOOTER
```

**Comportements :**
- Couleur de la bannière héros = couleur identitaire de la rubrique (Strapi `color`)
- Sous-rubriques : filtre les articles par relation `rubric` enfant
- Sidebar : visible desktop uniquement — masquée sur mobile
- [Charger plus] : pagination infinie — appel `GET /articles?rubrique=X&page=N+1`

---

## ÉCRAN 3 — PAGE ARTICLE (Standard)

```
HEADER
────────────────────────────────────────────────────────────────────────────────

Accueil > Politique > Titre de l'article

┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  [POLITIQUE]   23 mai 2026   5 min de lecture                               │
│                                                                             │
│  Titre principal de l'article sur une ou deux lignes maximum                │
│                                                                             │
│  Chapeau : résumé accrocheur de l'article en 2-3 phrases pour               │
│  donner envie au lecteur de lire la suite du contenu éditorial ···          │
│                                                                             │
│  Par Jean Dupont  |  ↗ Partager [f] [𝕏] [📋]  |  [♡ Favoris]              │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░░  IMAGE DE COUVERTURE PLEINE LARGEUR  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  Légende de l'image — Crédit photo : nom du photographe                     │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────┐  ┌──────────────────┐
│  CORPS DE L'ARTICLE                                   │  │     SIDEBAR      │
│                                                       │  │                  │
│  [A-] [A] [A+]  [🌙 Mode sombre]                     │  │ ┌──────────────┐ │
│  ───────────────────────────────────────              │  │ │ À lire aussi │ │
│                                                       │  │ │              │ │
│  Paragraphe 1 — texte de l'article, corps             │  │ │ ░░░░░░░░░░░░ │ │
│  éditorial complet sur la longueur voulue             │  │ │ Titre ···    │ │
│  par la rédaction, sans limitation.                   │  │ │              │ │
│                                                       │  │ │ ░░░░░░░░░░░░ │ │
│  Titre H2 de section                                  │  │ │ Titre ···    │ │
│                                                       │  │ │              │ │
│  Paragraphe 2 — suite du contenu éditorial            │  │ │ ░░░░░░░░░░░░ │ │
│  avec les développements nécessaires.                 │  │ │ Titre ···    │ │
│                                                       │  │ └──────────────┘ │
│  ┌─────────────────────────────────────────────┐     │  │                  │
│  │  " Citation mise en valeur — blockquote "   │     │  │ ┌──────────────┐ │
│  │  — Source de la citation                    │     │  │ │  Pub 300×250 │ │
│  └─────────────────────────────────────────────┘     │  │ │              │ │
│                                                       │  │ └──────────────┘ │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░     │  │                  │
│  Image intégrée dans l'article — avec légende         │  │                  │
│                                                       │  │                  │
│  Paragraphe 3 — texte du contenu···                   │  │                  │
│                                                       │  └──────────────────┘
│  ───────────────────────────────────────              │
│  Mots-clés : [POLITIQUE] [ASSEMBLÉE] [LOI]            │
│  ───────────────────────────────────────              │
│                                                       │
│  ┌─────────────────────────────────────────────┐     │
│  │  ░░  Jean Dupont                            │     │
│  │      Journaliste politique depuis 2010      │     │
│  │      Spécialiste des institutions           │     │
│  └─────────────────────────────────────────────┘     │
│                                                       │
│  ↗ Partager [f] [𝕏] [📋 Copier lien]                 │
│                                                       │
└───────────────────────────────────────────────────────┘

────────────────────────────────────────────────────────────────────────────────
  ARTICLES LIÉS — Dans la même rubrique
────────────────────────────────────────────────────────────────────────────────

┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │
│ [POLITIQUE]  │  │ [POLITIQUE]  │  │ [POL.] 🔒    │  │ [POLITIQUE]  │
│ Titre ···    │  │ Titre ···    │  │ Titre ···    │  │ Titre ···    │
│ Date         │  │ Date         │  │ Date         │  │ Date         │
└──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘

FOOTER
```

---

## ÉCRAN 4 — PAGE ARTICLE (Premium — Paywall)

```
[Structure identique à l'Écran 3 jusqu'au corps de l'article]

┌───────────────────────────────────────────────────────┐
│  CORPS DE L'ARTICLE — Aperçu partiel                  │
│                                                       │
│  Paragraphe 1 — début du contenu visible pour         │
│  tous les lecteurs afin de donner envie de lire       │
│  la suite de l'article complet...                     │
│                                                       │
│  Début du paragraphe 2 visible sur quelques           │
│  mots avant la troncature du contenu ···              │
│                                                       │
├───────────────────────────────────────────────────────┤
│  ╔═══════════════════════════════════════════════╗   │
│  ║           🔒 CONTENU PREMIUM                  ║   │
│  ║                                               ║   │
│  ║   La suite de cet article est réservée        ║   │
│  ║   aux abonnés Cameroon Tribune.               ║   │
│  ║                                               ║   │
│  ║   ┌──────────────┐  ┌──────────────────────┐ ║   │
│  ║   │ NUMÉRIQUE    │  │     COMBINÉ          │ ║   │
│  ║   │ Articles +   │  │  Articles + Kiosque  │ ║   │
│  ║   │ XXXF/mois    │  │     XXXF/mois        │ ║   │
│  ║   │ [Choisir]    │  │     [Choisir]        │ ║   │
│  ║   └──────────────┘  └──────────────────────┘ ║   │
│  ║                                               ║   │
│  ║   Déjà abonné ? [Se connecter]                ║   │
│  ╚═══════════════════════════════════════════════╝   │
└───────────────────────────────────────────────────────┘
```

---

## ÉCRAN 5 — KIOSQUE NUMÉRIQUE

```
HEADER
────────────────────────────────────────────────────────────────────────────────

Accueil > Kiosque numérique

┌─────────────────────────────────────────────────────────────────────────────┐
│                SECTION HÉROS — ÉDITION DU JOUR                              │
│  Fond sombre #121826                                                        │
│                                                                             │
│  ┌───────────────────┐          Certification e-Paper Premium               │
│  │                   │                                                      │
│  │   ░░░░░░░░░░░░░   │   Cameroon Tribune                                   │
│  │   ░░ COUVERTURE░  │   "Citation d'accroche éditoriale ···"               │
│  │   ░░░░░░░░░░░░░   │                                                      │
│  │   [DISPONIBLE]    │   Référence : N° XXXX                                │
│  │   ░░░░░░░░░░░░░   │   Parution  : LUNDI 23 MAI                           │
│  │                   │   Qualité   : 32 PAGES HD                            │
│  │                   │                                                      │
│  └───────────────────┘   [📖 OUVRIR LE KIOSQUE]  [💳 ACHAT UNITAIRE]        │
│                                                                             │
│                           🔒 Accès sécurisé   ⚡ Archives de 1974           │
└─────────────────────────────────────────────────────────────────────────────┘

────────────────────────────────────────────────────────────────────────────────
  Catalogue — Parcourir les éditions
────────────────────────────────────────────────────────────────────────────────

[TOUTES LES PARUTIONS]  [CAMEROON TRIBUNE]  [NYANGA]  [CT WEEKEND]    [🔍 🎚]

┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  ░░░░░░░░░░  │  │  ░░░░░░░░░░  │  │  ░░░░░░░░░░  │  │  ░░░░░░░░░░  │
│  ░░░░░░░░░░  │  │  ░░░░░░░░░░  │  │  ░░░░░░░░░░  │  │  ░░░░░░░░░░  │
│  ░░░░░░░░░░  │  │  ░░░░░░░░░░  │  │  ░░░░░░░░░░  │  │  ░░░░░░░░░░  │
│  CT — N°XXXX │  │  CT — N°XXXX │  │  Nyanga — N° │  │  CT — N°XXXX │
│  23 mai      │  │  22 mai      │  │  21 mai      │  │  20 mai      │
│  [👁 Lire]   │  │  [👁 Lire]   │  │  [👁 Lire]   │  │  [💳 Acheter]│
└──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘

                          [Voir toutes les archives →]

FOOTER
```

### COMPOSANT LECTEUR PDF (KiosqueReader)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  [✕ Fermer]      N° XXXX — 23 mai 2026      [↓ Télécharger]  [⛶ Plein écran]│
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│                         ░░░░░░░░░░░░░░░░░░                                 │
│                         ░░░░░░░░░░░░░░░░░░                                 │
│                         ░░░  PAGE PDF  ░░░                                 │
│                         ░░░░░░░░░░░░░░░░░░                                 │
│                         ░░░░░░░░░░░░░░░░░░                                 │
│                                                                             │
│                         ░░░░░░░░░░░░░░░░░░                                 │
│                         ░░░░░░░░░░░░░░░░░░                                 │
│                         ░░░  PAGE PDF  ░░░                                 │
│                         ░░░░░░░░░░░░░░░░░░                                 │
│                         ░░░░░░░░░░░░░░░░░░                                 │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│         [◀◀]   [◀]   Page  «3»  /  32   [▶]   [▶▶]   [🔍-] [🔍+]          │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## ÉCRAN 6 — GOUVERNEMENT

```
HEADER
────────────────────────────────────────────────────────────────────────────────

┌─────────────────────────────────────────────────────────────────────────────┐
│  BLOC PRÉSIDENCE                                                            │
│  ░░░░░░░░░░  République du Cameroun                                         │
│  ░░░ PHOTO ░  PRÉNOM NOM — Président de la République                       │
│  ░░░░░░░░░░  Depuis [année]                                                 │
└─────────────────────────────────────────────────────────────────────────────┘

────────────────────────────────────────────────────────────────────────────────
  Filtrer par ministère :
  [Tous]  [Primature]  [Défense]  [Économie]  [Santé]  [Éducation]  ···  [▼]
────────────────────────────────────────────────────────────────────────────────

┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│  ░░░░░░░░░  │  │  ░░░░░░░░░  │  │  ░░░░░░░░░  │  │  ░░░░░░░░░  │
│  ░░ PHOTO ░ │  │  ░░ PHOTO ░ │  │  ░░ PHOTO ░ │  │  ░░ PHOTO ░ │
│  ░░░░░░░░░  │  │  ░░░░░░░░░  │  │  ░░░░░░░░░  │  │  ░░░░░░░░░  │
│  Prénom NOM │  │  Prénom NOM │  │  Prénom NOM │  │  Prénom NOM │
│  Ministre   │  │  Ministre   │  │  Secrétaire │  │  Ministre   │
│  de ···     │  │  de ···     │  │  d'État ··· │  │  délégué ·· │
└─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘

────────────────────────────────────────────────────────────────────────────────
  Événements récents
────────────────────────────────────────────────────────────────────────────────

┌──────────────────────────────────────────────────────────────────────────┐
│  23 mai — Conseil des Ministres : Résumé du conseil tenu ce jour ···  →  │
├──────────────────────────────────────────────────────────────────────────┤
│  21 mai — Réunion interministérielle sur ···                          →  │
├──────────────────────────────────────────────────────────────────────────┤
│  19 mai — Communiqué de la Présidence ···                             →  │
└──────────────────────────────────────────────────────────────────────────┘

FOOTER
```

### SOUS-ÉCRAN : PROFIL MEMBRE DU GOUVERNEMENT

```
Accueil > Gouvernement > Prénom NOM

┌───────────────────────────────────────────────────────────────────────────┐
│  ┌──────────────────┐                                                     │
│  │                  │   Prénom NOM                                        │
│  │   ░░░░░░░░░░░░   │   Ministre de [Portefeuille]                        │
│  │   ░░░ PHOTO ░░   │   Nommé le [date] — Décret n° XXXX                 │
│  │   ░░░░░░░░░░░░   │                                                     │
│  └──────────────────┘   [f] [𝕏] [↗ Partager]                             │
│                                                                           │
│  BIOGRAPHIE                                                               │
│  ─────────────────────────────────────────────────────────────────────   │
│  Texte de biographie complet sur la personnalité, son parcours,           │
│  ses formations, ses distinctions ···                                     │
│                                                                           │
│  FONCTIONS ET MANDATS                                                     │
│  ─────────────────────────────────────────────────────────────────────   │
│  2024 — présent  Ministre de [Portefeuille]                               │
│  2020 — 2024     Secrétaire d'État chargé de ···                          │
│  2015 — 2020     Directeur général de ···                                 │
│                                                                           │
│  ARTICLES CT LIÉS                                                         │
│  ─────────────────────────────────────────────────────────────────────   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                    │
│  │ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │                    │
│  │ Titre ···    │  │ Titre ···    │  │ Titre ···    │                    │
│  │ 23 mai       │  │ 20 mai       │  │ 15 mai       │                    │
│  └──────────────┘  └──────────────┘  └──────────────┘                    │
└───────────────────────────────────────────────────────────────────────────┘
```

---

## ÉCRAN 7 — RECHERCHE (Page Résultats)

```
HEADER (avec barre de recherche active)
────────────────────────────────────────────────────────────────────────────────

«  cameroun éducation           »  [Rechercher]

──────────────────────────────────────────────────────
  47 résultats pour « cameroun éducation »
──────────────────────────────────────────────────────

Filtres :
Type :   [● Tous]  [○ Articles]  [○ Personnalités]  [○ Emplois]
Rubrique : [Toutes ▼]       Période : [Toutes ▼]

────────────────────────────────────────────────────────────────────────────────

┌─────────────────────────────────────────────────────────────────────────────┐
│  ░░░░░░░  [SOCIÉTÉ]  23 mai 2026  ·  4 min                                  │
│  Titre de l'article correspondant à la recherche                            │
│  Extrait du contenu avec les mots-clés en <strong>surbrillance</strong>...  │
│  Jean Dupont                                                      [🔒 PREM] │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  ░░░░░░░  [ÉCONOMIE]  21 mai 2026  ·  3 min                                 │
│  Titre du second résultat de recherche                                      │
│  Extrait avec mots-clés en surbrillance ···                                 │
│  Marie Martin                                                               │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  👤 PERSONNALITÉ  Prénom NOM — Spécialiste de l'éducation nationale         │
│  Directeur de l'enseignement supérieur ···                       [Voir →]   │
└─────────────────────────────────────────────────────────────────────────────┘

[1] [2] [3] ··· [10]  Suivant →

FOOTER
```

---

## ÉCRAN 8 — ABONNEMENT

```
HEADER
────────────────────────────────────────────────────────────────────────────────

┌─────────────────────────────────────────────────────┐  ┌─────────────────────┐
│  SECTION HÉROS — fond sombre                        │  │                     │
│                                                     │  │  ┌─────────────┐   │
│  Accédez à toute l'information                      │  │  │  ░░░░░░░░░  │   │
│  camerounaise sans limite                           │  │  │  ░░COUVERT░  │   │
│                                                     │  │  │  ░░░░░░░░░  │   │
│  ✓ Articles premium illimités                       │  │  └─────────────┘   │
│  ✓ Kiosque numérique (PDF)                          │  │   Édition DU JOUR  │
│  ✓ Archives depuis 1974                             │  │   N° XXXX          │
│  ✓ Accès multi-appareils                            │  │   CT — 23 mai      │
│                                                     │  └─────────────────────┘
└─────────────────────────────────────────────────────┘

────────────────────────────────────────────────────────────────────────────────
  Choisissez votre formule
  ○ Mensuel    ● Annuel (-20%)
────────────────────────────────────────────────────────────────────────────────

┌────────────────┐  ┌────────────────┐  ┌──────────────────┐  ┌──────────────┐
│  NUMÉRIQUE     │  │   KIOSQUE      │  │ ★ COMBINÉ        │  │  ENTREPRISE  │
│                │  │                │  │  Recommandé      │  │              │
│  Articles      │  │  Journal PDF   │  │  Articles +      │  │  Multi-users │
│  premium       │  │  quotidien     │  │  Kiosque PDF     │  │  Corporate   │
│                │  │                │  │                  │  │              │
│  XXXF          │  │  XXXF          │  │  XXXF            │  │  Sur devis   │
│  /mois         │  │  /mois         │  │  /mois           │  │              │
│                │  │                │  │                  │  │              │
│  · Articles ✓  │  │  · PDF ✓       │  │  · Articles ✓   │  │  · 1-∞ users │
│  · Kiosque ✗   │  │  · Articles ✗  │  │  · PDF ✓        │  │  · Tout ✓    │
│  · Archives 3m │  │  · Archives ✓  │  │  · Archives ✓   │  │  · Dashboard │
│                │  │                │  │                  │  │              │
│  [Choisir]     │  │  [Choisir]     │  │  [Choisir]       │  │  [Contacter] │
└────────────────┘  └────────────────┘  └──────────────────┘  └──────────────┘

────────────────────────────────────────────────────────────────────────────────
  FAQ — Questions fréquentes
────────────────────────────────────────────────────────────────────────────────

▼  Comment fonctionne l'abonnement numérique ?
▼  Puis-je annuler à tout moment ?
▼  Comment accéder au kiosque depuis mon téléphone ?
▼  Qu'est-ce que l'abonnement entreprise ?

FOOTER
```

---

## ÉCRAN 9 — ESPACE PERSONNEL

```
HEADER
────────────────────────────────────────────────────────────────────────────────

Accueil > Mon compte

┌─────────────────────────────────────────────────────────────────────────────┐
│  ░░ AVATAR ░░   Prénom NOM                                                  │
│                 Abonnement : COMBINÉ — Expire le 31 déc. 2026               │
│                 [Gérer mon abonnement ↗]                                    │
└─────────────────────────────────────────────────────────────────────────────┘

[Mes favoris]  [Historique]  [Mes éditions]  [Mon abonnement]  [Se déconnecter]
═══════════════════════════════════════════════════════════════════════════════

ONGLET : MES FAVORIS
──────────────────────────────────────────────────────────────────────────────

┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │  │ ░░░░░░░░░░░░ │
│ [POLITIQUE]  │  │ [ÉCONOMIE]🔒 │  │ [SOCIÉTÉ]    │  │ [SPORT]      │
│ Titre ···    │  │ Titre ···    │  │ Titre ···    │  │ Titre ···    │
│ 23 mai  [🗑] │  │ 20 mai  [🗑] │  │ 18 mai  [🗑] │  │ 15 mai  [🗑] │
└──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘

ONGLET : MES ÉDITIONS (si abonné kiosque)
──────────────────────────────────────────────────────────────────────────────

┌──────────────────────────────────────────────────────────────────────────┐
│  ░░░░░  CT — N° XXXX   23 mai 2026   32p   [👁 Lire]  [↓ Télécharger]  │
├──────────────────────────────────────────────────────────────────────────┤
│  ░░░░░  CT — N° XXXX   22 mai 2026   32p   [👁 Lire]  [↓ Télécharger]  │
├──────────────────────────────────────────────────────────────────────────┤
│  ░░░░░  Nyanga N° XX   01 mai 2026   64p   [👁 Lire]  [↓ Télécharger]  │
└──────────────────────────────────────────────────────────────────────────┘

FOOTER
```

---

## ÉCRAN 10 — EMPLOIS & APPELS D'OFFRES

```
HEADER
────────────────────────────────────────────────────────────────────────────────

[Offres d'emploi]  [Appels d'offres]  [Publier une offre →]

═══════════════════ OFFRES D'EMPLOI ═══════════════════════════════════════════

Secteur [Tous ▼]   Ville [Toutes ▼]   Type [CDI ▼]   Niveau [Tous ▼]   [Filtrer]

┌─────────────────────────────────────────────────────────────────────────────┐
│  ░░░  Intitulé du poste — Nom de l'entreprise                               │
│       📍 Yaoundé  ·  💼 CDI  ·  🎓 Bac+5  ·  ⏰ Expire le 30 juin          │
│       Courte description du poste et des missions attendues ···   [Voir →]  │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  ░░░  Intitulé du poste — Nom de l'entreprise                               │
│       📍 Douala  ·  💼 CDD  ·  🎓 Bac+3  ·  ⏰ Expire le 15 juin           │
│       Courte description ···                                      [Voir →]  │
└─────────────────────────────────────────────────────────────────────────────┘

[1] [2] [3] ··· Suivant →

═══════════════════ APPELS D'OFFRES ════════════════════════════════════════════

┌─────────────────────────────────────────────────────────────────────────────┐
│  📋  Intitulé de l'appel d'offres                                           │
│      Organisme émetteur · Secteur : Travaux publics · Limite : 10 juin      │
│      Résumé de l'objet du marché ···                              [Voir →]  │
└─────────────────────────────────────────────────────────────────────────────┘

FOOTER
```

---

## ÉCRAN 11 — FACT-CHECK (CT Vérifie)

```
HEADER
────────────────────────────────────────────────────────────────────────────────

┌─────────────────────────────────────────────────────────────────────────────┐
│  ✓ CT VÉRIFIE — La rédaction du Cameroon Tribune vérifie pour vous          │
│  l'information qui circule sur les réseaux sociaux et dans les médias.      │
│                                                                             │
│  [Signaler une rumeur →]                                                    │
└─────────────────────────────────────────────────────────────────────────────┘

Verdict :  [● Tous]  [○ ✅ Vrai]  [○ ❌ Faux]  [○ ⚠ Trompeur]  [○ ⏳ En cours]

┌─────────────────────────────────────────────────────────────────────────────┐
│  ❌ FAUX   "Affirmation à vérifier : texte de la rumeur ou de l'information"│
│  Auteur · 23 mai 2026                                                       │
│  La rédaction a vérifié cette information et conclut qu'elle est fausse ··· │
│                                                                    [Lire →] │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  ✅ VRAI   "Affirmation vérifiée : texte de la déclaration ou information"  │
│  Auteur · 21 mai 2026                                                       │
│  Après vérification, la rédaction confirme l'exactitude ···       [Lire →] │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  ⚠ TROMPEUR  "Affirmation partiellement exacte mais mal contextualisée"     │
│  Auteur · 19 mai 2026                                                       │
│  L'information contient une part de vérité mais est trompeuse ···  [Lire →]│
└─────────────────────────────────────────────────────────────────────────────┘

FOOTER
```

---

## ÉCRAN 12 — MULTIMÉDIA

```
HEADER
────────────────────────────────────────────────────────────────────────────────

[Toutes]  [▶ Vidéos]  [🎙 Podcasts]  [📸 Galeries]  [📊 Infographies]

┌─────────────────────────────────────────────────────────────────────────────┐
│  EN VEDETTE                                                                 │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░░░░░░░░░░░░░░░░░ [▶ PLAY] ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  Titre de la vidéo principale mise en avant · 15 min · Hier                 │
└─────────────────────────────────────────────────────────────────────────────┘

DERNIÈRES VIDÉOS
────────────────────────────────────────────────────────────────────────────────

┌───────────────┐  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐
│ ░░░░░░░░░░░░  │  │ ░░░░░░░░░░░░  │  │ ░░░░░░░░░░░░  │  │ ░░░░░░░░░░░░  │
│ ░░ [▶ PLAY] ░ │  │ ░░ [▶ PLAY] ░ │  │ ░░ [▶ PLAY] ░ │  │ ░░ [▶ PLAY] ░ │
│ ░░░░░░░░░░░░  │  │ ░░░░░░░░░░░░  │  │ ░░░░░░░░░░░░  │  │ ░░░░░░░░░░░░  │
│ Titre ···     │  │ Titre ···     │  │ Titre ···     │  │ Titre ···     │
│ 8 min · 1j    │  │ 12 min · 2j   │  │ 5 min · 3j    │  │ 20 min · 4j   │
└───────────────┘  └───────────────┘  └───────────────┘  └───────────────┘

DERNIERS PODCASTS
────────────────────────────────────────────────────────────────────────────────

┌─────────────────────────────────────────────────────────────────────────────┐
│  🎙  Titre du podcast — Épisode N° XX                                       │
│      25 min · 22 mai 2026        ░░░░░░░░░░░░░░░░░░░░░░░░░  [▶] [↓]        │
└─────────────────────────────────────────────────────────────────────────────┘

FOOTER
```

---

## GRILLE DE COHÉRENCE UI

### Typographie

| Élément | Police | Taille | Poids |
|---|---|---|---|
| Titre H1 article | Cormorant Garamond | 2.5rem | 700 |
| Titre H2 section | Manrope | 1.5rem | 800 |
| Badge rubrique | Manrope | 0.65rem | 900 (uppercase) |
| Corps article | Cormorant Garamond | 1.125rem | 400 |
| Méta (date, auteur) | Manrope | 0.75rem | 500 |
| Bouton CTA | Manrope | 0.75rem | 900 (uppercase) |

### Palette de couleurs

| Rôle | Couleur | Usage |
|---|---|---|
| Primaire CT | `#0A8A43` | Boutons principaux, badges, accents |
| Foncé CT | `#066833` | Hover boutons |
| Rouge alerte | `#F21F26` | Breaking News, rubrique Politique |
| Fond sombre | `#121826` | Hero kiosque, header article |
| Texte principal | `#1D2939` | Corps de texte |
| Texte secondaire | `#667085` | Méta, légendes |
| Fond page | `#FFFFFF` | Pages éditoriales |
| Fond clair | `#F8F8F5` | Sections alternées |

### Espacements clés

| Élément | Valeur |
|---|---|
| Largeur max conteneur | 1280px |
| Padding horizontal page | 16px (mobile) / 32px (desktop) |
| Gap grille articles | 24px |
| Padding section | 48px vertical (mobile) / 96px (desktop) |
| Border-radius carte | 16px |
| Border-radius bouton | 12px |

### Breakpoints responsive

| Breakpoint | Largeur | Comportement |
|---|---|---|
| Mobile | < 640px | 1 colonne, menu drawer, sidebar masquée |
| Tablet | 640px – 1024px | 2 colonnes, menu condensé |
| Desktop | > 1024px | 3-4 colonnes, menu complet, sidebar visible |

---

*Document de référence UI — synchroniser avec les maquettes Figma/IA et le design system à chaque évolution.*
