# Fonctionnalité : Fil d'Actualité "En Continu" (Live Feed)

### 1. Identification
* **Nom** : Fil "En Continu"
* **Rôle principal** : Diffusion de l'information en temps réel.
* **Objectif** : Tenir le lecteur informé de chaque nouvel événement dès sa publication, sans attendre l'édition papier.

### 2. Description complète
Le fil "En Continu" est un flux chronologique inversé (du plus récent au plus ancien) situé généralement dans une barre latérale ou un bloc dédié en page d'accueil ou rubriques. Il apporte un dynamisme "temps réel" essentiel à l'image d'un site d'actualité moderne.

### 3. Mode de fonctionnement
* **Étape 1** : Publication d'une brève ou d'un article dans le CMS.
* **Étape 2** : Mise à jour automatique (ou au rafraîchissement) du flux avec l'heure précise.
* **Étape 3** : Le lecteur voit les dernières secondes/minutes d'activité du journal.
* **Logique interne** : Tri d'un array de nouvelles par `timestamp`.

### 4. Interactions avec les autres composantes
* **Home/Rubriques** : Intégration dans la barre latérale.
* **Article Details** : Possibilité de cliquer sur une ligne du flux pour lire l'article complet.

### 5. Parcours utilisateur
* **Accès** : Section latérale "En Continu".
* **Actions** : Scroller les brèves, Cliquer pour approfondir.
* **Résultat** : Un sentiment de "Direct" permanent.

### 6. Structure technique et logique
* **Front-end** : Composants `Rubrique.tsx` et `Home.tsx`.
* **Données** : Array `LATEST_NEWS` avec titre, heure et slug.

### 7. Observations et recommandations
* **Points forts** : Immense valeur de "fraîcheur" de l'information.
* **Limites** : Peut paraître vide si la fréquence de publication est trop basse.
* **Amélioration** : Ajouter un badge "LIVE" clignotant sur les événements en cours (ex: match de foot, discours d'État).

### 8. Synthèse opérationnelle
Le baromètre de l'activité du journal, montrant seconde par seconde que Cameroon Tribune est le premier sur l'information nationale.
