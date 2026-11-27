# PROMPTE ADMIN — Amélioration visuelle de CT Admin

Prompts prêts à l'emploi pour enrichir l'interface d'administration de Cameroon Tribune.
**Modèle de design de référence : WordPress Admin (WP 6.x)** — clarté postbox, layout dense,
typographie serrée, couleurs institutionnelles CT.

---

## RÉFÉRENCE VISUELLE WORDPRESS — Tokens à utiliser systématiquement

```
/* Couleurs WP adaptées CT */
--wp-bg-body:        #f0f0f1;   → bg-[#f0f0f1]
--wp-border:         #c3c4c7;   → border-[#c3c4c7]
--wp-card-bg:        #ffffff;   → bg-white
--wp-row-alt:        #f6f7f7;   → bg-[#f6f7f7]
--wp-text-dark:      #1d2327;   → text-ct-anthracite  (approx)
--wp-text-secondary: #646970;   → text-ct-gray        (approx)
--wp-blue:           #0073aa;   → text-ct-green / bg-ct-green
--wp-red:            #d63638;   → bg-[#d63638]  (badges notification)
--wp-shadow:         0 1px 1px rgba(0,0,0,.04);  → shadow-[0_1px_1px_rgba(0,0,0,.04)]

/* Structure postbox (widget WP) */
.postbox  → bg-white border border-[#c3c4c7] rounded shadow-[0_1px_1px_rgba(0,0,0,.04)]
.hndle    → px-4 py-2.5 border-b border-[#c3c4c7] text-sm font-semibold text-ct-anthracite
.inside   → px-4 py-3

/* Tables WP (widefat striped) */
thead th  → text-xs font-semibold text-ct-gray uppercase tracking-wide bg-[#f6f7f7] px-4 py-2
tr pair   → bg-white
tr impair → bg-[#f6f7f7]
td        → px-4 py-2.5 text-sm

/* Notices WP */
.notice          → bg-white border border-[#c3c4c7] rounded shadow-[0_1px_1px_rgba(0,0,0,.04)]
.notice-warning  → barre gauche 4px: bg-amber-500
.notice-error    → barre gauche 4px: bg-[#d63638]
.notice-success  → barre gauche 4px: bg-emerald-500
.notice-info     → barre gauche 4px: bg-blue-500

/* Boutons WP */
.button-primary   → bg-ct-green hover:bg-ct-green-deep text-white px-3 py-1.5 text-xs font-medium rounded
.button-secondary → bg-white border border-[#c3c4c7] text-ct-anthracite hover:bg-[#f6f7f7] px-3 py-1.5 text-xs rounded
.button-link      → text-ct-green hover:underline text-xs (pas de fond)
```

---

## 1. DASHBOARD — Tableau de bord enrichi

### Prompt 1.1 — Widget "À la une" (At a Glance — WP postbox)

```
Dans react-dashboard-journal-numerique/app/admin/page.tsx, enrichis le widget "Coup d'œil" existant
pour qu'il ressemble exactement au widget WordPress "At a Glance" :
- Structure .postbox : bg-white border border-[#c3c4c7] rounded shadow-[0_1px_1px_rgba(0,0,0,.04)]
- En-tête .hndle : px-4 py-2.5 border-b border-[#c3c4c7] text-sm font-semibold
- Corps : grille 2 colonnes de statistiques, chaque item = point coloré (w-2 h-2 rounded-full)
  + chiffre en gras + label en text-xs text-ct-gray
- Ligne de séparation médiane via border-[#c3c4c7] divide-x
- Survol de chaque item : bg-[#f6f7f7] transition-colors (style WP row hover)
- En bas du widget : texte "Cameroon Tribune · Strapi v5" style version WP
  (text-xs text-ct-gray italic px-4 py-2 border-t border-[#c3c4c7])
```

### Prompt 1.2 — Notice "Brouillons urgents" (WP update-nag style)

