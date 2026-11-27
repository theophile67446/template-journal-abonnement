# Cameroon Tribune - Notes de Design (Charte Graphique)

## Logo CDN
https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png

## Images CDN
- hero-politique: https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp
- hero-economie: https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-economie-4nueLyZZJmfjdpjgdLiBzV.webp
- hero-societe: https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-societe-YcFm6ghBBRafnyG5YPqUmX.webp
- kiosque-epaper: https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/kiosque-epaper-4bRRyzwxbSmgvnda4noJ85.webp

## Palette Officielle
- Vert Institutionnel: #0A8A43
- Vert Profond: #066833
- Rouge Tribune: #F21F26
- Rouge Profond: #C9171D
- Bleu Monde: #1FA9E1
- Jaune Highlight: #E8C21A
- Anthracite: #1D2939
- Gris Édito: #475467
- Blanc Cassé: #F8F8F5

## Proportion couleurs dans l'interface
60-70% neutres · 20-25% vert · 5-10% bleu · <5% rouge+jaune

## Attribution par rubrique
- Actualités / À la une: #0A8A43
- Présidentiel / Politique: #066833
- Économie: #0A8A43
- Société: #0A8A43
- International: #1FA9E1
- Opinion / Tribune: #C9171D
- Live / Breaking News: #F21F26
- Sports & Culture: #0A8A43

## Typographie
- H1: Inter Bold 32-40px
- H2: Inter Bold 24px
- H3: Inter SemiBold 20px
- Body: Merriweather Regular 16-18px, interlignage 1.6
- Légende: Inter Regular 12px
- Min: 14px (WCAG AA)
- Ligne idéale: 65-75 caractères (640px)

## Grille
- 12 colonnes, gouttière 24px
- Mobile: 320-767px (1 col, marges 16px)
- Tablette: 768-1023px (4-8 cols, marges 24px)
- Desktop: 1024-1439px (12 cols, container 960-1140px)
- Wide: 1440px+ (12 cols, container 1280px)

## Homepage 12 Zones
1. Header Sticky
2. Breaking News Bar (rouge fin)
3. Zone HERO (La Une) - 1 Grand + 2 secondaires (asymétrique 2/3 - 1/3)
4. Zone "En Continu" - Flux chronologique sans images
5. Espace Publicitaire 1 (Leaderboard)
6. Bloc "Politique & Présidentiel" (Vert Profond)
7. Bloc "Régions" (Carte interactive)
8. Zone Abonnement / Kiosque (Une PDF + CTA)
9. Bloc Multimédia (fond sombre)
10. Espace Publicitaire 2
11. Blocs Thématiques (Éco / Sport / Société)
12. Footer Riche

## Header 3 niveaux
- Top Bar: Date, Météo, Switch FR/EN, Connexion
- Main Bar: Logo (gauche), Pub Leaderboard (droite)
- Nav Bar: Menu 7 rubriques, CTA S'ABONNER, Recherche → STICKY

## Footer
- Fond Vert Profond #066833
- 4 colonnes: Identité, Rubriques, Services, Légal

## Cartographie des pages types (Mise a jour 2026)

### Fonctionnement global
- Application SPA React + Wouter: navigation sans rechargement complet.
- Chargement asynchrone des pages (lazy loading) avec fallback visuel de chargement.
- Header + Footer partages sur la majorite des pages.
- Donnees principalement mockees/locales (pas de backend metier branche pour le moment).

### Pages editoriales coeur

| Type de page | Routes | Fonctionnalites principales | Mode de fonctionnement |
|---|---|---|---|
| Accueil premium (12 zones) | `/` | Hero, en continu, blocs thematiques, publicite in-content, CTA abonnement/kiosque, multimedia, footer riche | Composition de sections statiques + donnees mockees + animations ScrollReveal/Stagger + liens internes vers articles/rubriques |
| Accueil alternatif | `/accueil-2` | Variante de layout editorial, priorisation differente des zones, CTA premium | Meme logique SPA, structure editoriale differente mais navigation identique |
| Rubrique dynamique | `/politique`, `/economie`, `/societe`, `/regions`, `/international`, `/sports`, `/culture`, `/presidentiel`, `/rubrique` | Banner rubrique, filtres sous-rubriques, switch vue grille/liste, article featured, sidebar | Detection de la route active puis chargement d'une configuration interne (`rubricConfigs`), filtrage client-side par state |
| Article | `/article/:slug?` | Lecture premium, paywall partiel, mode lecture (taille police/theme), favoris, partage, commentaires, articles lies | Recuperation du `slug` puis resolution dans `MOCK_ARTICLES`; si premium et non abonne, affichage partiel du contenu |

