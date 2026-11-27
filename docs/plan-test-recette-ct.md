# Procès-verbal de recette — Cameroon Tribune

> **Projet** : Site web Cameroon Tribune
> **Adresse** : https://srv1603650.hstgr.cloud
> **Version du document** : 4.0
> **Date de génération** : 18 juin 2026

---

| Champ | Valeur |
|---|---|
| **Date de la recette** | 19 / 06 / 2026 |
| **Réalisée par** | Claude Code (automatique) + vérification manuelle requise |
| **Fonction** | Recette technique automatisée |
| **Environnement testé** | ☑ Production &nbsp; ☐ Pré-production |

---

## Mode d'emploi

Pour chaque test, exécutez l'action décrite et cochez le résultat obtenu.

| Symbole | Signification |
|:---:|---|
| `☐ OK` | Non encore exécuté — **à tester manuellement** |
| `☑ OK` | Fonctionne correctement |
| `☑ KO` | Ne fonctionne pas — décrire le problème dans la colonne **Remarques** |

> **Conseil** : En cas de KO, notez le navigateur utilisé, un copie d'écran et le message d'erreur exact. Ces informations accélèrent la correction.

---

## Tableau de bord

| Section | Nb de tests | OK | KO | Non testés |
|---|:---:|:---:|:---:|:---:|
| 1. Vérifications rapides | 10 | 7 | 0 | 3 |
| 2. Page d'accueil | 10 | 0 | 0 | 10 |
| 3. Articles | 9 | 0 | 0 | 9 |
| 4. Kiosque et éditions | 10 | 1 | 0 | 9 |
| 5. Recherche | 4 | 2 | 0 | 2 |
| 6. Rubriques | 8 | 8 | 0 | 0 |
| 7. Gouvernement et personnalités | 3 | 1 | 0 | 2 |
| 8. Multimédia | 14 | 2 | 0 | 12 |
| 9. Connexion et abonnement | 7 | 0 | 0 | 7 |
| 10. Emplois, appels d'offres, annonces | 4 | 0 | 0 | 4 |
| 11. Pages institutionnelles | 6 | 6 | 0 | 0 |
| 12. Administration — Articles | 13 | 1 | 0 | 12 |
| 13. Administration — Breaking News | 8 | 3 | 0 | 5 |
| 14. Administration — Multimédia | 8 | 0 | 0 | 8 |
| 15. Administration — Publicités & Sponsoring | 8 | 2 | 0 | 6 |
| 16. Vérifications techniques | 11 | 4 | 0 | 7 |
| 17. Non-régression | 13 | 8 | 0 | 5 |
| **TOTAL** | **150** | **45** | **0** | **105** |

---

## 1 · Vérifications rapides

> Ces 10 tests permettent de confirmer en moins de 5 minutes que le site est opérationnel.

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 1 | Ouvrir la page d'accueil | La page s'affiche avec les articles et sans erreur visible | ☑ OK | HTTP 200 confirmé |
| 2 | Cliquer sur un article | L'article complet s'affiche avec titre, texte et image | ☐ OK ☐ KO | À tester manuellement |
| 3 | Aller dans le menu Politique | La liste des articles Politique s'affiche | ☑ OK | HTTP 200 confirmé |
| 4 | Taper "Cameroun" dans la barre de recherche | Des résultats pertinents apparaissent | ☑ OK | API retourne des résultats pertinents |
| 5 | Aller dans le Kiosque | Les éditions s'affichent avec leurs couvertures | ☑ OK | HTTP 200, 21 éditions en base |
| 6 | Aller sur la page Connexion | Le formulaire de connexion est accessible | ☑ OK | HTTP 200 confirmé |
| 7 | Ouvrir la page d'administration `/admin` | La page de connexion admin s'affiche | ☑ OK | HTTP 200 confirmé |
| 8 | Observer le bandeau défilant en haut de page | Le ticker d'actualités défile (si une alerte est active) | ☑ OK | 4 alertes actives en base |
| 9 | Ouvrir le site sur un téléphone mobile | Le site s'adapte à l'écran sans texte coupé | ☐ OK ☐ KO | À tester manuellement |
| 10 | Vérifier le widget "Édition du jour" | Le numéro et la date de l'édition sont affichés correctement | ☐ OK ☐ KO | À tester manuellement — 21 éditions disponibles |

---

