# Breaking News — Spec formulaire admin v2

> **Livrable** : PROMPT 1.3  
> **Date** : 2026-06-11  
> **Prérequis** : `breaking-news-field-mapping.md` (PROMPT 1.1 + 1.2)  
> **Références CDC** : `CT-DOC-BREAKING-001` — M6.2 (formulaire), §7.1 (schéma), §8.2 (matrice canaux), §4.1 (règles métier)  
> **Statut** : ✅ Spec finalisée — lecture + rédaction, pas d'implémentation

---

## 1. Tableau des champs — vue synthétique

| # | Label UI (FR) | Champ Strapi v2 | Sync legacy | Obligatoire | Rendu | Notes |
|---|---------------|-----------------|-------------|-------------|-------|-------|
| 1 | **Titre** | `title` | → `text` | ✅ | `input` grand | Max 200 car. ; affiché ticker/bandeau/hero |
| 2 | Sous-titre | `subtitle` | — | — | `input` | Max 300 car. ; bandeau, hero, popup |
| 3 | Résumé | `summary` | — | ⚠️ conditionnel | `textarea` 3 lignes | Max 250 car. ; **obligatoire** si push coché |
| 4 | Image | `image` | — | — | `GalleryButton` + preview 16:9 | jpg/png/webp, max 2 Mo (T-BN-05) |
| 5 | Article associé | `article` | — | — | `ArticlePicker` (SearchSelect) | Relation M:1 ; prioritaire pour CTA |
| 6 | URL externe | `externalUrl` | → `link` | — | `input` url | Utilisée si pas d'article ; mutuellement hint |
| 7 | **Priorité** | `priority` | → `level` | ✅ | radio 3 options | `critical` \| `elevated` \| `normal` |
| 8 | **Modes d'affichage** | `displayModes` | — | ✅ min 1 | checkboxes 6 canaux | Matrice §8.2 ; défaut `["ticker"]` |
| 9 | Date de début | `startAt` | → `publishedDate` | ✅ si actif/programmé | `datetime-local` | R-BN-01 |
| 10 | Date d'expiration | `expiresAt` | — | — | `datetime-local` | Null = retrait manuel ; R-BN-05 |
| 11 | Statut | `status` | → `isActive` | ✅ | select / boutons | draft, scheduled, active, … |
| 12 | Durée popup | `popupDurationSec` | — | ⚠️ si popup | select | `5` \| `10` \| `15` \| `permanent` |
| 13 | Ordre d'affichage | `sortOrder` | → `order` | — | `input number` | Défaut 0 ; tri secondaire ticker |
| — | *(interne)* | `createdByAdmin` | — | auto | hidden | Email session admin |
| — | *(interne)* | `text`, `link`, `level`, `isActive` | sync auto | auto | hidden | Compat ticker legacy (PROMPT 3.1) |

### 1.1 Champs création rapide (liste — encart existant)

| Label UI | Champ Strapi | Obligatoire | Rendu | Valeurs par défaut à la création |
|----------|--------------|-------------|-------|----------------------------------|
| Texte du breaking news | `title` (+ sync `text`) | ✅ | `input` flex-1 | — |
| URL (optionnel) | `externalUrl` (+ sync `link`) | — | `input` w-64 | — |
| *(bouton Publier)* | — | — | bouton rouge | `priority=normal`, `displayModes=["ticker"]`, `status=active`, `startAt=now`, `sortOrder=0` |

> **Contrainte PROMPT 1.3** : l'encart « Créer un breaking news rapidement » de `BreakingNewsClient.tsx` (L49–61) est **conservé tel quel visuellement** en haut de la liste hub v2, avec correction `url` → `link`/`externalUrl` (PROMPT 2.1).

### 1.2 Résolution CTA (affichage front, pas champ formulaire)

| Priorité | Règle |
|----------|-------|
| 1 | Si `article` sélectionné → CTA = `/article/{article.slug}` |
| 2 | Sinon si `externalUrl` renseignée → CTA = URL externe |
| 3 | Sinon → pas de lien cliquable (ticker texte seul) |

Validation formulaire : si `externalUrl` renseignée, format URL valide (`https://…` ou chemin relatif `/…`).

---

## 2. Matrice priorité × canaux (CDC §8.2)

L'admin peut **décocher** des canaux autorisés ; il ne peut **pas** cocher un canal interdit (checkbox disabled + tooltip).

| Priorité (`priority`) | Label UI | Ticker | Bandeau | Hero | Popup | Web Push | Mobile Push |
|------------------------|----------|:------:|:-------:|:----:|:-----:|:--------:|:-----------:|
| **Critique** | `critical` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Élevée** | `elevated` | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ |
| **Normale** | `normal` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

### 2.1 Valeurs `displayModes` (JSON array)

