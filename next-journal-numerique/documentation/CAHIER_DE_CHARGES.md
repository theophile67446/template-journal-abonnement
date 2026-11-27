# CAHIER DE CHARGES FONCTIONNEL
## Plateforme Numérique Cameroon Tribune (CT)

**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document de référence promoteur  

---

# PARTIE I — PRÉSENTATION DU PROJET

## 1.1 Identité du projet

**Cameroon Tribune** est le quotidien national d'information du Cameroun, édité par la Société de Presse et d'Éditions du Cameroun (SOPECAM). Fort d'une existence de plus de 50 ans, le journal étend son offre vers le numérique à travers une plateforme éditoriale complète, intégrant lecture en ligne, kiosque numérique, services interactifs et abonnements digitaux.

Le présent cahier de charges décrit la plateforme numérique CT — ci-après dénommée **« la Plateforme »** — dans l'ensemble de ses dimensions fonctionnelles, éditoriales, commerciales et de service.

## 1.2 Vision du projet

Faire de Cameroon Tribune la **référence numérique de l'information camerounaise**, accessible depuis n'importe quel support, offrant à la fois la rigueur du journalisme d'investigation et la réactivité du média en ligne, tout en proposant un modèle économique durable adossé à l'abonnement numérique et aux services à valeur ajoutée.

## 1.3 Objectifs stratégiques

| Objectif | Description |
|---|---|
| **Audience** | Élargir la lectorat national et diaspora au-delà du journal papier |
| **Monétisation** | Diversifier les revenus (abonnements, publicité, emplois, kiosque, annonces légales) |
| **Engagement** | Fidéliser les lecteurs par des services exclusifs (kiosque, archives, personnalités, gouvernement) |
| **Autorité** | Asseoir CT comme organe de référence sur la vie institutionnelle camerounaise |
| **Accessibilité** | Proposer l'information en temps réel sur tous les supports (web, mobile, PDF) |

## 1.4 Périmètre du document

Ce document couvre exclusivement la **plateforme éditoriale numérique CT** (next-journal-numerique + strapi-journal-numerique), distincte de la plateforme d'abonnement e-commerce (projet « abonnement »). Il décrit les fonctionnalités du point de vue de l'utilisateur final et du promoteur, sans entrer dans les spécifications techniques d'implémentation.

---

# PARTIE II — UTILISATEURS & PROFILS

## 2.1 Cartographie des profils utilisateurs

La Plateforme distingue six profils d'utilisateurs aux droits d'accès différenciés.

### Profil 1 — Le Visiteur (non inscrit)
Tout internaute arrivant sur la Plateforme sans compte. Il accède librement au contenu éditorial de base mais se heurte à des paywalls sur le contenu premium.

**Droits d'accès :**
- Lecture des articles non-premium de toutes les rubriques
- Consultation des profils personnalités et du tableau de bord gouvernemental
- Accès aux offres d'emploi (titres et résumés)
- Aperçu des éditions kiosque (couverture uniquement)
- Accès aux outils de partage et de recherche
- Accès aux rubriques Fact-Check, Multimédia, Appels d'Offres

**Restrictions :**
- Articles marqués PREMIUM verrouillés (paywall)
- Kiosque PDF non accessible (aperçu uniquement)
- Archives historiques limitées à 3 mois
- Pas de favoris, pas de compte, pas de newsletter personnalisée

### Profil 2 — Le Lecteur Inscrit (compte sans abonnement)
Utilisateur disposant d'un compte mais sans abonnement actif.

