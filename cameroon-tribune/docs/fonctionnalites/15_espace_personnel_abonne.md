# Fonctionnalite : Espace personnel

## 1. Identification
- Nom: Espace personnel
- Role principal: centraliser les informations lecteur, les preferences et les parcours premium
- Objectif: donner un tableau de bord lisible au lecteur connecte sans dupliquer les services ailleurs

## 2. Route et perimetre
- Route principale: `/account`
- Entree complementaire: `/connexion` et `/inscription` pour les parcours d'acces

L'espace personnel est actuellement un dashboard front riche, pilote par onglets internes.

## 3. Onglets actuellement exposes
- `Tableau de bord`
- `Mon Kiosque`
- `Mon profil`
- `Abonnement`
- `Articles sauvegardes`
- `Historique de lecture`
- `Notifications`
- `Securite`
- `Factures & Paiements`

## 4. Experience actuelle
Le module permet de parcourir:
- un resume du statut lecteur;
- la presentation de l'abonnement actif;
- une bibliotheque kiosque;
- des preferences de notification;
- un historique de lecture;
- des elements de securite et de facturation.

## 5. Connexions avec les autres modules
- `/favorites` alimente le volet articles sauvegardes;
- `/subscription` sert de point d'entree pour gerer ou prolonger l'abonnement;
- le kiosque nourrit la logique de bibliotheque PDF;
- la connexion et l'inscription redirigent vers ce dashboard.

## 6. Etat technique reel
- Le dashboard compile et se parcourt cote front.
- Les donnees affichees sont principalement locales ou mockees.
- Il n'existe pas encore de session serveur, de facturation branchee ni de synchronisation fiable des droits d'acces entre toutes les pages.

## 7. Forces actuelles
- Bonne profondeur d'interface.
- Structure en onglets claire et premium.
- Presence de modules utiles pour la retention: lecture, notifications, factures, bibliotheque.

## 8. Limites a connaitre
- Les informations d'abonnement et de paiement sont demonstratives.
- Les factures et paiements ne doivent pas etre interpretes comme issus d'un systeme reel.
- La bibliotheque kiosque n'est pas encore une source de verite connectee au tunnel d'achat.

## 9. Recommandations
- Priorite 1: conserver cette page comme hub UX, mais documenter explicitement son statut front-only.
- Priorite 2: centraliser plus tard l'etat auth, abonnement et bibliotheque avant d'ajouter de nouvelles promesses fonctionnelles.
- Priorite 3: garder les libelles d'onglets comme reference documentaire tant que l'UI ne change pas.

## 10. Synthese operationnelle
L'espace personnel est deja un bon socle d'experience premium. Sa documentation doit cependant rester sobre sur les integrations metier tant qu'aucun backend client ou abonnement n'est branche.
