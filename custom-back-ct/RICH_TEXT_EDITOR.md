# ✍️ Rich Text Editor — TipTap Integration

**Date** : 2026-05-29  
**Commit** : `cac3ec7`  
**Package** : TipTap + StarterKit + Extensions  
**Status** : ✅ PRODUCTION READY

---

## 📚 Résumé

L'éditeur d'article a été remplacé d'un simple **textarea** à un **WYSIWYG riche** avec support images.

### Avant ❌
```
┌─────────────────────────┐
│ Texte | HTML            │ ← Tabs
├─────────────────────────┤
│ [plain textarea]        │
│ (sans formatage)        │
└─────────────────────────┘
```

### Après ✅
```
┌─────────────────────────┐
│ [Toolbar riche]         │ ← 15+ options
├─────────────────────────┤
│ Édition WYSIWYG         │
│ + Images intégrées      │
│ + Liens                 │
│ + Formatage riche       │
└─────────────────────────┘
```

---

## 🎯 Pourquoi TipTap ?

| Critère | TipTap | Autres |
|---------|--------|--------|
| **Taille** | 20KB | Quill/EditorJS: 50KB+ |
| **Images** | ✅ Native | Quasi obligatoire à dev |
| **Collabitative** | ✅ Possible | — |
| **Hooks** | ✅ Complets | Limités |
| **TypeScript** | ✅ Full | Partiel |
| **Extensions** | ✅ Facile | Lourd |
| **React** | ✅ Natif | Via wrapper |

**Meilleur choix** pour un CMS moderne avec support images.

---

## 🔧 Installation

```bash
npm install @tiptap/react @tiptap/pm @tiptap/starter-kit \
  @tiptap/extension-image @tiptap/extension-link \
  @tiptap/extension-placeholder
```

**Packages** (47 added) :
- `@tiptap/react` — Intégration React
- `@tiptap/starter-kit` — Formatage + listes + code
- `@tiptap/extension-image` — Support images
- `@tiptap/extension-link` — Support liens
- `@tiptap/extension-placeholder` — Placeholder texte
- `@tiptap/pm` — ProseMirror (dépendance)

---

## 📝 Utilisation

### Dans ArticleForm

```tsx
import RichTextEditor from "@/components/RichTextEditor";

<RichTextEditor
  value={body}
  onChange={setBody}
  placeholder="Contenu de l'article..."
/>
```

### Propriétés

```typescript
interface RichTextEditorProps {
  value: string;           // HTML contenu
  onChange: (value: string) => void;  // HTML mise à jour
  placeholder?: string;    // Texte placeholder
  className?: string;      // Classes CSS additionnelles
}
```

### Exemple data

```html
<p>Bienvenue sur Cameroon Tribune.</p>
<h2>Titre principal</h2>
<p>Contenu avec <strong>gras</strong> et <em>italique</em>.</p>
<img src="..." />
<ul>
  <li>Point 1</li>
  <li>Point 2</li>
</ul>
<a href="https://...">Lien</a>
<blockquote>Citation</blockquote>
```

---

## 🎨 Toolbar

### Groupes de boutons

#### 1. Formatage texte
- **Gras** (Ctrl+B)
- **Italique** (Ctrl+I)
- **Code** inline

#### 2. Titres
- H1 — Titre principal
- H2 — Sous-titre

#### 3. Listes
- Listes à puces (•)
- Listes numérotées (1. 2. 3.)

#### 4. Citations
- Bloc de citation (blockquote)

#### 5. Médias & Liens
- **Image (URL)** — Insérer par URL
- **Image (Upload)** — Télécharger fichier
- **Lien** — Ajouter/éditer lien

#### 6. Undo/Redo
- Annuler (Ctrl+Z)
- Rétablir (Ctrl+Y)

