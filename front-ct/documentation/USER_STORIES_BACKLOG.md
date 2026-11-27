# USER STORIES & BACKLOG PRODUIT
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-PROMO-002  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Backlog initial — à affiner en sprint planning  

---

## CONVENTIONS

**Format des User Stories**
> *En tant que **[profil]**, je veux **[action]** afin de **[bénéfice]**.*

**Niveaux de priorité**
- 🔴 **Critique** — Bloquant pour le lancement (MVP)
- 🟠 **Élevé** — Valeur métier importante
- 🟡 **Moyen** — Améliore l'expérience
- 🟢 **Faible** — Nice-to-have

**Profils**
- `[VIS]` Visiteur non inscrit
- `[LEC]` Lecteur inscrit
- `[ABO]` Abonné numérique
- `[KIO]` Abonné kiosque / combiné
- `[ENT]` Abonné entreprise
- `[RED]` Rédacteur / Éditeur (CMS)
- `[ADM]` Administrateur technique

---

## MODULE 1 — ÉDITORIAL

### Accueil

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-001 | En tant que visiteur, je veux voir les derniers articles dès l'arrivée sur le site afin d'être informé immédiatement | VIS | 🔴 | ✅ |
| US-002 | En tant que visiteur, je veux voir un bandeau « Breaking News » afin d'être alerté des informations urgentes | VIS | 🔴 | ✅ |
| US-003 | En tant que visiteur, je veux voir l'édition du jour du kiosque afin de savoir quelle édition est disponible | VIS | 🟠 | ✅ |
| US-004 | En tant que visiteur, je veux voir les dernières vidéos et podcasts afin d'accéder au contenu multimédia | VIS | 🟡 | ✅ |
| US-005 | En tant que visiteur, je veux voir les articles par rubrique afin de naviguer selon mes centres d'intérêt | VIS | 🔴 | ✅ |

**Critères d'acceptance US-001 :**
- La page affiche au minimum 10 articles récents
- Les articles se chargent en moins de 3 secondes
- Chaque article affiche : titre, rubrique, date, image de couverture

### Navigation & Rubriques

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-010 | En tant que visiteur, je veux naviguer entre les rubriques (Politique, Économie, Société, Sports...) afin de trouver les articles qui m'intéressent | VIS | 🔴 | ✅ |
| US-011 | En tant que visiteur, je veux filtrer les articles d'une rubrique par sous-rubrique afin d'affiner ma recherche | VIS | 🟠 | ✅ |
| US-012 | En tant que visiteur, je veux voir un indicateur visuel sur les articles premium afin de savoir avant de cliquer si le contenu est payant | VIS | 🔴 | ✅ |
| US-013 | En tant que visiteur, je veux paginer ou charger plus d'articles progressivement afin de ne pas être limité aux dernières publications | VIS | 🟠 | ✅ |

### Article

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-020 | En tant que visiteur, je veux lire un article non-premium en intégralité afin de m'informer gratuitement | VIS | 🔴 | ✅ |
| US-021 | En tant que visiteur, je veux voir un paywall après quelques lignes sur un article premium afin d'être invité à m'abonner | VIS | 🔴 | ✅ |
| US-022 | En tant qu'abonné, je veux lire un article premium en intégralité afin de profiter de mon abonnement | ABO | 🔴 | 🔄 |
| US-023 | En tant que visiteur, je veux partager un article sur les réseaux sociaux afin de le diffuser à mon entourage | VIS | 🟠 | ✅ |
| US-024 | En tant que visiteur, je veux voir les articles liés en bas de page afin d'approfondir un sujet | VIS | 🟡 | ✅ |
| US-025 | En tant que lecteur inscrit, je veux ajouter un article à mes favoris afin de le retrouver plus tard | LEC | 🟠 | 📅 |
| US-026 | En tant que visiteur, je veux voir la durée de lecture estimée d'un article afin de décider si j'ai le temps de le lire | VIS | 🟢 | ✅ |
| US-027 | En tant que visiteur, je veux activer le mode lecture sombre afin de réduire la fatigue visuelle | VIS | 🟡 | ✅ |

**Critères d'acceptance US-022 :**
- L'utilisateur doit être authentifié et avoir un abonnement actif vérifié via l'API d'abonnement
- Si le token est expiré, redirection vers la page de connexion d'abonnement
- L'article s'affiche sans paywall

---