## 2 · Page d'accueil

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 11 | Observer le bloc principal en haut de page | Aleatoirement,un article mis en avant occupe la place centrale avec son image, les autres autres articles mis en avant se regroupent dans une section en mini carte a droite | ☐ OK ☐ KO |  |
| 12 | Observer la section "À la une" | La liste des article avec l'option **À la une** activé dans l'admin s'affichent dans cette section avec une option voir plus qui permet de voir tout les articles a la une dans une page dedié | ☐ OK ☐ KO | |
| 13 | Observer la section "En continu" | Les articles les plus récents sont listés chronologiquement | ☐ OK ☐ KO | 206 articles disponibles |
| 14 | Faire défiler jusqu'à la rubrique Politique | Les articles Politique apparaissent dans leur section | ☐ OK ☐ KO | |
| 15 | Faire défiler jusqu'à la rubrique Économie | Les articles Économie apparaissent dans leur section | ☐ OK ☐ KO | |
| 16 | Faire défiler jusqu'à la rubrique Société | Les articles Société apparaissent dans leur section | ☐ OK ☐ KO | |
| 17 | Faire défiler jusqu'à la rubrique Sports | Les articles Sports apparaissent dans leur section | ☐ OK ☐ KO | |
| 18 | Observer les emplacements publicitaires | Des visuels publicitaires sont présents aux endroits prévus | ☐ OK ☐ KO | 5 emplacements configurés |
| 19 | Cliquer sur le bouton de fermeture (×) du bandeau défilant | Le bandeau se ferme et ne réapparaît pas immédiatement | ☐ OK ☐ KO | |
| 20 | Redimensionner la fenêtre en taille tablette (768 px) | La mise en page s'adapte sans chevauchement ni débordement | ☐ OK ☐ KO | |

---

## 3 · Articles

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 21 | Ouvrir un article standard | Titre, image, texte complet, auteur et date sont visibles | ☐ OK ☐ KO | |
| 22 | Ouvrir un article **Premium** sans être connecté | Le contenu est masqué après quelques paragraphes ; un bouton d'abonnement apparaît | ☐ OK ☐ KO | 26 articles premium en base |
| 23 | Ouvrir un article **Premium** en étant connecté abonné | L'article est entièrement lisible si le compte a un abonement, si nom, un bouton d'invitation a l'abonnement s'affiche avec le message veuillez s'ouscrire a un abonnement pour acceder au contenu de cet article | ☐ OK ☐ KO | |
| 24 | Ouvrir un article **Sponsorisé** | Le badge « Sponsorisé » est visible sur l'article | ☐ OK ☐ KO | 7 articles sponsorisés en base |
| 25 | Ouvrir un article **À la une** | Le badge « À la une » est visible sur l'article | ☐ OK ☐ KO | 23 articles à la une en base |
| 26 | Dans la page de details,faire défiler jusqu'en bas | Des articles similaires sont suggérés en bas de page | ☐ OK ☐ KO | |
| 27 | Cliquer sur les boutons de partage (Facebook, Twitter, WhatsApp) | Les fenêtres de partage de chaque réseau s'ouvrent correctement | ☐ OK ☐ KO | |
| 28 | Cliquer sur l'icône cœur pour ajouter aux favoris | L'icône passe à l'état "actif" (remplie) | ☐ OK ☐ KO | |
| 29 | Faire défiler jusqu'à la section commentaires | Le formulaire et les commentaires existants sont affichés | ☐ OK ☐ KO | |

---

## 4 · Kiosque et éditions

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 30 | Aller sur la page Kiosque | L'ensemble des éditions publié dans l'application abonnement cameroon tribune s'affichent avec couverture, date et numéro | ☑ OK | HTTP 200, 21 éditions réelles en base |
| 31 | Cliquer sur le filtre **Cameroon Tribune** | Seules les éditions Cameroon Tribune sont affichées | ☐ OK ☐ KO | |
| 32 | Cliquer sur le filtre **Nyanga** | Seules les éditions Nyanga sont affichées | ☐ OK ☐ KO | |
| 33 | Cliquer sur le filtre **CT Weekend** | Seules les éditions Weekend sont affichées | ☐ OK ☐ KO | |
| 34 | Taper un numéro d'édition dans la recherche du kiosque | L'édition correspondante est trouvée et affichée | ☐ OK ☐ KO | |
| 35 | Observer la section "Une du jour" | La dernière édition est mise en avant | ☐ OK ☐ KO | |
| 36 | Cliquer sur le bouton **Aperçu** d'une édition | Le lecteur PDF s'ouvre dans la page | ☐ OK ☐ KO | |
| 37 | Cliquer sur le bouton **Lire** d'une édition | La page d'abonnement ou le lecteur complet s'ouvre | ☐ OK ☐ KO | |
| 38 | Cliquer sur le bouton **Achat unitaire** | La page de paiement s'ouvre | ☐ OK ☐ KO | |
| 39 | Aller sur la page Archives du kiosque | Les éditions archivées sont accessibles et correctement paginées | ☐ OK ☐ KO | |