```
Redessine le composant react-dashboard-journal-numerique/app/admin/UrgentDraftsWidget.tsx selon
le style WordPress notice avec barre d'accent gauche :
- Container : bg-white border border-[#c3c4c7] rounded shadow-[0_1px_1px_rgba(0,0,0,.04)]
  avec une barre gauche absolue w-1 bg-amber-500 (style .notice-warning WP)
- En-tête : pl-5 (pour le padding de la barre) flex items-center gap-2 py-2.5 border-b
  avec AlertTriangle text-amber-500 + titre texte + badge compteur rounded-full
- Liste des brouillons : table WP striped (tr pair bg-white, tr impair bg-[#f6f7f7])
  avec colonnes : titre (lien hover:text-ct-green hover:underline) | rubrique | ancienneté | bouton
- Bouton "Publier maintenant" : .button-primary style WP (petit, sobre, icône Globe)
- Si 0 brouillons → ne pas rendre le composant (return null)
```

### Prompt 1.3 — Graphique barres publications (WP Activity widget style)

```
Redessine react-dashboard-journal-numerique/app/admin/PublicationsChart.tsx en widget WP activité :
- Wrapper : .postbox (bg-white border border-[#c3c4c7] rounded shadow-[0_1px_1px_rgba(0,0,0,.04)])
- En-tête .hndle avec titre "Publications — 7 derniers jours" + total à droite (text-xs text-ct-gray)
- SVG width="100%" viewBox="0 0 448 126" (7 colonnes × 64px, hauteur compacte)
- Barres : fill="#0A8A43" opacity=0.75 | barre du jour : fill="#066833" opacity=1 rx=3
- Lignes de grille en pointillés stroke="#c3c4c7" strokeWidth=0.5
- Labels : fontFamily="-apple-system, system-ui, sans-serif" fill="#1d2327" fontSize=10
- Compteur "·" gris si 0, chiffre vert si > 0, gras si c'est aujourd'hui
- Baseline : ligne pleine stroke="#c3c4c7" en bas des barres
```

---

## 2. SIDEBAR — Navigation enrichie (style WP Admin Menu)

### Prompt 2.1 — Badges compteurs (style WP notification bubble)

```
Dans react-dashboard-journal-numerique/components/AdminSidebar.tsx, les badges sont déjà implémentés.
Pour les rendre plus conformes au style WP :
- Couleur exacte WP : bg-[#d63638] (pas bg-ct-red qui est #F21F26)
- Dimensions : min-w-[16px] h-4 text-[9px] font-bold tabular-nums
  (WP utilise des bulles très petites et très serrées)
- Position : à droite du label via flex-1 sur le span label + badge en fin de flex
- Uniquement quand badge > 0 (invisible sinon)
- Limite d'affichage : 99+ si > 99
- Les compteurs sont fetchés dans layout.tsx côté serveur (déjà implémenté)
```

### Prompt 2.2 — Section "Accès rapide" (WP Quick Draft toolbar)

```
Dans react-dashboard-journal-numerique/components/AdminSidebar.tsx, ajoute juste au-dessus du bloc
utilisateur (footer) une section "Accès rapide" style WP :
- Séparateur : hr border-white/8 mb-3
- Label : text-white/30 text-[9px] uppercase tracking-widest px-3 mb-1
- Trois boutons icônes horizontaux (flex gap-1 px-3) :
  PenLine → /admin/articles/nouveau (title="Nouvel article")
  Zap     → /admin/breaking-news/nouveau (title="Breaking News")
  BookOpen → /admin/editions/nouveau (title="Nouvelle édition")
- Style de chaque bouton : w-8 h-8 rounded bg-white/8 hover:bg-white/15
  flex items-center justify-center text-white/60 hover:text-white transition-colors
- Tooltip via attribut title= HTML natif (WP style, pas de lib tooltip)
```

### Prompt 2.3 — Sidebar collapsible icônes seules (WP menu fold)

```
Dans react-dashboard-journal-numerique/components/AdminSidebar.tsx, implémente le mode réduit
inspiré de WordPress "folded menu" :
- Bouton toggle : PanelLeftClose/PanelLeftOpen, positionné en haut à droite du brand
  w-7 h-7 bg-white/8 hover:bg-white/15 rounded flex items-center justify-center
- État collapsed : sidebar w-16 (au lieu de w-64), masquer <span> labels et groupes
  title= sur chaque <Link> pour tooltip navigateur natif
- Transition smooth : transition-all duration-200 ease-in-out
- Persistance : localStorage.setItem("ct-sidebar-collapsed", "1")
- Adapter le layout : ml-64 → ml-16 via classe conditionnelle sur <main>
  (utiliser un contexte React ou un cookie lu côté serveur)
- Le logo CT reste visible en mode réduit (h-7 w-7 object-contain)
```

