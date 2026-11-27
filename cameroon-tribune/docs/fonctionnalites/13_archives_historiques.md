# Fonctionnalite : Archives editoriales et archives PDF

## 1. Identification
- Nom: Archives editoriales et archives PDF
- Role principal: donner acces a la memoire de Cameroon Tribune
- Objectif: distinguer clairement le parcours patrimonial editorial du parcours de consultation des editions PDF archivees

## 2. Deux parcours a distinguer

### A. Archives editoriales
- Routes: `/archives` et `/archives/:id`
- Finalite: explorer des archives patrimoniales, des fiches historiques et leurs details

### B. Archives PDF du kiosque
- Route: `/kiosque/archives`
- Finalite: retrouver et ouvrir des editions PDF dans le lecteur du kiosque

Cette distinction doit rester explicite dans la doc, le sitemap et les contenus UI.

## 3. Fonctionnement actuel des archives editoriales
Le module `/archives` agit aujourd'hui comme une page de memoire editoriale:
- mise en avant d'un corpus historique;
- navigation dans des cartes ou fiches d'archives;
- detail via `/archives/:id`.

Il ne faut plus le documenter comme un simple datepicker branche a une base de donnees quotidienne si ce n'est pas le cas dans le front actuel.

## 4. Fonctionnement actuel des archives PDF
Le module `/kiosque/archives` complete le kiosque:
- recherche et filtrage d'editions;
- selection d'un numero archive;
- ouverture du lecteur modal;
- continuation eventuelle vers l'abonnement ou la lecture.

## 5. Connexions avec le reste du site
- le kiosque principal renvoie vers les archives PDF;
- les archives editoriales enrichissent la promesse de memoire du media;
- la navigation et le sitemap doivent exposer ces deux familles comme complementaires, pas comme des doublons;
- les articles, personnalites et grands evenements peuvent a terme remailler ces contenus historiques.

## 6. Etat technique reel
- Les parcours restent majoritairement alimentes par des donnees locales.
- Le detail archive `/archives/:id` existe comme page dediee.
- Les archives PDF s'appuient sur le lecteur du kiosque, pas sur un systeme documentaire autonome branche a un depot distant.

## 7. Forces actuelles
- Bonne separation UX entre memoire editoriale et lecture PDF.
- Existence de deux parcours lisibles pour deux usages differents.
- Forte valeur editoriale et institutionnelle du module.

## 8. Limites a connaitre
- La profondeur documentaire reste conditionnee au dataset local disponible.
- Les volumes et promesses patrimoniales doivent rester alignes avec les donnees reellement exposees.
- Les liens entre archives, articles et personnalites peuvent encore etre renforces.

## 9. Recommandations
- Priorite 1: toujours documenter les archives en deux blocs distincts.
- Priorite 2: renforcer les passerelles de navigation entre `/archives` et `/kiosque/archives`.
- Priorite 3: brancher progressivement une indexation plus riche avant de promettre une recherche historique exhaustive.

## 10. Synthese operationnelle
Le site dispose maintenant d'un double systeme d'archives pertinent: l'un editorial et patrimonial, l'autre centre sur les editions PDF. La documentation doit conserver cette separation pour rester claire et fiable.
