# Fonctionnalite : Systeme de navigation global

## 1. Identification
- Nom: Systeme de navigation global
- Role principal: orientation, recirculation et acces permanent aux services prioritaires
- Objectif: donner un acces clair aux rubriques editoriales, aux modules differenciants et aux parcours de conversion

## 2. Perimetre actuel
La navigation principale est portee par `Header.tsx` et repose sur un header a trois niveaux:
- niveau 1: barre utilitaire avec date, meteo statique, switch FR/EN et acces compte;
- niveau 2: logo + emplacement publicitaire masthead;
- niveau 3: barre de navigation sticky avec rubriques, recherche, favoris et CTA abonnement.

Le composant est present sur la quasi-totalite des pages du site.

## 3. Architecture fonctionnelle actuelle

### Navigation desktop
- Rubriques principales exposees en direct:
  - `ACCUEIL`
  - `POLITIQUE`
  - `ECONOMIE`
  - `SOCIETE`
  - `SPORTS`
  - `PERSONNALITES`
  - `CT VERIFIE`
  - `MULTIMEDIA`
- Menu `PLUS` avec sous-entrees:
  - `/regions`
  - `/international`
  - `/culture`
  - `/presidentiel`
  - `/grands-evenements`
  - `/gouvernement`
- Actions fixes a droite:
  - recherche `/recherche`
  - favoris `/favorites`
  - abonnement `/subscription`

### Navigation mobile
- Bouton menu ouvrant un drawer lateral.
- Raccourcis superieurs:
  - connexion `/connexion`
  - recherche `/recherche`
- Raccourcis de services en bas du drawer:
  - kiosque `/kiosque`
  - archives `/archives`
  - emplois `/emplois`
  - fact-check `/fact-check`

## 4. Mode de fonctionnement
1. La route courante est lue via `useLocation`.
2. La rubrique active est mise en evidence par couleur et liseres.
3. Le menu `PLUS` ouvre un sous-menu au survol ou au clic.
4. Sur mobile, le drawer couvre l'ecran avec overlay puis se ferme sur navigation.
5. La barre de navigation reste visible grace a `position: sticky`.

Important:
- le header est sticky en permanence sur la barre de navigation;
- il ne repose pas aujourd'hui sur une logique complexe de scroll transformant plusieurs etats de header.

## 5. Interactions avec le reste du site
- Routing SPA via `Link` Wouter.
- Badge dynamique de favoris via `useFavorites`.
- Emplacement publicitaire desktop/mobile integre dans le niveau central.
- CTA abonnement mis en avant sur desktop et mobile.
- Connexion accessible depuis la top bar et depuis le drawer mobile.

## 6. Forces actuelles
- Architecture claire et stable: utilitaire, marque, navigation.
- Bonne separation entre rubriques coeur et pages satellites via `PLUS`.
- Modules editoriaux distinctifs bien visibles: `PERSONNALITES`, `CT VERIFIE`, `MULTIMEDIA`.
- Parcours de conversion present en permanence via le CTA `S'ABONNER`.
- Bonne adaptation mobile avec drawer et raccourcis services.

## 7. Limites constatees
- Le switch FR/EN est purement visuel a ce stade.
- La meteo est statique.
- Les icones sociales du drawer mobile ne portent pas encore de liens explicites.
- Le menu `PLUS` reste un menu liste simple, sans apercu editorial ni sous-rubriques enrichies.

## 8. Recommandations
- Priorite 1: garder cette structure comme reference unique pour la doc et le sitemap.
- Priorite 2: si de nouvelles rubriques s'ajoutent, eviter de surcharger la barre desktop et privilegier `PLUS`.
- Priorite 3: transformer a terme le switch langue et la meteo en donnees actives seulement si le backend suit.
- Priorite 4: enrichir `PLUS` avec apercus editoriaux sans casser la lisibilite actuelle.

## 9. Synthese operationnelle
Le systeme de navigation actuel est deja coherent avec le positionnement premium du site: il expose les rubriques essentielles, les modules differenciants et les parcours business sans noyer l'utilisateur dans une arborescence trop large.