---

## 3. TABLEAUX — Listes enrichies (style WP Posts Table)

### Prompt 3.1 — Table striped WP (widefat alternating rows)

```
Dans react-dashboard-journal-numerique/components/CrudPage.tsx, applique le style WP table "widefat striped" :
- Fond de la table : bg-white
- En-têtes : bg-[#f6f7f7] text-[11px] font-semibold text-ct-gray uppercase tracking-wide px-4 py-2.5
- Lignes paires : bg-white
- Lignes impaires : bg-[#f6f7f7]  (className={i%2===1 ? "bg-[#f6f7f7]" : ""})
- Bordures : divide-y divide-[#c3c4c7]/50 sur tbody, border border-[#c3c4c7] sur le container
- Survol : hover:bg-[#f0f6fc] transition-colors (hover bleuté léger WP)
- Aucun shadow interne sur les cellules, juste la shadow du postbox container
- Container postbox : border border-[#c3c4c7] rounded shadow-[0_1px_1px_rgba(0,0,0,.04)] overflow-hidden
```

### Prompt 3.2 — Row actions inline (style WP hover actions)

```
Dans react-dashboard-journal-numerique/components/CrudPage.tsx, ajoute les "row actions" WP :
- Masquer les boutons Edit/Trash actuels en icons séparés
- Sous la cellule du premier champ (titre), afficher en opacity-0 group-hover:opacity-100
  une barre de liens texte séparés par " | " :
  <span className="text-[11px] text-ct-gray space-x-1 mt-0.5">
    <a href={editHref} className="text-ct-green hover:underline">Modifier</a>
    <span>|</span>
    <button onClick={del} className="text-[#d63638] hover:underline">Mettre à la corbeille</button>
  </span>
- La ligne entière est un groupe : className="group"
- Supprimer les colonnes Actions séparées — les actions sont dans la ligne
- Ajouter <tr className="group"> pour le survol
```

### Prompt 3.3 — Empty state WP (no items notice)

```
Dans react-dashboard-journal-numerique/components/CrudPage.tsx, remplace "Aucune entrée" par un
empty state WP style .notice-info :
- Conteneur : border border-[#c3c4c7] rounded bg-white shadow-[0_1px_1px_rgba(0,0,0,.04)]
  avec barre gauche w-1 bg-blue-400 (style .notice-info)
- Icône Inbox (lucide) text-ct-gray size=32 + titre "Aucun contenu" text-sm font-semibold
  + description text-xs text-ct-gray + bouton .button-primary "Ajouter le premier"
- Prop optionnelle : emptyLabel?: string pour personnaliser le message
  ("Aucun article publié", "Aucun auteur enregistré", etc.)
- Layout centré : flex flex-col items-center justify-center py-12 gap-3
```

### Prompt 3.4 — Filtres de statut (style WP "All | Published | Draft" tabs)

```
Dans react-dashboard-journal-numerique/components/CrudPage.tsx, ajoute un système de filtres
par onglets texte, style WP "subsubsub" :
- Props : filters?: {label: string; value: string; count?: number; href: string}[]
- Rendu : ul flex gap-0 de liens texte séparés par " | "
  class WP : flex items-center gap-0 text-xs
  - Lien inactif : text-ct-green hover:underline
  - Lien actif : text-ct-anthracite font-semibold (pas de couleur, pas de fond)
  - Compteur : entre parenthèses "(N)"  ex: "Publiés (42)"
- Position : sous l'AdminHeader, au-dessus du tableau
- Style exactement WP : pas d'onglets avec fond, juste des liens texte séparés " | "
```

---

## 4. FORMULAIRES — UX (style WP Metabox / Gutenberg Document panel)

### Prompt 4.1 — Sidebar métadonnées (WP Document Settings panel)

