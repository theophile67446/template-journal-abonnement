# PLAN DE TESTS D'ACCEPTANCE (UAT)
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-PROMO-004  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Draft — à valider avant la phase de recette  

---

## 1. OBJECTIF ET PORTÉE

Ce document définit les scénarios de tests d'acceptance à réaliser avant la mise en production officielle de la plateforme CT. Il permet au maître d'ouvrage (SOPECAM) de valider que chaque fonctionnalité livrée correspond aux exigences exprimées dans le cahier des charges.

**Portée :** Tests fonctionnels métier — ne couvrent pas les tests unitaires ni les tests de charge (couverts séparément).

---

## 2. ENVIRONNEMENTS DE TEST

| Environnement | URL | Usage |
|---|---|---|
| **Recette** | https://srv1603650.hstgr.cloud:444 | Tests UAT — données réelles de préproduction |
| **Back-end recette** | https://srv1603650.hstgr.cloud:1338 | CMS Strapi de test |
| **Abonnement recette** | https://srv1603650.hstgr.cloud:443 | Tests de la session partagée |

---

## 3. INTERVENANTS

| Rôle | Responsabilité |
|---|---|
| **Responsable recette (MOA)** | Validation finale et signature du PV de recette |
| **Testeur éditorial** | Validation des parcours de lecture et de publication |
| **Testeur technique** | Validation des intégrations API et de la session partagée |
| **Développeur** | Correction des anomalies bloquantes |

---

## 4. NIVEAUX DE CRITICITÉ DES ANOMALIES

| Niveau | Label | Définition | Délai de correction |
|---|---|---|---|
| P1 | **Bloquant** | Crash de l'application, perte de données, sécurité compromise | Avant toute mise en prod |
| P2 | **Majeur** | Fonctionnalité clé non opérationnelle, impact fort sur l'utilisateur | 48h |
| P3 | **Mineur** | Dysfonctionnement partiel, contournement possible | 1 semaine |
| P4 | **Cosmétique** | Problème d'affichage sans impact fonctionnel | Prochaine release |

---

## 5. SCÉNARIOS DE TEST

### MODULE 1 — ACCUEIL

#### TC-001 : Chargement de la page d'accueil

**Précondition :** Aucune — utilisateur non connecté  
**Étapes :**
1. Ouvrir https://srv1603650.hstgr.cloud:444 dans un navigateur
2. Observer le chargement de la page

**Résultat attendu :**
- La page se charge en moins de 5 secondes
- Le menu principal est visible et cliquable
- Au moins 10 articles apparaissent dans le fil d'actualité
- L'édition du jour du kiosque est affichée (couverture + titre)
- Aucune erreur JavaScript dans la console

**Criticité si échec :** P1

---

#### TC-002 : Breaking News

**Précondition :** Un Breaking News actif est créé dans le CMS Strapi  
**Étapes :**
1. Créer un Breaking News avec niveau "urgent" dans Strapi (strapi-journal-numerique)
2. Recharger la page d'accueil

**Résultat attendu :**
- La bannière Breaking News apparaît en haut de page
- Le texte et le niveau d'alerte sont correctement affichés
- Le lien vers l'article associé fonctionne (si renseigné)

**Criticité si échec :** P2

---

### MODULE 2 — ARTICLES

#### TC-010 : Lecture d'un article standard

**Précondition :** Un article non-premium est publié dans Strapi  
**Étapes :**
1. Cliquer sur un article sans badge PREMIUM
2. Vérifier l'affichage complet de l'article

**Résultat attendu :**
- Titre, auteur, date, image de couverture visibles
- Corps de l'article lisible en intégralité
- Fil d'Ariane correct (Accueil > Rubrique > Titre)
- Articles liés affichés en bas de page
- Boutons de partage visibles et fonctionnels

**Criticité si échec :** P1

---

#### TC-011 : Paywall sur article premium — utilisateur non connecté

**Précondition :** Un article marqué PREMIUM est publié  
**Étapes :**
1. Ouvrir un article avec badge PREMIUM sans être connecté
2. Observer l'affichage

**Résultat attendu :**
- Les 2-3 premiers paragraphes sont affichés
- Un paywall s'affiche bloquant la suite
- Le paywall propose de s'abonner avec un lien vers la plateforme d'abonnement
- Le titre complet reste visible (pour le SEO)

**Criticité si échec :** P1

---

#### TC-012 : Lecture d'un article premium — utilisateur abonné

**Précondition :** L'utilisateur dispose d'un abonnement numérique actif sur la plateforme Abonnement  
**Étapes :**
1. S'authentifier via la plateforme d'abonnement
2. Naviguer vers un article premium sur CT
3. Observer l'affichage

