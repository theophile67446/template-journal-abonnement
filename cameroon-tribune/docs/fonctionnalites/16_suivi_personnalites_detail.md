# Fonctionnalite : Fiche personnalite

## 1. Identification
- Nom: Fiche personnalite
- Role principal: proposer une page de reference sur un acteur public ou une figure majeure
- Objectif: relier bio, parcours, articles et contexte institutionnel sans casser le design du module `Personnalites`

## 2. Routes concernees
- index: `/personnalites`
- detail: `/personnalites/:id`
- alias detail conserve: `/personnalite/:id`

## 3. Structure actuelle de la fiche
La fiche detail expose aujourd'hui un noyau premium coherent:
- header de profil;
- resume biographique;
- onglets de navigation;
- statistiques et contexte;
- passerelles vers les contenus lies.

Les principaux onglets actuellement visibles sont:
- `Bio`
- `Parcours`
- `Articles`
- `Documents`
- `Reseau`

## 4. Donnees et contenu actuellement portes
Selon la richesse du profil, la fiche peut afficher:
- biographie;
- timeline;
- articles lies;
- documents ou references;
- personnalites connexes;
- historique des fonctions pour les profils relies au gouvernement.

## 5. Connexions editoriales
- index `/personnalites` -> detail de profil;
- detail de profil -> articles associes;
- detail de profil -> parcours gouvernemental quand des mandats existent;
- detail de profil -> page `/gouvernement` via les liens de fonction ou de suivi institutionnel.

## 6. Etat technique reel
- Les profils ne sont pas tous au meme niveau d'enrichissement.
- Une partie des donnees est issue d'un seed local ou de profils editoriaux enrichis dans le front.
- Les articles relies ne reposent pas encore sur une indexation automatique exhaustive.

## 7. Forces actuelles
- Design detail riche et valorisant.
- Presence d'une structure d'onglets stable.
- Debut de connexion intelligente avec le module gouvernement.
- Deux routes detail supportees, ce qui limite la casse sur les anciens liens.

## 8. Limites a connaitre
- Uniformite de contenu encore inegale selon les profils.
- Certaines sections peuvent etre plus demonstratives que vraiment alimentees.
- Les relations automatiques article <-> personnalite restent a renforcer.

## 9. Recommandations
- Priorite 1: conserver une seule source de verite pour les profils et leurs enrichissements.
- Priorite 2: garder le design actuel de `Personnalites` et faire evoluer surtout la profondeur des donnees.
- Priorite 3: renforcer l'historique des fonctions pour les profils gouvernementaux avant d'ajouter de nouveaux blocs.

## 10. Synthese operationnelle
La fiche personnalite est deja un excellent support editorial. La documentation doit maintenant insister sur sa structure reelle, son lien avec le gouvernement et le fait que la qualite des donnees reste encore evolutive selon les profils.