## MODULE 2 — GOUVERNEMENT

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-030 | En tant que visiteur, je veux consulter le tableau de bord gouvernemental afin de voir la composition du gouvernement | VIS | 🟠 | ✅ |
| US-031 | En tant que visiteur, je veux filtrer les membres du gouvernement par ministère afin de trouver un ministre rapidement | VIS | 🟠 | ✅ |
| US-032 | En tant que visiteur, je veux voir le profil d'un membre du gouvernement (bio, photo, fonctions) afin d'en savoir plus | VIS | 🟠 | ✅ |
| US-033 | En tant que visiteur, je veux voir les événements gouvernementaux récents afin de suivre l'actualité institutionnelle | VIS | 🟡 | ✅ |
| US-034 | En tant que rédacteur, je veux créer une fiche de personnalité gouvernementale dans le CMS afin d'alimenter le tableau de bord | RED | 🔴 | ✅ |

---

## MODULE 3 — PERSONNALITÉS

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-040 | En tant que visiteur, je veux rechercher une personnalité camerounaise par nom afin de consulter son profil | VIS | 🟠 | ✅ |
| US-041 | En tant que visiteur, je veux voir les articles liés à une personnalité afin de suivre son actualité | VIS | 🟠 | ✅ |
| US-042 | En tant que visiteur, je veux filtrer les personnalités par domaine (politique, sport, culture...) afin de naviguer efficacement | VIS | 🟡 | ✅ |

---

## MODULE 4 — KIOSQUE NUMÉRIQUE

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-050 | En tant que visiteur, je veux voir la couverture de l'édition du jour afin de savoir quelle édition est disponible | VIS | 🔴 | ✅ |
| US-051 | En tant que visiteur, je veux voir la liste des dernières éditions afin de naviguer dans les parutions récentes | VIS | 🟠 | ✅ |
| US-052 | En tant qu'abonné kiosque, je veux lire l'édition du jour en ligne afin de profiter de mon abonnement | KIO | 🔴 | 🔄 |
| US-053 | En tant qu'abonné kiosque, je veux télécharger une édition en PDF afin de la lire hors connexion | KIO | 🔴 | 📅 |
| US-054 | En tant que visiteur, je veux acheter une édition à l'unité afin de lire sans souscrire à un abonnement | VIS | 🟠 | 🔄 |
| US-055 | En tant qu'abonné kiosque, je veux accéder aux archives depuis 1974 afin de consulter les anciennes éditions | KIO | 🟡 | 📅 |
| US-056 | En tant que visiteur, je veux filtrer les éditions par publication (CT, Nyanga, CT Weekend) afin de trouver la parution souhaitée | VIS | 🟠 | ✅ |

**Critères d'acceptance US-052 :**
- Vérification du statut d'abonnement via l'API Abonnement avant ouverture du lecteur
- Le lecteur PDF s'ouvre dans un composant intégré à la page (pas de nouvel onglet)
- Affichage d'un message d'erreur clair si le token est invalide ou expiré

---

## MODULE 5 — MULTIMÉDIA

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-060 | En tant que visiteur, je veux regarder des vidéos intégrées dans les articles afin d'accéder au contenu audiovisuel | VIS | 🟠 | ✅ |
| US-061 | En tant que visiteur, je veux accéder au hub multimédia afin de retrouver toutes les vidéos et podcasts | VIS | 🟠 | ✅ |
| US-062 | En tant que visiteur, je veux écouter des podcasts intégrés afin de consommer l'actualité en audio | VIS | 🟡 | ✅ |
| US-063 | En tant que visiteur, je veux consulter des galeries photos afin de voir les reportages photographiques | VIS | 🟡 | ✅ |
| US-064 | En tant que rédacteur, je veux intégrer une vidéo YouTube ou Vimeo dans un article afin d'enrichir le contenu | RED | 🟠 | ✅ |

---

## MODULE 6 — EMPLOIS & APPELS D'OFFRES

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-070 | En tant que visiteur, je veux consulter les offres d'emploi afin de rechercher un poste | VIS | 🟠 | 🔄 |
| US-071 | En tant que visiteur, je veux filtrer les offres par secteur, ville ou type de contrat afin de cibler ma recherche | VIS | 🟠 | 🔄 |
| US-072 | En tant que visiteur, je veux consulter les appels d'offres publiés afin de trouver des opportunités de marché | VIS | 🟠 | 🔄 |
| US-073 | En tant que recruteur, je veux soumettre une offre d'emploi via le portail en ligne afin de recruter via CT | REC | 🟠 | 📅 |
| US-074 | En tant que visiteur, je veux postuler directement depuis la plateforme afin de candidater facilement | VIS | 🟡 | 📅 |

---

