# Fonctionnalité : Plateforme CT VÉRIFIE (Fact-Checking - Recherche & Filtre)

### 1. Identification
* **Nom** : Plateforme CT VÉRIFIE
* **Rôle principal** : Vérification des faits et lutte contre les fake news.
* **Objectif** : Restaurer la confiance dans l'information et devenir la référence en matière de débunk de rumeurs au Cameroun.

### 2. Description complète
CT VÉRIFIE est un espace de ressources dédié à la vérité. La plateforme propose un moteur de recherche puissant par mots-clés (ex: "élections", "santé") et des filtres thématiques (Statut : VRAI, FAUX, DOUTEUX). Les enquêtes sont présentées sous forme de cartes d'investigation.

### 3. Mode de fonctionnement
* **Étape 1** : L'utilisateur arrive sur `/fact-check` et voit la liste complète des enquêtes récentes.
* **Étape 2** : Utilisation du champ de recherche (`input text`) ou des boutons de filtre par verdict.
* **Étape 3** : Le site filtre asynchronement les cartes affichées.
* **Étape 4** : Clic sur une carte pour ouvrir une modale de lecture immersive détaillée.
* **Logique interne** : Tri d'un array `FACT_CHECKS` via des filtres croisés (texte + statut).

### 4. Interactions avec les autres composantes
* **Formulaire de Signalement** : Les utilisateurs peuvent soumettre leurs propres rumeurs via un bouton dédié.
* **Header** : Accès direct par l'onglet "CT VÉRIFIE".

### 5. Parcours utilisateur
* **Accès** : Onglets spéciaux du Header ou via le Footer.
* **Actions** : Rechercher, Filtrer, Lire, Signaler une rumeur.
* **Résultat** : Une information certifiée et debunkée.

### 6. Structure technique et logique
* **Front-end** : Composant `FactCheck.tsx`, modales avec `framer-motion`.
* **Données** : Objets avec `status` (vrai, faux, douteux) et `evidence` (preuves).

### 7. Observations et recommandations
* **Points forts** : Interface immersive avec verdict visuel immédiat (Pastille Rouge/Verte).
* **Limites** : Nécessite une veille éditoriale constante.
* **Amélioration** : Ajouter une fonction de partage "Anti-Fake News" (Bouton WhatsApp pour partager le démenti).

### 8. Synthèse opérationnelle
Un service d'utilité publique qui renforce l'autorité du média en tant que garant de la vérité et bouclier contre la désinformation numérique.
