# MATRICE DES RÔLES & PERMISSIONS
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-PROMO-003  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document de référence — à valider avec la direction éditoriale  

---

## LÉGENDE

| Symbole | Signification |
|---|---|
| ✅ | Accès libre — aucune condition |
| 👁 | Aperçu uniquement — contenu tronqué ou partiel |
| 🔒 | Accès conditionné à un abonnement actif |
| 💳 | Accès conditionné à un achat unitaire |
| 🔐 | Réservé au rôle spécifié |
| ❌ | Accès interdit |

---

## PROFILS UTILISATEURS

| Code | Profil | Description |
|---|---|---|
| **VIS** | Visiteur | Internaute non connecté |
| **LEC** | Lecteur inscrit | Compte actif, sans abonnement payant |
| **ABO** | Abonné Numérique | Plan Articles Numériques ou supérieur |
| **KIO** | Abonné Kiosque / Combiné | Plan incluant l'accès PDF kiosque |
| **ENT** | Abonné Entreprise | Compte Corporate ou Team (multi-utilisateurs) |
| **ANN** | Annonceur / Recruteur | Accès portails spécialisés publicité / emploi |
| **RED** | Rédacteur / Éditeur | Accès CMS Strapi (publication de contenu) |
| **ADM** | Administrateur | Accès complet CMS + infrastructure |

---

## 1. MODULE ÉDITORIAL — ARTICLES

