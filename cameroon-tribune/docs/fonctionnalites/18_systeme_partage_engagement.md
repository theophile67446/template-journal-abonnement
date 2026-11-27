# Fonctionnalité : Partage & Engagement Social (ShareButtons)

### 1. Identification
* **Nom** : Système de Partage (Social Hub)
* **Rôle principal** : Viralisation des contenus.
* **Objectif** : Transformer chaque lecteur en un ambassadeur de l'information Cameroon Tribune sur les réseaux sociaux.

### 2. Description complète
Le système de partage est une barre d'outils présente sur chaque article et chaque enquête de "CT VÉRIFIE". Elle permet de partager le lien vers WhatsApp (prioritaire au Cameroun), Facebook, X, LinkedIn ou par Email. C'est l'un des moteurs de trafic indirect du site.

### 3. Mode de fonctionnement
* **Étape 1** : L'utilisateur clique sur le bouton de partage (ex: Icône WhatsApp).
* **Étape 2** : Ouverture de l'interface native de partage du navigateur ou de l'application de messagerie dédiée.
* **Étape 3** : Le site génère automatiquement un message structuré (Titre + Lien court).
* **Logique interne** : Service de `Share API` et formats de partage par URL d'intentions.

### 4. Interactions avec les autres composantes
* **Article Header** : Emplacement privilégié des boutons de partage.
* **CT VÉRIFIE** : Partage spécial pour "Démentir une rumeur".

### 5. Parcours utilisateur
* **Accès** : Barre latérale ou de bas d'article.
* **Actions** : Cliquer, Sélectionner le destinataire, Envoyer.
* **Résultat** : Diffusion d'une information vérifiée vers un public extérieur au site.

### 6. Structure technique et logique
* **Front-end** : Composant `ShareButtons.tsx`, icônes `lucide-react`.
* **Données** : Accès à l'URL courante de l'article (`window.location.href`).

### 7. Observations et recommandations
* **Points forts** : Vitesse du partage WhatsApp, intégration simplifiée.
* **Limites** : Faible traçabilité des partages anonymes ("Dark Social").
* **Amélioration** : Ajouter un bouton "Copier le lien" avec système de notification visuelle ("Lien copié !") pour le partage rapide.

### 8. Synthèse opérationnelle
Un multiplicateur d'audience agile qui permet à la vérité de voyager aussi vite que la rumeur sur les réseaux sociaux.
