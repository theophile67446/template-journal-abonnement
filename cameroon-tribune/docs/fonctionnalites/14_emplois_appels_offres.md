# Fonctionnalite : Emplois, appels d'offres et espace recruteur

## 1. Identification
- Nom: Hub opportunites
- Role principal: regrouper les parcours RH et business utiles aux lecteurs et aux entreprises
- Objectif: offrir un point d'entree clair pour consulter des opportunites, publier des besoins et orienter les professionnels

## 2. Perimetre actuel
Le module ne se limite plus a deux routes techniques anciennes. Il couvre maintenant:
- `/emplois`
- `/emplois/:id`
- `/appels-offres`
- `/recruteur`

## 3. Parcours Emplois
La page `/emplois` fonctionne comme un job board front:
- recherche par mot-cle;
- filtres par type de contrat, experience, region ou categorie;
- listing d'offres;
- acces a un detail de poste via `/emplois/:id`.

Le detail permet de comprendre le poste, le contexte et les conditions avant une action externe ou de contact.

## 4. Parcours Appels d'offres
La page `/appels-offres` est orientee veille business:
- recherche;
- tri et filtres par statut;
- cartes ou listings d'opportunites;
- mise en avant des consultations ouvertes.

## 5. Parcours Espace recruteur
La page `/recruteur` sert de porte d'entree entreprises:
- presentation du service;
- orientation vers la publication ou la prise de contact;
- articulation avec le hub Emplois.

## 6. Connexions avec le reste du site
- presence dans le footer, le sitemap et les blocs business;
- recirculation possible depuis la recherche globale;
- alignement editorial avec les pages publicite et annonces legales pour le volet service.

## 7. Etat technique reel
- Les donnees restent majoritairement locales ou mockees.
- Il n'existe pas encore d'ATS, de candidature native ou de publication self-service complete.
- Les pages servent surtout de vitrine fonctionnelle solide et de socle UX pour une future integration metier.

## 8. Forces actuelles
- Clarification des routes francophones (`/emplois`, `/appels-offres`, `/recruteur`).
- Existence d'une page detail emploi en plus de la liste.
- Cohesion visuelle avec les autres services business du site.

## 9. Limites a connaitre
- Pas de depot de candidature completement gere sur la plateforme.
- Pas de flux temps reel ou d'administration metier branchee.
- Les promesses de publication recruteur doivent rester proportionnees a la mise en oeuvre actuelle.

## 10. Recommandations
- Priorite 1: documenter ces routes comme le referentiel officiel a la place des anciens `/jobs` et `/tenders`.
- Priorite 2: renforcer les liens croises entre `/recruteur` et `/emplois`.
- Priorite 3: brancher plus tard la soumission ou la collecte de leads sans surcharger la version actuelle.

## 11. Synthese operationnelle
Le hub opportunites existe bien sous une forme coherentement francisee et deja exploitable cote UX. La documentation doit maintenant refleter ces vraies routes et cette logique de service.
