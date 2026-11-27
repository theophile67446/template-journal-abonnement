# Multimedia — Cartographie champs admin ↔ next-journal-numerique

> **Livrable** : PROMPT 1.1  
> **Date** : 2026-06-11  
> **Statut** : ✅ Audit terminé — lecture seule

---

## 1. Pages next-journal-numerique dédiées par type

| Type | Page next-journal-numerique | URL publique | Statut |
|---|---|---|---|
| **Tous types** | `next-journal-numerique/app/multimedia/page.tsx` → `src-pages/Multimedia.tsx` | `/multimedia` | ✅ Existe |
| **video** | Aucune page dédiée | `/videos/...` | ❌ N'existe pas |
| **podcast** | Aucune page dédiée | `/podcasts/...` | ❌ N'existe pas |
| **gallery** | Aucune page dédiée | `/gallery/...` | ❌ N'existe pas |
| **infographic** | Aucune page dédiée | `/infographies/...` | ❌ N'existe pas |
| **live** | Aucune page dédiée | `/live/...` | ❌ N'existe pas |

> **Conclusion** : Il n'existe qu'une seule page front `/multimedia` qui affiche tous les types avec filtre côté client. Pas de pages dédiées par type. Le lien "Voir sur le site" de l'admin doit donc pointer vers `/multimedia` (avec ancre ou filtre si possible).

---

## 2. Schéma Strapi complet — `api::multimedia-item.multimedia-item`

**Fichier** : `strapi-journal-numerique/src/api/multimedia-item/content-types/multimedia-item/schema.json`

| Champ Strapi | Type Strapi | Obligatoire | Défaut |
|---|---|---|---|
| `slug` | `uid` (auto depuis title) | — | auto |
| `title` | `string` | ✅ oui | — |
| `type` | `enumeration` (video/podcast/gallery/infographic/live) | — | `"video"` |
| `category` | `string` | — | — |
| `mediaUrl` | `string` | — | — |
| `thumbnail` | `string` (URL legacy) | — | — |
| `thumbnailMedia` | `media` (image, single) | — | — |
| `duration` | `string` | — | — |
| `description` | `text` | — | — |
| `publishedDate` | `date` | — | — |
| `views` | `integer` | — | `0` |
| `isFeatured` | `boolean` | — | `false` |
| `isPremium` | `boolean` | — | `false` |
| `isActive` | `boolean` | — | `true` |
| `sourceLabel` | `string` | — | — |
| `tags` | `json` (array) | — | — |

> **Note importante** : `draftAndPublish: false` — pas de système de publication Strapi. `isActive` est le seul contrôle de visibilité.  
> **Champs manquants** : Pas de `episode` (numéro podcast), pas de `streamStatus` (live), pas de `replayUrl`, pas de `galleryImages` (multi-images). Ces types utilisent tous les mêmes champs génériques.

---

## 3. Champs utilisés par le next-journal-numerique (`mapMultimediaItem` + `Multimedia.tsx`)

| Champ | Utilisé dans `mapMultimediaItem` | Affiché dans `Multimedia.tsx` | Source Strapi |
|---|---|---|---|
| `id` | ✅ `String(item.id)` | Clé React | `id` |
| `slug` | ✅ `item.slug \|\| String(item.id)` | Non affiché | `slug` |
| `title` | ✅ | ✅ Titre carte + modal | `title` |
| `type` | ✅ | ✅ Badge + filtre | `type` |
| `category` | ✅ `item.category \|\| item.tags?.[0]` | ✅ Sous-titre audio player | `category` |
| `description` | ✅ | ✅ Dans modal | `description` |
| `duration` | ✅ | ✅ Badge durée sur carte | `duration` |
| `date` | ✅ (formaté fr-FR) | ✅ Métadonnée carte | `publishedDate` |
| `thumbnail` | ✅ `item.thumbnail \|\| thumbnailMedia.url` | ✅ Image carte + featured | `thumbnail` + `thumbnailMedia` |
| `mediaUrl` | ✅ | ✅ Iframe embed + audio src | `mediaUrl` |
| `views` | ✅ | ✅ Compteur vues | `views` |
| `isFeatured` | ✅ | ✅ Section hero + badge | `isFeatured` |
| `isPremium` | ✅ | ✅ Badge Premium | `isPremium` |
| `sourceLabel` | ✅ (défaut "Cameroon Tribune") | ✅ Badge source sur featured | `sourceLabel` |
| `tags` | ✅ | ✅ 3 premiers tags sur carte | `tags` |
| `isActive` | — (filtré côté API) | Non affiché (filtré avant) | `isActive` |

