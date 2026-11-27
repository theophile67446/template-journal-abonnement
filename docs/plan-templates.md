# Plan : Commercialisation de templates web (catalogue de templates)

**Document de direction, version 1.0**
**Date : à compléter lors de la validation**

---

## 1. Objectif

Transformer les sites développés pour le projet Cameroon Tribune (SOPECAM) en templates web génériques et revendables, à proposer dans notre catalogue. Nouvelle source de revenus à partir d'un travail déjà réalisé, sans impact sur les projets clients en production.

Hors périmètre pour cette phase : l'application mobile.

---

## 2. Produits retenus

| Produit | Description | Clientèle cible |
|---|---|---|
| **Template « Média / Journal en ligne »** | Site éditorial public : articles, rubriques, kiosque, recherche, newsletter | Journaux, magazines, médias en ligne |
| **Template « Portail abonné »** | Espace abonné : gestion d'abonnement, facturation, support, back-office administrateur | Organisations à modèle d'abonnement |

Ordre de mise en vente : template « Média » d'abord, template « Portail abonné » ensuite (licence séparée ou bundle).

---

## 3. Pré-requis juridique

Les développements ont été réalisés pour SOPECAM. Avant tout investissement, confirmer par écrit que nous détenons le droit de réutiliser et de commercialiser ce code. À défaut dans les contrats, la seule option est un template dérivé entièrement générique. Cette validation conditionne le lancement de la phase 2.

---

## 4. Chantiers

Le template est développé dans son propre référentiel, séparé des projets clients. Cinq chantiers.

### 4.1 Retrait de la charte SOPECAM / Cameroon Tribune

- un fichier de configuration unique : nom du média, logo, couleurs, polices, rubriques par défaut ;
- aucune mention de SOPECAM ou Cameroon Tribune (logo, nom, couleurs) dans le code du template ;
- un thème de démonstration neutre, libre de tout droit.

### 4.2 Purge des données de production

Le template ne contient aucune donnée réelle et aucun secret :

- suppression des données de production : articles, comptes, abonnés, emails, factures, PDF ;
- suppression des secrets : mots de passe, clés d'API, jetons, adresses de nos serveurs ;
- création d'un jeu de données de démonstration fictif (articles, rubriques, images, PDF d'exemple), installé en une seule opération.

Conformité : aucune donnée personnelle dans le produit vendu. Sécurité : aucun accès à nos systèmes.

### 4.3 Modules activables

L'acheteur active ou désactive chaque module selon ses besoins :

| Module | Template Média | Template Portail abonné |
|---|---|---|
| Articles et rubriques | Inclus | - |
| Kiosque (éditions PDF) | Activable | Inclus |
| Newsletter | Activable | Activable |
| Recherche | Inclus | Inclus |
| Multilingue (i18n) | Activable | Activable |
| Publicités | Activable | - |
| Espace abonné / paywall | - | Inclus |
| Facturation | - | Inclus |
| Support (tickets) | - | Inclus |

### 4.4 Documentation acheteur

Distincte de notre documentation interne :

- guide d'installation pas à pas (prérequis inclus) ;
- guide de personnalisation (charte graphique, contenus, modules) ;
- guide de mise en ligne ;
- guide de mise à jour ;
- questions fréquentes et problèmes courants.

La documentation détermine le volume de support à fournir.

### 4.5 Hébergement : self-hosted

L'acheteur achète le code et l'héberge lui-même, sur l'hébergeur de son choix. Livraison avec un kit de déploiement prêt à l'emploi et la documentation correspondante.

Conséquences :
- aucune charge d'exploitation pour nous (serveurs, sauvegardes, supervision) ;
- aucune responsabilité sur la disponibilité ou la sécurité des sites des clients ;
- prix d'achat simple, sans engagement récurrent.

Option future, hors périmètre : une offre « installation + hébergement » payante, à étudier après le lancement si la demande existe.

---

## 5. Organisation et infrastructure

| Élément | Rôle |
|---|---|
| **Référentiel de template (privé)** | Code source générique, versionné (numéros de version, journal des modifications), séparé des projets clients |
| **Site de démonstration public** | Instance en ligne du template avec les données fictives |
| **Canal de vente** | Plateforme de vente en ligne existante (paiement, livraison et taxes automatisés) ; notre propre page catalogue ensuite |
| **Livraison** | Accès au référentiel privé ou archive versionnée, délivré après paiement |
| **Licences** | Standard (un site final par achat) et étendue (usage multiple / revente). Textes à rédiger avec un appui juridique |
| **Mises à jour** | Incluses 6 à 12 mois, puis renouvellement payant |

---

## 6. Feuille de route

| Phase | Contenu | Résultat |
|---|---|---|
| **Phase 0 : Validation** | Confirmation juridique des droits de réutilisation ; choix définitif du périmètre | Go / No-Go |
| **Phase 1 : Audit** | Inventaire de ce qui doit être retiré ou extrait (charte, secrets, données, dépendances au client) ; estimation du travail | Liste d'extraction chiffrée |
| **Phase 2 : Généricisation** | Retrait de la charte, système de configuration, purge des données, jeu de données fictif, modules activables | Template fonctionnel et neutre |
| **Phase 3 : Packaging** | Kit de déploiement self-hosted, jeu de démonstration installable, documentation acheteur | Produit livrable |
| **Phase 4 : Mise sur le marché** | Site de démonstration en ligne, fiches produit, mise en vente, textes de licence | Premières ventes |
| **Phase 5 : Second produit** | Même traitement pour le template « Portail abonné » | Catalogue de deux produits |

Point de validation à la fin de chaque phase.

---

## 7. Risques

| Risque | Mesure |
|---|---|
| Droits de réutilisation du code non clarifiés | Validation écrite en Phase 0, condition de lancement |
| Fuite de données réelles ou de secrets dans le produit | Audit de purge avant chaque publication |
| Volume de support sous-estimé | Documentation acheteur ; support limité par la licence ; support étendu tarifé |
| Copie et revente non autorisée | Licence juridiquement solide ; livraison par accès au référentiel privé, révocable |
| Vieillissement du produit (dépendances, sécurité) | Cadence de mises à jour planifiée ; mises à jour après la période incluse payantes |
| Dispersion entre projets clients et template | Référentiel séparé ; report planifié des correctifs clients vers le template |

---

## 8. Décisions attendues

1. Validation du principe : commercialiser des templates dérivés de nos réalisations, mobile exclu pour l'instant.
2. Confirmation juridique des droits de réutilisation du code (Phase 0).
3. Choix du premier produit : template « Média / Journal en ligne » recommandé.
4. Validation du mode self-hosted pour cette phase, l'offre hébergée restant une option future.
5. Budget : temps de développement phases 1 à 4, coût de la plateforme de vente et de l'hébergement du site de démonstration.

---

*Document de travail, sera mis à jour après la Phase 1 (audit) avec l'estimation chiffrée du restant à faire.*