| Fonctionnalité | VIS | LEC | ABO | KIO | ENT | ANN |
|---|---|---|---|---|---|---|
| Lire un article standard (non-premium) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir le badge PREMIUM sur un article | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Lire un article premium (accès intégral) | 👁 | 👁 | ✅ | ✅ | ✅ | ❌ |
| Voir le paywall (invitation à s'abonner) | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| Partager un article (réseaux sociaux) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Ajouter un article aux favoris | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Voir la liste de ses favoris | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Copier le lien d'un article | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Mode lecture (sombre / taille police) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir les articles liés / recommandés | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir la durée de lecture estimée | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Imprimer un article | 👁 | 👁 | ✅ | ✅ | ✅ | ❌ |

---

## 2. MODULE NAVIGATION — RUBRIQUES

| Fonctionnalité | VIS | LEC | ABO | KIO | ENT | ANN |
|---|---|---|---|---|---|---|
| Accéder aux rubriques principales (Politique, Économie, etc.) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Filtrer par sous-rubrique | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir les articles récents en temps réel | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Accéder aux archives (> 3 mois) | ❌ | ❌ | ✅ | ✅ | ✅ | ❌ |
| Accéder aux archives (< 3 mois) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 3. MODULE KIOSQUE NUMÉRIQUE

| Fonctionnalité | VIS | LEC | ABO | KIO | ENT | ANN |
|---|---|---|---|---|---|---|
| Voir la couverture de l'édition du jour | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir la liste des éditions disponibles | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Lire l'édition du jour en ligne (PDF viewer) | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| Télécharger une édition en PDF | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| Acheter une édition à l'unité | 💳 | 💳 | 💳 | ✅ | ✅ | ❌ |
| Accéder aux archives kiosque depuis 1974 | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| Filtrer par publication (CT, Nyanga, CT Weekend) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir mes éditions achetées (historique) | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |

---

## 4. MODULE GOUVERNEMENT

| Fonctionnalité | VIS | LEC | ABO | KIO | ENT | ANN |
|---|---|---|---|---|---|---|
| Voir le tableau de bord gouvernemental | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Consulter un profil de membre du gouvernement | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Filtrer par ministère | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir les événements gouvernementaux | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir les articles liés à un gouvernement | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 5. MODULE PERSONNALITÉS

| Fonctionnalité | VIS | LEC | ABO | KIO | ENT | ANN |
|---|---|---|---|---|---|---|
| Consulter un profil de personnalité | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Rechercher une personnalité | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir les articles liés à une personnalité | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Filtrer par domaine (politique, sport, culture...) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 6. MODULE EMPLOIS & APPELS D'OFFRES

| Fonctionnalité | VIS | LEC | ABO | KIO | ENT | ANN |
|---|---|---|---|---|---|---|
| Voir la liste des offres d'emploi | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Lire le détail d'une offre d'emploi | 👁 | ✅ | ✅ | ✅ | ✅ | ✅ |
| Postuler à une offre | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Voir les appels d'offres | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Publier une offre d'emploi | ❌ | ❌ | ❌ | ❌ | ❌ | 🔐 |
| Publier un appel d'offres | ❌ | ❌ | ❌ | ❌ | ❌ | 🔐 |
| Accéder au tableau de bord recruteur | ❌ | ❌ | ❌ | ❌ | ❌ | 🔐 |

---

## 7. MODULE MULTIMÉDIA

| Fonctionnalité | VIS | LEC | ABO | KIO | ENT | ANN |
|---|---|---|---|---|---|---|
| Regarder les vidéos (standard) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Regarder les vidéos premium | 👁 | 👁 | ✅ | ✅ | ✅ | ❌ |
| Écouter les podcasts | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Consulter les galeries photos | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Télécharger des contenus médias | ❌ | ❌ | ✅ | ✅ | ✅ | ❌ |

---

## 8. MODULE FACT-CHECK

| Fonctionnalité | VIS | LEC | ABO | KIO | ENT | ANN |
|---|---|---|---|---|---|---|
| Lire les articles fact-check | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir le verdict (Vrai / Faux / Trompeur) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Signaler une rumeur à vérifier | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir le statut de traitement de son signalement | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ |

---

## 9. MODULE COMPTE & ABONNEMENT

| Fonctionnalité | VIS | LEC | ABO | KIO | ENT | ANN |
|---|---|---|---|---|---|---|
| Créer un compte (redirigé vers Abonnement) | ✅ | — | — | — | — | — |
| Se connecter (redirigé vers Abonnement) | ✅ | — | — | — | — | — |
| Voir les offres d'abonnement | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Souscrire à un abonnement (redirigé vers Abonnement) | ✅ | ✅ | — | — | — | — |
| Accéder à l'espace personnel | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir son historique de lecture | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Gérer son abonnement (redirigé vers Abonnement) | ❌ | ❌ | ✅ | ✅ | ✅ | ❌ |
| Gérer les membres de son équipe (Admin entreprise) | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| Se déconnecter (déconnexion globale CT + Abonnement) | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 10. MODULE RECHERCHE

| Fonctionnalité | VIS | LEC | ABO | KIO | ENT | ANN |
|---|---|---|---|---|---|---|
| Recherche globale par mots-clés | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Filtrer les résultats par rubrique | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Filtrer les résultats par date | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voir les résultats de contenu premium (titres uniquement) | 👁 | 👁 | ✅ | ✅ | ✅ | 👁 |

---

## 11. PERMISSIONS CMS STRAPI

| Fonctionnalité | RED | ADM |
|---|---|---|
| Publier / dépublier des articles | ✅ | ✅ |
| Modifier des articles | ✅ | ✅ |
| Supprimer des articles | ❌ | ✅ |
| Gérer les rubriques | ❌ | ✅ |
| Gérer les auteurs | ✅ | ✅ |
| Gérer le Breaking News | ✅ | ✅ |
| Gérer les personnalités | ✅ | ✅ |
| Gérer les membres du gouvernement | ✅ | ✅ |
| Gérer les éditions kiosque | ✅ | ✅ |
| Gérer les offres d'emploi | ✅ | ✅ |
| Gérer les appels d'offres | ✅ | ✅ |
| Gérer les plans d'abonnement | ❌ | ✅ |
| Gérer les codes promo | ❌ | ✅ |
| Gérer les tokens API | ❌ | ✅ |
| Accéder aux logs système | ❌ | ✅ |
| Gérer les rôles utilisateurs CMS | ❌ | ✅ |
| Accéder à la médiathèque | ✅ | ✅ |
| Configurer les permissions API publiques | ❌ | ✅ |

---

## RÉSUMÉ VISUEL PAR PROFIL

```
                    VIS  LEC  ABO  KIO  ENT  ANN  RED  ADM
Articles standard    ✅   ✅   ✅   ✅   ✅   ✅   —    —
Articles premium     👁   👁   ✅   ✅   ✅   ❌   —    —
Kiosque lecture      ❌   ❌   ❌   ✅   ✅   ❌   —    —
Kiosque archives     ❌   ❌   ❌   ✅   ✅   ❌   —    —
Gouvernement         ✅   ✅   ✅   ✅   ✅   ✅   —    —
Personnalités        ✅   ✅   ✅   ✅   ✅   ✅   —    —
Emplois (lecture)    👁   ✅   ✅   ✅   ✅   ✅   —    —
Emplois (publication) ❌  ❌   ❌   ❌   ❌   ✅   —    —
Favoris              ❌   ✅   ✅   ✅   ✅   ❌   —    —
Compte               ❌   ✅   ✅   ✅   ✅   ✅   —    —
CMS publication      ❌   ❌   ❌   ❌   ❌   ❌   ✅   ✅
CMS administration   ❌   ❌   ❌   ❌   ❌   ❌   ❌   ✅
```

---

*Document de référence — toute modification des droits doit être validée par le responsable éditorial et l'administrateur système avant implémentation dans Strapi.*
