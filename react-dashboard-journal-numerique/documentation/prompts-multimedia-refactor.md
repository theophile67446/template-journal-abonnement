# Prompts — Refactorisation page Multimédia (react-dashboard-journal-numerique)

> **Fichier** : `react-dashboard-journal-numerique/documentation/prompts-multimedia-refactor.md`  
> **Objectif** : prompts structurés et exécutables un par un pour refondre complètement la page Multimédia de l'admin, avec formulaires par type, synchronisation next-journal-numerique, et mise en forme cohérente avec ArticleForm.  
> **Règle d'usage** : exécuter **un seul prompt à la fois**. Ne passer au suivant qu'après validation du livrable.

---

## Guide d'utilisation

| Principe | Application |
|---|---|
| **Un prompt = une micro-tâche** | Ne pas fusionner deux prompts |
| **Lire avant d'agir** | Chaque prompt liste les fichiers à lire obligatoirement |
| **Ne pas inventer** | Si un champ ou endpoint n'existe pas, le signaler |
| **Minimiser le scope** | Pas de refactor hors périmètre du prompt |
| **Valider** | Chaque prompt a une checklist à cocher avant de continuer |
| **Commits** | Un commit par prompt validé (message en français, impératif) |

### Template de chaque prompt

```
RÔLE → CONTEXTE → RÉFÉRENCES → TÂCHE → CONTRAINTES → LIVRABLE → VALIDATION
```

### Projets concernés

| Alias | Chemin | Rôle |
|---|---|---|
| **react-dashboard-journal-numerique** | `ct/react-dashboard-journal-numerique/` | Admin rédaction (Next.js 15) |
| **strapi-journal-numerique** | `ct/strapi-journal-numerique/` | CMS Strapi v5 (:1338) |
| **next-journal-numerique** | `ct/next-journal-numerique/` | Site public CT |

### État actuel (baseline)

- **UID Strapi** : `api::multimedia-item.multimedia-item`
- **Types existants** : `video | podcast | gallery | infographic | live`
- **Formulaire actuel** : unique pour tous les types (MultimediaForm.tsx) — pas de différenciation
- **Liste actuelle** : MultimediaClient.tsx — grille 4 colonnes, filtre type + recherche, pas de pagination côté client
- **Problèmes identifiés** :
  - Formulaire identique quel que soit le type (vidéo ≠ galerie ≠ podcast)
  - Sélecteur type **en bas** du formulaire (devrait être **en haut**, avant tout)
  - `MediaPicker` 3 onglets au lieu des 2 boutons `GalleryButton` + `ImportButton`
  - Tags en input texte libre (pas le composant `TagInput`)
  - Toggles visibilité en cards cliquables (pas des switches comme ArticleForm)
  - Pas de synchronisation avec les pages next-journal-numerique dédiées (`/multimedia`, `/video`, etc.)
  - Pagination serveur non câblée côté client
  - Pas de lien "Voir sur le site" par item

---

## Phase 1 — Audit et cartographie

### PROMPT 1.1 — Cartographier les pages multimédia du next-journal-numerique

**RÔLE**  
Tu es un développeur senior. Tu analyses le code existant sans le modifier.