```
Dans react-dashboard-journal-numerique/components/pages/ArticleForm.tsx, réorganise en deux zones :
- Gauche (flex-1 min-w-0) : titre, sous-titre, image, corps
- Droite (w-64 shrink-0) : sidebar ".metabox-holder" style WP
  Container : border border-[#c3c4c7] rounded shadow-[0_1px_1px_rgba(0,0,0,.04)] bg-white
  Sticky : sticky top-4

Chaque section de la sidebar est un .postbox collapsible :
  - En-tête .hndle cliquable (useState collapsed) :
    flex items-center px-3 py-2 border-b border-[#c3c4c7] cursor-pointer
    ChevronDown/Up size=14 à droite
  - Corps .inside : px-3 py-3 text-sm space-y-3

Sections sidebar :
  1. "Statut & Visibilité" : isPremium, isBreaking, isFeatured, publishedAt
  2. "Classement" : rubric, category, author (selects)
  3. "Permalien" : slug (input avec lien preview)
  4. "Extrait SEO" : description
  5. "Tags" : input comma-separated
```

### Prompt 4.2 — Auto-save (WP draft auto-save indicator)

```
Dans react-dashboard-journal-numerique/components/pages/ArticleForm.tsx :
- useRef "dirty" passé à true à chaque onChange
- useEffect avec setInterval 60000ms → save silencieux si dirty=true
- Indicateur dans l'AdminHeader à droite (ou sous le titre) :
  · Idle    : rien
  · Saving  : <Loader2 size=12 animate-spin /> + "Enregistrement…" text-[11px] text-ct-gray
  · Saved   : <CheckCircle2 size=12 text-emerald-500 /> + "Brouillon enregistré à HH:MM"
    text-[11px] text-ct-gray (disparaît après 5s via setTimeout)
- Appelle PUT sans router.push ni navigation
- Style WP : très discret, pas d'alerte, juste un micro-texte sous les boutons d'action
```

### Prompt 4.3 — Champ corps avec compteur (WP word count footer)

```
Dans react-dashboard-journal-numerique/components/pages/ArticleForm.tsx, sous le textarea "Corps" :
- Compteur temps réel : "X mots · Y caractères · ~Z min de lecture" (Z = ceil(words/250))
- text-[11px] text-ct-gray flex items-center gap-3 mt-1 (style WP status bar)
- Couleur du total mots : text-[#d63638] si < 200 mots, text-ct-green si ≥ 400 mots
- Mini toolbar WP au-dessus du textarea : boutons texte B I " > ## séparés par |
  style .wp-editor-tabs : bg-[#f6f7f7] border border-[#c3c4c7] border-b-0 rounded-t
  px-2 py-1 flex gap-1
  Chaque bouton : px-2 py-0.5 text-xs text-ct-anthracite hover:bg-white rounded
  Insère du Markdown à la position du curseur (selectionStart/selectionEnd via ref)
```

---

## 5. COMPOSANTS — Notifications et feedback (style WP Admin Notices)

### Prompt 5.1 — Toast notices (style WP .notice dismissible)

```
Crée react-dashboard-journal-numerique/components/Toast.tsx :
- Style WP .notice dismissible : bg-white border border-[#c3c4c7] rounded
  shadow-[0_1px_1px_rgba(0,0,0,.04)] avec barre gauche w-1 (notice-success/error/info)
- Position : fixed top-4 right-4 z-50, stack vertical gap-2
- Animation : translateX(calc(100% + 1rem)) → translateX(0), transition 200ms ease-out
- Auto-dismiss : 4s avec une progress bar fine en bas (bg-ct-green h-0.5, animate via width)
- Bouton fermer : × en haut à droite text-ct-gray hover:text-ct-anthracite
- Hook useToast() : show(message, type: 'success'|'error'|'warning'|'info')
- Provider : ToastProvider dans app/admin/layout.tsx
- Remplace tous les alert() de CrudPage.tsx
Couleurs des barres selon type :
  success → bg-emerald-500
  error   → bg-[#d63638]
  warning → bg-amber-500
  info    → bg-blue-500
```

### Prompt 5.2 — Modale de confirmation (style WP thickbox dialog)