> **Populate API front** : `useMultimedia()` ne populate que `thumbnailMedia`. Le champ `thumbnail` (URL string legacy) sert de fallback.

---

## 4. Écarts : champs admin vs next-journal-numerique

### 4a. Champs présents dans le schéma Strapi MAIS absents du formulaire admin actuel

| Champ | Type | Impact | Priorité |
|---|---|---|---|
| `slug` | `uid` (auto) | Généré auto par Strapi depuis title — pas besoin dans le formulaire | ⚪ Aucune action |
| `views` | `integer` | Compteur incrémenté côté front, pas éditable manuellement | ⚪ Aucune action (read-only) |

> **Conclusion** : Tous les champs du schéma sont couverts par le formulaire actuel. Aucun champ critique manquant dans l'admin.

### 4b. Champs présents dans le formulaire admin MAIS PEU/PAS utilisés par le front

| Champ admin | Utilisation front | Observation |
|---|---|---|
| `thumbnail` (URL legacy) | Utilisé comme fallback si `thumbnailMedia` absent | Conserver pour compatibilité ; pas besoin d'input séparé si `thumbnailMedia` présent |
| `publishedDate` | Affiché comme date sur les cartes | ✅ Bien utilisé |
| `sourceLabel` | Affiché uniquement sur la carte featured (hero) | Utile mais visible seulement sur le featured |

### 4c. Champs dans le front mais qui nécessiteraient des champs Strapi supplémentaires

| Besoin front | Champ Strapi actuel | Manque | Recommandation |
|---|---|---|---|
| Numéro d'épisode podcast | `category` utilisé comme fallback | Pas de champ `episode` dédié | Ajouter champ `episode` (integer) dans le schéma |
| Statut live (upcoming/live/ended) | `isActive` seulement | Pas de `streamStatus` | Ajouter `streamStatus` (enumeration) ou utiliser `category` |
| URL replay après live | `mediaUrl` seulement | Conflit avec URL stream | Ajouter `replayUrl` (string) |
| Images multiples pour galerie | `thumbnailMedia` (single) | Pas de relation multi-images | Ajouter `galleryImages` (media, multiple) |

---

## 5. Comportement front par type de média

### `video`
- **Détection** : `item.type === "video"`
- **Affichage** : Carte 16:9 + badge bleu "Vidéo" + icône Play
- **Modal** : Iframe embed si URL YouTube/Vimeo détectée, `<video>` si fichier mp4/webm, lien externe sinon
- **Champs critiques** : `title`, `mediaUrl` (embed URL), `thumbnail`, `duration`, `isFeatured`
- **Page dédiée** : ❌ Non

### `podcast`
- **Détection** : `item.type === "podcast"` → `isAudio(item)`
- **Affichage** : Carte + badge émeraude "Podcast" + icône Headphones
- **Lecteur** : Barre audio fixe en bas (`audioRef`, `mediaUrl` comme src)
- **Champs critiques** : `title`, `mediaUrl` (URL audio mp3/soundcloud), `thumbnail`, `duration`, `category` (affiché dans la barre audio)
- **Page dédiée** : ❌ Non

