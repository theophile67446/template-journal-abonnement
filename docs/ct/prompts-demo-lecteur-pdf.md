# Prompts — Page démo publique du lecteur PDF

> **Contexte projet** : Application Next.js (`abonnement/`) — le lecteur PDF réel (`PDFReader.tsx`) est actuellement réservé aux abonnés authentifiés via `/espace-abonne/lecture/[id]`. L'objectif est de créer une page publique `/demo-lecteur` qui affiche ce même lecteur en mode démo sur l'édition la plus ancienne disponible, sans authentification, avec un bouton retour qui redirige vers `offresopecam.online`.

---

## Vue d'ensemble de l'architecture existante

Avant d'implémenter, l'agent doit comprendre ces points structurels :

### Routage et authentification
- Le groupe de routes `app/(user)/` est protégé par `app/(user)/layout.tsx` qui redirige vers `/connexion` si `!currentSubscriber`
- La route `/espace-abonne/lecture/[id]` est dans ce groupe protégé
- La nouvelle page `/demo-lecteur` doit être **hors** de ce groupe — à placer dans `app/demo-lecteur/page.tsx`

### Le composant PDFReader (`components/pages/user/PDFReader.tsx`)
- Dépend de `useApp()` (contexte global AppContext) pour : `editions`, `readingEdition`, `setReadingEdition`, `currentSubscriberId`, `currentSubscriber`, `settings`, `logout`
- Utilise `readerFetch()` (`lib/reader-fetch.ts`) qui envoie `credentials: "include"` — les cookies de session abonné
- Charge le PDF via `/api/reader/editions/[id]` qui vérifie la session (`getSessionFromRequest`) et le droit d'accès (`checkSubscriberReaderAccess`)
- Le bouton retour appelle `handleExitReader()` → `router.back()` ou `router.push("/espace-abonne/kiosque")`
- Accepte une prop `forcedEditionId?: string`

### Routes API reader (toutes authentifiées actuellement)
- `GET /api/reader/editions/[id]` → stream PDF (vérifie session + abonnement)
- `GET /api/reader/editions/[id]/content` → readerPages JSON (vérifie session)
- `GET /api/reader/editions/[id]/toc` → table des matières (vérifie session)
- `GET /api/reader/editions/[id]/audio` → manifest audio IA (vérifie session)

### Source des éditions
- Les éditions sont dans Strapi (`strapi-abonnement-numerique`, port 1337 interne)
- Champs clés : `documentId`, `title`, `date`, `pdfUrl`, `pdf` (media), `readerPages`, `pageCount`, `deletedAt`
- L'édition la plus ancienne = tri `date:asc`, limit 1, statut publié, non supprimée

### AppContext
- `editions` : tableau `Edition[]` chargé depuis Strapi au démarrage
- `settings` : paramètres globaux (ex. `editionAudioEnabled`, `enableStructuredView`, `enableAdvancedSearch`)
- En mode démo, le contexte abonné n'existe pas — il faut un contexte minimal mock ou un composant standalone

---

## PROMPT 1 — Créer la route API publique de demo

**Fichier à créer** : `abonnement/app/api/demo/edition/route.ts`

```
Tu travailles sur le projet Next.js situé dans abonnement/.

Crée la route API GET /api/demo/edition qui retourne les métadonnées de
l'édition la plus ancienne disponible pour la démo publique.

CONTRAINTES :
- Route publique : aucune vérification de session
- Récupère depuis Strapi (utilise strapiBaseUrl et strapiApiToken de
  lib/reader-strapi.ts — importe uniquement les utilitaires compatibles
  server-side, pas les imports marqués "server-only" si la route est edge)
- Filtre : publicationStatus = "published" OU status = "published",
  deletedAt IS NULL, pdf ou pdfUrl non null
- Tri : date ascending (la plus ancienne en premier)
- Limit : 1
- Champs retournés : documentId, title, date, type, typeLabel, pageCount,
  pages, coverUrl, pdfUrl, pdf (pour résoudre l'URL via resolveEditionPdfUrl)
- Résoudre l'URL finale du PDF avec resolveEditionPdfUrl() de lib/edition-pdf.ts
- Réponse JSON : { edition: { id, title, date, coverUrl, pdfUrl, pageCount } }
  où pdfUrl est l'URL publique Strapi résolue (pas l'URL /api/reader/ sécurisée)
- Si aucune édition trouvée : 404 { error: "Aucune édition disponible." }
- Cache : Cache-Control: public, max-age=300 (5 min)
- Timeout fetch : 15 secondes max

IMPORTANT : ne pas importer lib/reader-strapi.ts directement si il contient
"import 'server-only'" — recopie uniquement les fonctions fetchWithTimeout et
buildStrapiHeaders dont tu as besoin, ou crée un helper dédié lib/demo-strapi.ts.
```