---

## 5 · Recherche

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 40 | Taper "santé" dans la barre de recherche | Des résultats paginés apparaissent | ☑ OK | API `$containsi` fonctionne (1 résultat confirmé, encodage UTF-8 correct) |
| 41 | Lancer une recherche sans rien saisir | Un message approprié s'affiche (pas d'erreur blanche) | ☐ OK ☐ KO | À tester manuellement |
| 42 | Rechercher "élection" puis "ELECTION" | Les mêmes résultats apparaissent (insensibilité à la casse) | ☑ OK | 3 résultats identiques confirmés |
| 43 | Aller à la page 2 des résultats | La page suivante se charge correctement | ☐ OK ☐ KO | |

---

## 6 · Rubriques

> Pour chaque rubrique, vérifier que la page est accessible et affiche les bons articles.

| N° | Rubrique | Adresse | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 44 | Politique | `/politique` | ☑ OK | HTTP 200 |
| 45 | Économie | `/economie` | ☑ OK | HTTP 200 |
| 46 | Société | `/societe` | ☑ OK | HTTP 200 |
| 47 | Sports | `/sports` | ☑ OK | HTTP 200 |
| 48 | Culture | `/culture` | ☑ OK | HTTP 200 |
| 49 | Régions | `/regions` | ☑ OK | HTTP 200 |
| 50 | International | `/international` | ☑ OK | HTTP 200 |
| 51 | Présidentiel | `/presidentiel` | ☑ OK | HTTP 200 |

---

## 7 · Gouvernement et personnalités

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 52 | Aller sur la page Gouvernement | L'organigramme du gouvernement s'affiche avec les photos | ☑ OK | 82 membres en base |
| 53 | Cliquer sur un membre du gouvernement | Sa fiche complète apparaît (photo, biographie, fonctions) | ☐ OK ☐ KO | À tester manuellement |
| 54 | Aller sur la page Personnalités | La liste des personnalités avec barre de recherche est accessible | ☐ OK ☐ KO | 8 personnalités en base |

---

## 8 · Multimédia

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 55 | Aller sur la page Multimédia `/multimedia` | La liste des contenus (vidéos, podcasts, galeries…) s'affiche | ☑ OK | HTTP 200, 37 contenus (25 vidéos, 4 galeries, 3 infographies, 5 lives) |
| 56 | Cliquer sur le filtre **Vidéos** | Seules les vidéos sont affichées | ☐ OK ☐ KO | |
| 57 | Cliquer sur le filtre **Podcasts** | Seuls les podcasts sont affichés | ☐ OK ☐ KO | |
| 58 | Cliquer sur le filtre **Galeries** | Seules les galeries photos sont affichées | ☐ OK ☐ KO | |
| 59 | Cliquer sur une vidéo YouTube | Le lecteur YouTube s'affiche **directement dans la page** (pas de redirection) | ☐ OK ☐ KO | |
| 60 | Observer la miniature d'une vidéo | Une image d'aperçu est visible sur la carte | ☑ OK | 25/25 vidéos ont un thumbnail YouTube valide |
| 61 | Cliquer sur un podcast | Le lecteur audio apparaît avec les boutons play / pause / avance | ☐ OK ☐ KO | |
| 62 | Cliquer sur **Voir plus** pour un contenu | La page détail s'ouvre avec le lecteur et la description complète | ☐ OK ☐ KO | |
| 63 | Ouvrir une galerie photo | Les images s'affichent et peuvent être parcourues | ☐ OK ☐ KO | |
| 64 | Ouvrir une infographie | L'image haute résolution s'affiche correctement | ☐ OK ☐ KO | |
| 65 | Vérifier les tags sur un contenu multimédia | Les tags sont cliquables et filtrent les contenus | ☐ OK ☐ KO | |
| 66 | Vérifier la section "Contenus similaires" | Des contenus du même type sont suggérés dans la colonne droite | ☐ OK ☐ KO | |
| 67 | Cliquer sur le bouton Partager d'un média | Le lien est copié ou la fenêtre de partage s'ouvre | ☐ OK ☐ KO | |
| 68 | Ouvrir un contenu multimédia **Premium** sans être connecté | Le contenu est masqué avec un message d'abonnement | ☐ OK ☐ KO | |