### `gallery`
- **Détection** : `item.type === "gallery"`
- **Affichage** : Carte + badge ambre "Galerie" + icône Images
- **Modal** : Ouvre avec l'URL `mediaUrl` (une seule image ou lien galerie externe)
- **Champs critiques** : `title`, `thumbnail`, `description`
- **Limitation** : Pas de support multi-images dans le front actuel — `mediaUrl` est une URL unique
- **Page dédiée** : ❌ Non

### `infographic`
- **Détection** : `item.type === "infographic"`
- **Affichage** : Carte + badge violet "Infographie" + icône FileText
- **Modal** : Affiche l'image via `mediaUrl` ou `thumbnail`
- **Champs critiques** : `title`, `thumbnail` ou `thumbnailMedia`, `description`, `sourceLabel`
- **Page dédiée** : ❌ Non

### `live`
- **Détection** : `item.type === "live"`
- **Affichage** : Carte + badge rose "Live" + icône Radio
- **Modal** : Iframe embed du stream via `mediaUrl`
- **Champs critiques** : `title`, `mediaUrl` (stream URL), `thumbnail`, `publishedDate` (date de diffusion)
- **Pas de statut live** dans le front actuel (upcoming/live/ended non gérés)
- **Page dédiée** : ❌ Non

---

## 6. Populate actuel — écarts identifiés

| Contexte | Populate actuel | Manque |
|---|---|---|
| `useMultimedia()` next-journal-numerique | `thumbnailMedia` uniquement | RAS (champs scalaires suffisants) |
| `listEntries()` react-dashboard-journal-numerique | `thumbnailMedia` uniquement | RAS pour la liste |
| `getEntry()` react-dashboard-journal-numerique (édition) | `thumbnailMedia` uniquement | RAS (pas de relations multiples dans le schéma actuel) |

> **Conclusion populate** : Le populate actuel est suffisant tant que le schéma ne contient pas de nouvelles relations (ex: `galleryImages`). À étendre après migration Phase 1.2.

---

## 7. Récapitulatif — Actions requises par type

| Type | Formulaire spécifique nécessaire | Champs spécifiques | Migration Strapi requise |
|---|---|---|---|
| **video** | Oui — URL embed + preview iframe | `mediaUrl`, `duration`, `thumbnailMedia` | ❌ Non |
| **podcast** | Oui — URL audio + numéro épisode | `mediaUrl`, `duration`, `category` | ⚠️ `episode` (integer) recommandé |
| **gallery** | Oui — multi-images | `thumbnailMedia` (vignette seule actuellement) | ⚠️ `galleryImages` (media multiple) recommandé |
| **infographic** | Minimal — image + description | `thumbnailMedia`, `description`, `sourceLabel` | ❌ Non |
| **live** | Oui — statut + date diffusion | `mediaUrl`, `publishedDate` | ⚠️ `streamStatus` (enum) recommandé |

---

## 8. URL "Voir sur le site" recommandée

Puisqu'il n'y a qu'une seule page front `/multimedia`, le lien admin doit pointer vers :

```
{NEXT_PUBLIC_FRONT_URL}/multimedia#{documentId}
```

ou simplement :

```
{NEXT_PUBLIC_FRONT_URL}/multimedia
```

> Il n'existe pas d'URL de détail `/multimedia/{id}` dans next-journal-numerique. Si une page de détail est souhaitée, elle devra être créée côté next-journal-numerique en parallèle de cette refonte.

---

## Checklist PROMPT 1.1

- [x] Les 5 types sont documentés (section 5)
- [x] Les écarts champs admin ↔ front sont identifiés (section 4)
- [x] Les pages front dédiées par type sont listées — aucune n'existe, tout passe par `/multimedia` (section 1)
- [x] Schéma Strapi complet documenté (section 2)
- [x] Champs critiques par type identifiés (section 5)
- [x] Migrations Strapi recommandées signalées sans implémentation (section 7)

---

---

## Audit schéma — PROMPT 1.2