**CONTEXTE**  
Avant de refondre l'admin, il faut connaître précisément comment next-journal-numerique consomme les contenus multimédia Strapi, pour que les champs du formulaire admin correspondent exactement à ce qu'affiche le front.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/next-journal-numerique/src-pages/Multimedia.tsx`
- `ct/next-journal-numerique/lib/strapi.ts` (fonctions fetch multimedia)
- `ct/next-journal-numerique/lib/hooks.ts` (hooks multimedia si existants)
- `ct/next-journal-numerique/app/multimedia/` (pages route si existantes)
- `ct/next-journal-numerique/app/videos/` (idem)
- `ct/next-journal-numerique/app/podcasts/` (idem)
- `ct/strapi-journal-numerique/src/api/multimedia-item/content-types/multimedia-item/schema.json`

**TÂCHE**  
Produire un tableau markdown listant pour chaque type (`video`, `podcast`, `gallery`, `infographic`, `live`) :
1. La page next-journal-numerique qui l'affiche (chemin fichier + URL)
2. Les champs utilisés à l'affichage (titre, thumbnail, durée, url, etc.)
3. Les champs présents dans le schéma Strapi mais absents du formulaire admin actuel
4. Les champs dans le formulaire admin mais pas utilisés par le front

**CONTRAINTES**  
- Lecture seule, aucune modification.
- Citer les chemins de fichiers réels trouvés.
- Si une page front dédiée n'existe pas pour un type, le noter explicitement.

**LIVRABLE**  
Tableau de correspondance dans `react-dashboard-journal-numerique/documentation/multimedia-field-mapping.md`

**VALIDATION**
- [ ] Les 5 types sont documentés
- [ ] Les écarts champs admin ↔ front sont identifiés
- [ ] Les pages front dédiées par type sont listées (ou leur absence notée)

---

### PROMPT 1.2 — Auditer le schéma Strapi multimedia-item

**RÔLE**  
Tu es un développeur Strapi v5.

**CONTEXTE**  
Le formulaire admin doit refléter exactement le schéma Strapi. Certains champs peuvent manquer dans le formulaire, d'autres peuvent être obsolètes.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/strapi-journal-numerique/src/api/multimedia-item/content-types/multimedia-item/schema.json`
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/MultimediaForm.tsx` (état actuel)
- `ct/react-dashboard-journal-numerique/lib/strapi.ts` (UID + populate actuels)

**TÂCHE**  
1. Lister tous les champs du schéma Strapi avec leur type (`string`, `text`, `enumeration`, `media`, `boolean`, etc.)
2. Pour chaque champ : présent dans le formulaire actuel ? (oui/non/partiel)
3. Identifier les champs manquants critiques par type de média
4. Vérifier le populate actuel dans `listEntries()` et `getEntry()` — manque-t-il des relations ?

**CONTRAINTES**  
- Lecture seule.
- Si le schéma n'existe pas au chemin indiqué, signaler et chercher l'emplacement réel.

**LIVRABLE**  
Section « Audit schéma » ajoutée dans `multimedia-field-mapping.md` (Phase 1.1).

**VALIDATION**
- [ ] Tous les champs du schéma sont listés avec leur type
- [ ] Les champs manquants dans le formulaire sont identifiés
- [ ] Le populate `getEntry()` est vérifié (thumbnailMedia + autres relations)

---

## Phase 2 — Architecture des formulaires par type

### PROMPT 2.1 — Définir la structure de champs par type de média

**RÔLE**  
Tu es un architecte produit éditorial.

**CONTEXTE**  
Chaque type de média a des besoins différents. Une vidéo nécessite une URL YouTube et une durée ; un podcast nécessite un fichier audio et un épisode ; une galerie nécessite plusieurs images ; une infographie est une image unique avec description ; un live a une date de diffusion et un lien stream. Le formulaire unique actuel est inadapté.

**RÉFÉRENCES**
- Livrable PROMPT 1.1 (champs par type)
- Livrable PROMPT 1.2 (schéma Strapi)
- `ct/react-dashboard-journal-numerique/components/pages/ArticleForm.tsx` (référence de style formulaire)

**TÂCHE**  
Rédiger une spec de champs par type sous forme de tableau :

| Champ | Vidéo | Podcast | Galerie | Infographie | Live |
|---|---|---|---|---|---|
| Titre | ✅ obligatoire | ✅ obligatoire | ✅ obligatoire | ✅ obligatoire | ✅ obligatoire |
| URL média (YouTube/embed) | ✅ | ✅ (audio) | ❌ | ❌ | ✅ (stream URL) |
| Durée (HH:MM) | ✅ | ✅ | ❌ | ❌ | ❌ |
| Vignette (image) | ✅ | ✅ | ❌ (auto) | ✅ | ✅ |
| Images galerie (multi) | ❌ | ❌ | ✅ obligatoire | ❌ | ❌ |
| Fichier infographie | ❌ | ❌ | ❌ | ✅ | ❌ |
| Date de diffusion live | ❌ | ❌ | ❌ | ❌ | ✅ |
| Épisode / numéro | ❌ | ✅ | ❌ | ❌ | ❌ |
| Source (CRTV, YouTube…) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Description | ✅ | ✅ | ✅ | ✅ | ✅ |
| Tags | ✅ | ✅ | ✅ | ✅ | ✅ |
| isPremium | ✅ | ✅ | ✅ | ✅ | ✅ |
| isFeatured | ✅ | ✅ | ✅ | ✅ | ✅ |
| isActive | ✅ | ✅ | ✅ | ✅ | ✅ |

**CONTRAINTES**
- Lecture + rédaction spec uniquement, pas d'implémentation.
- S'appuyer sur les livrables 1.1 et 1.2 ; compléter si des champs Strapi manquent.
- Vérifier si des champs spécifiques nécessitent des migrations Strapi (signaler sans implémenter).

**LIVRABLE**  
Tableau complet dans `documentation/multimedia-form-spec.md`

**VALIDATION**
- [ ] Les 5 types ont leur liste de champs complète
- [ ] Les champs obligatoires sont distingués des optionnels
- [ ] Les champs nécessitant une migration Strapi sont signalés

---

### PROMPT 2.2 — Créer le composant de sélection de type en haut de page

**RÔLE**  
Tu es un développeur React/TypeScript senior.

**CONTEXTE**  
Le sélecteur de type doit être la **première chose** que voit l'utilisateur quand il crée ou modifie un contenu multimédia. Il doit être visuel, avec icône + label, et changer dynamiquement les sections du formulaire en dessous. En mode édition, le type est verrouillé (non modifiable une fois créé).

**RÉFÉRENCES (lire obligatoirement)**
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/MultimediaForm.tsx` (état actuel du sélecteur de type)
- `ct/react-dashboard-journal-numerique/components/pages/ArticleForm.tsx` (pattern de référence UI)
- Spec PROMPT 2.1

**TÂCHE**  
Créer le composant `ct/react-dashboard-journal-numerique/components/MediaTypeSelector.tsx` :