| Clé JSON | Label checkbox UI | Composant front | Feature flag |
|----------|-------------------|-----------------|--------------|
| `ticker` | Ticker défilant | `BreakingNews.tsx` | toujours v1 |
| `banner` | Bandeau fixe | `BreakingBanner.tsx` | `BREAKING_NEWS_V2_ENABLED` |
| `hero` | Hero page d'accueil | `BreakingHero.tsx` | idem |
| `popup` | Popup urgence | `BreakingPopup.tsx` | idem |
| `web_push` | Notification Web | Service Worker | `BREAKING_PUSH_ENABLED` |
| `mobile_push` | Notification Mobile (FCM) | Firebase | `BREAKING_PUSH_ENABLED` |

### 2.2 Comportement UI dynamique

| Événement | Action formulaire |
|-----------|-------------------|
| Changement `priority` → `normal` | Décocher auto `banner`, `hero`, `popup`, `web_push`, `mobile_push` ; laisser `ticker` coché |
| Changement `priority` → `elevated` | Décocher auto `hero` si coché |
| Cocher `popup` | Afficher section « Durée popup » (§3.2) |
| Cocher `web_push` ou `mobile_push` | Rendre `summary` obligatoire ; afficher aide « Texte notification » |
| Cocher `hero` avec `priority ≠ critical` | **Bloquer** soumission + message R-BN-03 |
| Aucun mode coché | Bloquer soumission |

### 2.3 Mapping legacy `level` (sync ticker actuel)

| `priority` (admin v2) | `level` (sync legacy) | Badge ticker actuel |
|-----------------------|----------------------|---------------------|
| `critical` | `urgent` | URGENT |
| `elevated` | `major` | ALERTE |
| `normal` | `info` | INFO |

---

## 3. Wireframes textuels

### 3.1 Page liste — hub `/admin/actualite-chaude/breaking-news`

Reprend `BreakingNewsClient.tsx` + colonnes M6.1. **Création rapide en premier** (non déplacée).

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ AdminHeader : « Breaking News »                    [+ Nouveau breaking]      │
├─────────────────────────────────────────────────────────────────────────────┤
│ ┌─ ENCADRÉ ROUGE (bg-red-50) — CRÉATION RAPIDE CONSERVÉE ─────────────────┐ │
│ │ ⚠ Créer un breaking news rapidement                                       │ │
│ │ ┌──────────────────────────────┬────────────────────┬──────────────┐   │ │
│ │ │ Texte du breaking news…      │ URL (optionnel)    │ [+ Publier]  │   │ │
│ │ └──────────────────────────────┴────────────────────┴──────────────┘   │ │
│ │ → POST minimal : title, externalUrl?, status=active, modes=[ticker]     │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
│ ┌─ TABLEAU LISTE v2 ───────────────────────────────────────────────────────┐ │
│ │ Titre │ Priorité │ Statut │ Début │ Expiration │ Auteur │ Modes │ ⋮    │ │
│ │ …     │ [Critique]│ Actif  │ …     │ …          │ …      │ T B   │ Edit │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Actions ligne** : Consulter · Modifier · Dupliquer · Activer · Désactiver · Archiver · Supprimer (soft)

---

### 3.2 Formulaire complet — création / édition

Layout calqué sur `ArticleForm.tsx` (colonne principale + sidebar 272px, composant `Metabox`).