> **Date** : 2026-06-11 — Lecture seule

### 9. Schéma Strapi vs Formulaire admin actuel — table exhaustive

| # | Champ Strapi | Type Strapi | Obligatoire | Présent dans MultimediaForm | Statut |
|---|---|---|---|---|---|
| 1 | `slug` | `uid` (auto depuis `title`) | — | ❌ Non | ✅ Normal — généré automatiquement par Strapi, pas d'input nécessaire |
| 2 | `title` | `string` | ✅ oui | ✅ Oui | ✅ Couvert |
| 3 | `type` | `enumeration` | — | ✅ Oui (5 boutons) | ⚠️ Positionné en bas — doit être en haut |
| 4 | `category` | `string` | — | ✅ Oui | ✅ Couvert |
| 5 | `mediaUrl` | `string` | — | ✅ Oui | ✅ Couvert mais générique (même label pour tous les types) |
| 6 | `thumbnail` | `string` (URL legacy) | — | ❌ Non (pas d'input) | ⚠️ Fallback legacy — pas d'input, géré via `thumbnailMedia` uniquement |
| 7 | `thumbnailMedia` | `media` (single, images) | — | ✅ Oui via `MediaPicker` | ⚠️ `MediaPicker` 3 onglets → à remplacer par `GalleryButton` + `ImportButton` |
| 8 | `duration` | `string` | — | ✅ Oui | ⚠️ Affiché pour tous les types (inutile pour gallery/infographic) |
| 9 | `description` | `text` | — | ✅ Oui (`textarea`) | ✅ Couvert |
| 10 | `publishedDate` | `date` | — | ✅ Oui | ✅ Couvert |
| 11 | `views` | `integer` | — | ❌ Non | ✅ Normal — compteur incrémenté par le front, pas éditable |
| 12 | `isFeatured` | `boolean` | — | ✅ Oui (card cliquable) | ⚠️ Cards → à remplacer par switches |
| 13 | `isPremium` | `boolean` | — | ✅ Oui (card cliquable) | ⚠️ Cards → à remplacer par switches |
| 14 | `isActive` | `boolean` | — | ✅ Oui (card cliquable) | ⚠️ Cards → à remplacer par switches |
| 15 | `sourceLabel` | `string` | — | ✅ Oui | ✅ Couvert |
| 16 | `tags` | `json` (array) | — | ✅ Oui (input texte libre virgules) | ⚠️ Input texte → à remplacer par composant `TagInput` |

**Score couverture** : 12/16 champs couverts correctement, 4 absents (slug auto + views auto + thumbnail legacy + pas d'input) — tous justifiés. 6 champs couverts mais avec des problèmes UX signalés (⚠️).

---

### 10. Analyse du populate — `listEntries` et `getEntry`

#### `listEntries` (page liste `/admin/multimedia`)

```typescript
// page.tsx ligne 11-15
listEntries(session!.strapiToken, UID.multimediaItem, {
  pageSize: 25,
  sort: "updatedAt:desc",
  "populate[0]": "thumbnailMedia",
})
```

| Relation populée | Présente | Nécessaire pour la liste |
|---|---|---|
| `thumbnailMedia` | ✅ | ✅ Oui — image vignette dans les cartes |

**Verdict** : ✅ Suffisant pour la liste actuelle. Pas de relations manquantes.

#### `getEntry` (page édition `/admin/multimedia/[id]/modifier`)

```typescript
// [documentId]/modifier/page.tsx ligne 11
getEntry(session!.strapiToken, UID.multimediaItem, documentId, {
  "populate[0]": "thumbnailMedia"
})
```

| Relation populée | Présente | Nécessaire pour l'édition |
|---|---|---|
| `thumbnailMedia` | ✅ | ✅ Oui — affichage préview vignette dans `MediaPicker` |

**Verdict** : ✅ Suffisant pour le schéma actuel. **À étendre si de nouvelles relations sont ajoutées** (ex: `galleryImages` pour le type gallery).

---

### 11. Champs manquants dans le schéma Strapi — par type

Ces champs n'existent **pas** dans le schéma actuel. Ils seraient nécessaires pour une différenciation correcte des formulaires par type. Ils nécessitent une **migration Strapi** (modification du schéma + rebuild).

| Champ à ajouter | Type Strapi recommandé | Pour quel(s) type(s) | Priorité | Impact front actuel |
|---|---|---|---|---|
| `episode` | `integer` | podcast | P1 | Aucun (non consommé actuellement) |
| `streamStatus` | `enumeration` (`upcoming`, `live`, `ended`) | live | P1 | Aucun (non consommé actuellement) |
| `replayUrl` | `string` | live | P2 | Aucun |
| `galleryImages` | `media` (`multiple: true`, `allowedTypes: ["images"]`) | gallery | P1 | Aucun (multi-images non supporté dans front actuel) |

**Procédure migration Strapi v5** pour chaque champ :
```
1. Modifier le fichier schema.json dans strapi-journal-numerique/src/api/multimedia-item/content-types/multimedia-item/schema.json
2. Redémarrer Strapi (rebuild automatique)
3. Vérifier dans /admin Strapi que le champ apparaît
4. Mettre à jour le populate dans react-dashboard-journal-numerique si relation media
```

> ⚠️ **Ces migrations ne sont PAS requises pour démarrer la Phase 2.** Les formulaires par type peuvent fonctionner avec les champs existants en attendant. Les champs spécifiques manquants peuvent utiliser des champs génériques existants comme fallback :
> - `episode` → saisie dans `category` (ex: "Saison 2 - Episode 5")
> - `streamStatus` → `isActive` comme proxy simplifié
> - `replayUrl` → second usage de `mediaUrl` après la diffusion
> - `galleryImages` → `mediaUrl` comme URL galerie externe (Flickr, etc.)

---

### 12. Résumé des actions requises avant Phase 2

| Action | Fichier | Obligatoire avant Phase 2 |
|---|---|---|
| Déplacer sélecteur type **en haut** du formulaire | `MultimediaForm.tsx` | ✅ Oui (PROMPT 2.2) |
| Remplacer `MediaPicker` par `GalleryButton` + `ImportButton` | `MultimediaForm.tsx` | ✅ Oui (PROMPT 3.1–3.5) |
| Remplacer input texte tags par `TagInput` | `MultimediaForm.tsx` | ✅ Oui |
| Remplacer cards visibilité par switches | `MultimediaForm.tsx` | ✅ Oui |
| Ajouter `episode` dans schéma Strapi | `strapi-journal-numerique/schema.json` | ❌ Optionnel (fallback `category`) |
| Ajouter `streamStatus` dans schéma Strapi | `strapi-journal-numerique/schema.json` | ❌ Optionnel (fallback `isActive`) |
| Ajouter `galleryImages` dans schéma Strapi | `strapi-journal-numerique/schema.json` | ❌ Optionnel (fallback `mediaUrl`) |
| Étendre populate si `galleryImages` ajouté | `page.tsx` + `modifier/page.tsx` | ❌ Uniquement si migration faite |

---

### Checklist PROMPT 1.2

- [x] Tous les 16 champs du schéma sont listés avec leur type (section 9)
- [x] Chaque champ : présent/absent/partiel dans le formulaire actuel identifié (section 9)
- [x] Champs manquants critiques par type identifiés avec priorité (section 11)
- [x] Populate `listEntries` vérifié — ✅ suffisant (section 10)
- [x] Populate `getEntry` vérifié — ✅ suffisant pour schéma actuel (section 10)
- [x] Migrations Strapi nécessaires documentées sans implémentation (section 11)

---

*Prochaine étape : PROMPT 2.1 — Définir la spec de champs par type (formulaires différenciés)*