```tsx
interface Props {
  value: MediaType;
  onChange: (type: MediaType) => void;
  locked?: boolean; // true en mode édition
}
```

- Affichage : grille de 5 cartes (icône grande + label + description courte)
- Carte active : bordure colorée selon le type (chaque type a sa couleur)
- `locked=true` : cartes grises non cliquables + badge "Type verrouillé" + tooltip
- Couleurs par type :
  - `video` → bleu (`border-blue-500`, `bg-blue-50`)
  - `podcast` → émeraude (`border-emerald-500`, `bg-emerald-50`)
  - `gallery` → ambre (`border-amber-500`, `bg-amber-50`)
  - `infographic` → violet (`border-violet-500`, `bg-violet-50`)
  - `live` → rose (`border-rose-500`, `bg-rose-50`)

**CONTRAINTES**
- Composant réutilisable, pas de logique de sauvegarde dedans.
- Responsive : 5 colonnes desktop, 3 colonnes tablet, 2 colonnes mobile.
- Icônes Lucide React uniquement.
- Pas de dépendances externes supplémentaires.

**LIVRABLE**  
`components/MediaTypeSelector.tsx`

**VALIDATION**
- [ ] Composant créé et exporté
- [ ] 5 types affichés avec icône + label + couleur distincte
- [ ] `locked=true` désactive correctement la sélection
- [ ] Responsive vérifié (3 breakpoints)

---

## Phase 3 — Formulaires dynamiques par type

### PROMPT 3.1 — Formulaire Vidéo

**RÔLE**  
Tu es un développeur React/TypeScript senior.

**CONTEXTE**  
Le formulaire vidéo est le plus utilisé. Il doit permettre d'insérer une URL YouTube/Vimeo/CRTV, une durée, une vignette via les boutons `GalleryButton` + `ImportButton` (pas `MediaPicker`), et les métadonnées habituelles. Le layout doit suivre le même pattern que `ArticleForm` : colonne principale + sidebar droite.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/react-dashboard-journal-numerique/components/pages/ArticleForm.tsx` (layout de référence)
- `ct/react-dashboard-journal-numerique/components/GalleryButton.tsx`
- `ct/react-dashboard-journal-numerique/components/ImportButton.tsx`
- `ct/react-dashboard-journal-numerique/components/TagInput.tsx`
- Spec PROMPT 2.1 (champs vidéo)
- `ct/next-journal-numerique/src-pages/Multimedia.tsx` (ce que le front affiche pour une vidéo)

**TÂCHE**  
Créer `ct/react-dashboard-journal-numerique/components/multimedia-forms/VideoForm.tsx` :

**Colonne principale :**
- Champ titre (grand, comme ArticleForm)
- Embed URL (YouTube, Vimeo, CRTV) avec prévisualisation `<iframe>` si URL détectée
- Description (textarea)
- Tags (composant `TagInput`)

**Sidebar (272px) :**
- Metabox "Publier" (Actif + bouton Enregistrer)
- Metabox "Options" (switches isFeatured + isPremium comme ArticleForm)
- Metabox "Vignette" (GalleryButton + ImportButton + preview)
- Metabox "Métadonnées" (Durée, Date publication, Source, Catégorie)

**Interface Props :**
```tsx
interface VideoFormProps {
  item?: MMItem;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
  saving: boolean;
}
```

**CONTRAINTES**
- Ne pas dupliquer la logique de sauvegarde (déléguer à `onSave`).
- Utiliser les composants partagés existants : `TagInput`, `GalleryButton`, `ImportButton`.
- Switches pour isFeatured/isPremium (pattern ArticleForm, pas checkboxes).
- Aucune dépendance externe nouvelle.

**LIVRABLE**  
`components/multimedia-forms/VideoForm.tsx`

**VALIDATION**
- [ ] Composant créé avec les 4 sections (titre, URL, description, tags)
- [ ] Sidebar avec les 4 metaboxes
- [ ] Prévisualisation iframe YouTube fonctionnelle
- [ ] Switches isFeatured/isPremium (pas checkboxes)
- [ ] GalleryButton + ImportButton pour la vignette

---

### PROMPT 3.2 — Formulaire Podcast

**RÔLE**  
Tu es un développeur React/TypeScript senior.

**CONTEXTE**  
Le formulaire podcast diffère de la vidéo : il a un numéro d'épisode, un fichier audio (URL SoundCloud, Spotify, ou fichier direct), et pas nécessairement de vignette vidéo mais une cover de podcast.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/react-dashboard-journal-numerique/components/multimedia-forms/VideoForm.tsx` (livrable PROMPT 3.1)
- Spec PROMPT 2.1 (champs podcast)
- `ct/next-journal-numerique/src-pages/Multimedia.tsx` (affichage podcast front)

**TÂCHE**  
Créer `components/multimedia-forms/PodcastForm.tsx` :

**Colonne principale :**
- Titre de l'épisode
- Numéro d'épisode (input number)
- URL audio (SoundCloud, Spotify, fichier mp3)
- Description / notes de l'épisode (textarea)
- Tags (`TagInput`)