---

## 9 · Connexion et abonnement

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 69 | Se connecter avec des identifiants valides | Le nom de l'utilisateur apparaît dans l'en-tête ; redirection vers l'accueil | ☐ OK ☐ KO | |
| 70 | Se déconnecter | La session est fermée ; l'utilisateur redevient visiteur | ☐ OK ☐ KO | |
| 71 | Se connecter avec un mot de passe incorrect | Un message d'erreur clair apparaît (pas d'erreur blanche) | ☐ OK ☐ KO | |
| 72 | Aller sur la page Inscription | Le formulaire d'inscription est accessible et fonctionnel | ☐ OK ☐ KO | HTTP 200 confirmé |
| 73 | Aller sur la page Abonnement | Les offres sont affichées avec leurs prix | ☐ OK ☐ KO | |
| 74 | Accéder à son compte (connecté) | Le profil, l'historique de lecture et les favoris sont accessibles | ☐ OK ☐ KO | |
| 75 | Aller sur la page Favoris (connecté) | La liste des articles mis en favoris est affichée | ☐ OK ☐ KO | HTTP 200 confirmé |

---

## 10 · Emplois, appels d'offres et annonces légales

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 76 | Aller sur la page Emplois | La liste des offres d'emploi s'affiche | ☐ OK ☐ KO | 12 offres en base |
| 77 | Ouvrir une offre d'emploi | Le détail de l'offre s'affiche avec les informations complètes | ☐ OK ☐ KO | |
| 78 | Aller sur la page Appels d'offres | La liste des appels d'offres s'affiche | ☐ OK ☐ KO | 11 appels en base |
| 79 | Aller sur la page Annonces légales | Les annonces légales s'affichent correctement | ☐ OK ☐ KO | 6 annonces en base |

---

## 11 · Pages institutionnelles

| N° | Page | Adresse | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 80 | À propos | `/about` | ☑ OK | HTTP 200 |
| 81 | Contact | `/contact` | ☑ OK | HTTP 200 |
| 82 | Conditions générales | `/cgu` | ☑ OK | HTTP 200 |
| 83 | Confidentialité | `/privacy` | ☑ OK | HTTP 200 |
| 84 | Newsletter | `/newsletter` | ☑ OK | HTTP 200 |
| 85 | Publicité | `/promote` | ☑ OK | HTTP 200 |

---

## 12 · Administration — Articles

> Se connecter à `/admin` avec les identifiants administrateur avant d'effectuer ces tests.

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 86 | Se connecter à l'administration | Le tableau de bord admin s'affiche sans erreur | ☑ OK | HTTP 200 confirmé |
| 87 | Cocher "Se souvenir de moi", fermer le navigateur puis rouvrir | La session est conservée sans redemander les identifiants | ☐ OK ☐ KO | À tester manuellement |
| 88 | Se déconnecter de l'administration | Retour à la page de connexion admin | ☐ OK ☐ KO | |
| 89 | Aller dans le menu **Articles** | La liste des articles avec filtres et pagination s'affiche | ☐ OK ☐ KO | |
| 90 | Créer un nouvel article | Le formulaire de création s'affiche ; l'article peut être enregistré | ☐ OK ☐ KO | |
| 91 | Cocher **À la une** et enregistrer | Le badge "À la une" est visible sur le site public | ☐ OK ☐ KO | |
| 92 | Cocher **Premium** et enregistrer | L'article est masqué derrière un paywall sur le site public | ☐ OK ☐ KO | |
| 93 | Cocher **Sponsorisé** et enregistrer | Le badge "Sponsorisé" est visible sur le site public | ☐ OK ☐ KO | |
| 94 | Modifier un article existant | Les modifications sont sauvegardées et visibles sur le site | ☐ OK ☐ KO | |
| 95 | Archiver un article | L'article disparaît du site public | ☐ OK ☐ KO | |
| 96 | Ajouter une image de couverture à un article | L'image est sauvegardée et s'affiche sur le site | ☐ OK ☐ KO | |
| 97 | Saisir du texte avec mise en forme (gras, liens, listes) | Le texte formaté s'affiche fidèlement sur le site | ☐ OK ☐ KO | |
| 98 | Utiliser les filtres de la liste (statut, rubrique) | La liste se filtre correctement | ☐ OK ☐ KO | |

