# Fonctionnalite : Paywall et abonnement

## 1. Identification
- Nom: Paywall et tunnel d'abonnement
- Role principal: monetisation du contenu premium et des editions PDF
- Objectif: convertir le lecteur libre en abonne ou acheteur d'une edition unitaire

## 2. Ce qui existe actuellement
Le dispositif combine deux briques:
- un paywall article sur la page `/article/:slug?`;
- un tunnel de conversion sur `/subscription` avec un alias `/abonnement`.

Le tout est operationnel cote interface, mais reste majoritairement simule cote donnees, paiement et droits d'acces.

## 3. Paywall article

### Fonctionnement actuel
1. Un article peut etre marque premium dans le dataset.
2. Si le lecteur n'est pas considere comme abonne dans l'etat local de la page, le contenu est coupe apres un apercu.
3. Un bloc de conversion apparait avec CTA vers `/subscription`.
4. Le reste de l'article demeure un mecanisme front: il ne faut donc pas le considerer comme une protection serveur.

### UX actuelle
- mise en avant du caractere premium;
- CTA vers l'abonnement;
- recirculation et suggestions de lecture;
- experience coherente avec les cartes premium ailleurs dans le site.

## 4. Tunnel d'abonnement

### Parcours actuellement implemente
Le wizard `/subscription` suit une logique en etapes:
1. choix de l'offre;
2. choix de la duree ou de la formule;
3. informations de compte;
4. choix du mode de paiement;
5. confirmation avec identifiant de transaction et redirection.

### Cas couverts
- abonnement classique;
- formule equipe;
- achat unitaire d'une edition PDF via `?unit=true`.

### Comportements visibles
- progression visuelle claire;
- recapitulatif de commande;
- choix du moyen de paiement;
- confirmation avec `transactionId`;
- redirection automatique apres succes.

## 5. Connexions avec les autres modules
- les CTA premium des articles renvoient vers `/subscription`;
- certains CTA du kiosque ouvrent `/subscription?unit=true`;
- la confirmation du tunnel renvoie visuellement vers le kiosque;
- l'espace compte `/account` expose un onglet abonnement et un historique de factures, mais sans verite serveur partagee.

## 6. Etat technique reel
- La verification d'abonnement reste locale au front.
- Le paiement est simule cote interface.
- La creation de compte dans le tunnel ne cree pas de session serveur reelle.
- Le texte premium coupe dans l'article ne doit pas etre considere comme securise.
- Il n'existe pas encore de source unique de verite pour les droits d'acces entre article, kiosque, compte et archives.

## 7. Forces actuelles
- Parcours de conversion lisible et rassurant.
- Bon niveau de detail dans le recapitulatif et la confirmation.
- Support explicite de l'achat unitaire pour le kiosque.
- Cohesion visuelle forte avec le reste du site.

## 8. Limites a connaitre
- Pas de passerelle de paiement branchee.
- Pas de webhook ni de validation serveur.
- Pas de session authentifiee persistante garantissant l'acces.
- Des ecarts peuvent subsister entre la promesse d'acces et l'ouverture reelle du contenu selon les pages.

## 9. Recommandations
- Priorite 1: documenter partout qu'il s'agit d'un flux front tant qu'aucun backend d'abonnement n'est branche.
- Priorite 2: centraliser a terme l'etat auth et abonnement avant toute extension fonctionnelle.
- Priorite 3: brancher ensuite le paiement et les droits d'acces reels.
- Priorite 4: envisager plus tard un paywall metered si la strategie d'acquisition le justifie.

## 10. Synthese operationnelle
Le parcours existe et se parcourt bien cote UX, mais il doit encore etre considere comme un socle de front premium plutot qu'un systeme complet de souscription securisee.