**Résultat attendu :**
- Aucun paywall affiché
- L'article est accessible en intégralité
- Le statut d'abonnement est vérifié en temps réel via l'API

**Criticité si échec :** P1

---

#### TC-013 : Favoris — ajout et consultation

**Précondition :** Utilisateur connecté (compte sans abonnement)  
**Étapes :**
1. Se connecter
2. Ouvrir un article
3. Cliquer sur l'icône favoris (cœur / étoile)
4. Naviguer vers "Mes favoris" dans le compte
5. Vérifier la présence de l'article

**Résultat attendu :**
- L'icône se remplit/change d'état à l'ajout
- L'article apparaît dans la liste "Mes favoris"
- La suppression des favoris fonctionne

**Criticité si échec :** P3

---

### MODULE 3 — KIOSQUE NUMÉRIQUE

#### TC-020 : Affichage de l'édition du jour

**Précondition :** Une édition est publiée dans Strapi (kiosque-editions)  
**Étapes :**
1. Naviguer vers /kiosque
2. Observer l'édition mise en avant

**Résultat attendu :**
- La couverture de la dernière édition est affichée (image, titre, date)
- Les informations (numéro, nombre de pages) sont correctes
- Les boutons d'accès sont présents

**Criticité si échec :** P1

---

#### TC-021 : Lecture d'une édition — abonné kiosque

**Précondition :** Utilisateur avec abonnement Kiosque ou Combiné actif  
**Étapes :**
1. S'authentifier
2. Naviguer vers /kiosque
3. Cliquer sur "Lire l'édition du jour"

**Résultat attendu :**
- Le lecteur PDF s'ouvre avec l'édition du jour
- La navigation dans le PDF fonctionne (défilement, zoom)
- Aucune erreur d'accès

**Criticité si échec :** P1

---

#### TC-022 : Blocage kiosque — abonné numérique (sans accès kiosque)

**Précondition :** Utilisateur avec abonnement "Articles Numériques" uniquement  
**Étapes :**
1. S'authentifier avec un abonné numérique
2. Tenter d'accéder à la lecture d'une édition kiosque

**Résultat attendu :**
- Accès bloqué
- Message clair proposant de passer à un abonnement supérieur
- Redirection vers la page de mise à niveau de l'abonnement

**Criticité si échec :** P2

---

### MODULE 4 — GOUVERNEMENT

#### TC-030 : Tableau de bord gouvernemental

**Précondition :** Au moins 5 fiches gouvernement créées dans Strapi  
**Étapes :**
1. Naviguer vers /gouvernement
2. Observer l'affichage

**Résultat attendu :**
- Liste des membres du gouvernement affichée avec photos, noms, fonctions
- Filtre par ministère fonctionnel
- Clic sur un profil ouvre sa page détail

**Criticité si échec :** P2

---

### MODULE 5 — SESSION PARTAGÉE

#### TC-040 : Connexion depuis CT → Abonnement → retour CT

**Précondition :** Utilisateur non connecté sur CT  
**Étapes :**
1. Cliquer sur "Se connecter" sur CT
2. Être redirigé vers la plateforme d'abonnement
3. S'authentifier sur la plateforme d'abonnement
4. Observer le retour automatique sur CT

**Résultat attendu :**
- Retour automatique sur CT après authentification
- CT reconnaît l'utilisateur (nom affiché dans le header)
- Pas de seconde demande d'authentification

**Criticité si échec :** P1

---

#### TC-041 : Déconnexion globale

**Précondition :** Utilisateur connecté sur CT  
**Étapes :**
1. Se déconnecter depuis CT
2. Ouvrir la plateforme d'abonnement dans un autre onglet
3. Observer le statut de connexion

**Résultat attendu :**
- L'utilisateur est également déconnecté de la plateforme d'abonnement
- Aucune session résiduelle

**Criticité si échec :** P2

---

#### TC-042 : Expiration du token

**Précondition :** Utilisateur connecté avec un token arrivant à expiration  
**Étapes :**
1. Attendre l'expiration du token (ou simuler une expiration)
2. Tenter d'accéder à un article premium

**Résultat attendu :**
- Redirection transparente vers la page de reconnexion
- Après reconnexion, retour sur l'article souhaité
- Pas de message d'erreur technique visible

**Criticité si échec :** P2

---

### MODULE 6 — RECHERCHE

#### TC-050 : Recherche par mot-clé

**Précondition :** Au moins 20 articles publiés dans Strapi  
**Étapes :**
1. Saisir un mot-clé dans la barre de recherche
2. Valider la recherche
3. Observer les résultats

