# Fonctionnalité : Mode de Lecture Intelligent (Reading Mode)

### 1. Identification
* **Nom** : Mode de Lecture Intelligent
* **Rôle principal** : Personnalisation de l'affichage textuel.
* **Objectif** : Améliorer le confort de lecture pour les longs articles (Politique, Économie).

### 2. Description complète
Le Mode de Lecture est une barre d'outils flottante disponible sur chaque article. Il permet au lecteur de choisir la taille de police (Normal, Large, Extra) et le thème chromatique (Clair, Sépia, Sombre). Pour le site Cameroon Tribune, c'est une fonctionnalité premium qui apporte une plus-value éditoriale comparable aux grands quotidiens internationaux.

### 3. Mode de fonctionnement
* **Étape 1** : L'utilisateur clique sur l'icône de réglage flottante (située en haut à droite du texte de l'article).
* **Étape 2** : Une barre d'options morphique s'ouvre, montrant les choix de polices (A, A+, A++) et les thèmes (Soleil, Tasse, Lune).
* **Étape 3** : À chaque clic, l'affichage du texte de l'article s'adapte instantanément (taille de police, couleur de fond, couleur du texte).
* **Logique interne** : Gestion via `useState` React modifiant les classes de Tailwind ou injectant des styles inline conditionnels.

### 4. Interactions avec les autres composantes
* **Contenu Article** : Affecte directement le paragraphe et le titre de l'article.
* **Système de Thème Global** : Doit être synchronisé avec le mode sombre/clair général du site le cas échéant.
* **Publicité In-read** : Les bannières internes à l'article doivent rester visibles malgré les changements de thème.

### 5. Parcours utilisateur
* **Accès** : Exclusivement sur la page `/article/[slug]`.
* **Actions** : Cliquer sur l'icône de réglage, sélectionner une taille, sélectionner un mode.
* **Résultat** : Un affichage plus reposant (Sépia pour lecture longue) ou plus accessible (Extra large pour malvoyants).

### 6. Structure technique et logique
* **Front-end** : Composant `Article.tsx`, utilise `AnimatePresence` de `framer-motion` pour l'ouverture/fermeture fluide.
* **Données** : États locaux `fontSize` et `readingTheme`.
* **Éléments concernés** : Conteneur principal du corps de l'article avec police `font-serif` (Merriweather).

### 7. Observations et recommandations
* **Points forts** : Immersion complète avec le mode sombre et sépia, interface très élégante.
* **Limites** : Les réglages sont perdus si l'on change d'article.
* **Amélioration** : Sauvegarder les préférences dans le profil utilisateur ou le `localStorage` pour qu'elles s'appliquent automatiquement à chaque visite.

### 8. Synthèse opérationnelle
Un service à forte valeur ajoutée qui transforme la lecture numérique en une expérience de lecture papier de haute qualité, adaptable aux besoins visuels de chaque citoyen.
