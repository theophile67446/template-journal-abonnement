# Fonctionnalité : Génération de Leads Publicitaires (Contact)

### 1. Identification
* **Nom** : Système de Lead Gen Publicitaire
* **Rôle principal** : Acquisition de clients par formulaire de contact.
* **Objectif** : Capter les besoins précis d'un annonceur pour déclencher une action de vente directe.

### 2. Description complète
Le système de Lead Gen est un formulaire haute performance situé en bas de la page `/publicite`. Il permet à l'annonceur de renseigner son nom, son email et de sélectionner un type d'offre (Pack Business, Article Sponsorisé, etc.). Il synchronise automatiquement avec les sélections faites plus haut sur la page.

### 3. Mode de fonctionnement
* **Étape 1** : L'annonceur scrolle jusqu'au formulaire ou est redirigé en cliquant sur un pack.
* **Étape 2** : Le champ "Type de demande" est pré-rempli s'il a cliqué sur une offre auparavant.
* **Étape 3** : Saisie des informations de contact et clic sur "ENVOYER LA DEMANDE".
* **Étape 4** : Affichage d'un loader puis d'un écran de succès plein écran.
* **Logique interne** : State lifting pour lier les différents composants de la page à l'input de sélection.

### 4. Interactions avec les autres composantes
* **Packs Publicitaires** : Les boutons des cartes de prix modifient l'état du formulaire.
* **Format Grid** : Le clic sur un format (ex: Masthead) sélectionne également ce format dans le formulaire.

### 5. Parcours utilisateur
* **Accès** : Section Contact Publicité.
* **Actions** : Écrire, Envoyer, Voir la confirmation.
* **Résultat** : Une promesse de contact sous 24h.

### 6. Structure technique et logique
* **Front-end** : Composant `Advertising.tsx`, utilisation de states conditionnels pour l'écran de succès.
* **Données** : Envoi de l'objet `lead` vers le CRM commercial.

### 7. Observations et recommandations
* **Points forts** : Pré-remplissage intelligent qui évite les erreurs de saisie.
* **Limites** : Pour l'instant, le message envoyé est générique.
* **Amélioration** : Ajouter un champ "Budget estimé" ou "Date de début de campagne" pour mieux qualifier le lead.

### 8. Synthèse opérationnelle
L'entonnoir de conversion ultime de la régie publicitaire, transformant l'intérêt marketing en opportunité de business concrète.
