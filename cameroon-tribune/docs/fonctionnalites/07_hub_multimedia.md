# Fonctionnalité : Hub MULTIMÉDIA (Audio & Vidéo)

### 1. Identification
* **Nom** : Hub MULTIMÉDIA
* **Rôle principal** : Centralisation des contenus non-textuels.
* **Objectif** : Diversifier l'offre éditoriale pour capter un public plus jeune et mobile à travers le son et l'image.

### 2. Description complète
Le Hub Multimédia (anciennement Audio-Hub) est un espace regroupant les podcasts originaux de Cameroon Tribune, les reportages vidéo et les diaporamas. C'est une plateforme d'immersion sensorielle complétant l'écrit.

### 3. Mode de fonctionnement
* **Étape 1** : Accès par l'onglet noir "MULTIMÉDIA" dans le Header.
* **Étape 2** : Grille asynchrone d'épisodes de podcasts et vidéos.
* **Étape 3** : Lecture immédiate via un lecteur média intégré (YouTube, Player Audio JS).
* **Étape 4** : Navigation par formats (Sons, Images, Vidéos).

### 4. Interactions avec les autres composantes
* **Header** : Lien direct à l'onglet spécial noir.
* **Article.tsx** : Possibilité d'inclure des "embed" de podcasts ou vidéos issus du hub dans un article écrit.
* **Partage Social** : Partage direct d'un épisode soundcloud/youtube ou interne.

### 5. Parcours utilisateur
* **Accès** : Header (Multimédia), Home Page (Zonal Multimédia).
* **Actions** : Écouter, Regarder, S'abonner au flux.
* **Résultat** : Une consommation d'information alternative.

### 6. Structure technique et logique
* **Front-end** : Composant `Multimédia.tsx`, utilise des cartes avec icônes `Play` ou `Video`.
* **Données** : Array d'objets multimédias avec URL de sources audio/vidéo.

### 7. Observations et recommandations
* **Points forts** : Centralisation efficace de tous les formats sonores et visuels.
* **Limites** : Pour l'instant, les contenus sont mockés et statiques.
* **Amélioration** : Ajouter un mode "Lecteur PIP" (Picture-in-picture) pour continuer la vidéo en lisant d'autres articles.

### 8. Synthèse opérationnelle
Un pilier de la transformation numérique de Cameroon Tribune qui modernise l'image du Quotidien National vers un média global 360°.