```
Crée react-dashboard-journal-numerique/components/ConfirmDialog.tsx inspiré du WP delete dialog :
- Overlay : fixed inset-0 bg-black/50 z-50 (WP utilise #000 opacity 0.7)
- Boîte : bg-white border border-[#c3c4c7] rounded shadow-[0_1px_1px_rgba(0,0,0,.04)]
  max-w-sm w-full mx-auto mt-[20vh] p-6
- Titre : text-base font-semibold text-ct-anthracite mb-2
- Message : text-sm text-ct-gray mb-5
- Boutons : flex justify-end gap-2
  Confirmer : .button-primary (bg-[#d63638] pour suppressions)
  Annuler : .button-secondary
- Animation : opacity-0 scale-95 → opacity-100 scale-100, transition 150ms
- Hook useConfirm() → Promise<boolean>
- Remplace tous les window.confirm() de CrudPage.tsx
```

### Prompt 5.3 — Skeleton loader (WP loading placeholder)

```
Dans react-dashboard-journal-numerique/components/CrudPage.tsx, prop isLoading?: boolean :
- Quand true : affiche N=5 lignes skeleton dans le tbody
- Chaque ligne skeleton reprend la structure exacte du vrai tbody mais avec :
  · Blocs animate-pulse bg-[#f6f7f7] rounded
  · Colonne titre : bloc w-48 h-3.5 + bloc w-28 h-2.5 (sous-titre) mt-1
  · Colonnes secondaires : blocs w-16 h-3.5
  · Colonne actions : deux blocs w-5 h-5 rounded
- Lignes alternant bg-white / bg-[#f6f7f7] comme le vrai tableau
- Usage : dans app/admin/articles/page.tsx, passer à Suspense avec loading.tsx
```

### Prompt 5.4 — Header sticky + breadcrumb (WP admin breadcrumb)

```
Dans react-dashboard-journal-numerique/components/AdminHeader.tsx :
- Rend le header sticky : sticky top-0 z-20 bg-white
  border-b border-[#c3c4c7] (apparaît au scroll → toujours visible)
- Ombre : shadow-[0_1px_1px_rgba(0,0,0,.04)] permanente
- Prop breadcrumbs?: {label: string; href?: string}[]
  Rendu : text-xs text-ct-gray flex items-center gap-1 mt-0.5
  "Dashboard / Articles / Modifier" avec séparateur "/" text-[#c3c4c7]
  Dernier item : text-ct-anthracite font-medium (pas de lien)
- Bouton retour : ArrowLeft size=15 text-ct-gray hover:text-ct-anthracite
  avant le titre quand breadcrumbs.length ≥ 2, appelle router.back()
  Style WP : bouton sobre, pas de fond, juste l'icône
```

---

## 6. PAGES SPÉCIFIQUES

### Prompt 6.1 — Articles : onglets statuts (style WP subsubsub)

```
Dans react-dashboard-journal-numerique/app/admin/articles/page.tsx, ajoute les filtres rapides
exactement comme WordPress "All | Published | Drafts | Trash" :
- Rendu HTML : <ul class="subsubsub"> reproduit en Tailwind :
  <ul className="flex items-center flex-wrap text-xs text-ct-gray mb-4 gap-0">
  Chaque item : <li> avec <a> + séparateur " | " (span text-ct-gray/40)
  - Actif : text-ct-anthracite font-semibold (pas de fond, pas de bordure)
  - Inactif : text-ct-green hover:underline
  - Compteur : text-ct-gray "(N)"
- Filtres : Tous | Publiés | Brouillons | Premium | Breaking
- Le serveur lit searchParams.status et adapte les filtres Strapi :
  published → filters[publishedAt][$notNull]
  draft → filters[publishedAt][$null]
  premium → filters[isPremium][$eq]=true
  breaking → filters[isBreaking][$eq]=true
```

### Prompt 6.2 — Commentaires : modération WP (style WP Comments screen)

```
Dans react-dashboard-journal-numerique/app/admin/commentaires/, restructure en style WP Comments :
- Ligne en attente (isActive=false) : fond bg-amber-50 border-l-2 border-l-amber-400
  (WP utilise un fond jaune pâle pour "unapproved")
- Ligne approuvée : bg-white ou bg-[#f6f7f7] alternée
- Chaque ligne :
  [initiales colorées 32px] | auteur (font-semibold) + email (text-xs text-ct-gray)
  | extrait commentaire (2 lignes max, text-sm) | article lié (lien) | date relative
  | actions row WP (Approuver | Rejeter | Supprimer)
- Actions inline sur hover (group-hover:opacity-100) style WP row actions
- En-tête : compteur "N en attente" en badge bg-amber-100 text-amber-700
- Bulk action : checkbox + "Approuver la sélection" / "Supprimer la sélection"
  via un select WP-style au-dessus du tableau
```

