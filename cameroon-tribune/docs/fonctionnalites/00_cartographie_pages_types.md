# Cartographie globale des pages types du site

## 1. Objectif du document
Ce document decrit les pages actuellement exposees dans le front Cameroon Tribune:
- leur role metier;
- les routes canoniques et alias utiles;
- le mode de fonctionnement reel cote interface.

Il sert de reference a maintenir a jour a chaque ajout, retrait ou renommage de route.

## 2. Cadre de lecture
- Le site fonctionne comme une SPA React avec routage Wouter.
- Les pages principales reutilisent une ossature commune: `Header`, contenu principal, `Footer`.
- Une partie importante des donnees est encore locale ou mockee. La doc decrit donc l'etat reel du front, pas une cible backend.
- Les routes dynamiques detail (`:id`, `:slug`) completent les pages d'index sans toujours disposer d'un equivalent CMS branche.

## 3. Inventaire des pages types

| Type de page | Routes | Role principal | Fonctionnalites principales | Mode de fonctionnement actuel |
|---|---|---|---|---|
| Accueil principal | `/` | Porte d'entree editoriale | Hero, en continu, blocs thematiques, CTA abonnement, widgets kiosque, publicite | Composition editoriale multi-zones avec navigation interne vers rubriques, articles et services |
| Accueil alternatif | `/accueil-2` | Variante de homepage | Priorisation differente des contenus, mise en avant premium et multimedia | Meme finalite que l'accueil principal avec un layout et un rythme differents |
| Rubriques | `/politique`, `/economie`, `/societe`, `/regions`, `/international`, `/sports`, `/culture`, `/presidentiel`, `/rubrique` | Navigation par univers editorial | Vue rubrique, hero, listes d'articles, filtres et variations de rendu | Configuration adaptee a la route active puis filtrage cote client |
| Article | `/article/:slug?` | Lecture detaillee | Lecture longue, partage, favoris, mode lecture, recommandations, paywall partiel | Resolution d'un article depuis les donnees locales; blocage partiel si contenu premium et lecteur non abonne |
| Multimedia | `/multimedia` | Hub audio et video | Onglets videos/podcasts, player audio, blocs immersifs | Donnees locales et interactions client-side autour des contenus media |
| CT Verifie | `/fact-check` | Fact-checking et signalement | Recherche, filtres par verdict, fiches de verification, signalement de rumeurs | Catalogue mocke filtre cote client |
| Personnalites - index | `/personnalites` | Base de reference des personnalites | Recherche, filtres sectoriels, tri, profils mis en avant | Exploration d'un annuaire connecte a l'actualite et aux fiches detail |
| Personnalite - detail | `/personnalites/:id`, `/personnalite/:id` | Profil detaille d'un acteur public | Bio, parcours, articles lies, documents, reseau, historique des fonctions | Resolution locale par identifiant avec enrichissements editoriaux selon le profil |
| Gouvernement | `/gouvernement` | Suivi structure de l'executif | Vue actuelle par blocs, timeline, comparatif de remaniements, liens vers les profils | Page autonome basee sur des entites locales structurees (personnes, fonctions, mandats, evenements) |
| Grands evenements | `/grands-evenements` | Dossiers editoriaux premium | Mises en avant, narration evenementielle, recirculation | Page editoriale composee de blocs et cartes thematiques |
| Archives editoriales | `/archives`, `/archives/:id` | Memoire editoriale et patrimoniale | Vue d'ensemble, parcours de fiches d'archives, detail d'une archive | Navigation locale dans un corpus editorial historique |
| Kiosque numerique | `/kiosque` | Lecture des editions PDF du jour | Une du jour, editions recentes, ouverture du lecteur, achat unitaire, upsell abonnement | Catalogue local d'editions avec ouverture d'un lecteur modal |
| Archives PDF du kiosque | `/kiosque/archives` | Consultation des editions PDF historiques | Recherche, filtres temporels, ouverture du lecteur d'edition | Parcours complementaire au kiosque centre sur les editions archivees |
| Abonnement | `/subscription`, `/abonnement` | Conversion payante | Choix d'offre, duree, creation de compte, paiement, confirmation | Wizard front en etapes avec simulation de transaction et messages de confirmation |
| Authentification | `/connexion`, `/inscription` | Acces au compte | Connexion, inscription, mot de passe oublie, vues de succes | Etats d'interface pilotes par React sans backend de session branche |
| Espace utilisateur | `/account` | Gestion du profil lecteur | Tableau de bord, kiosque perso, abonnement, historique, notifications, securite, factures | Navigation par onglets sur donnees locales |
| Favoris | `/favorites` | Bibliotheque personnelle | Sauvegarde, filtres, recherche, suppression unitaire ou multiple | S'appuie sur le hook de favoris cote client |
| Recherche globale | `/recherche` | Decouverte transversale | Champ principal, suggestions, filtres, tri, pagination | Moteur de recherche local sur plusieurs types de contenus |
| Contact | `/contact` | Support et relation institutionnelle | Formulaire multi-services, FAQ, coordonnees, reseaux | Orientation vers le bon point de contact |
| Publicite | `/publicite` | Conversion B2B annonceur | Formats, inventaire, simulation, prise de contact | Parcours commercial front avec donnees de presentation |
| Annonces legales | `/annonces-legales` | Service juridique premium | Recherche, filtres, listings, valorisation des formules | Catalogue local de publications legales |
| Emplois | `/emplois`, `/emplois/:id` | Hub RH | Recherche, filtres, listing, detail d'offre, CTA recruteur | Job board local avec detail de poste |
| Appels d'offres | `/appels-offres` | Veille business | Recherche, statuts, filtres, cartes d'opportunites | Catalogue local filtre cote client |
| Espace recruteur | `/recruteur` | Point d'entree entreprises | Presentation de l'offre recruteur, redirection vers les parcours utiles | Page de service complementaire aux pages Emplois |
| Statistiques | `/statistics` | Lecture analytique | KPI, graphiques, top contenus, repartitions | Dashboard front base sur des donnees simulees |
| Pages institutionnelles | `/about`, `/newsletter`, `/mobile`, `/legal`, `/privacy`, `/cookies`, `/partenariats`, `/publications`, `/cgu`, `/conditions-abonnement`, `/sitemap` | Information corporate et legale | Textes de reference, navigation support, pages d'aide | Pages statiques ou semi-statiques alimentees par `institutionalPages.tsx` |
| 404 et fallback | `/404` et route finale | Recuperation de navigation | Message d'erreur, retour accueil, relance recherche | Capture des URLs invalides et proposition de rebond |

