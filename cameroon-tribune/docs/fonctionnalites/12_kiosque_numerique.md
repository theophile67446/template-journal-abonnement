# Fonctionnalite : Kiosque numerique

## 1. Identification
- Nom: Kiosque numerique
- Role principal: consultation de l'edition PDF et mise en avant du journal numerique
- Objectif: reproduire l'experience de lecture de l'edition du jour tout en ouvrant un parcours de conversion vers l'abonnement ou l'achat unitaire

## 2. Perimetre actuel
Le kiosque repose aujourd'hui sur deux points d'entree:
- `/kiosque` pour la vitrine principale du produit PDF;
- `/kiosque/archives` pour le parcours historique des editions PDF.

Le lecteur s'ouvre via le composant `KiosqueReader`.

## 3. Parcours actuel sur `/kiosque`
1. L'utilisateur arrive sur la page kiosque.
2. Il consulte l'edition du jour, les cartes d'editions recentes et les blocs de valorisation du produit.
3. Il ouvre une edition dans le lecteur modal.
4. Il peut soit poursuivre en mode apercu, soit basculer vers l'abonnement, soit lancer un achat unitaire.

## 4. Lecteur integre
Le lecteur modal permet:
- l'ouverture d'une edition;
- la navigation page par page;
- une experience de consultation plein ecran / overlay;
- un verrou apres quelques pages si l'acces local n'est pas considere comme abonne.

Important:
- le verrou est actuellement pilote par une variable locale `isSubscribed`;
- sur `/kiosque`, cette valeur est encore definie cote front;
- sur `/kiosque/archives`, le lecteur est ouvert dans un contexte plus permissif.

## 5. Connexions avec les autres modules
- les CTA de conversion renvoient vers `/subscription`;
- l'achat unitaire utilise le parametre `?unit=true`;
- des widgets de homepage et des liens de navigation renvoient vers le kiosque;
- l'espace personnel presente un onglet `Mon Kiosque`, mais sans synchronisation serveur reelle.

## 6. Etat technique reel
- Le catalogue d'editions provient d'un dataset local (`kiosqueData.ts`).
- Le lecteur est un composant front et non un viewer branche a une bibliotheque PDF distante.
- Certaines actions secondaires restent surtout demonstratives:
  - telechargement;
  - bascules d'acces;
  - certaines promesses d'archives ou de bibliotheque personnelle.

## 7. Forces actuelles
- Bonne mise en scene de l'edition du jour.
- Parcours clair entre decouverte, apercu et conversion.
- Design coherent avec le positionnement premium du site.
- Presence d'un vrai pont entre lecture PDF, abonnement et archives.

## 8. Limites a connaitre
- Pas de source unique de droits d'acces.
- Pas de telechargement PDF reel branche a des assets distants.
- Pas de persistance serveur des editions achetees ou debloquees.
- Le volume d'archives promis par le discours produit depasse encore le dataset reel disponible en front.

## 9. Recommandations
- Priorite 1: conserver dans la doc la distinction entre vitrine kiosque et implementation reelle.
- Priorite 2: harmoniser les droits d'acces entre kiosque, archives PDF et espace personnel.
- Priorite 3: brancher les vrais assets PDF avant de promettre telechargement ou bibliotheque synchronisee.

## 10. Synthese operationnelle
Le kiosque est deja un module premium convaincant cote interface. Il doit cependant encore etre considere comme une experience front avancee, pas comme un service PDF totalement branche et securise.