### Prompt 6.3 — Dashboard : widget "Dernières éditions" (WP Quick Press style)

```
Dans react-dashboard-journal-numerique/app/admin/page.tsx, ajoute un widget "Dernières éditions"
en 4e colonne d'une grille 2×2 :
Structure .postbox WP :
- En-tête .hndle : "Dernières éditions PDF"
- Corps : 4 miniatures 2×2 (grid grid-cols-2 gap-2 p-3)
  Chaque carte :
  · img aspect-video object-cover rounded-sm (ou dégradé ct-anthracite si pas d'image)
  · Numéro + date en text-[10px] text-ct-gray mt-1
  · Badge statut (small dot vert/gris) inline avec le numéro
  · Overlay au hover : bg-black/40 rounded-sm avec lien "Modifier" text-white text-[11px]
- Footer .inside border-t : lien "Voir toutes les éditions →" text-xs text-ct-green
```

### Prompt 6.4 — Upload image : drag & drop (WP Featured Image box)

```
Dans react-dashboard-journal-numerique/components/pages/ArticleForm.tsx, la zone d'image de couverture
doit ressembler à la "Featured Image" WP :
- État vide : .postbox avec .hndle "Image de couverture"
  Zone de drop (onDragOver/onDrop) :
  border-2 border-dashed border-[#c3c4c7] rounded bg-[#f6f7f7]
  hover: border-ct-green bg-ct-green/5 → feedback immédiat
  Icône ImageIcon size=32 text-ct-gray + "Glissez une image ou cliquez"
  + bouton .button-primary "Parcourir" en dessous
- État avec image :
  · Prévisualisation aspect-video object-cover rounded w-full
  · Sous l'image : nom du fichier text-[11px] text-ct-gray
  · Lien "Supprimer l'image" text-[11px] text-[#d63638] hover:underline
  · Lien "Remplacer" text-[11px] text-ct-green hover:underline
- Fallback URL externe : "Utiliser une URL" toggle link (text-xs text-ct-green)
  révèle un input text sous la zone
```

---

## ORDRE D'IMPLÉMENTATION RECOMMANDÉ

```
1. Prompt 5.4  — Header sticky + breadcrumb (navigation contextuelle omniprésente)
2. Prompt 5.1  — Toast notices (remplace alert() partout — WP-native look)
3. Prompt 5.2  — Modale confirmation (remplace window.confirm() — WP thickbox)
4. Prompt 3.1  — Tables striped WP (impact immédiat sur toutes les listes)
5. Prompt 3.2  — Row actions inline (WP signature pattern — hover links)
6. Prompt 3.3  — Empty states notice-info (cohérence avec les notices WP)
7. Prompt 6.1  — Onglets statuts articles (subsubsub WP)
8. Prompt 4.1  — Sidebar métadonnées ArticleForm (Gutenberg Document panel)
9. Prompt 4.3  — Compteur mots + toolbar corps article
10. Prompt 2.3 — Sidebar collapsible (menu fold WP)
```

---

## CHECKLIST DE COHÉRENCE VISUELLE

Avant de livrer une interface, vérifier :

```
☐ Fond de page : bg-[#f0f0f1]  (pas bg-gray-50 ou bg-white)
☐ Cartes / widgets : bg-white border border-[#c3c4c7] rounded shadow-[0_1px_1px_rgba(0,0,0,.04)]
☐ En-têtes de widget : text-sm font-semibold (pas text-xs font-bold)
☐ Texte secondaire : text-[11px] ou text-xs text-ct-gray (pas text-sm)
☐ Liens actions : text-ct-green hover:underline (pas de boutons pour les actions inline)
☐ Bouton principal : bg-ct-green text-white px-3 py-1.5 text-xs rounded (compact WP)
☐ Séparateurs : border-[#c3c4c7] (pas border-border ni border-gray-200)
☐ Lignes alternées tables : bg-[#f6f7f7] sur les impaires
☐ Rayons : rounded (4px WP standard) ou rounded-lg max — jamais rounded-xl sur les widgets
☐ Notices avec accent gauche : absolute w-1 bg-{color} + pl-5 sur le contenu
```