**Sidebar :**
- Metabox "Publier" (isActive + Enregistrer)
- Metabox "Options" (switches isFeatured + isPremium)
- Metabox "Cover" (GalleryButton + ImportButton + preview carré)
- Metabox "Métadonnées" (Durée, Date publication, Source/Émission, Catégorie/Saison)

**CONTRAINTES**
- Même interface Props que VideoForm (`item?`, `onSave`, `saving`).
- Cover en format carré (1:1) pour les podcasts (pas 16:9).
- Réutiliser les composants partagés.

**LIVRABLE**  
`components/multimedia-forms/PodcastForm.tsx`

**VALIDATION**
- [ ] Composant créé avec numéro d'épisode
- [ ] URL audio avec hint "SoundCloud, Spotify, MP3…"
- [ ] Cover en format carré (aspect-square dans le preview)
- [ ] Durée en hh:mm:ss pour les podcasts longs

---

### PROMPT 3.3 — Formulaire Galerie

**RÔLE**  
Tu es un développeur React/TypeScript senior.

**CONTEXTE**  
Une galerie photo est fondamentalement différente : elle contient **plusieurs images** (pas une vignette unique). L'utilisateur doit pouvoir ajouter, réordonner et supprimer des images individuelles. Chaque image peut avoir une légende.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/react-dashboard-journal-numerique/components/GalleryButton.tsx`
- `ct/react-dashboard-journal-numerique/components/ImportButton.tsx`
- `ct/strapi-journal-numerique/src/api/multimedia-item/content-types/multimedia-item/schema.json` (champs galerie)
- Spec PROMPT 2.1 (champs galerie)

**TÂCHE**  
Créer `components/multimedia-forms/GalleryForm.tsx` :

**Colonne principale :**
- Titre de la galerie
- Description
- **Zone d'images** : grille 3 colonnes avec :
  - Chaque image : preview + input légende + bouton supprimer
  - Bouton "Ajouter des images" → GalleryButton (multi-sélection si possible) ou ImportButton
  - Drag & drop pour réordonner (si faisable sans dépendance, sinon boutons ↑↓)
- Tags (`TagInput`)

**Sidebar :**
- Metabox "Publier" (isActive + Enregistrer)
- Metabox "Options" (isFeatured + isPremium)
- Metabox "Métadonnées" (Date publication, Catégorie, Source/Photographe)

**CONTRAINTES**
- Les images galerie sont des items `{ id: number, url: string, caption?: string }[]`.
- Vérifier si le schéma Strapi supporte une relation multi-images ; si non, signaler et utiliser un champ JSON ou texte alternatif.
- Pas de librairie de drag & drop externe ; boutons ↑↓ acceptés comme fallback.
- Minimum 1 image obligatoire pour sauvegarder.

**LIVRABLE**  
`components/multimedia-forms/GalleryForm.tsx`

**VALIDATION**
- [ ] Ajout d'images multiples fonctionnel
- [ ] Suppression d'images individuelle
- [ ] Légende par image
- [ ] Validation : au moins 1 image requise

---

### PROMPT 3.4 — Formulaire Infographie

**RÔLE**  
Tu es un développeur React/TypeScript senior.

**CONTEXTE**  
Une infographie est une image unique (haute résolution, souvent PNG ou SVG) accompagnée d'un titre, d'une description et d'une source. Le formulaire est le plus simple des 5 types.

**RÉFÉRENCES**
- `ct/react-dashboard-journal-numerique/components/GalleryButton.tsx`
- `ct/react-dashboard-journal-numerique/components/ImportButton.tsx`
- Spec PROMPT 2.1 (champs infographie)

**TÂCHE**  
Créer `components/multimedia-forms/InfographicForm.tsx` :

**Layout (une seule colonne + sidebar) :**
- Titre
- **Zone image principale** : grande zone d'upload (aspect libre, pas 16:9) via GalleryButton + ImportButton + preview
- Description (textarea)
- Tags (`TagInput`)

**Sidebar :**
- Metabox "Publier" (isActive + Enregistrer)
- Metabox "Options" (isFeatured + isPremium)
- Metabox "Métadonnées" (Date publication, Source/Auteur, Catégorie)

**CONTRAINTES**
- Preview de l'infographie en pleine largeur (pas contraint en 16:9).
- Accepter PNG, SVG, JPG, PDF (signaler si le schéma supporte PDF).
- Même interface Props que les autres formulaires.

**LIVRABLE**  
`components/multimedia-forms/InfographicForm.tsx`

**VALIDATION**
- [ ] Zone image pleine largeur
- [ ] Accept multi-format signalé (PNG/SVG/JPG)
- [ ] Preview non contraint en ratio

---

### PROMPT 3.5 — Formulaire Live

**RÔLE**  
Tu es un développeur React/TypeScript senior.

**CONTEXTE**  
Un live a une date/heure de début, un lien de stream (YouTube Live, Facebook Live, CRTV en direct), un statut (`upcoming`, `live`, `ended`) et peut avoir un replay après diffusion.

**RÉFÉRENCES**
- Spec PROMPT 2.1 (champs live)
- `ct/next-journal-numerique/src-pages/Multimedia.tsx` (affichage live front)

