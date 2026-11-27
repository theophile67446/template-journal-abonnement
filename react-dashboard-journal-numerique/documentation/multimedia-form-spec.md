# Multimedia — Spec des formulaires par type

> **Livrable** : PROMPT 2.1  
> **Date** : 2026-06-11  
> **Prérequis** : multimedia-field-mapping.md (PROMPT 1.1 + 1.2)  
> **Statut** : ✅ Spec finalisée — lecture + rédaction, pas d'implémentation

---

## 1. Tableau de champs par type — vue synthétique

| Champ | Champ Strapi | Vidéo | Podcast | Galerie | Infographie | Live |
|---|---|---|---|---|---|---|
| **Titre** | `title` | ✅ obligatoire | ✅ obligatoire | ✅ obligatoire | ✅ obligatoire | ✅ obligatoire |
| **Description** | `description` | ✅ optionnel | ✅ optionnel | ✅ optionnel | ✅ optionnel | ✅ optionnel |
| **URL média** | `mediaUrl` | ✅ obligatoire (embed YouTube/Vimeo/CRTV) | ✅ obligatoire (URL audio SoundCloud/MP3) | ❌ masqué | ❌ masqué | ✅ obligatoire (stream URL) |
| **URL replay** | `mediaUrl` (réutilisé post-diffusion) | ❌ | ❌ | ❌ | ❌ | ✅ optionnel (après live) |
| **Durée** | `duration` | ✅ optionnel | ✅ optionnel | ❌ masqué | ❌ masqué | ❌ masqué |
| **Vignette** | `thumbnailMedia` | ✅ recommandé | ✅ recommandé | ❌ masqué (1ère image auto) | ✅ obligatoire (= l'infographie) | ✅ recommandé |
| **Images galerie** | ⚠️ `galleryImages` (migration requise) / fallback `mediaUrl` | ❌ | ❌ | ✅ obligatoire | ❌ | ❌ |
| **Numéro d'épisode** | ⚠️ `episode` (migration requise) / fallback `category` | ❌ | ✅ optionnel | ❌ | ❌ | ❌ |
| **Date de diffusion** | `publishedDate` | ✅ optionnel | ✅ optionnel | ✅ optionnel | ✅ optionnel | ✅ obligatoire |
| **Heure de diffusion** | ⚠️ non dans schéma (stocker dans `publishedDate` datetime ou `category`) | ❌ | ❌ | ❌ | ❌ | ✅ optionnel |
| **Statut live** | ⚠️ `streamStatus` (migration requise) / fallback `isActive` | ❌ | ❌ | ❌ | ❌ | ✅ obligatoire |
| **Source** | `sourceLabel` | ✅ optionnel | ✅ optionnel | ✅ optionnel | ✅ obligatoire (auteur/photographe) | ✅ optionnel |
| **Catégorie** | `category` | ✅ optionnel | ✅ optionnel (+ fallback épisode) | ✅ optionnel | ✅ optionnel | ✅ optionnel |
| **Tags** | `tags` (json array) | ✅ optionnel | ✅ optionnel | ✅ optionnel | ✅ optionnel | ✅ optionnel |
| **En avant** | `isFeatured` | ✅ switch | ✅ switch | ✅ switch | ✅ switch | ✅ switch |
| **Premium** | `isPremium` | ✅ switch | ✅ switch | ✅ switch | ✅ switch | ✅ switch |
| **Actif** | `isActive` | ✅ switch | ✅ switch | ✅ switch | ✅ switch | ✅ switch (remplacé par statut si migration) |

---

## 2. Détail par type

### 2.1 Vidéo (`type = "video"`)

**Usage** : reportages CRTV, JT, interviews, clips. L'embed YouTube/Vimeo est le cas principal.

#### Colonne principale
| Champ | Rendu | Obligatoire | Champ Strapi | Notes |
|---|---|---|---|---|
| Titre | `input` grand | ✅ | `title` | |
| URL de la vidéo | `input` + prévisualisation iframe | ✅ | `mediaUrl` | Détecter YouTube/Vimeo pour afficher preview |
| Description | `textarea` 4 lignes | — | `description` | |
| Tags | `TagInput` | — | `tags` | |

#### Sidebar (272px)
| Section (Metabox) | Champs | Champ Strapi |
|---|---|---|
| **Publier** | Switch `isActive` + bouton Enregistrer | `isActive` |
| **Options** | Switch `isFeatured`, switch `isPremium` | `isFeatured`, `isPremium` |
| **Vignette** | `GalleryButton` + `ImportButton` + preview 16:9 | `thumbnailMedia` |
| **Métadonnées** | Durée (`duration`), Date pub (`publishedDate`), Source (`sourceLabel`), Catégorie (`category`) | — |

**Aperçu embed** : si `mediaUrl` contient `youtube.com`, `youtu.be` ou `vimeo.com` → afficher `<iframe>` preview dans la colonne principale sous le champ URL.

---

### 2.2 Podcast (`type = "podcast"`)

**Usage** : émissions audio, interviews radio, chroniques. Lecture directe dans le player bas de page sur le front.

#### Colonne principale
| Champ | Rendu | Obligatoire | Champ Strapi | Notes |
|---|---|---|---|---|
| Titre de l'épisode | `input` grand | ✅ | `title` | |
| URL audio | `input` + indicateur format | ✅ | `mediaUrl` | MP3, SoundCloud, Spotify, etc. |
| Numéro d'épisode | `input number` | — | ⚠️ `category` (fallback) | Libellé "Épisode n°" — stocker "Ep. 12" dans category si pas de migration |
| Description / Notes | `textarea` 4 lignes | — | `description` | Notes de l'épisode, invités, liens |
| Tags | `TagInput` | — | `tags` | |

#### Sidebar (272px)
| Section (Metabox) | Champs | Champ Strapi |
|---|---|---|
| **Publier** | Switch `isActive` + bouton Enregistrer | `isActive` |
| **Options** | Switch `isFeatured`, switch `isPremium` | `isFeatured`, `isPremium` |
| **Cover** | `GalleryButton` + `ImportButton` + preview **carré** (1:1) | `thumbnailMedia` |
| **Métadonnées** | Durée (`duration`), Date pub (`publishedDate`), Source/Émission (`sourceLabel`), Catégorie/Saison (`category`) | — |

> **Note fallback épisode** : tant que la migration `episode` (integer) n'est pas faite, le champ "Épisode n°" dans le formulaire écrit la valeur formatée dans `category` (ex: "Ep. 12 — Saison 2"). À migrer vers champ dédié après PROMPT 1.2 migration.

---

### 2.3 Galerie (`type = "gallery"`)

**Usage** : galeries photos événements, reportages photo. Le front actuel affiche une seule image via `mediaUrl` — les galeries multi-images nécessitent une migration Strapi.

#### Colonne principale
| Champ | Rendu | Obligatoire | Champ Strapi | Notes |
|---|---|---|---|---|
| Titre de la galerie | `input` grand | ✅ | `title` | |
| **Images** | Grille 3 colonnes : preview + légende + supprimer | ✅ min 1 | ⚠️ `galleryImages` (migration) / fallback `mediaUrl` | Voir fallback ci-dessous |
| Description | `textarea` 3 lignes | — | `description` | Contexte de la galerie |
| Tags | `TagInput` | — | `tags` | |

#### Sidebar (272px)
| Section (Metabox) | Champs | Champ Strapi |
|---|---|---|
| **Publier** | Switch `isActive` + bouton Enregistrer | `isActive` |
| **Options** | Switch `isFeatured`, switch `isPremium` | `isFeatured`, `isPremium` |
| **Métadonnées** | Date pub (`publishedDate`), Photographe (`sourceLabel`), Catégorie (`category`) | — |

> **Fallback sans migration `galleryImages`** : le champ "Images" du formulaire stocke l'URL de la 1ère image dans `mediaUrl` et affiche un message "Galerie externe (URL)" pour les autres. La vignette (`thumbnailMedia`) est la 1ère image uploadée. Dès que la migration est faite, brancher sur `galleryImages`.

> **Vignette masquée** : pas de champ vignette séparé pour les galeries — la 1ère image de la galerie est utilisée comme vignette automatiquement.

---

### 2.4 Infographie (`type = "infographic"`)

**Usage** : visuels explicatifs (cartes, graphiques, tableaux). Format portrait souvent. C'est le formulaire le plus simple.

#### Colonne principale
| Champ | Rendu | Obligatoire | Champ Strapi | Notes |
|---|---|---|---|---|
| Titre | `input` grand | ✅ | `title` | |
| **Image infographie** | `GalleryButton` + `ImportButton` + preview ratio libre (pas 16:9) | ✅ | `thumbnailMedia` | L'image IS l'infographie |
| Description / Contexte | `textarea` 3 lignes | — | `description` | |
| Tags | `TagInput` | — | `tags` | |

#### Sidebar (272px)
| Section (Metabox) | Champs | Champ Strapi |
|---|---|---|
| **Publier** | Switch `isActive` + bouton Enregistrer | `isActive` |
| **Options** | Switch `isFeatured`, switch `isPremium` | `isFeatured`, `isPremium` |
| **Métadonnées** | Date pub (`publishedDate`), Auteur/Source (`sourceLabel`), Catégorie (`category`) | — |

> **Différence clé avec vidéo** : pas de champ URL média, pas de durée. L'image `thumbnailMedia` est le contenu principal (pas juste une vignette). Preview en ratio libre (pas contraint 16:9).

---

### 2.5 Live (`type = "live"`)

**Usage** : diffusions en direct CRTV, événements spéciaux, conférences de presse. A un cycle de vie : annoncé → en direct → terminé (avec replay).

#### Colonne principale
| Champ | Rendu | Obligatoire | Champ Strapi | Notes |
|---|---|---|---|---|
| Titre du live | `input` grand | ✅ | `title` | |
| URL du stream | `input` + preview iframe | ✅ | `mediaUrl` | YouTube Live, Facebook Live, CRTV stream |
| URL du replay | `input` | — | ⚠️ Réutilise `mediaUrl` après diffusion | Remplace l'URL stream après la fin |
| Description / Programme | `textarea` 4 lignes | — | `description` | Ordre du jour, intervenants |
| Tags | `TagInput` | — | `tags` | |

#### Sidebar (272px)
| Section (Metabox) | Champs | Champ Strapi |
|---|---|---|
| **Statut diffusion** | 3 boutons : `À venir` / `En direct` / `Terminé` | ⚠️ Fallback `isActive` (voir ci-dessous) |
| **Diffusion** | Date + heure début (`publishedDate`), Durée estimée (`duration`) | `publishedDate`, `duration` |
| **Vignette** | `GalleryButton` + `ImportButton` + preview 16:9 | `thumbnailMedia` |
| **Options** | Switch `isFeatured`, switch `isPremium` | `isFeatured`, `isPremium` |
| **Métadonnées** | Source (`sourceLabel`), Catégorie (`category`) | — |

> **Fallback statut sans migration `streamStatus`** :
> - `À venir` → `isActive = true` + date future dans `publishedDate`
> - `En direct` → `isActive = true` + date passée + badge calculé côté front
> - `Terminé` → `isActive = true` mais URL replay dans `mediaUrl`
> 
> Avec la migration `streamStatus (upcoming | live | ended)` : mapping direct.

> **Indicateur visuel** : si statut = `En direct`, afficher un badge rouge pulsant `● LIVE` dans la sidebar et dans la liste.

---

## 3. Layout de référence — ArticleForm

Tous les formulaires multimédia adoptent le même layout que `ArticleForm.tsx` :

```
┌─────────────────────────────────────────────────┐
│  [Sélecteur de type — MediaTypeSelector]         │  ← TOUT EN HAUT (PROMPT 2.2)
├──────────────────────────────┬──────────────────┤
│  Colonne principale          │  Sidebar 272px   │
│  (flex-1)                    │  (shrink-0)      │
│                              │                  │
│  • Titre (grand input)       │  Metabox Publier │
│  • Champs spécifiques type   │  Metabox Options │
│  • Description               │  Metabox Image   │
│  • Tags (TagInput)           │  Metabox Méta    │
│                              │                  │
└──────────────────────────────┴──────────────────┘
```

**Composants partagés à utiliser** (cohérence avec ArticleForm) :

| Élément | Composant | Fichier |
|---|---|---|
| Champ texte | classe `wpInput` | inline dans chaque form |
| Label | classe `wpLabel` | inline dans chaque form |
| Section pliable | `Metabox` | composant local dans ArticleForm — à extraire en composant partagé |
| Tags | `TagInput` | `components/TagInput.tsx` |
| Image galerie | `GalleryButton` | `components/GalleryButton.tsx` |
| Image import | `ImportButton` | `components/ImportButton.tsx` |
| Switch toggle | pattern inline | comme les switches des Options éditoriales d'ArticleForm |

> **Action recommandée** : extraire le composant `Metabox` d'`ArticleForm.tsx` vers `components/Metabox.tsx` pour le réutiliser dans tous les formulaires multimédia (PROMPT 6.1).

---

## 4. Migrations Strapi nécessaires — récapitulatif

| Champ | Type | Requis par | Sans migration | Priorité implémentation |
|---|---|---|---|---|
| `galleryImages` | `media` (`multiple: true`, images) | Formulaire Galerie | `mediaUrl` = 1 image URL externe | Avant PROMPT 3.3 |
| `episode` | `integer` | Formulaire Podcast | `category` = "Ep. 12" | Avant PROMPT 3.2 (optionnel) |
| `streamStatus` | `enumeration` (`upcoming`, `live`, `ended`) | Formulaire Live | `isActive` simplifié | Avant PROMPT 3.5 (optionnel) |

**Migration Strapi — procédure standard strapi-journal-numerique** :
```json
// Ajouter dans schema.json → attributes :

"galleryImages": {
  "type": "media",
  "multiple": true,
  "allowedTypes": ["images"]
},

"episode": {
  "type": "integer"
},

"streamStatus": {
  "type": "enumeration",
  "enum": ["upcoming", "live", "ended"],
  "default": "upcoming"
}
```
Puis redémarrer Strapi (`npm run develop` ou `docker compose restart strapi-journal-numerique`).

---

## 5. Checklist PROMPT 2.1

- [x] Les 5 types ont leur liste de champs complète (section 2)
- [x] Les champs obligatoires sont distingués des optionnels (colonne "Obligatoire" dans chaque tableau)
- [x] Les champs nécessitant une migration Strapi sont signalés (⚠️ + section 4)
- [x] Le layout de référence ArticleForm est documenté (section 3)
- [x] Les composants partagés à réutiliser sont listés (section 3)
- [x] Les fallbacks sans migration sont documentés pour chaque champ manquant

---

*Prochaine étape : PROMPT 2.2 — Créer le composant `MediaTypeSelector` (sélecteur de type en haut de page)*
