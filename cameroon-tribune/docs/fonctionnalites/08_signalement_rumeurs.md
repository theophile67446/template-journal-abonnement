# Fonctionnalité : Formulaire de Signalement (CT VÉRIFIE / Rumeurs)

### 1. Identification
* **Nom** : Formulaire de Signalement de Rumeurs
* **Rôle principal** : Collecte participative (Crowdsourcing) d'alertes.
* **Objectif** : Permettre au citoyen d'être acteur de la lutte contre la désinformation en signalant une fake news suspectée.

### 2. Description complète
Le formulaire de signalement est un outil de contact direct intégré à la plateforme "CT VÉRIFIE". Il capte les rumeurs qui circulent sur les réseaux sociaux (WhatsApp, Facebook) pour les transmettre à la rédaction de Cameroon Tribune qui se chargera d'en vérifier la véracité.

### 3. Mode de fonctionnement
* **Étape 1** : L'utilisateur clique sur le bouton "SIGNALER UNE RUMEUR" dans la page Fact-Check.
* **Étape 2** : Saisie du nom, email, et description détaillée de la rumeur.
* **Étape 3** : Validation et envoi du formulaire avec affichage de l'état de succès.
* **Logique interne** : Envoi asynchrone (Fetch/Axios) des données structurées.

### 4. Interactions avec les autres composantes
* **Page CT VÉRIFIE** : Bouton d'accès principal.
* **Backend Editor** : Réception des signalements pour déclencher une enquête de fact-checking.

### 5. Parcours utilisateur
* **Accès** : Bas de page / section spéciale Fact-Check.
* **Actions** : Écrire, Envoyer.
* **Résultat** : Une notification de confirmation et une action journalistique engagée.

### 6. Structure technique et logique
* **Front-end** : Composant `FactCheck.tsx`, formulaire avec feedback visuel (Spinner, Message de succès).
* **Données** : Structuration JSON envoyée vers un endpoint `/api/report`.

### 7. Observations et recommandations
* **Points forts** : Engagement citoyen fort, simplicité d'utilisation.
* **Limites** : Pourrait être spammé par des signalements non-pertinents.
* **Amélioration** : Ajouter un champ "Téléchargement de fichier" (Image, PDF) pour permettre à l'utilisateur d'envoyer une preuve visuelle de la rumeur (ex: capture d'écran WhatsApp).

### 8. Synthèse opérationnelle
Un canal digital de communication directe entre la rédaction et le citoyen, renforçant la proximité et l'utilité sociale du journal.