**TÂCHE**  
Créer `components/multimedia-forms/LiveForm.tsx` :

**Colonne principale :**
- Titre du live
- URL du stream (YouTube Live, Facebook Live, embed)
- URL du replay (optionnel, après diffusion)
- Description / programme
- Tags (`TagInput`)

**Sidebar :**
- Metabox "Statut" : boutons `upcoming` / `en direct` / `terminé` (remplace isActive)
- Metabox "Diffusion" (Date + Heure début, Durée estimée)
- Metabox "Vignette" (GalleryButton + ImportButton)
- Metabox "Options" (isFeatured + isPremium)
- Metabox "Métadonnées" (Source, Catégorie)

**CONTRAINTES**
- Le champ statut doit mapper sur le schéma Strapi existant (vérifier si `status` existe ou utiliser `isActive`).
- Afficher un indicateur visuel rouge pulsant si statut = `live`.
- Si le statut live n'est pas dans le schéma Strapi actuel, utiliser `category` comme fallback et le signaler.

**LIVRABLE**  
`components/multimedia-forms/LiveForm.tsx`

**VALIDATION**
- [ ] Sélecteur statut (upcoming/live/terminé)
- [ ] Indicateur visuel live (rouge pulsant)
- [ ] Champs date + heure début
- [ ] URL replay optionnel

---

## Phase 4 — Refonte du formulaire principal et de la liste

### PROMPT 4.1 — Refonte MultimediaForm avec routing dynamique par type

**RÔLE**  
Tu es un développeur React/TypeScript senior.

**CONTEXTE**  
Il faut remplacer `MultimediaForm.tsx` par un orchestrateur qui :
1. Affiche `MediaTypeSelector` en haut
2. En mode création : affiche le formulaire du type sélectionné
3. En mode édition : verrouille le type et affiche le bon formulaire
4. Centralise la logique de sauvegarde (POST/PUT Strapi)