Route : `/admin/actualite-chaude/breaking-news/nouveau` | `…/[documentId]/modifier`

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ AdminHeader : « Nouveau breaking » / « Modifier : {title} »                 │
├──────────────────────────────────────────────┬──────────────────────────────┤
│ COLONNE PRINCIPALE (flex-1)                  │ SIDEBAR (272px)              │
│                                              │                              │
│ ┌─ Metabox : Informations générales ──────┐ │ ┌─ Metabox : Publier ──────┐ │
│ │ Titre * [________________________]       │ │ │ Statut : [draft ▼]       │ │
│ │ Sous-titre [____________________]       │ │ │ [Activer maintenant]     │ │
│ │ Résumé [________________________]       │ │ │ [Enregistrer brouillon]  │ │
│ │        [________________________]       │ │ │ [Enregistrer] (primary)  │ │
│ └─────────────────────────────────────────┘ │ └──────────────────────────┘ │
│                                              │                              │
│ ┌─ Metabox : Lien & CTA ──────────────────┐ │ ┌─ Metabox : Planification ┐ │
│ │ Article associé [🔍 Rechercher…      ]  │ │ │ Début * [datetime-local] │ │
│ │   → ArticlePicker / SearchSelect        │ │ │ Expiration [datetime-l.] │ │
│ │ — ou —                                  │ │ │ Ordre [0]                │ │
│ │ URL externe [https://…              ]   │ │ └──────────────────────────┘ │
│ │ Aperçu CTA : /article/mon-slug          │ │                              │
│ └─────────────────────────────────────────┘ │ ┌─ Metabox : Image ────────┐ │
│                                              │ │ [Galerie] [Importer]     │ │
│ ┌─ Metabox : Priorité ────────────────────┐ │ │ preview 16:9             │ │
│ │ ( ) Critique  ( ) Élevée  (•) Normale    │ │ └──────────────────────────┘ │
│ └─────────────────────────────────────────┘ │                              │
│                                              │ ┌─ Metabox : Popup ────────┐ │
│ ┌─ Metabox : Modes d'affichage ────────────┐ │ │ Durée [10 secondes ▼]    │ │
│ │ ☑ Ticker défilant                        │ │ │ (visible si popup coché) │ │
│ │ ☐ Bandeau fixe                           │ │ └──────────────────────────┘ │
│ │ ☐ Hero accueil  (disabled si ≠ Critique)│ │                              │
│ │ ☐ Popup urgence                          │ │                              │
│ │ ☐ Notification Web   (flag push)         │ │                              │
│ │ ☐ Notification Mobile (flag push)        │ │                              │
│ └─────────────────────────────────────────┘ │                              │
└──────────────────────────────────────────────┴──────────────────────────────┘
```

**Wizard simplifié (CDC M6.2 — 6 sections)** : les Metabox suivent l'ordre logique de saisie ; pas de stepper multi-pages en v1 (tout visible, scroll vertical). Option v2 : stepper si feedback rédaction.

**Bouton « Activer maintenant »** (sidebar) : force `status=active`, `startAt=now`, sync `isActive=true` — équivalent publication immédiate.

**Dupliquer** (depuis liste) : clone → formulaire pré-rempli, `status=draft`, titre suffixé « (copie) », `startAt`/`expiresAt`/`pushSentAt` vidés.

---

## 4. Règles de validation (Zod)

Schéma proposé : `breakingNewsFormSchema` dans `components/pages/breaking/BreakingNewsForm.tsx` (implémentation Phase 5).

```typescript
import { z } from "zod";

const DISPLAY_MODES = [
  "ticker", "banner", "hero", "popup", "web_push", "mobile_push",
] as const;

const PRIORITY_CHANNELS: Record<
  "critical" | "elevated" | "normal",
  readonly (typeof DISPLAY_MODES)[number][]
> = {
  critical: DISPLAY_MODES,
  elevated: ["ticker", "banner", "popup", "web_push", "mobile_push"],
  normal: ["ticker"],
};

const breakingNewsFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Le titre est obligatoire")
      .max(200, "Maximum 200 caractères"),
    subtitle: z
      .string()
      .max(300, "Maximum 300 caractères")
      .optional()
      .or(z.literal("")),
    summary: z
      .string()
      .max(250, "Maximum 250 caractères")
      .optional()
      .or(z.literal("")),
    externalUrl: z
      .string()
      .url("URL invalide")
      .optional()
      .or(z.literal(""))
      .or(z.string().regex(/^\//, "Chemin relatif invalide")),
    articleId: z.string().optional().or(z.literal("")),
    priority: z.enum(["critical", "elevated", "normal"], {
      required_error: "La priorité est obligatoire",
    }),
    displayModes: z
      .array(z.enum(DISPLAY_MODES))
      .min(1, "Sélectionnez au moins un mode d'affichage"),
    status: z.enum([
      "draft", "scheduled", "active", "expired", "archived", "disabled",
    ]),
    startAt: z.string().datetime({ offset: true }).optional().or(z.literal("")),
    expiresAt: z.string().datetime({ offset: true }).optional().or(z.literal("")),
    popupDurationSec: z.enum(["5", "10", "15", "permanent"]).default("10"),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
    imageId: z.number().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    // Matrice priorité × canaux (§8.2)
    const allowed = PRIORITY_CHANNELS[data.priority];
    for (const mode of data.displayModes) {
      if (!allowed.includes(mode)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["displayModes"],
          message: `Le mode « ${mode} » n'est pas autorisé pour la priorité ${data.priority}`,
        });
      }
    }

    // R-BN-03 : hero réservé critique
    if (data.displayModes.includes("hero") && data.priority !== "critical") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["displayModes"],
        message: "Le mode Hero est réservé à la priorité Critique",
      });
    }

    // Summary obligatoire si push
    const needsSummary =
      data.displayModes.includes("web_push") ||
      data.displayModes.includes("mobile_push");
    if (needsSummary && !data.summary?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["summary"],
        message: "Le résumé est obligatoire pour les notifications push",
      });
    }

    // Popup → durée requise (toujours true via default)
    if (
      data.displayModes.includes("popup") &&
      !data.popupDurationSec
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["popupDurationSec"],
        message: "Indiquez la durée d'affichage de la popup",
      });
    }

    // R-BN-01 : fenêtre temporelle
    if (data.startAt && data.expiresAt) {
      if (new Date(data.expiresAt) <= new Date(data.startAt)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["expiresAt"],
          message: "La date d'expiration doit être postérieure au début",
        });
      }
    }

    // Actif ou programmé → startAt requis
    if (
      (data.status === "active" || data.status === "scheduled") &&
      !data.startAt
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["startAt"],
        message: "La date de début est obligatoire pour une alerte active ou programmée",
      });
    }
  });