---

## PROMPT 2 — Créer la route API publique de streaming PDF démo

**Fichier à créer** : `abonnement/app/api/demo/editions/[id]/route.ts`

```
Tu travailles sur le projet Next.js situé dans abonnement/.

La route existante GET /api/reader/editions/[id]/route.ts streame le PDF
sécurisé pour les abonnés (avec vérification de session et d'abonnement).

Crée une route publique GET /api/demo/editions/[id] qui streame le PDF
d'une édition démo SANS authentification, avec les restrictions suivantes.

COMPORTEMENT :
1. Charger l'édition depuis Strapi avec les champs : documentId, deletedAt,
   pdfUrl, pdf, date, publicationStatus, type
2. Vérifier que l'édition est publiée (publicationStatus = "published" ou
   équivalent) et non supprimée (deletedAt IS NULL) — sinon 404
3. Résoudre l'URL PDF avec resolveEditionPdfUrl() de lib/edition-pdf.ts
4. RESTRICTION DÉMO : vérifier que cette édition est bien la plus ancienne
   disponible (re-fetch la liste triée date:asc, comparer le documentId).
   Si l'id demandé n'est pas l'édition démo autorisée → 403 {"error":"Accès demo limité."}
5. Streamer le PDF via fetch vers l'URL Strapi résolue, avec support Range requests
6. Headers de réponse :
   - Content-Type: application/pdf
   - Content-Disposition: inline; filename="demo-edition.pdf"
   - Cache-Control: public, max-age=600
   - X-Robots-Tag: noindex, nofollow
   - Cross-Origin-Resource-Policy: cross-origin (démo publique)
   - Passer Accept-Ranges, Content-Range, Content-Length si présents

SÉCURITÉ :
- Ne pas exposer d'autres éditions via cette route
- Pas de token API dans les logs ou réponses

Inspire-toi de la structure de app/api/reader/editions/[id]/route.ts pour
la logique de streaming, en retirant uniquement les vérifications de session
et d'abonnement.
```

---

## PROMPT 3 — Créer un composant PDFReaderDemo standalone

**Fichier à créer** : `abonnement/components/pages/public/PDFReaderDemo.tsx`