**RÉFÉRENCES (lire obligatoirement)**
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/MultimediaForm.tsx` (remplacer)
- `ct/react-dashboard-journal-numerique/components/MediaTypeSelector.tsx` (livrable 2.2)
- `ct/react-dashboard-journal-numerique/components/multimedia-forms/VideoForm.tsx` (livrable 3.1)
- `ct/react-dashboard-journal-numerique/components/multimedia-forms/PodcastForm.tsx` (livrable 3.2)
- `ct/react-dashboard-journal-numerique/components/multimedia-forms/GalleryForm.tsx` (livrable 3.3)
- `ct/react-dashboard-journal-numerique/components/multimedia-forms/InfographicForm.tsx` (livrable 3.4)
- `ct/react-dashboard-journal-numerique/components/multimedia-forms/LiveForm.tsx` (livrable 3.5)

**TÂCHE**  
Réécrire `MultimediaForm.tsx` :

```tsx
export default function MultimediaForm({ item }: { item?: MM }) {
  const [type, setType] = useState<MediaType>(item?.type ?? "video");
  const isEdit = !!item?.documentId;

  async function handleSave(payload) {
    // POST ou PUT vers /api/strapi/collection-types/api::multimedia-item.multimedia-item
  }

  return (
    <>
      <MediaTypeSelector value={type} onChange={setType} locked={isEdit} />
      {type === "video"       && <VideoForm item={item} onSave={handleSave} saving={saving} />}
      {type === "podcast"     && <PodcastForm item={item} onSave={handleSave} saving={saving} />}
      {type === "gallery"     && <GalleryForm item={item} onSave={handleSave} saving={saving} />}
      {type === "infographic" && <InfographicForm item={item} onSave={handleSave} saving={saving} />}
      {type === "live"        && <LiveForm item={item} onSave={handleSave} saving={saving} />}
    </>
  );
}
```

**CONTRAINTES**
- Messages d'erreur et de succès gérés dans l'orchestrateur (pas dans les sous-formulaires).
- Redirect vers `/admin/multimedia` après succès.
- Conserver la gestion `isEdit` (PUT vs POST).
- L'interface `MM` doit couvrir les champs de tous les types.

**LIVRABLE**  
`app/admin/multimedia/MultimediaForm.tsx` (réécrit)

**VALIDATION**
- [ ] Sélecteur de type visible en premier
- [ ] Type verrouillé en mode édition
- [ ] Les 5 formulaires se chargent correctement selon le type
- [ ] Sauvegarde POST/PUT fonctionne
- [ ] Redirect après succès

---

### PROMPT 4.2 — Refonte MultimediaClient : pagination + lien front + vue liste

**RÔLE**  
Tu es un développeur React/TypeScript senior.

**CONTEXTE**  
Le client de liste multimédia a plusieurs lacunes : pas de pagination côté client, pas de lien "Voir sur le site" par item, pas de vue liste (seulement grille). La pagination serveur charge 25 items mais il peut y en avoir des centaines.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/MultimediaClient.tsx` (refactoriser)
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/page.tsx` (voir comment la pagination est passée)
- `ct/next-journal-numerique/src-pages/Multimedia.tsx` (URLs des pages front par type)

**TÂCHE**  
Refactoriser `MultimediaClient.tsx` :

1. **Navigation par onglets** : sélecteur de type **en haut** (avant la recherche), style tabs avec compteur
2. **Pagination côté client** (si total > pageSize) : boutons Précédent/Suivant + info "Page X/Y"
3. **Bascule vue** : icône grille (actuel) + icône liste (nouveau) — vue liste = tableau compact avec colonnes : type, titre, catégorie, date, statut, actions
4. **Lien "Voir sur le site"** par carte/ligne : ouvre `{NEXT_PUBLIC_FRONT_URL}/multimedia/{documentId}` ou l'URL spécifique au type
5. **Modale de confirmation** styled (pas `window.confirm()`) pour la suppression

**CONTRAINTES**
- Garder la compatibilité avec les props `items` et `pagination` existantes.
- URL front par type :
  - video → `/videos/{documentId}` ou `/multimedia/{documentId}`
  - podcast → `/podcasts/{documentId}` ou `/multimedia/{documentId}`
  - Vérifier les routes réelles dans next-journal-numerique avant de coder les URLs
- Vue liste uniquement si `items.length > 0`.

**LIVRABLE**  
`app/admin/multimedia/MultimediaClient.tsx` (refactorisé)

**VALIDATION**
- [ ] Onglets de type en haut de page
- [ ] Bascule grille / liste fonctionnelle
- [ ] Pagination boutons fonctionnels
- [ ] Lien "Voir sur le site" présent sur chaque item
- [ ] Modale de confirmation pour suppression (pas `window.confirm`)

---

### PROMPT 4.3 — Mettre à jour page.tsx et getEntry pour les nouveaux champs

**RÔLE**  
Tu es un développeur Next.js App Router / Strapi v5.

**CONTEXTE**  
Avec les nouveaux formulaires, le populate de `getEntry()` et `listEntries()` doit inclure toutes les relations nécessaires (vignette, images galerie, etc.). La page serveur doit aussi transmettre `NEXT_PUBLIC_FRONT_URL` au client pour les liens "Voir sur le site".

**RÉFÉRENCES (lire obligatoirement)**
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/page.tsx`
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/[documentId]/modifier/page.tsx`
- `ct/react-dashboard-journal-numerique/lib/strapi.ts` (fonctions listEntries, getEntry)
- Livrables Phase 3 (champs par type)

**TÂCHE**  
1. Mettre à jour `page.tsx` (liste) :
   - Ajouter `NEXT_PUBLIC_FRONT_URL` dans les props passées à `MultimediaClient`
   - Vérifier que la pagination est correctement passée
2. Mettre à jour `[documentId]/modifier/page.tsx` :
   - Populate étendu : `thumbnailMedia`, `galleryImages` (si relation galerie), autres relations
3. Mettre à jour `lib/strapi.ts` populate pour multimedia si nécessaire

**CONTRAINTES**
- Ne pas casser les pages existantes.
- Si un champ n'existe pas encore dans Strapi (ex: `galleryImages`), le noter dans un commentaire TODO et gérer le cas `undefined` gracieusement.

**LIVRABLE**  
`page.tsx` + `[documentId]/modifier/page.tsx` mis à jour

**VALIDATION**
- [ ] `NEXT_PUBLIC_FRONT_URL` passé au client
- [ ] Populate étendu pour toutes les relations nécessaires
- [ ] `undefined` géré pour les champs non encore migrés

---

## Phase 5 — Synchronisation avec next-journal-numerique

### PROMPT 5.1 — Vérifier et aligner les URLs next-journal-numerique par type de média

**RÔLE**  
Tu es un développeur full-stack.

**CONTEXTE**  
Le lien "Voir sur le site" dans l'admin doit pointer vers la bonne page next-journal-numerique selon le type. Les routes front peuvent être `/multimedia/{id}`, `/videos/{id}`, `/podcasts/{id}`, etc. Il faut les vérifier avant de les coder en dur dans l'admin.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/next-journal-numerique/app/` (chercher les routes multimedia/videos/podcasts)
- `ct/next-journal-numerique/src-pages/Multimedia.tsx`
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/MultimediaClient.tsx` (livrable 4.2)
- `ct/DEPLOY.md` (URL de prod next-journal-numerique)

**TÂCHE**  
1. Lister les routes next-journal-numerique réelles pour chaque type de média
2. Créer `ct/react-dashboard-journal-numerique/lib/frontUrls.ts` :
```ts
const FRONT_URL = process.env.NEXT_PUBLIC_FRONT_URL ?? "https://ct.cm";

