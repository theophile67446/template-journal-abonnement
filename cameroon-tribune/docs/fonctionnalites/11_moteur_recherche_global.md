# Fonctionnalité : Moteur de Recherche Global (Intelligence & Filtres)

### 1. Identification
* **Nom** : Moteur de Recherche Global
* **Rôle principal** : Scan intégral du fonds documentaire.
* **Objectif** : Permettre au visiteur de retrouver n'importe quel article, personnalité ou appel d'offres en quelques secondes.

### 2. Description complète
Le système de recherche est une plateforme autonome (`/search`) couplée à un accès rapide dans le Header. Il propose une recherche "Full-Text" (Titre + Corps de l'article) avec des filtres croisés par rubriques, dates et types de contenu (Premium ou Gratuit). C'est l'un des outils de productivité les plus puissants du site.

### 3. Mode de fonctionnement
* **Étape 1** : Saisie du mot-clé dans le champ de recherche.
* **Étape 2** : Suggestions instantanées (Auto-complete) lors de la frappe.
* **Étape 3** : Validation vers la page `/search` affichant les résultats avec mise en évidence (highlighting) des termes trouvés.
* **Logique interne** : Filtrage algorithmique sur le cache local en Front-end (et via ElasticSearch/SQL en Back-end).

### 4. Interactions avec les autres composantes
* **Header** : Point d'entrée universel.
* **Archives** : Le moteur de recherche puise dans l'historique complet pour un seul mot-clé.
* **Ads** : Des résultats sponsorisés peuvent être injectés dans la liste de recherche.

### 5. Parcours utilisateur
* **Accès** : Loupe dans le Header ou URL `/search`.
* **Actions** : Rechercher, Appliquer des filtres (Date, Rubrique), Trier (Pertinence, Récence).
* **Résultat** : Une liste de cartes d'articles ultra-précise.

### 6. Structure technique et logique
* **Front-end** : Composant `Search.tsx`, utilisation de states complexes pour les facettes de filtrage.
* **Données** : Indexation temps réel des contenus publiés.

### 7. Observations et recommandations
* **Points forts** : Vitesse fulgurante, filtres très précis ("Deep Search").
* **Limites** : Pas encore de recherche sémantique (IA) pour les concepts synonymes.
* **Amélioration** : Ajouter une recherche vocale pour faciliter l'usage mobile en déplacement.

### 8. Synthèse opérationnelle
L'outil indispensable pour transformer la montagne d'informations de Cameroon Tribune en une base de connaissances accessible chirurgicalement.