```
Tu travailles sur le projet Next.js situé dans abonnement/.

Le composant PDFReader (components/pages/user/PDFReader.tsx) est un lecteur
PDF complet mais il dépend de useApp() (AppContext) qui nécessite une session
abonné active.

Crée un composant PDFReaderDemo qui reproduit le lecteur en mode démo publique
avec ces adaptations précises :

PROPS :
  interface PDFReaderDemoProps {
    editionId: string;          // documentId Strapi de l'édition démo
    editionTitle: string;
    editionDate: string;
    pageCount: number;
    onExit: () => void;         // appelé au clic sur "Retour"
  }

ADAPTATIONS vs PDFReader original :
1. Supprimer useApp() — remplacer par les props + valeurs statiques :
   - currentSubscriber = null
   - currentSubscriberId = "demo"
   - watermarkLabel = "Démo publique — SOPECAM"
   - settings = { editionAudioEnabled: false, enableStructuredView: false,
                  enableAdvancedSearch: false }
   - editions = [{ id: editionId, title: editionTitle, date: editionDate,
                   pageCount, ... }]

2. URL PDF : utiliser /api/demo/editions/${editionId} au lieu de
   /api/reader/editions/${editionId}

3. Supprimer readerFetch (credentials: include) — utiliser fetch standard
   pour /api/demo/editions/[id] et /api/demo/edition

4. Désactiver complètement :
   - Lecture audio IA (supprimer tout le bloc TTS / audio)
   - Sauvegarde de progression (supprimer syncProgressToServer, fetchServerProgress)
   - Pin hors-ligne (désactiver handlePinOffline — afficher un toast
     "Fonctionnalité réservée aux abonnés")
   - Cache warm (warmEditionPdfCache inutile sans session)

5. Bouton retour : appeler props.onExit() au lieu de router.back()

6. Ajouter une bannière démo visible en haut du lecteur (sous le header),
   couleur ambre/orange, texte :
   "Mode démo — Vous visualisez l'édition la plus ancienne de notre kiosque.
    Abonnez-vous pour accéder à toutes les éditions."
   avec un bouton "Voir les offres →" qui ouvre offresopecam.online dans un
   nouvel onglet.

7. Dans la barre de pied de page : remplacer "ACCES ILLIMITE ACTIVE" et
   "MODE APERCU (PROTEGE)" par "MODE DEMO PUBLIC".

8. Conserver intégralement :
   - Les 3 modes lecture (miniatures, continu, livre) avec animation 3D flip
   - Les 3 thèmes (clair, sépia, sombre)
   - Zoom + pinch-to-zoom mobile
   - Navigation clavier et swipe tactile
   - Recherche dans le PDF (via extraction pdfjs live, readerPages étant absents)
   - Support Range requests (pdfjs range chunks)
   - Fullscreen

IMPORTANT : copier uniquement les parties nécessaires de PDFReader.tsx,
ne pas importer PDFReader directement. Le composant doit être self-contained.
Conserver tous les imports existants nécessaires (react-pdf, pdfjs, lucide,
framer-motion si présent, etc.).
```

---

## PROMPT 4 — Créer la page publique /demo-lecteur

**Fichier à créer** : `abonnement/app/demo-lecteur/page.tsx`

```
Tu travailles sur le projet Next.js situé dans abonnement/.

Crée la page publique /demo-lecteur (app/demo-lecteur/page.tsx).
Cette page doit être accessible sans authentification — elle est hors du
groupe (user)/ et hors du groupe admin/.

COMPORTEMENT :
1. Au chargement, appeler GET /api/demo/edition pour récupérer les métadonnées
   de l'édition démo (id, title, date, pageCount)
2. Pendant le chargement : afficher un écran de chargement centré avec le logo
   SOPECAM et un spinner, texte "Chargement du lecteur démo..."
3. En cas d'erreur ou édition introuvable : afficher un message d'erreur avec
   un bouton "Voir les offres" → offresopecam.online
4. Quand les données sont disponibles : afficher PDFReaderDemo avec :
   - editionId, editionTitle, editionDate, pageCount depuis la réponse API
   - onExit={() => { window.location.href = "https://offresopecam.online" }}

MÉTADONNÉES SEO :
  export const metadata = {
    title: "Découvrez le lecteur numérique — Cameroon Tribune",
    description: "Testez gratuitement le lecteur d'éditions numériques du
    Cameroon Tribune. Lisez le journal en haute définition sur tous vos appareils.",
    robots: "index, follow",
  }

STRUCTURE DE LA PAGE :
- Pas de header/sidebar/footer — le lecteur prend tout l'écran (comme
  la route lecture réelle qui retourne juste <>{children}</>)
- Pas de layout UserLayout — cette page est standalone

Utilise "use client" car elle fait un fetch côté client au montage.
Importe PDFReaderDemo depuis @/components/pages/public/PDFReaderDemo.

NOTES :
- export const dynamic = "force-dynamic"
- Le fetch vers /api/demo/edition doit se faire avec credentials: "omit"
  (route publique, pas de cookie nécessaire)
```

---

## PROMPT 5 — Vérifier et ajuster l'initialisation pdfjs pour la démo

**Fichier concerné** : `abonnement/lib/pdfjs-client.ts` (ou équivalent)