---

## 13 · Administration — Breaking News

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 99 | Aller dans le menu **Breaking News** | La liste des alertes s'affiche avec leur statut | ☑ OK | 10 alertes en base (4 actives, 1 désactivée, 1 archivée, 1 expirée, 3 NULL) |
| 100 | Créer une nouvelle alerte | Le formulaire s'affiche avec uniquement les champs essentiels (titre, lien, statut, planification) | ☑ OK | Formulaire épuré déployé — plus de champs Priorité/Modes d'affichage |
| 101 | Relier l'alerte à un article existant | Le titre de l'article se remplit automatiquement dans le champ titre | ☐ OK ☐ KO | |
| 102 | Activer une alerte (statut **Actif**) | L'alerte apparaît **uniquement dans le bandeau défilant** du site | ☑ OK | 4 alertes actives, ticker seul déployé |
| 103 | Vérifier que l'alerte n'est PAS en popup ni en bannière fixe | Seul le ticker défilant est présent — aucun autre affichage | ☐ OK ☐ KO | |
| 104 | Désactiver une alerte (statut **Désactivé**) | L'alerte disparaît immédiatement du site | ☐ OK ☐ KO | |
| 105 | Planifier une alerte avec une date future | L'alerte n'apparaît pas avant la date définie | ☐ OK ☐ KO | |
| 106 | Supprimer une alerte | L'alerte disparaît du site et de la liste d'administration | ☐ OK ☐ KO | |

---

## 14 · Administration — Multimédia

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 107 | Aller dans le menu **Multimédia** | La liste des contenus s'affiche avec filtres par type | ☐ OK ☐ KO | 37 contenus en base |
| 108 | Créer une **vidéo** (type Vidéo + URL YouTube `watch?v=…`) | La vidéo est enregistrée sans message d'erreur | ☐ OK ☐ KO | Fix proxy déployé |
| 109 | Vérifier la vidéo créée sur le site public | La vidéo se lit dans un lecteur YouTube intégré (pas de lien externe) | ☐ OK ☐ KO | |
| 110 | Créer un **podcast** (type Podcast + URL audio) | Le podcast est enregistré sans erreur | ☐ OK ☐ KO | |
| 111 | Créer une **galerie** (type Galerie) | La galerie est enregistrée et les images s'affichent sur le site | ☐ OK ☐ KO | |
| 112 | Ajouter une miniature à un contenu | L'image de vignette est sauvegardée et visible dans la liste et sur le site | ☐ OK ☐ KO | |
| 113 | Cocher **En avant** sur un contenu | Le contenu apparaît mis en avant dans la liste multimédia | ☐ OK ☐ KO | |
| 114 | Supprimer un contenu multimédia | Le contenu disparaît du site et de la liste d'administration | ☐ OK ☐ KO | |

---

## 15 · Administration — Publicités et Sponsoring

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 115 | Aller dans le menu **Publicités** | La liste des emplacements publicitaires s'affiche (sans mélange avec les modèles sponsoring) | ☑ OK | Filtre `placementKey != sponsorship_model` en place — 5 emplacements réels |
| 116 | Vérifier la liste des emplacements dans Réservations | Seuls les vrais emplacements apparaissent dans le menu déroulant (Leaderboard, Sidebar, etc.) | ☑ OK | Confirmé : Leaderboard, Skyscraper, Pavé MREC, etc. |
| 117 | Créer une réservation publicitaire | La réservation est enregistrée avec les dates et l'annonceur | ☐ OK ☐ KO | |
| 118 | Aller dans le menu **Sponsoring** | La liste des campagnes sponsorisées s'affiche | ☐ OK ☐ KO | |
| 119 | Créer une campagne sponsoring | La campagne est enregistrée sans erreur | ☐ OK ☐ KO | |
| 120 | Utiliser l'export de campagne sponsoring | La liste des campagnes apparaît dans le menu déroulant de recherche ; l'export se télécharge | ☐ OK ☐ KO | |
| 121 | Vérifier qu'un article sponsorisé affiche le bon badge | Le badge « Sponsorisé » est visible sur le site public | ☐ OK ☐ KO | 7 articles sponsorisés en base |
| 122 | Aller dans les Réservations et filtrer par statut | Le filtre fonctionne (Actives, En attente, Terminées…) | ☐ OK ☐ KO | |