**Droits additionnels par rapport au Visiteur :**
- Gestion de ses favoris (sauvegarde d'articles)
- Accès à son espace compte (historique de lecture)
- Participation aux commentaires d'articles
- Saisie d'un code promo pour souscrire à un abonnement

### Profil 3 — L'Abonné Numérique
Utilisateur ayant souscrit au plan « Articles Numériques » ou supérieur.

**Droits :**
- Accès illimité à tous les articles compris dans son plan d'abonnement
- Accès aux analyses, décryptages, enquêtes et tribunes
- Pas d'accès au kiosque PDF

### Profil 4 — L'Abonné Kiosque/Combiné
Utilisateur ayant souscrit au plan PDF ou Combiné (numérique + PDF).

**Droits :**
- Tous les droits de l'Abonné Numérique (si plan Combiné)
- Accès complet au kiosque numérique (téléchargement PDF des éditions)
- Accès aux archives complètes depuis 1974
- Accès aux trois publications : Cameroon Tribune, Nyanga, CT Weekend

### Profil 5 — L'Abonné Entreprise (Team / Corporate)
Compte multi-utilisateurs pour entreprises, administrations, institutions.

**Droits :**
- Tous les droits des plans inférieurs
- Gestion d'un pool d'utilisateurs (jusqu'à 10 pour Team, illimité pour Corporate)
- Tableau de bord administrateur pour gérer les accès
- Licence de diffusion interne pour Corporate

### Profil 6 — Le Recruteur / Annonceur
Utilisateur professionnel accédant aux portails spécialisés.

**Droits :**
- Publication d'offres d'emploi (portail recruteur)
- Réservation d'espaces publicitaires (portail publicité)
- Suivi de ses campagnes et statistiques de diffusion

---

# PARTIE III — ARCHITECTURE FONCTIONNELLE

## 3.1 Vue d'ensemble des modules

La Plateforme est organisée en **8 modules fonctionnels** :

```
┌─────────────────────────────────────────────────────────────┐
│                    PLATEFORME CT                            │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  MODULE 1    │  │  MODULE 2    │  │    MODULE 3      │  │
│  │  Éditorial   │  │ Gouvernement │  │  Personnalités   │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  MODULE 4    │  │  MODULE 5    │  │    MODULE 6      │  │
│  │   Kiosque    │  │  Multimédia  │  │  Emplois &       │  │
│  │  Numérique   │  │              │  │  Appels d'Offres │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
│                                                             │
│  ┌──────────────┐  ┌──────────────────────────────────────┐ │
│  │  MODULE 7    │  │            MODULE 8                  │ │
│  │  Abonnement  │  │  Services Transversaux               │ │
│  └──────────────┘  └──────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

---

# PARTIE IV — DESCRIPTION DES MODULES

## MODULE 1 — Éditorial

### 1.A Accueil

La page d'accueil constitue la vitrine principale de la Plateforme. Elle agrège dynamiquement les contenus les plus récents et les plus importants de l'ensemble des rubriques.

**Fonctionnalités :**

- **Bandeau Breaking News** : Alerte défilante en haut de page pour les informations urgentes. Quatre niveaux de criticité : mineur, info, majeur, urgent. Chaque alerte peut pointer vers un article.
- **Zone Hero principale** : Mise en avant de l'article phare du moment avec grande image, titre, rubrique colorée et accroche. Affichage automatique de l'article le plus récent ou de l'article mis en avant par la rédaction.
- **Flux « En Continu »** : Section dynamique présentant les 10 dernières publications toutes rubriques confondues, actualisée en temps réel.
- **Blocs thématiques par rubrique** : Chaque rubrique principale (Politique, Économie, Société, Sports, Régions, International, Culture) dispose d'un bloc dédié affichant les 3 à 5 derniers articles avec vignettes et titres.
- **Widget Édition du Jour** : Présentation de la dernière édition numérique disponible au kiosque avec aperçu de la couverture et bouton d'accès direct.
- **Section Multimédia** : Mise en avant des 3 dernières vidéos ou podcasts avec vignettes.
- **Espace Publicitaire** : Deux emplacements dédiés aux bannières publicitaires (format leaderboard 970×90 desktop, 320×50 mobile).
- **CTA Abonnement** : Bandeau incitatif à l'abonnement intégré dans le flux de la page.

### 1.B Rubriques Éditoriales

La Plateforme propose **13 rubriques éditoriales** organisées en deux niveaux de navigation.

**Rubriques principales (accès direct depuis le menu) :**

| Rubrique | Thématique | Couleur identitaire |
|---|---|---|
| Politique | Vie politique nationale, partis, élections, parlement | Rouge #F21F26 |
| Économie | Conjoncture, entreprises, finances, secteurs porteurs | Bleu #1FA9E1 |
| Société | Éducation, santé, justice, faits de société | Gris #475467 |
| Sports | Football, athlétisme, basketball, sports nationaux | Orange #D97706 |
| Présidentiel | Activités et agenda de la Présidence de la République | Vert foncé #066833 |

**Rubriques accessibles depuis le menu "Plus" :**

| Rubrique | Thématique |
|---|---|
| Régions | Actualité des 10 régions administratives du Cameroun |
| International | Géopolitique africaine et mondiale, diplomatie |
| Culture | Arts, patrimoine culturel, événements, littérature |
| Gouvernement | Actualité du gouvernement (voir Module 2) |
| Grands Événements | Couverture spéciale événements nationaux majeurs |

**Rubriques spécialisées (accès direct depuis le menu) :**

| Rubrique | Thématique |
|---|---|
| CT Vérifie | Fact-checking et vérification de l'information |
| Multimédia | Vidéos, podcasts, galeries, infographies (voir Module 5) |

**Fonctionnement d'une page rubrique :**
- Bannière héros immersive aux couleurs de la rubrique
- Sous-rubriques (ex. Politique → Assemblée Nationale, Partis, Élections)
- Filtrage des articles par sous-rubrique
- Listing des articles en format carte (image + titre + date + auteur + badge premium)
- Pagination ou chargement progressif

### 1.C Article

La page article est le cœur de la consommation éditoriale.

**Éléments d'un article :**
- Image de couverture pleine largeur avec légende
- Fil d'Ariane (Accueil > Rubrique > Titre)
- Titre principal (H1) en typographie serif
- Sous-titre / chapô
- Métadonnées : rubrique colorée, catégorie éditoriale, auteur (avec lien profil), date de publication, temps de lecture estimé, compteur de vues
- Badges distinctifs : PREMIUM (doré), SPONSORISÉ, BREAKING, EXCLUSIVITÉ
- Corps de l'article (texte riche : paragraphes, intertitres, citations, listes)
- Bloc partage réseaux sociaux (Facebook, Twitter/X, LinkedIn, Email, copie lien)
- Bouton « Ajouter aux favoris »
- Section « Articles similaires » (recommandations intelligentes basées sur la rubrique et les tags)
- Section commentaires (voir 1.D)
- Encart d'invitation à l'abonnement (pour lecteurs non abonnés)

**Gestion du contenu premium :**
Pour les articles marqués PREMIUM, les lecteurs non abonnés voient les 3 premiers paragraphes puis un mur d'abonnement invitant à souscrire.

**Catégories éditoriales :**
Chaque article est classé dans une catégorie qui précise sa nature journalistique : Actualité, Dossier, Décryptage, Opinion, Interview, Enquête, Communiqué, Tribune.

### 1.D Commentaires

Chaque article dispose d'une section de commentaires.

**Fonctionnalités :**
- Formulaire de dépôt de commentaire (nom, email, contenu)
- Affichage chronologique des commentaires
- Réponses imbriquées (fils de discussion)
- Actions sur les commentaires : liker, disliker, signaler
- Épinglage d'un commentaire par la rédaction
- Tri des commentaires (récents, populaires, pertinents)
- Compteur total de commentaires (incluant les réponses)

### 1.E Archives Texte

Accès à l'ensemble des articles publiés, organisés chronologiquement.

**Fonctionnalités :**
- Recherche par date (calendrier), rubrique, auteur, mots-clés
- Navigation chronologique (année > mois > jour)
- Résultats en liste avec titre, rubrique, date et auteur
- Accès au contenu complet de l'article archivé

### 1.F Recherche

Moteur de recherche disponible depuis toutes les pages via l'icône dans le menu.

**Fonctionnalités :**
- Recherche full-text sur les titres et contenus d'articles
- Recherche sur les personnalités
- Résultats paginés avec filtre par type (article, personnalité, emploi)
- Suggestion de termes au fil de la saisie (autocomplétion)

---

## MODULE 2 — Gouvernement

Le module Gouvernement est une fonctionnalité différenciante de la Plateforme : un tableau de bord interactif du gouvernement camerounais, mis à jour en temps réel par la rédaction.

### 2.A Tableau de Bord Gouvernemental

**Vue d'ensemble :**
Présentation de l'ensemble de l'appareil d'État organisé par branche institutionnelle.

| Branche | Contenu |
|---|---|
| Présidence de la République | Chef de l'État, conseillers, services de la Présidence |
| Primature | Premier ministre, membres du gouvernement rattachés |
| Ministères | Ensemble des ministères avec titulaires et secrétaires d'État |
| Assemblée Nationale | Président de l'Assemblée, bureaux, commissions |
| Sénat | Président du Sénat, membres |
| Pouvoir Judiciaire | Cour Suprême, Conseil Constitutionnel |
| Gouvernorats Régionaux | Gouverneurs des 10 régions |

### 2.B Fiche Personnalité Gouvernementale

Pour chaque membre du gouvernement, une fiche détaillée.

**Contenu de la fiche :**
- Photo officielle
- Nom complet et titre de fonction
- Institution de rattachement
- Branche institutionnelle (badge coloré)
- Biographie structurée
- Dates et historique des mandats occupés
- Événements marquants (nominations, remaniements, discours)
- Articles publiés dans CT en lien avec cette personnalité

### 2.C Suivi des Événements Gouvernementaux

Chronologie des événements affectant la composition du gouvernement.

**Types d'événements suivis :**
- Nominations (nouvelle prise de fonction)
- Remaniements ministériels
- Réaffectations (changement de portefeuille)
- Discours et interventions officielles
- Cérémonies et événements protocolaires

### 2.D Historique des Mandats

Pour chaque poste gouvernemental, affichage de la liste des titulaires successifs avec leurs dates d'entrée et de sortie de fonction.

---

## MODULE 3 — Personnalités

### 3.A Annuaire des Personnalités Publiques

Répertoire des figures publiques camerounaises couvrant cinq catégories.

| Catégorie | Exemples de profils |
|---|---|
| Politique | Élus, ministres, diplomates, leaders de partis |
| Économie | PDG d'entreprises, économistes, banquiers |
| Sports | Footballeurs, athlètes, entraîneurs, dirigeants sportifs |
| Culture | Artistes, écrivains, cinéastes, musiciens |
| Société | Universitaires, personnalités religieuses, militants |

**Fonctionnalités du listing :**
- Affichage en grille de cartes profil (photo, nom, fonction, catégorie)
- Filtrage par catégorie
- Tri par popularité (nombre de vues, nombre d'articles)
- Recherche par nom

### 3.B Fiche Personnalité

**Contenu de la fiche :**
- Portrait photo
- Nom, fonction et catégorie
- Biographie détaillée
- Statistiques d'engagement (nombre d'articles publiés sur CT, nombre de vues du profil)
- Tags associés
- Liste des articles CT mentionnant cette personnalité (dynamiquement liés)

---

## MODULE 4 — Kiosque Numérique

Le kiosque numérique est la bibliothèque des éditions PDF de Cameroon Tribune. Il constitue le prolongement direct du journal papier vers le numérique.

### 4.A Bibliothèque des Éditions

**Publications disponibles :**

| Publication | Fréquence | Description |
|---|---|---|
| Cameroon Tribune | Quotidienne | L'édition principale du journal national |
| Nyanga | Hebdomadaire | Supplément culturel et société |
| CT Weekend | Hebdomadaire | Supplément week-end (loisirs, sport, culture) |

**Fonctionnalités :**
- Affichage en grille des éditions disponibles (couverture, date, numéro, nombre de pages)
- Filtrage par publication et par période
- Mise en avant de l'édition du jour
- Prix affiché par édition (achat unitaire ou inclus dans l'abonnement)
- Indicateur PREMIUM sur les éditions réservées aux abonnés

### 4.B Lecteur PDF Intégré

Consultation des éditions directement dans le navigateur sans téléchargement tiers.

**Fonctionnalités du lecteur :**
- Navigation page par page (flèches, clavier)
- Zoom avant/arrière
- Vue pleine page
- Sommaire de l'édition (table des matières)
- Téléchargement du PDF pour les abonnés

### 4.C Archives Historiques

Accès à plus de 50 années d'éditions numérisées (depuis 1974).

**Fonctionnalités :**
- Navigation chronologique (par année, mois, numéro)
- Recherche par date ou numéro d'édition
- Accès conditionné à l'abonnement incluant les archives

---

## MODULE 5 — Multimédia

### 5.A Types de Contenus Multimédia

La section Multimédia héberge cinq types de contenus audiovisuels et interactifs.

| Type | Description |
|---|---|
| **Vidéo** | Reportages, interviews, sujets TV, direct |
| **Podcast** | Émissions audio, débats, chroniques parlées |
| **Galerie Photo** | Séries photographiques, événements, reportages photos |
| **Infographie** | Visualisations de données, cartes, chronologies |
| **Live** | Diffusions en direct d'événements (conférences de presse, cérémonies) |

### 5.B Fonctionnalités de la section Multimédia

- Affichage en galerie avec vignettes et durée (pour vidéo/podcast)
- Filtrage par type, catégorie et date
- Lecteur vidéo intégré avec contrôles standard
- Lecteur audio pour les podcasts
- Compteur de vues
- Partage sur les réseaux sociaux
- Mise en avant des contenus populaires et des lives en cours

---

## MODULE 6 — Emplois & Appels d'Offres

### 6.A Offres d'Emploi

Plateforme d'annonces d'emploi destinée aux professionnels camerounais.

**Types de contrats proposés :**
CDI · CDD · Stage · Freelance · Bénévolat

**Fonctionnalités du listing :**
- Affichage en liste ou grille des offres disponibles
- Filtres : type de contrat, secteur d'activité, localisation géographique
- Offres mises en avant (featured jobs)
- Badge PREMIUM sur les offres premium

**Contenu d'une fiche offre :**
- Intitulé du poste et code de référence
- Entreprise recruteur avec logo
- Type de contrat et localisation
- Secteur d'activité
- Niveau d'expérience requis et fourchette salariale (si communiqué)
- Date de publication et date limite de candidature
- Description complète du poste
- Liste des tâches et responsabilités
- Prérequis et qualifications
- Avantages et bénéfices offerts
- Email de contact pour candidature

### 6.B Portail Recruteur

Espace dédié aux responsables des ressources humaines et aux recruteurs.

**Fonctionnalités :**
- Publication d'une offre d'emploi (formulaire de saisie)
- Gestion des offres actives/expirées
- Mise en avant d'offres (option premium)
- Statistiques de consultation des annonces

### 6.C Appels d'Offres / Marchés Publics

Section dédiée aux marchés publics et appels d'offres institutionnels.

**Contenu d'un avis d'appel d'offres :**
- Référence officielle de l'avis
- Intitulé et description du marché
- Organisme émetteur (maître d'ouvrage)
- Secteur (infrastructure, santé, éducation, numérique, etc.)
- Localisation géographique
- Montant estimatif (si public)
- Date limite de remise des offres
- Documents téléchargeables (cahier des charges, DAO)
- Contact et adresse de dépôt des offres
- Badge PREMIUM sur les appels d'offres requérant un abonnement

---

## MODULE 7 — Abonnement & Compte Utilisateur

### 7.A Plans d'Abonnement

La Plateforme propose cinq formules d'abonnement répondant à des besoins distincts.

#### Plan 1 — Articles Numériques
**Cible :** Lecteur individuel souhaitant accéder à l'intégralité des articles en ligne.

| Durée | Tarif |
|---|---|
| Mensuel | 3 500 FCFA |
| Semestriel | 18 900 FCFA (10% de remise) |
| Annuel | 33 600 FCFA (20% de remise) |

**Inclus :** Tous les articles premium en ligne · Analyses · Décryptages · Enquêtes · Tribunes

#### Plan 2 — Journal PDF
**Cible :** Lecteur souhaitant retrouver l'expérience du journal papier en format numérique.

| Durée | Tarif |
|---|---|
| Unitaire | 400 FCFA / édition |
| Mensuel | 4 375 FCFA |
| Semestriel | 23 625 FCFA |
| Annuel | 42 000 FCFA |

**Inclus :** Accès kiosque complet (CT, Nyanga, CT Weekend) · Archives 3 mois

#### Plan 3 — Combiné (Intégral)
**Cible :** Lecteur souhaitant l'offre la plus complète : articles en ligne + journal PDF + archives complètes.

| Durée | Tarif |
|---|---|
| Mensuel | 6 500 FCFA |
| Semestriel | 35 100 FCFA |
| Annuel | 62 400 FCFA |

**Inclus :** Tout le plan Numérique + Tout le plan PDF + Archives complètes depuis 1974

#### Plan 4 — Team (Entreprise)
**Cible :** Petites et moyennes entreprises, cabinets, associations.

| Durée | Tarif |
|---|---|
| Annuel | 250 000 FCFA |

**Inclus :** Accès Combiné pour jusqu'à 10 utilisateurs · Tableau de bord admin · Gestion des accès

#### Plan 5 — Corporate (Institution)
**Cible :** Grandes entreprises, administrations, ambassades, institutions internationales.

| Durée | Tarif |
|---|---|
| Annuel | 1 200 000 FCFA |

**Inclus :** Accès Combiné pour utilisateurs illimités · Tableau de bord admin avancé · Licence diffusion interne · Gestionnaire de compte dédié

### 7.B Codes Promotionnels

La Plateforme permet l'application de codes de réduction lors de la souscription.

**Fonctionnalités :**
- Saisie du code promo dans le tunnel d'abonnement
- Vérification instantanée de la validité du code
- Application automatique de la remise (pourcentage ou montant fixe)
- Affichage du prix final après remise
- Codes à usage limité (nombre de fois, date d'expiration)

### 7.C Modes de Paiement

La Plateforme intègre plusieurs gateways de paiement adaptées au marché camerounais et africain.

| Mode de paiement | Usage |
|---|---|
| Orange Money | Paiement mobile (marché local) |
| MTN Mobile Money | Paiement mobile (marché local) |
| Carte bancaire (Visa/Mastercard) | Paiement international |
| PayPal | Diaspora et paiement international |

### 7.D Tunnel d'Abonnement

Parcours de souscription en plusieurs étapes.

**Étapes du tunnel :**
1. Sélection du plan (affichage comparatif des 5 formules)
2. Choix de la durée (mensuel / semestriel / annuel)
3. Saisie optionnelle d'un code promo
4. Calcul du prix final (avec remise appliquée)
5. Sélection du mode de paiement
6. Confirmation et récapitulatif
7. Paiement sécurisé
8. Confirmation et activation immédiate de l'accès

### 7.E Espace Compte Utilisateur

Tableau de bord personnel pour chaque utilisateur inscrit.

**Sections de l'espace compte :**
- **Profil** : Nom, email, photo de profil, mot de passe
- **Mon Abonnement** : Plan actif, date d'expiration, options de renouvellement
- **Mes Favoris** : Liste des articles sauvegardés avec possibilité de supprimer
- **Historique de lecture** : Derniers articles consultés
- **Mes Paramètres** : Préférences de notification, abonnement newsletter

### 7.F Inscription et Connexion

**Inscription :**
- Formulaire : prénom, nom, email, mot de passe
- Validation par email (lien de confirmation)
- Connexion via réseaux sociaux (Google, Facebook — optionnel)

**Connexion :**
- Email + mot de passe
- Mot de passe oublié (réinitialisation par email)
- Authentification à deux facteurs (2FA) optionnelle

---

## MODULE 8 — Services Transversaux

### 8.A Fact-Checking — CT Vérifie

Section de vérification de l'information, fonctionnalité différenciante positionnant CT comme référence de lutte contre la désinformation.

**Fonctionnement :**
Chaque entrée fact-check prend une rumeur ou affirmation circulant dans l'espace public et la soumet à vérification journalistique.

**Structure d'un fact-check :**
- **L'affirmation** : Citation ou énoncé analysé
- **Le verdict** : L'un de quatre résultats possibles :
  - ✅ VRAI — L'affirmation est exacte et vérifiable
  - ❌ FAUX — L'affirmation est inexacte ou mensongère
  - ⚠️ IMPRÉCIS — L'affirmation contient des éléments vrais et faux
  - ℹ️ EN CONTEXTE — L'affirmation nécessite un contexte pour être comprise
- **L'explication** : Analyse journalistique détaillée
- **Les sources** : Références documentées (textes officiels, communiqués, chiffres)
- **Date de vérification** et **journaliste** responsable

**Fonctionnalités :**
- Listing des fact-checks avec verdict en badge coloré
- Filtrage par catégorie (politique, économie, santé, désinformation)
- Moteur de recherche dans les fact-checks
- Partage sur les réseaux sociaux
- Possibilité pour les lecteurs de soumettre une rumeur à vérifier

### 8.B Newsletter

Service d'abonnement à la lettre d'information matinale de CT.

**Fonctionnalités :**
- Formulaire d'inscription (email)
- Choix des thématiques d'intérêt (rubriques)
- Fréquence : quotidienne (matinale), hebdomadaire (récapitulatif)
- Désabonnement en un clic depuis le mail

### 8.C Favoris

Système de sauvegarde d'articles accessible depuis toute la Plateforme.

**Fonctionnalités :**
- Ajout/suppression aux favoris depuis chaque article (bouton dédié)
- Compteur de favoris visible dans le menu (badge numérique)
- Page dédiée « Mes Favoris » listant tous les articles sauvegardés
- Filtrage des favoris par rubrique
- Persistance entre les sessions (stockage compte utilisateur)

### 8.D Partage Social

Disponible sur chaque article, chaque édition kiosque et chaque contenu multimédia.

**Plateformes de partage :**
Facebook · Twitter/X · LinkedIn · WhatsApp · Email · Copie du lien

### 8.E Publicité

Portail dédié aux annonceurs souhaitant communiquer sur la Plateforme CT.

**Formats publicitaires disponibles :**

| Format | Dimensions | Emplacement |
|---|---|---|
| Leaderboard Desktop | 970×90 px | Haut de page (Main Bar) |
| Bannière Mobile | 320×50 px | Haut de page (mobile) |
| Contenu Sponsorisé | Article format natif | Dans le flux éditorial |
| Bannière Milieu de Page | 728×90 px | Entre les blocs de contenu |

**Fonctionnalités du portail annonceur :**
- Catalogue des packages publicitaires avec tarifs
- Formulaire de demande de réservation
- Informations audience (statistiques démographiques)
- Contact direct commercial

### 8.F Annonces Légales

Section de publication d'avis légaux et institutionnels.

**Contenu :**
- Avis de constitution ou de modification de sociétés
- Avis de convocation d'assemblées générales
- Publications légales obligatoires
- Appels à manifestation d'intérêt

### 8.G Applications Mobiles

Page dédiée aux applications iOS et Android de CT.

**Contenu :**
- Présentation des fonctionnalités de l'application
- Boutons de téléchargement (App Store, Google Play)
- Captures d'écran de l'interface
- Notes et avis utilisateurs

### 8.H Statistiques & Tendances

Section présentant les contenus les plus consultés de la Plateforme.

**Indicateurs affichés :**
- Articles les plus lus du moment (top 10)
- Personnalités les plus consultées
- Rubriques les plus actives
- Termes les plus recherchés

### 8.I Grands Événements

Section de couverture spéciale dédiée aux événements nationaux et internationaux majeurs impactant le Cameroun.

**Exemples d'événements couverts :**
- Conférences et sommets internationaux accueillis au Cameroun
- Sessions parlementaires extraordinaires
- Événements sportifs internationaux (CAN, CHAN)
- Cérémonies nationales (fête nationale, journées commémoratives)

**Fonctionnalités :**
- Dossier thématique par événement
- Regroupement des articles liés à l'événement
- Chronologie de la couverture
- Multimédia associé (vidéos, galeries photos)

### 8.J Pages Institutionnelles

Ensemble des pages d'information sur CT et ses obligations légales.

| Page | Contenu |
|---|---|
| À Propos | Histoire de CT (depuis 1974), mission éditoriale, charte déontologique, équipe dirigeante |
| Contact | Formulaire de contact rédaction, adresses (Yaoundé, Douala), téléphones |
| Partenariats | Présentation des partenaires éditoriaux et institutionnels |
| Publications | Rapports annuels, livres blancs, études publiées par CT |
| Mentions légales | Éditeur, directeur de publication, hébergeur |
| Politique de confidentialité | Traitement des données personnelles (conformité RGPD) |
| Politique de cookies | Types de cookies utilisés, gestion du consentement |
| CGU | Conditions générales d'utilisation de la Plateforme |
| Plan du Site | Arborescence complète de navigation |

---

# PARTIE V — NAVIGATION & EXPÉRIENCE UTILISATEUR

## 5.1 Menu de Navigation

Le menu est structuré en trois niveaux superposés, présents sur toutes les pages.

**Niveau 1 — Barre supérieure (informative)**
- Gauche : Date du jour et température à Yaoundé
- Droite : Sélecteur de langue (Français / English) · Lien « Mon Compte » ou « Connexion »

**Niveau 2 — Barre principale (identitaire)**
- Gauche : Logo officiel Cameroon Tribune (lien vers l'accueil)
- Centre : Espace publicitaire (bannière 970×90 desktop)
- Droite : Boutons réseaux sociaux

**Niveau 3 — Barre de navigation (fixe au scroll)**
- Rubriques éditoriaux : Accueil · Politique · Économie · Société · Sports · **Plus** (dropdown) · Personnalités · **CT Vérifie** · **Multimédia**
- Outils : Icône Recherche · Icône Favoris (avec compteur) · Bouton **S'ABONNER** (CTA prominent)

**Navigation mobile :**
Menu hamburger déclenchant un tiroir latéral (85% de la largeur écran) avec l'ensemble des rubriques, services et raccourcis vers le compte et la connexion.

## 5.2 Pied de page

Le pied de page est organisé en 5 colonnes.

| Colonne | Contenu |
|---|---|
| Actualités | Liens vers les 10 rubriques principales |
| Institutions | Gouvernement, Personnalités, Archives, Annuaire |
| Services Digitaux | Kiosque, Newsletter, Application Mobile, Archives |
| Business | Publicité, Annonces Légales, Offres d'Emploi, Partenariats |
| Contact | Adresse, téléphone, email, formulaire de contact |

Bas du pied de page : Copyright, Mentions légales, CGU, Politique de confidentialité, Politique de cookies.

## 5.3 Système de Codes Couleurs des Rubriques

Chaque rubrique est identifiée par une couleur distinctive utilisée systématiquement dans les liserés, badges, titres de section et éléments graphiques associés.

| Rubrique | Couleur | Code hexadécimal |
|---|---|---|
| Identité CT | Vert CT | #0A8A43 |
| Politique | Rouge | #F21F26 |
| Économie | Bleu | #1FA9E1 |
| Société | Gris ardoise | #475467 |
| Sports | Orange | #D97706 |
| Présidentiel | Vert foncé | #066833 |
| Personnalités | Or | #E8C21A |
| CT Vérifie | Rouge vif | #F21F26 |
| International | Bleu nuit | #1A3A6E |
| Culture | Violet | #7B3FA0 |

---

# PARTIE VI — MODÈLE ÉCONOMIQUE

## 6.1 Sources de revenus

La Plateforme est conçue pour générer des revenus à partir de cinq sources distinctes.

### Source 1 — Abonnements individuels
Revenus récurrents mensuels ou annuels issus des plans Numérique, PDF et Combiné. Le plan annuel génère un engagement fort et réduit le churn.

### Source 2 — Abonnements entreprise
Revenus à haute valeur unitaire (Team à 250 000 FCFA, Corporate à 1 200 000 FCFA par an). Cible : entreprises, administrations, ambassades.

### Source 3 — Publicité display
Monétisation des espaces publicitaires (leaderboard, bannières, contenu sponsorisé). Revenus indexés sur l'audience.

### Source 4 — Services Emplois
Facturation aux recruteurs pour la publication d'offres d'emploi (offres standard et offres premium/featured).

### Source 5 — Annonces légales
Facturation à la publication d'avis légaux et institutionnels (constitution de sociétés, AG, avis officiels).

## 6.2 Contenu à accès conditionné (paywall)

Le modèle dit « freemium » conditionne l'accès à certains contenus.

| Contenu | Accès libre | Accès conditionné |
|---|---|---|
| Articles standard | ✅ Tous | — |
| Articles PREMIUM | 3 premiers paragraphes | Abonnement Numérique ou supérieur |
| Kiosque PDF (éditions récentes) | Aperçu couverture | Abonnement PDF ou supérieur |
| Archives historiques (>3 mois) | — | Abonnement Combiné |
| Archives 1974-2026 (complètes) | — | Abonnement Combiné |
| Offres d'emploi détail | Titre + résumé | Abonnement ou inscription gratuite |
| Appels d'offres détail | Titre + résumé | Abonnement (certains) |

---

# PARTIE VII — CONTRAINTES & EXIGENCES

## 7.1 Exigences éditoriales

- **Identité visuelle** : Respect strict de la charte graphique Cameroon Tribune (typographies Merriweather/Inter, palette de couleurs officielles, logo).
- **Bilinguisme** : La Plateforme doit être accessible en français et en anglais (les deux langues officielles du Cameroun).
- **Actualisation** : Le contenu éditorial doit pouvoir être publié en temps réel depuis l'interface d'administration.
- **Cohérence rubricale** : Chaque article doit être associé à exactement une rubrique principale et peut avoir des sous-rubriques secondaires.

## 7.2 Exigences d'accessibilité et de performance

- Chargement des pages inférieur à 3 secondes sur connexion mobile 3G (contexte camerounais)
- Compatibilité avec les navigateurs modernes (Chrome, Firefox, Safari, Edge)
- Design responsive adapté aux smartphones, tablettes et ordinateurs
- Mode économie de données pour connexions faibles

## 7.3 Exigences légales et de confidentialité

- Conformité aux dispositions légales sur la presse en vigueur au Cameroun
- Respect des principes de protection des données personnelles
- Politique de cookies claire et consentement explicite
- Mentions légales complètes (éditeur, responsable de publication, hébergeur)

## 7.4 Exigences de sécurité

- Connexions sécurisées (HTTPS obligatoire sur l'ensemble du site)
- Protection des transactions de paiement (conformité PCI-DSS pour les paiements par carte)
- Protection des comptes utilisateurs (mots de passe chiffrés, 2FA disponible)
- Sauvegarde régulière des données éditoriales et des données abonnés

---

# PARTIE VIII — LIVRABLES & FONCTIONNALITÉS PRIORITAIRES

## 8.1 Fonctionnalités de première priorité (Socle indispensable)

| # | Fonctionnalité | Justification |
|---|---|---|
| P1 | Publication et lecture d'articles multi-rubriques | Cœur de métier éditorial |
| P2 | Système d'abonnement (5 plans) avec paiement mobile | Modèle économique principal |
| P3 | Kiosque PDF avec lecteur intégré | Différenciateur vs concurrents |
| P4 | Module Gouvernement (tableau de bord ministériel) | Positionnement autorité institutionnelle |
| P5 | Système compte utilisateur (inscription/connexion) | Prérequis à la monétisation |

## 8.2 Fonctionnalités de deuxième priorité (Valeur ajoutée)

| # | Fonctionnalité | Justification |
|---|---|---|
| P6 | Module Personnalités | Fidélisation et trafic récurrent |
| P7 | CT Vérifie (Fact-checking) | Différenciateur éditorial fort |
| P8 | Emplois & Appels d'Offres | Source de revenus additionnelle |
| P9 | Multimédia (vidéos, podcasts) | Engagement et temps sur site |
| P10 | Newsletter | Canal de fidélisation direct |

## 8.3 Fonctionnalités de troisième priorité (Enrichissement)

| # | Fonctionnalité | Justification |
|---|---|---|
| P11 | Archives historiques 1974-2026 | Valeur patrimoniale et premium |
| P12 | Commentaires et interactions | Engagement communautaire |
| P13 | Application mobile (iOS/Android) | Audience mobile en croissance |
| P14 | Breaking News temps réel | Réactivité journalistique |
| P15 | Statistiques & Tendances | Data-driven editorial |

---

# PARTIE IX — GLOSSAIRE

| Terme | Définition |
|---|---|
| **Article Premium** | Article dont l'accès complet est réservé aux abonnés |
| **Breaking News** | Information urgente diffusée en bandeau défilant en haut de page |
| **Cahier des charges fonctionnel** | Document décrivant les besoins et fonctionnalités d'un projet du point de vue du commanditaire |
| **CT** | Abréviation de Cameroon Tribune |
| **Fact-check** | Vérification journalistique d'une information ou rumeur |
| **FCFA** | Franc CFA, monnaie officielle du Cameroun |
| **Freemium** | Modèle économique offrant un accès gratuit partiel et un accès payant complet |
| **Kiosque numérique** | Bibliothèque en ligne des éditions PDF du journal |
| **Mandat** | Période d'exercice d'une fonction gouvernementale |
| **Paywall** | Barrière limitant l'accès à du contenu réservé aux abonnés |
| **Rubrique** | Catégorie éditoriale principale (Politique, Économie, Société, etc.) |
| **SOPECAM** | Société de Presse et d'Éditions du Cameroun, éditeur de Cameroon Tribune |

---

*Document établi sur la base de l'analyse structurelle de la plateforme numérique Cameroon Tribune — Mai 2026*