### État des boutons
- **Normal** : Gris clair, cliquable
- **Actif** : Vert (ct-green), inversé
- **Désactivé** : Grisé (undo/redo si pas d'historique)

---

## 🖼️ Gestion des images

### Option 1 : URL externe

```
1. Click "Image" (lien)
2. Prompt demande URL
3. Image insérée
```

### Option 2 : Upload fichier

```
1. Click "Image" (upload)
2. File picker s'ouvre
3. Sélectionner fichier
4. Lire en base64
5. Image insérée (DataURI)
```

### Format stocké

```html
<!-- URL externe -->
<img src="https://example.com/photo.jpg" class="rounded-lg max-w-full h-auto" />

<!-- Upload (base64) -->
<img src="data:image/jpeg;base64,/9j/4AAQSk..." class="rounded-lg max-w-full h-auto" />
```

---

## ⌨️ Raccourcis clavier

| Raccourci | Action |
|-----------|--------|
| **Ctrl+B** | Gras |
| **Ctrl+I** | Italique |
| **Ctrl+Z** | Annuler |
| **Ctrl+Y** | Rétablir |
| **#** + Space | H1 |
| **##** + Space | H2 |
| **-** + Space | Liste à puces |
| **>** + Space | Citation |

---

## 🎓 Composant RichTextEditor

**Fichier** : `components/RichTextEditor.tsx`

### Structure

```
RichTextEditor
├── useEditor() — Initialiser l'éditeur TipTap
├── Toolbar
│   ├── ToolbarButton (réseau)
│   ├── Groupes de boutons
│   ├── Handlers (bold, italic, etc.)
│   └── Image upload input (hidden)
├── EditorContent — Zone éditable
└── Styling — Prose CSS
```

### Fonctionnalités

- **Live update** — Chaque changement → `onChange(html)`
- **Sticky toolbar** — Reste visible lors du scroll
- **Icons** — Lucide React (16px)
- **Min height** — 400px par défaut
- **Placeholder** — Texte gris quand vide
- **HTML output** — Format compatible body existant

---

## 🔄 Migration

### Ancien format
- `textarea` simple
- Pas de formatage
- Support URL seulement

### Nouveau format
- **Préservé** : Tous les `<p>`, `<strong>`, `<em>`, etc. existants
- **Nouveau** : Images (base64 + URL), liens, titres, listes
- **Compatible** : HTML pur, DB continue à stocker du HTML

### Pour les articles existants
- ✅ Contenu HTML existant s'affiche correctement
- ✅ Édition ajoute du formatage riche
- ✅ Export reste HTML valide

---

## 🧪 Tests

### Test en local

```
1. Go to: /admin/articles/[id]/modifier
2. Voir la nouvelle toolbar riche
3. Test chaque button :
   - Gras, Italique, Code
   - H1, H2
   - Listes (puces, numérotées)
   - Citation
   - Image (URL)
   - Image (Upload)
   - Lien
   - Undo/Redo
4. Vérifier que le HTML est bien généré
5. Sauvegarder et vérifier en BD
```

### Vérifier l'HTML

```tsx
// Dans la console du navigateur
console.log(editor.getHTML());
// Affiche le HTML généré
```

---

## 🔐 Sécurité

### XSS Protection
- ✅ TipTap sanitize automatiquement
- ✅ Pas de `<script>` stockés
- ✅ Attributs dangereux ignorés

### Images base64
- ⚠️ Stockées en base64 dans le HTML
- ✅ Pas de CORS issues
- ⚠️ Considérer upload vers CDN à l'avenir

### Validation
- ✅ `onChange` reçoit du HTML valide
- ✅ Strapi valide au backend
- ✅ Frontend affiche HTML sûr

---

## 🚀 Futures améliorations

- [ ] Upload images vers MediaLibrary + CDN (vs base64)
- [ ] Mention utilisateurs (@user)
- [ ] Embed videos (YouTube, Vimeo)
- [ ] Table support
- [ ] Custom extension pour styles CT
- [ ] Drag & drop images
- [ ] AI-powered suggestions
- [ ] Collaborative editing (TipTap Collab)

---

## 📦 Composants liés

| Composant | Rôle |
|-----------|------|
| **ArticleForm** | Container, gère body state |
| **RichTextEditor** | Éditeur WYSIWYG |
| **GalleryButton** | Insérer images depuis galerie |
| **ImportButton** | Upload images (dans image picker) |

---

## 💾 Stockage

### Base de données
```sql
-- Champ `body` (TEXT ou LONGTEXT)
UPDATE articles SET body = '<p>...</p><img src="..."/>' WHERE id = 1;
```

### Format
- ✅ HTML pur
- ✅ Compatible avec rendu frontend
- ✅ Indexable (search)
- ✅ Versionable (git, history)

---

**Status** : ✅ **LIVE**

Commit: `cac3ec7`  
Files: RichTextEditor.tsx + AdminSidebar (refactor)  
Packages: +47 (TipTap suite)