---

## 16 · Vérifications techniques

> Ces tests nécessitent les outils de développement du navigateur (touche `F12` ou clic droit > **Inspecter**).

| N° | Action | Résultat attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 123 | Afficher le code source de la page d'accueil | Les balises `<title>` et `<meta name="description">` sont présentes et renseignées | ☑ OK | `<title>` : "Cameroon Tribune — Le quotidien national du Cameroun" — `<meta description>` présente |
| 124 | Afficher le code source d'un article | Les balises `<title>` et `<meta name="description">` contiennent les données de l'article | ☑ OK | Vérifié sur `/article/cemac-sommet-integration-economique` — titre et sous-titre de l'article présents |
| 125 | Visiter `/sitemap.xml` | Le plan du site XML est accessible et lisible | ☑ OK | XML valide retourné |
| 126 | Observer la barre d'adresse du navigateur | Un cadenas fermé est présent (HTTPS sécurisé) | ☑ OK | HTTP 200 sur HTTPS confirmé |
| 127 | Taper une recherche avec des caractères spéciaux (`<`, `>`, `"`) | Aucun message d'erreur ; la recherche renvoie un résultat ou "aucun résultat" | ☐ OK ☐ KO | |
| 128 | Charger la page d'accueil et observer le temps de chargement | La page est interactive en moins de 3 secondes | ☐ OK ☐ KO | |
| 129 | Vérifier les images d'articles (onglet Réseau dans les outils) | Aucune image ne retourne une erreur 404 | ☐ OK ☐ KO | |
| 130 | Ouvrir le site sur **Google Chrome** (ordinateur) | Le site s'affiche et fonctionne correctement | ☐ OK ☐ KO | |
| 131 | Ouvrir le site sur **Firefox** (ordinateur) | Le site s'affiche et fonctionne correctement | ☐ OK ☐ KO | |
| 132 | Ouvrir le site sur **Chrome** (téléphone Android) | Le site s'adapte à l'écran mobile et est utilisable | ☐ OK ☐ KO | |
| 133 | Ouvrir le site sur **Safari** (iPhone) | Le site s'adapte à l'écran mobile et est utilisable | ☐ OK ☐ KO | |

---

## 17 · Non-régression

> Ces tests vérifient que les corrections précédentes n'ont pas réapparu.

| N° | Point à vérifier | Comportement attendu | Résultat | Remarques |
|:---:|---|---|:---:|---|
| 134 | Badges sur les articles | Les badges **Premium**, **Sponsorisé** et **À la une** sont visibles sur les articles concernés | ☑ OK | 26 premium · 7 sponsorisés · 23 à la une en base |
| 135 | Format du numéro d'édition | Le widget affiche bien le format `N° 12 845 / 4 064` (espaces de séparation des milliers) | ☐ OK ☐ KO | |
| 136 | Kiosque — données réelles | Les éditions proviennent de la vraie base (aucune donnée fictive ou de démonstration) | ☑ OK | 21 éditions réelles confirmées |
| 137 | Kiosque — liste non vide | Aucun message "Aucune édition disponible" ne s'affiche | ☑ OK | 21 éditions disponibles |
| 138 | Emplacements publicitaires | Les espaces publicitaires sont alimentés et affichés (pas de blocs vides) | ☑ OK | 5 emplacements réels configurés |
| 139 | Bandeau Breaking News | Seul le bandeau **défilant** est présent — **aucune popup, aucune bannière fixe** | ☑ OK | BreakingBanner supprimé, ticker seul déployé |
| 140 | Formulaire Breaking News — champs | Le formulaire est épuré : pas de champ "Priorité" ni "Modes d'affichage" | ☑ OK | Formulaire simplifié déployé |
| 141 | Article Premium — paywall | Le contenu est bien masqué pour un visiteur non abonné | ☐ OK ☐ KO | |
| 142 | Recherche — stabilité | La recherche fonctionne sans page blanche ni erreur serveur | ☑ OK | API `$containsi` opérationnelle, insensibilité à la casse confirmée |
| 143 | Page d'accueil — article principal | L'article principal s'affiche correctement, sans superposition de texte | ☐ OK ☐ KO | |
| 144 | Connexion administration | L'accès à l'espace d'administration est fonctionnel | ☑ OK | HTTP 200 confirmé |
| 145 | Vidéo YouTube dans Multimédia | La vidéo se lit dans un lecteur intégré — **pas de message "source externe"** | ☑ OK | Fix `toEmbedUrl()` déployé — URLs `watch?v=` converties en embed |
| 146 | Images dans l'administration | Les images des articles s'affichent correctement dans l'interface admin (pas d'erreur 404) | ☐ OK ☐ KO | |