export function getMultimediaUrl(type: MediaType, documentId: string): string {
  // Retourner l'URL front selon le type et l'ID
}
```
3. Utiliser ce helper dans `MultimediaClient.tsx` (lien "Voir sur le site")

**CONTRAINTES**
- Si une route front n'existe pas pour un type donné, fallback vers `/multimedia/{documentId}`.
- Signaler les routes manquantes dans next-journal-numerique.

**LIVRABLE**  
`lib/frontUrls.ts` + utilisation dans `MultimediaClient.tsx`

**VALIDATION**
- [ ] Helper `getMultimediaUrl` créé et exporté
- [ ] Fallback `/multimedia/{documentId}` implémenté
- [ ] Routes front manquantes identifiées et signalées

---

### PROMPT 5.2 — Ajouter badge "Visible sur le site" / "Hors ligne" dans la liste

**RÔLE**  
Tu es un développeur React/TypeScript.

**CONTEXTE**  
Les rédacteurs ont besoin de savoir d'un coup d'œil si un contenu est publié et visible sur le site public. Le statut `isActive` est déjà présent mais affiché seulement comme un petit point vert/gris. Il faut le rendre plus explicite.

**RÉFÉRENCES**
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/MultimediaClient.tsx` (livrable 4.2)
- `ct/react-dashboard-journal-numerique/components/pages/ArticleForm.tsx` (pattern statut publié/brouillon)

