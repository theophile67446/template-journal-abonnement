# Fonctionnalité : Système de Favoris (Bookmarks)

### 1. Identification
* **Nom** : Système de Favoris
* **Rôle principal** : Archivage personnel des contenus.
* **Objectif** : Permettre au lecteur de conserver des articles pour une lecture ultérieure ou une référence constante.

### 2. Description complète
Le système de favoris permet de "marquer" n'importe quel article d'un simple clic sur une icône de marque-page (Bookmark). Ces articles sont ensuite regroupés dans une page dédiée `/favorites`. C'est l'un des piliers de l'engagement utilisateur et de la fidélisation.

### 3. Mode de fonctionnement
* **Étape 1** : L'utilisateur clique sur le bouton "Sauvegarder" (icône Bookmark) dans le Header de l'article ou sur une carte d'article.
* **Étape 2** : L'icône se remplit de couleur pour confirmer l'action.
* **Étape 3** : L'article est ajouté à l'array de favoris stocké dans la session de l'utilisateur.
* **Étape 4** : Accès à la gestion globale via l'icône Marque-page dans le Header global.
* **Logique interne** : Utilisation d'un `Custom Hook` React (`useFavorites`) et synchronisation avec le `localStorage`.

### 4. Interactions avec les autres composantes
* **Header** : Affiche un badge numérique (count) indiquant le nombre d'articles sauvés.
* **Article List** : Les cartes d'articles affichent l'état sauvegardé ou non.
* **Rubrique.tsx** : Possibilité de filtrer/trier par favoris ou articles recommandés.

### 5. Parcours utilisateur
* **Accès** : Bouton sur l'article, Icône Marque-page dans le Header.
* **Actions** : Ajouter, Supprimer, Consulter la liste complète.
* **Résultat** : Une bibliothèque de lecture personnalisée et persistante.

### 6. Structure technique et logique
* **Front-end** : Icône `Bookmark` de `lucide-react`.
* **Données** : Objets simplifiés (id, titre, image, date) enregistrés localement.
* **Comportement** : Persistance entre les rechargements de page.

### 7. Observations et recommandations
* **Points forts** : Fonctionne sans compte utilisateur (via LocalStorage), immédiat et fluide.
* **Limites** : Les favoris sont perdus si l'utilisateur change de navigateur ou nettoie son cache.
* **Amélioration** : Synchroniser les favoris avec le compte utilisateur (`Cloud Sync`) pour les retrouver sur mobile et desktop.

### 8. Synthèse opérationnelle
Un outil de personnalisation léger et puissant qui aide le citoyen à organiser sa propre veille d'information sur les sujets qui l'intéressent.