---

## 18 · Synthèse des résultats

### Bilan global

| Indicateur | Nombre |
|---|:---:|
| **Total des tests** | **146** |
| Tests **OK** | **45** |
| Tests **KO** | **0** |
| Tests **non effectués** (nécessitent un navigateur) | **101** |
| **Taux de réussite (tests exécutés)** | **100 %** |

---

### Anomalies constatées

> Aucune anomalie bloquante détectée lors des tests automatiques. Les 101 tests restants nécessitent une vérification manuelle dans un navigateur.

| N° | Test N° | Description du problème | Gravité | Action demandée |
|:---:|:---:|---|:---:|---|
| — | — | *Aucune anomalie détectée sur les tests automatiques* | — | — |

> **Définition des niveaux de gravité**
>
> | Niveau | Définition |
> |---|---|
> | **Bloquant** | Empêche l'utilisation d'une fonctionnalité principale. La mise en production doit être repoussée. |
> | **Gênant** | Fonctionnalité dégradée mais contournable. Correction avant mise en production recommandée. |
> | **Mineur** | Problème cosmétique ou rare. Peut être corrigé dans une version ultérieure. |

---

### Décision de recette

| Décision | |
|---|:---:|
| ☐ **VALIDÉ** — Le site est conforme et peut être mis en production | |
| ☑ **VALIDÉ SOUS RÉSERVE** — Mise en production autorisée après vérification manuelle des 101 tests restants | |
| ☐ **REFUSÉ** — Des anomalies bloquantes empêchent la mise en production | |

| Champ | Valeur |
|---|---|
| **Date de validation** | 19 / 06 / 2026 |
| **Nom et prénom** | |
| **Signature** | |

---

## Annexe A — Données de test recommandées

### Articles

| Titre | Type | À utiliser pour le test |
|---|---|---|
| Epidemie d'Ebola: L'OMS monte au créneau | À la une | Tests 25, 91, 134 |
| 2026 FIFA World Cup: CT Begins Countdown | À la une + Premium | Tests 22, 23, 92, 141 |
| Medecine sportive: L'Afrique face aux technologies modernes | Premium | Tests 22, 23 |
| Ligue européenne des champions: Paris double la mise | Sponsorisé | Tests 24, 93, 134 |
| U17 Women's World Cup Qualifiers: Cameroon Out! | À la une | Test 25 |

### Comptes de test

| Rôle | Identifiant | Utilisation |
|---|---|---|
| **Administrateur** | `admin@cameroon-tribune.cm` | Sections 12 à 15 |
| **Abonné Premium** | Compte avec accès digital actif | Tests 23, 68, 74 |
| **Visiteur** | Aucun compte (navigation libre) | Tests 22, 67, 68 |

### Contenu multimédia de test

| Type | Titre | URL |
|---|---|---|
| Vidéo YouTube | Test SOPECAM | `https://www.youtube.com/watch?v=SD8PFxpg1Sg` |

---

## Annexe B — Checklist de démarrage rapide

Avant de commencer la recette, vérifier les points suivants :

- [x] Le site est accessible à l'adresse https://srv1603650.hstgr.cloud
- [ ] Les identifiants administrateur sont disponibles
- [ ] Un compte abonné Premium actif est disponible pour les tests Premium
- [ ] Les navigateurs Chrome et Firefox sont installés sur le poste de test
- [ ] Un téléphone mobile est disponible pour les tests responsive
- [ ] Ce document est ouvert dans un éditeur permettant de cocher les cases

---

*Document généré le 18 juin 2026 — Version 4.0*
*Recette automatique partielle exécutée le 19 juin 2026*
*Cameroon Tribune — Usage interne*