**Résultat attendu :**
- Résultats affichés en moins de 3 secondes
- Les articles contenant le mot-clé dans le titre ou le contenu sont listés
- Chaque résultat affiche titre, rubrique, date
- Les articles premium sont signalés comme tels dans les résultats

**Criticité si échec :** P2

---

### MODULE 7 — PUBLICATION CMS

#### TC-060 : Publication d'un article dans Strapi

**Précondition :** Compte rédacteur actif dans Strapi  
**Étapes :**
1. Se connecter à Strapi (https://srv1603650.hstgr.cloud:1338/admin)
2. Créer un nouvel article avec titre, rubrique, image de couverture, contenu
3. Publier l'article
4. Ouvrir la plateforme CT et vérifier la présence de l'article

**Résultat attendu :**
- L'article apparaît sur CT dans les 60 secondes
- L'article est visible dans la rubrique correspondante
- L'image de couverture s'affiche correctement
- Le badge PREMIUM est présent si coché dans Strapi

**Criticité si échec :** P1

---

### MODULE 8 — COMPATIBILITÉ

#### TC-070 : Responsive mobile

**Précondition :** Aucune  
**Étapes :**
1. Ouvrir CT sur un smartphone (Chrome / Safari mobile)
2. Naviguer sur l'accueil, un article, le kiosque

**Résultat attendu :**
- Tous les éléments sont lisibles sans zoom
- Le menu hamburger est fonctionnel
- Les images se redimensionnent correctement
- Aucun débordement horizontal

**Criticité si échec :** P2

---

#### TC-071 : Compatibilité navigateurs

**Navigateurs à tester :** Chrome, Firefox, Edge, Safari  
**Étapes :**
1. Charger CT dans chaque navigateur
2. Naviguer sur les pages principales

**Résultat attendu :**
- Affichage cohérent sur tous les navigateurs
- Aucun crash ou erreur bloquante

**Criticité si échec :** P2

---

## 6. GRILLE DE SUIVI DES TESTS

| ID Test | Module | Statut | Anomalies détectées | Criticité | Corrigé le |
|---|---|---|---|---|---|
| TC-001 | Accueil | ⬜ Non testé | — | — | — |
| TC-002 | Breaking News | ⬜ Non testé | — | — | — |
| TC-010 | Article standard | ⬜ Non testé | — | — | — |
| TC-011 | Paywall visiteur | ⬜ Non testé | — | — | — |
| TC-012 | Article premium abonné | ⬜ Non testé | — | — | — |
| TC-013 | Favoris | ⬜ Non testé | — | — | — |
| TC-020 | Kiosque — affichage | ⬜ Non testé | — | — | — |
| TC-021 | Kiosque — lecture | ⬜ Non testé | — | — | — |
| TC-022 | Kiosque — blocage | ⬜ Non testé | — | — | — |
| TC-030 | Gouvernement | ⬜ Non testé | — | — | — |
| TC-040 | Session — connexion | ⬜ Non testé | — | — | — |
| TC-041 | Session — déconnexion | ⬜ Non testé | — | — | — |
| TC-042 | Session — expiration | ⬜ Non testé | — | — | — |
| TC-050 | Recherche | ⬜ Non testé | — | — | — |
| TC-060 | Publication CMS | ⬜ Non testé | — | — | — |
| TC-070 | Mobile | ⬜ Non testé | — | — | — |
| TC-071 | Navigateurs | ⬜ Non testé | — | — | — |

**Légende statut :** ⬜ Non testé · ✅ Passé · ❌ Échoué · ⚠️ Partiellement passé

---

## 7. CRITÈRES DE CLÔTURE DE LA RECETTE

La recette sera prononcée **réussie** si :

- [ ] 100% des tests P1 ont le statut ✅ Passé
- [ ] ≥ 90% des tests P2 ont le statut ✅ Passé
- [ ] Toutes les anomalies P1 et P2 détectées ont été corrigées et re-testées
- [ ] Le PV de recette est signé par le responsable recette MOA

---

## 8. PV DE RECETTE

*À compléter lors de la session de recette officielle*

**Date de recette :** ___________________  
**Version testée :** ___________________  

**Décision :**
- [ ] Recette prononcée — mise en production autorisée
- [ ] Recette conditionnelle — corrections P2 à apporter sous 48h
- [ ] Recette refusée — anomalies bloquantes à corriger

**Signature MOA :** ___________________  
**Signature MOE :** ___________________  

---

*Ce document doit être mis à jour après chaque session de test. Les anomalies détectées sont tracées dans Jira sous le projet CT-DIGITAL-2026.*
