# Fonctionnalité : Régie Publicitaire & Tarifs (Ad Sales)

### 1. Identification
* **Nom** : Régie Publicitaire Digitale
* **Rôle principal** : Présentation commerciale et vente d'espaces publicitaires.
* **Objectif** : Convaincre les annonceurs (Institutionnels et Privés) de la pertinence de Cameroon Tribune pour leur communication.

### 2. Description complète
La Régie Publicitaire est une page d'atterrissage (Landing Page) premium regroupant toutes les informations de monétisation : Chiffres d'audience (2,5M visites/mois), Formats (Habillage, Masthead, Publi-reportage) et Packs tarifaires (Starter, Business, Institutionnel). C'est le moteur de revenus indirect du site.

### 3. Mode de fonctionnement
* **Étape 1** : L'utilisateur arrive sur `/publicite`.
* **Étape 2** : Parcours visuel des packs (mise en avant de l'offre la plus populaire).
* **Étape 3** : Parcours de la grille tarifaire unitaire pour des besoins spécifiques.
* **Étape 4** : Clic sur une offre redirigeant vers le formulaire de contact avec pré-sélection automatique de l'objet.
* **Logique interne** : State React pour lier les packs au formulaire de conversion final.

### 4. Interactions avec les autres composantes
* **AdPlaceholders** : Toutes les bannières vides du site cliquées renvoient vers cette page.
* **Footer** : Lien direct "Annoncer / Régie".
* **Formulaire de Lead** : Collecte les intentions d'achat.

### 5. Parcours utilisateur
* **Accès** : Menu Header (Publicité), Footer, Bannières vides.
* **Actions** : Vérifier les prix, Télécharger le Média Kit, Compléter un devis.
* **Résultat** : Envoi d'une demande de contact commerciale.

### 6. Structure technique et logique
* **Front-end** : Composant `Advertising.tsx`, cartes avec Shadow elevation et Badges `PREMIUM`.
* **Données** : Array `AD_PACKS` et `AD_FORMATS` contenant les prix et dimensions.

### 7. Observations et recommandations
* **Points forts** : Présentation très institutionnelle et rassurante, chiffres clés bien mis en valeur.
* **Limites** : Impossible de payer directement en ligne pour un petit format (Self-service).
* **Amélioration** : Ajouter un tableau comparatif détaillé des fonctionnalités par pack (Checkmarks).

### 8. Synthèse opérationnelle
Un outil de séduction marketing et commercial qui transforme l'audience massive de Cameroon Tribune en revenus publicitaires pérennes.
