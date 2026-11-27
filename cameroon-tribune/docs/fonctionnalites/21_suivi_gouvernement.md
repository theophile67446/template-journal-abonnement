# Fonctionnalite : Suivi du gouvernement

## 1. Identification
- Nom: Suivi du gouvernement
- Route principale: `/gouvernement`
- Role principal: offrir un hub editorial autonome pour comprendre la composition actuelle du gouvernement et son evolution

## 2. Positionnement produit
Le module `Gouvernement` est une page independante, connectee au site sans dependre structurellement de la page `Personnalites`.
Il sert a:
- visualiser le gouvernement actuel;
- suivre nominations et remaniements;
- comparer deux periodes;
- naviguer vers les fiches personnalites et l'historique des fonctions.

## 3. Structure actuelle de la page

### A. Vue d'ensemble du gouvernement
- regroupement par branches:
  - presidence
  - primature
  - ministeres
- cartes avec photo, nom, fonction actuelle et date de nomination
- acces direct a la fiche personnalite

### B. Timeline des evenements gouvernementaux
- liste chronologique d'evenements:
  - nomination
  - remaniement
  - reaffectation
  - sortie
- chaque entree rassemble date, resume, surlignage editorial et personnalites concernees

### C. Vue comparative
- comparaison entre deux snapshots de gouvernement
- mise en avant des nouveaux entrants, sorties et changements de fonction

### D. Bloc editorial
- highlights editoriaux de synthese
- angle "ce qu'il faut retenir"

### E. Navigation par fonction
- selection d'une fonction
- affichage de l'historique des occupants
- pont vers les fiches personnalites et vers les contextes de nomination

## 4. Filtres et interactions
La page supporte actuellement:
- recherche texte;
- filtre par branche;
- filtre par periode;
- filtre par statut pour l'historique des fonctions.

Des query params permettent aussi de preselectionner certains contextes:
- `?personne=...`
- `?fonction=...`

## 5. Modele de donnees actuel
Le module est structure autour d'entites locales dediees:
- personnalite;
- fonction;
- mandat;
- evenement.

Ce modele permet:
- une lecture par personne;
- une lecture par poste;
- une lecture chronologique;
- une comparaison entre periodes.

## 6. Connexions avec les autres modules
- vers `/personnalites` et les fiches detail;
- depuis certaines fiches personnalites vers l'historique des fonctions;
- articulation naturelle avec les articles et les sujets institutionnels.

## 7. Etat technique reel
- Le module est riche et structure cote front.
- Les donnees sont aujourd'hui gerees localement dans une couche dediee.
- Il n'existe pas encore de branchement CMS ou de mise a jour automatique par actualite publiee.

## 8. Forces actuelles
- Vraie page produit autonome, pas simple bloc de listing.
- Bonne complementarite avec `Personnalites`.
- Modele de donnees plus mature que de nombreux autres modules.
- Valeur editoriale forte pour le suivi des institutions.

## 9. Limites a connaitre
- Mise a jour encore manuelle.
- Connexions avec les articles encore perfectibles.
- Le module doit rester aligne avec les fiches personnalites pour eviter les divergences de fonction ou de date.

## 10. Recommandations
- Priorite 1: maintenir la coherence entre `governmentData.ts` et les profils `Personnalites`.
- Priorite 2: renforcer progressivement les liens article <-> evenement <-> personnalite.
- Priorite 3: conserver la page comme hub premium autonome sans deplacer son design dans le module personnalites.

## 11. Synthese operationnelle
`/gouvernement` est maintenant une fonctionnalite editoriale a part entiere. La documentation doit la traiter comme un hub de reference du site, au meme niveau que `Personnalites`, `Archives` ou `Kiosque`.