**TÂCHE**  
Dans la carte et la vue liste de `MultimediaClient` :
1. Remplacer le petit point par un badge lisible : `Actif` (vert) / `Inactif` (gris)
2. En vue liste : colonne "Statut" avec badge
3. En vue grille : badge en bas de la card (pas en overlay sur l'image)

**CONTRAINTES**
- Pas de modification du schéma Strapi.
- Cohérence visuelle avec les autres pages admin (ArticleForm, etc.).

**LIVRABLE**  
`MultimediaClient.tsx` mis à jour (badges statut)

**VALIDATION**
- [ ] Badge "Actif"/"Inactif" lisible en grille
- [ ] Colonne statut en vue liste
- [ ] Cohérence visuelle avec le reste de l'admin

---

## Phase 6 — Nettoyage et cohérence UI

### PROMPT 6.1 — Aligner le style des formulaires avec ArticleForm

**RÔLE**  
Tu es un développeur React/UI.

**CONTEXTE**  
ArticleForm a été récemment refactorisé avec des switches, des metaboxes collapsibles, des SearchSelect et TagInput. Les formulaires multimédia doivent adopter le même style.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/react-dashboard-journal-numerique/components/pages/ArticleForm.tsx` (référence de style)
- Tous les fichiers `components/multimedia-forms/*.tsx` (livrables Phase 3)
- `ct/react-dashboard-journal-numerique/components/TagInput.tsx`

**TÂCHE**  
Audit et correction de cohérence UI sur tous les formulaires multimédia :
1. Vérifier que tous les toggles boolean utilisent des **switches** (pas checkboxes, pas cards)
2. Vérifier que les sections utilisent les **Metabox collapsibles** (même composant que ArticleForm ou équivalent)
3. Vérifier que les tags utilisent le composant **TagInput** (pas input texte libre)
4. Vérifier que les inputs utilisent les mêmes classes CSS (`wpInput`, `wpLabel` ou équivalent)
5. Vérifier l'espacement, arrondis et ombres cohérents (`rounded-xl`, `border-gray-100`, etc.)

**CONTRAINTES**
- Diff minimal : corriger uniquement les incohérences identifiées.
- Ne pas refactoriser ce qui est déjà correct.

**LIVRABLE**  
Corrections dans les fichiers `multimedia-forms/*.tsx` concernés

**VALIDATION**
- [ ] Tous les toggles = switches
- [ ] Sections = metaboxes collapsibles
- [ ] Tags = composant TagInput
- [ ] Classes CSS cohérentes avec ArticleForm

---

### PROMPT 6.2 — Supprimer les fichiers obsolètes et nettoyer les imports

**RÔLE**  
Tu es un développeur TypeScript.

**CONTEXTE**  
Après la refonte, plusieurs fichiers sont devenus obsolètes : les `.bak`, et potentiellement `MediaPicker.tsx` si plus utilisé par les formulaires multimédia.

**RÉFÉRENCES**
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/MultimediaClient.tsx.bak`
- `ct/react-dashboard-journal-numerique/app/admin/multimedia/MultimediaForm.tsx.bak`
- `ct/react-dashboard-journal-numerique/components/MediaPicker.tsx` (vérifier si encore utilisé ailleurs)

**TÂCHE**  
1. Supprimer les fichiers `.bak`
2. Vérifier si `MediaPicker.tsx` est encore importé quelque part (grep) — si oui, conserver ; si non, supprimer
3. Vérifier les imports inutilisés dans les nouveaux fichiers
4. S'assurer que le build TypeScript passe sans erreurs

**CONTRAINTES**
- Ne pas supprimer `MediaPicker.tsx` s'il est encore utilisé par d'autres composants.
- Vérifier le build avant de confirmer la suppression.

**LIVRABLE**  
Fichiers supprimés + build propre

**VALIDATION**
- [ ] Fichiers `.bak` supprimés
- [ ] `npm run build` passe sans erreurs TypeScript
- [ ] Aucun import mort dans les nouveaux fichiers

---

## Phase 7 — Tests et déploiement

### PROMPT 7.1 — Test manuel complet des 5 formulaires

**RÔLE**  
Tu es un testeur QA.

**CONTEXTE**  
Avant déploiement, il faut valider manuellement le flux complet pour chaque type de média : création, édition, suppression, affichage dans la liste.

**RÉFÉRENCES**
- Tous les livrables des phases 2–6
- URL admin locale : `http://localhost:3001/admin/multimedia`

**TÂCHE**  
Exécuter et documenter les tests suivants pour chaque type (`video`, `podcast`, `gallery`, `infographic`, `live`) :

| Test | Vidéo | Podcast | Galerie | Infographie | Live |
|---|---|---|---|---|---|
| Création avec tous les champs | [ ] | [ ] | [ ] | [ ] | [ ] |
| Vignette via Galerie | [ ] | [ ] | - | [ ] | [ ] |
| Vignette via Import | [ ] | [ ] | - | [ ] | [ ] |
| Edition (type verrouillé) | [ ] | [ ] | [ ] | [ ] | [ ] |
| Switches isFeatured/isPremium | [ ] | [ ] | [ ] | [ ] | [ ] |
| Tags ajoutés correctement | [ ] | [ ] | [ ] | [ ] | [ ] |
| Sauvegarde Strapi OK | [ ] | [ ] | [ ] | [ ] | [ ] |
| Lien "Voir sur le site" | [ ] | [ ] | [ ] | [ ] | [ ] |
| Suppression avec modale | [ ] | [ ] | [ ] | [ ] | [ ] |
| Vue liste / grille bascule | — (global) | — | — | — | — |

**CONTRAINTES**
- Tester avec le serveur Strapi (strapi-journal-numerique) démarré.
- Documenter les erreurs rencontrées avec le message exact.

**LIVRABLE**  
Checklist remplie dans `documentation/multimedia-test-report.md`

**VALIDATION**
- [ ] Les 5 types créés et sauvegardés sans erreur
- [ ] Aucune erreur TypeScript en console
- [ ] Lien next-journal-numerique fonctionnel pour au moins 2 types

---

### PROMPT 7.2 — Commit, push et déploiement

**RÔLE**  
Tu es un développeur DevOps.

**CONTEXTE**  
Après validation des tests, pousser toutes les modifications et déclencher le déploiement sur le serveur.

**RÉFÉRENCES**
- `ct/DEPLOY.md`
- Commandes Docker sur `srv1603650.hstgr.cloud`

**TÂCHE**  
1. Vérifier qu'il n'y a pas d'erreurs TypeScript (`npm run build`)
2. `git add` + `git commit` avec message clair
3. `git push origin main`
4. Sur le serveur : `cd /tmp/react-dashboard-journal-numerique && git pull && docker build ... && docker compose up -d`

**CONTRAINTES**
- Ne pas pousser si le build échoue.
- Un seul commit groupant toute la phase multimédia.

**LIVRABLE**  
Code déployé en production

**VALIDATION**
- [ ] `npm run build` passe sans erreur
- [ ] Commit poussé
- [ ] Container Docker redémarré
- [ ] Page `/admin/multimedia` accessible en production

---

## Annexe A — Ordre d'exécution recommandé

```
1.1 → 1.2
→ 2.1 (spec champs)
→ 2.2 (MediaTypeSelector)
→ 3.1 → 3.2 → 3.3 → 3.4 → 3.5 (formulaires par type)
→ 4.1 (orchestrateur MultimediaForm)
→ 4.2 (refonte liste MultimediaClient)
→ 4.3 (page.tsx + populate)
→ 5.1 → 5.2 (sync next-journal-numerique)
→ 6.1 → 6.2 (nettoyage)
→ 7.1 → 7.2 (tests + déploiement)
```

**Chemin critique** : Phase 2 (spec + sélecteur type) → Phase 3 (formulaires) → Phase 4 (intégration) avant la sync front.

---

## Annexe B — Composants existants à réutiliser

| Composant | Chemin | Usage dans multimédia |
|---|---|---|
| `GalleryButton` | `components/GalleryButton.tsx` | Sélection vignette (remplace MediaPicker) |
| `ImportButton` | `components/ImportButton.tsx` | Upload vignette (remplace MediaPicker) |
| `TagInput` | `components/TagInput.tsx` | Tags (remplace input texte libre) |
| `SearchSelect` | `components/SearchSelect.tsx` | Catégorie si liste fixe |
| `RichTextEditor` | `components/RichTextEditor.tsx` | Description longue si nécessaire |

---

## Annexe C — Champs Strapi à vérifier / migrer

> ⚠️ Ces champs peuvent nécessiter une migration Strapi avant d'être utilisés dans les formulaires. Vérifier avec PROMPT 1.2.

| Champ | Type Strapi probable | Utilisé par | Statut |
|---|---|---|---|
| `galleryImages` | `relation` (many media) | Galerie | À vérifier |
| `episode` | `integer` | Podcast | À vérifier |
| `streamStatus` | `enumeration` | Live | À vérifier |
| `replayUrl` | `string` | Live | À vérifier |
| `audioUrl` | `string` | Podcast | À vérifier (= `mediaUrl` ?) |

---

*Dernière mise à jour : 2026-06-11 — Refactorisation page Multimédia react-dashboard-journal-numerique*