```
Tu travailles sur le projet Next.js situé dans abonnement/.

Le composant PDFReaderDemo utilise react-pdf et pdfjs-dist. Dans le lecteur
abonné (PDFReader.tsx), pdfjs est initialisé avec un worker et potentiellement
des credentials (withCredentials: true dans buildPdfDocumentOptions).

Vérifie le fichier lib/pdfjs-client.ts (ou là où pdfjs.GlobalWorkerOptions.workerSrc
est défini) et assure-toi que :

1. L'initialisation du worker pdfjs est compatible avec un contexte sans session
   (pas de dépendance aux cookies)
2. Dans buildPdfDocumentOptions() de lib/pdf-reader-config.ts, withCredentials: true
   est correct pour la route /api/reader/ (abonnés) mais dans PDFReaderDemo,
   les options passées à react-pdf Document doivent avoir withCredentials: false
   puisque /api/demo/editions/[id] est public

ACTION :
- Ne pas modifier lib/pdf-reader-config.ts
- Dans PDFReaderDemo, construire les options document manuellement :
  const pdfDocumentOptions = useMemo(() => ({
    ...PDFJS_CLIENT_OPTIONS,
    withCredentials: false,
    disableRange: false,
    disableStream: false,
    disableAutoFetch: false,
    rangeChunkSize: 128 * 1024,
    useSystemFonts: true,
    maxImageSize: 16 * 1024 * 1024,
  }), [])
- Vérifier que PDFJS_CLIENT_OPTIONS (ou équivalent) est exportable depuis
  lib/pdfjs-client.ts et l'importer dans PDFReaderDemo

Rapport attendu : confirme quels exports existent dans lib/pdfjs-client.ts
et si des ajustements sont nécessaires.
```

---

## PROMPT 6 — Test et validation finale

```
Tu travailles sur le projet Next.js situé dans abonnement/.

Effectue les vérifications suivantes sur l'implémentation de la page démo
/demo-lecteur :

1. ROUTE API /api/demo/edition
   - Lance un fetch manuel dans le terminal (ou via curl) vers
     http://localhost:3000/api/demo/edition et vérifie la réponse JSON
   - Vérifie que le cache-control est bien "public, max-age=300"

2. ROUTE API /api/demo/editions/[id]
   - Avec l'id retourné par /api/demo/edition, teste
     http://localhost:3000/api/demo/editions/{id}
   - Vérifie que Content-Type: application/pdf
   - Vérifie qu'une requête avec un id différent retourne 403

3. PAGE /demo-lecteur
   - Vérifie qu'elle est accessible sans cookie de session
   - Vérifie que le bouton retour (handleExitReader) appelle window.location.href
     = "https://offresopecam.online"
   - Vérifie que la bannière démo est visible
   - Vérifie qu'il n'y a pas d'appel vers /api/reader/ (routes protégées)
   - Vérifie qu'il n'y a pas de redirect vers /connexion

4. TYPESCRIPT
   - Lance tsc --noEmit dans le dossier abonnement/ et corrige toutes les
     erreurs de type liées aux nouveaux fichiers

5. SÉCURITÉ
   - Vérifie que /api/demo/editions/[id] refuse tout id qui n'est pas
     l'édition la plus ancienne
   - Vérifie que les headers Cross-Origin-Resource-Policy et X-Robots-Tag
     sont présents dans la réponse PDF

Corrige tout problème trouvé directement.
```

---

## Ordre d'exécution recommandé

```
PROMPT 1 → PROMPT 2 → PROMPT 5 → PROMPT 3 → PROMPT 4 → PROMPT 6
```

**Pourquoi cet ordre :**
- Les routes API (1 et 2) doivent exister avant le composant qui les appelle
- La vérification pdfjs (5) doit précéder la création du composant (3) pour
  ne pas avoir à le corriger après
- La page (4) dépend du composant (3)
- La validation (6) se fait en dernier

---

## Points d'attention pour l'agent

- **Ne pas modifier** `app/(user)/layout.tsx` ni les routes `/api/reader/`
- **Ne pas toucher** `PDFReader.tsx` original — créer `PDFReaderDemo.tsx` séparé
- La démo ne doit exposer **qu'une seule édition** (la plus ancienne) — tout
  autre documentId via `/api/demo/editions/[id]` doit retourner 403
- Le composant `PDFReaderDemo` ne doit **jamais** appeler `useApp()` ou accéder
  au contexte abonné
- `offresopecam.online` est l'URL de destination du bouton retour et des CTA —
  s'assurer qu'elle s'ouvre correctement (https:// si nécessaire)