```

### 4.1 Schéma allégé — création rapide

```typescript
const breakingNewsQuickCreateSchema = z.object({
  title: z.string().trim().min(1, "Le texte est obligatoire").max(200),
  externalUrl: z
    .string()
    .url("URL invalide")
    .optional()
    .or(z.literal("")),
});
```

Payload serveur après validation client : enrichir avec defaults (`priority: "normal"`, `displayModes: ["ticker"]`, `status: "active"`, `startAt: new Date().toISOString()`, sync legacy).

### 4.2 Messages d'erreur UI

| Champ | Erreur | Affichage |
|-------|--------|-----------|
| `title` | vide | Sous le champ + bordure rouge |
| `displayModes` | matrice | Bandeau en haut du Metabox modes |
| `summary` | push sans résumé | Sous textarea résumé |
| Global | API Strapi 4xx | `bg-red-50` bandeau (pattern `BreakingNewsForm.tsx` L41) |

---

## 5. Layout & composants partagés (réf. ArticleForm)

| Élément | Composant | Fichier cible |
|---------|-----------|---------------|
| Layout 2 colonnes | pattern `ArticleForm` | `components/pages/breaking/BreakingNewsForm.tsx` |
| Metabox pliable | `Metabox` | extraire de `ArticleForm.tsx` L51–61 → `components/Metabox.tsx` |
| Labels / inputs | `wpLabel`, `wpInput` | mêmes classes que ArticleForm L64–65 |
| Image | `GalleryButton`, `ImportButton` | `components/GalleryButton.tsx` |
| Article | `ArticlePicker` | `components/pages/breaking/ArticlePicker.tsx` (SearchSelect) |
| Priorité | `BreakingPrioritySelect` | radio 3 boutons colorés |
| Modes | `DisplayModesCheckboxes` | checkboxes + disabled state matrice |
| Liste | `BreakingNewsTable` | remplace tbody actuel `BreakingNewsClient.tsx` |

---

## 6. Payload API admin (POST/PUT)

Route cible : `POST /api/admin/breaking-news` (Phase 8) ou proxy Strapi interim.

```json
{
  "title": "Le Président s'adresse à la nation",
  "subtitle": "Allocution spéciale ce soir",
  "summary": "Court texte notification",
  "externalUrl": "https://…",
  "article": "documentId-or-null",
  "priority": "critical",
  "displayModes": ["ticker", "banner", "hero"],
  "status": "scheduled",
  "startAt": "2026-06-11T18:00:00.000Z",
  "expiresAt": "2026-06-11T22:00:00.000Z",
  "popupDurationSec": "10",
  "sortOrder": 0,
  "image": 42
}
```

Le service Strapi sync automatiquement : `text`, `link`, `level`, `isActive`, `order` (cf. `breaking-news-field-mapping.md` §4.2).

---

## 7. Feature flag & routes

| Condition | Comportement |
|-----------|--------------|
| `BREAKING_NEWS_V2_ENABLED=false` | Ancien formulaire `/admin/breaking-news` + hotfix link (Phase 2) |
| `BREAKING_NEWS_V2_ENABLED=true` | Hub + formulaire v2 ; redirect `/admin/breaking-news` → hub |
| `BREAKING_PUSH_ENABLED=false` | Checkboxes push disabled + tooltip « Disponible prochainement » |

---

## 8. Checklist PROMPT 1.3

- [x] Tous les champs CDC M6.2 / §7.1 couverts (§1 — titre, sous-titre, résumé, image, article, URL, priorité, modes, dates, popup)
- [x] Création rapide explicitement conservée (§1.1, wireframe §3.1)
- [x] Matrice priorité × canaux incluse (§2, reprise CDC §8.2)
- [x] Wireframe formulaire complet + encart liste (§3)
- [x] Règles validation Zod (§4 — max 200 titre, max 250 résumé, matrice, push, dates)

**Prochaine étape** : **PROMPT 2.1** (hotfix `url` → `link` sur encart création rapide) ou **PROMPT 5.2** (implémentation formulaire v2).

---

*Fin livrable PROMPT 1.3 — CT-DOC-BREAKING-001*