## 4. Lecture par familles

### A. Pages editoriales coeur
- `/`, `/accueil-2`, les rubriques, `/article/:slug?`
- Objectif: lecture, recirculation, exposition de la marque editoriale

### B. Pages de reference et differenciation
- `/personnalites`, `/personnalites/:id`, `/gouvernement`, `/grands-evenements`, `/fact-check`, `/multimedia`, `/archives`, `/statistics`
- Objectif: renforcer la profondeur editoriale et la valeur percue du produit

### C. Pages de conversion et monetisation
- `/subscription`, `/kiosque`, `/kiosque/archives`, `/publicite`, `/annonces-legales`, `/emplois`, `/appels-offres`, `/recruteur`
- Objectif: abonnement, achat, leads B2B et services premium

### D. Pages de service utilisateur
- `/connexion`, `/inscription`, `/account`, `/favorites`, `/recherche`, `/contact`
- Objectif: autonomie, support, retention et confort d'usage

### E. Pages institutionnelles et legales
- `/about`, `/newsletter`, `/mobile`, `/legal`, `/privacy`, `/cookies`, `/partenariats`, `/publications`, `/cgu`, `/conditions-abonnement`, `/sitemap`
- Objectif: confiance, transparence, aide a la navigation

## 5. Parcours type

### Parcours 1: lecteur d'actualite
1. Arrive sur `/` ou une rubrique.
2. Ouvre un article.
3. Rencontre un paywall si le contenu est premium.
4. Bascule vers `/subscription` ou continue sa lecture via des contenus libres.

### Parcours 2: lecteur PDF / kiosque
1. Arrive sur `/kiosque`.
2. Ouvre une edition ou lance un achat unitaire.
3. Consulte le lecteur integre.
4. Prolonge eventuellement via `/kiosque/archives` ou `/subscription`.

### Parcours 3: lecteur de reference
1. Cherche une personnalite ou un poste public.
2. Ouvre une fiche `/personnalites/:id`.
3. Navigue vers `/gouvernement` ou vers les contenus lies.
4. Revient vers les articles ou vers les archives.

### Parcours 4: professionnel / entreprise
1. Ouvre `/publicite`, `/recruteur`, `/emplois` ou `/appels-offres`.
2. Filtre ou consulte l'offre la plus pertinente.
3. Passe par un formulaire, un CTA de contact ou un detail d'annonce.
4. Poursuit vers le support ou un canal de conversion.

## 6. Points de vigilance
- Garder un seul chemin canonique par fonctionnalite dans les contenus visibles, meme si certains alias de route subsistent.
- Mettre a jour ce document des qu'une nouvelle route produit est ajoutee.
- Eviter dans la doc toute mention d'un backend, d'une session ou d'un paiement reel tant que le front n'est pas branche.
- Faire evoluer les detail routes dynamiques avec leur source de donnees pour limiter les ecarts entre design et profondeur de contenu.

## 7. Statut
- Document aligne sur le routage expose actuellement dans `client/src/App.tsx`.
- Derniere mise a jour a effectuer a chaque modification du plan du site ou d'un module majeur.