### Pages business & monetisation

| Type de page | Routes | Fonctionnalites principales | Mode de fonctionnement |
|---|---|---|---|
| Abonnement | `/subscription` | Tunnel multi-etapes (offre > formule > compte > paiement > confirmation), FAQ, testimonials, achat unitaire kiosque | Wizard pilote par state React, simulation du paiement (timeout) et generation d'un identifiant de transaction |
| Kiosque numerique | `/kiosque` | Une du jour, tabs publications, archives d'editions, modal lecteur e-paper, CTA vers abonnement | Selection d'edition/publication en state local, ouverture d'un viewer modal simule |
| Regie publicitaire | `/publicite` | Formats pub, packs, lead form, inventaire pub (planning), simulation booking/paiement | Donnees commerciales mockees + interactions client-side (reservation d'un slot, simulation de confirmation) |
| Annonces legales premium | `/annonces-legales` | Recherche, filtrage categorie/periode, liste d'actes juridiques, upsell pack juridique | Catalogue mocke filtre cote client, acces premium valorise via CTA |
| Appels d'offres | `/appels-offres` | Recherche, tabs (tous/ouverts/evaluation), cartes d'opportunites, filtres lateraux | Filtrage client-side sur dataset mocke + navigation vers detail type article |
| Offres d'emploi | `/emplois` | Recherche emploi, filtres contrat/region/experience, listing de postes, CTA recruteur | Filtrage en memoire sur offres mockees selon onglet et champ recherche |

### Pages services utilisateurs

| Type de page | Routes | Fonctionnalites principales | Mode de fonctionnement |
|---|---|---|---|
| Authentification | `/connexion`, `/inscription` | Connexion, inscription, mot de passe oublie, etats de succes | Changement de vue (`login/register/forgot`) gere en state local, soumission simulee |
| Espace utilisateur | `/account` | Dashboard, profil, abonnement, favoris, historique, notifications, securite, factures | Navigation par onglets internes (tabs) et donnees mockees; aucune persistance serveur active |
| Favoris | `/favorites` | Sauvegarde/suppression, tri, filtres, recherche, selection multiple, vues grille/liste/collections | Basee sur hook `useFavorites` (stockage local), operations client-side |
| Recherche globale | `/recherche` | Recherche texte, filtres avances (rubrique/periode/type), tri, pagination, suggestions | Moteur de filtrage local sur resultats mockes (`useMemo`) |
| Contact | `/contact` | Formulaire multi-services, contacts utiles, FAQ accordion, reseaux, acces | Formulaire pilote en state avec etat d'envoi/succes simule |

### Pages contenu specialise

| Type de page | Routes | Fonctionnalites principales | Mode de fonctionnement |
|---|---|---|---|
| Fact-checking (CT Verifie) | `/fact-check` | Recherche rumeurs, filtre par verdict (Vrai/Faux/Imprecis), details, signalement de rumeur | Filtrage local sur checks mockes + modal/etat de signalement simule |
| Hub multimedia | `/multimedia` | Onglets video/podcast, player audio, progression, playlists mockees | Player HTML audio controle par state + dataset audio/video local |
| Archives historiques | `/archives` | Calendrier interactif, navigation par mois, vue grille/liste, editions premium | Generation locale d'archives, filtrage par date mois/annee via `useMemo` |
| Statistiques | `/statistics` | KPI, charts Recharts, filtres temporels, top articles, engagement par rubrique/heure | Donnees analytiques simulees, regeneration selon plage de temps selectionnee |
| Personnalites (index) | `/personnalites` | Recherche, suggestions, filtres secteurs, tri (tendance/vues), cartes profils | Filtrage/tri client-side sur base de personnalites mockees |
| Personnalite detail | `/personnalite/:id` | Fiche detaillee, bio, timeline, documents, reseau, articles associes | Resolution par `id` depuis un mapping local, fallback profile par defaut |
| Grands evenements | `/grands-evenements` | Dossiers evenementiels nationaux, mise en avant institutionnelle, CTA | Page editoriale a contenu mocke avec animations et blocs premium |

### Pages institutionnelles et systeme

| Type de page | Routes | Fonctionnalites principales | Mode de fonctionnement |
|---|---|---|---|
| A propos | `/about` | Histoire, valeurs, equipe, chiffres cles, mission | Page institutionnelle statique enrichie par donnees internes |
| 404 explicite | `/404` | Message d'erreur, retour accueil, raccourci recherche | Composant dedie NotFound |
| 404 fallback | `*` (route finale) | Capture des routes inconnues | Fallback Wouter vers `NotFound` |