## MODULE 7 — ABONNEMENT & SESSION PARTAGÉE

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-080 | En tant que visiteur, je veux être redirigé vers la page d'abonnement lorsque je clique sur un contenu premium afin de souscrire | VIS | 🔴 | 🔄 |
| US-081 | En tant qu'abonné, je veux rester connecté sur CT après m'être authentifié sur la plateforme d'abonnement afin de ne pas me reconnecter | ABO | 🔴 | 📅 |
| US-082 | En tant qu'abonné, je veux que ma déconnexion sur CT soit synchronisée avec la plateforme d'abonnement afin d'éviter les sessions zombies | ABO | 🔴 | 📅 |
| US-083 | En tant que visiteur, je veux voir les offres d'abonnement disponibles afin de choisir la formule qui me convient | VIS | 🔴 | ✅ |
| US-084 | En tant qu'abonné entreprise, je veux gérer les accès de mon équipe afin de distribuer les licences | ENT | 🟠 | 📅 |

**Critères d'acceptance US-081 :**
- Token JWT émis par la plateforme d'Abonnement
- Cookie sécurisé (HttpOnly, SameSite) sur le domaine parent partagé
- CT lit le token et vérifie la signature avant d'accorder l'accès premium
- Expiration automatique après 24h (configurable)

---

## MODULE 8 — SERVICES TRANSVERSAUX

### Recherche

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-090 | En tant que visiteur, je veux rechercher un article par mots-clés afin de trouver rapidement un sujet | VIS | 🔴 | ✅ |
| US-091 | En tant que visiteur, je veux filtrer les résultats de recherche par rubrique et par date afin d'affiner mes résultats | VIS | 🟠 | ✅ |
| US-092 | En tant que visiteur, je veux que la recherche inclue les personnalités et les offres d'emploi afin d'avoir un résultat global | VIS | 🟡 | 📅 |

### Fact-Check

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-100 | En tant que visiteur, je veux accéder à la rubrique CT Vérifie afin de consulter les vérifications de l'information | VIS | 🟠 | ✅ |
| US-101 | En tant que visiteur, je veux voir le verdict (Vrai/Faux/Trompeur) sur chaque article fact-check afin d'évaluer une information | VIS | 🟠 | ✅ |
| US-102 | En tant que visiteur, je veux signaler une rumeur afin que la rédaction l'examine | VIS | 🟡 | ✅ |

### Publicité

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-110 | En tant qu'annonceur, je veux réserver un espace publicitaire en ligne afin de diffuser ma campagne sur CT | ANN | 🟠 | 📅 |
| US-111 | En tant que visiteur, je veux que les publicités n'interfèrent pas avec ma lecture afin d'avoir une bonne expérience | VIS | 🟠 | 📅 |
| US-112 | En tant que rédacteur, je veux que les emplacements publicitaires soient gérés depuis le CMS afin de les activer/désactiver | RED | 🟠 | 📅 |

---

## BACKLOG TECHNIQUE (non-fonctionnel)

| ID | User Story | Profil | Priorité | Statut |
|---|---|---|---|---|
| US-T01 | En tant qu'utilisateur, je veux que le site se charge en moins de 3s afin d'avoir une bonne expérience | VIS | 🔴 | 🔄 |
| US-T02 | En tant qu'utilisateur mobile, je veux une interface adaptée aux petits écrans afin de naviguer confortablement | VIS | 🔴 | ✅ |
| US-T03 | En tant que moteur de recherche, je veux des métadonnées SEO complètes afin d'indexer correctement les articles | — | 🔴 | 🔄 |
| US-T04 | En tant que développeur, je veux un système de gestion des erreurs global afin d'éviter les crashs visibles | — | 🔴 | 🔄 |
| US-T05 | En tant qu'administrateur, je veux des logs d'accès nginx afin de diagnostiquer les incidents | ADM | 🟠 | ✅ |
| US-T06 | En tant qu'administrateur, je veux des sauvegardes automatiques quotidiennes afin de protéger les données | ADM | 🔴 | ✅ |
| US-T07 | En tant qu'utilisateur, je veux que le site soit accessible en HTTPS afin que mes données soient sécurisées | VIS | 🔴 | ✅ |

---

## RÉSUMÉ DU BACKLOG

| Priorité | Total | ✅ Terminé | 🔄 En cours | 📅 Planifié |
|---|---|---|---|---|
| 🔴 Critique | 22 | 14 | 5 | 3 |
| 🟠 Élevé | 28 | 18 | 4 | 6 |
| 🟡 Moyen | 12 | 8 | 1 | 3 |
| 🟢 Faible | 3 | 1 | 0 | 2 |
| **Total** | **65** | **41** | **10** | **14** |

**Taux d'avancement global : 63%**

---

*Document vivant — à mettre à jour à chaque sprint. Les statuts sont synchronisés avec le tableau Jira CT-DIGITAL-2026.*
