# Fonctionnalité : Publicité In-Content (Ciblage Editorial)

### 1. Identification
* **Nom** : Publicité In-Content (Contextuelle)
* **Rôle principal** : Monétisation au cœur du flux de lecture.
* **Objectif** : Insérer des bannières à fort impact entre les paragraphes tout en ciblant des rubriques spécifiques (Économie, Politique, etc.).

### 2. Description complète
La Publicité In-Content est un format "interstitiel" éditorial. Contrairement aux bannières de Header ou Sidebar, celle-ci interrompt naturellement la lecture pour proposer un contenu sponsorisé hautement pertinent par rapport au sujet de l'article. Elle permet un ciblage "Chirurgical" par catégorie.

### 3. Mode de fonctionnement
* **Étape 1 : Configuration (Back-Office)** : L'annonceur sélectionne le format (640x250 ou 970x250) et les catégories cibles (ex: "Économie").
* **Étape 2 : Injection Dynamique** : Le moteur de rendu détecte le nombre de paragraphes. La publicité est injectée après le 2ème ou 3ème paragraphe.
* **Étape 3 : Affichage Intelligent** : Si l'article appartient à la thématique sélectionnée, la publicité s'affiche. Sinon, aucun bloc vide n'est montré (Zéro encombrement inutile).
* **Logique interne** : Un algorithme de split de texte réinsère le composant `AdPlaceholder` à des index spécifiques du tableau de paragraphes.

### 4. Interactions avec les autres composantes
* **Articles/Rubriques** : Dépendance directe vis-à-vis des métadonnées de l'article (`category_id`).
* **Paywall** : Sur les articles Premium, la publicité peut être masquée pour les abonnés "VIP" (Bonus de l'offre Intégrale).
* **Régie Pub** : Alimente les statistiques de CTR (Taux de clic) du Dashboard annonceur.

### 5. Règles de gestion et diffusion
* **Focalisation** : Maximum 1 publicité in-content par segment de 500 mots pour préserver l'UX.
* **Exclusivité** : Si l'offre est "Institutionnelle", l'annonceur peut demander l'exclusivité d'une catégorie entière.
* **Responsive** : Le format s'adapte automatiquement à la largeur du conteneur de texte (Mobile vs Desktop).

### 6. Cas d'usage concrets
* **Banque/Finance** : Insertion de bannières de crédits investissement uniquement dans la rubrique "Économie".
* **Automobile** : Publicité pour un nouveau SUV dans les articles de la rubrique "Société" ou "Sport".
* **Événementiel** : Promotion de concerts dans la rubrique "Culture".

### 7. Structure technique et logique (Frontend)
* **Composant** : `Article.tsx`
* **Méthode** : `content.slice(0, 3).map(...)` suivi de `<AdPlaceholder />` puis `content.slice(3).map(...)`.
* **Propriété** : `variant="in-read"` pour un design moins intrusif avec bordures légères.

### 8. Recommandations d'optimisation
* **Design** : Utiliser des couleurs qui s'harmonisent avec le thème de lecture (Sepia, Dark) pour ne pas agresser l'œil.
* **Performance** : Lazy-loading des bannières pour ne pas ralentir le premier affichage de l'article.

### 9. Synthèse opérationnelle
Un levier de croissance majeur qui valorise l'audience qualifiée de chaque rubrique, transformant le journalisme en une plateforme de haute conversion contextuelle.
