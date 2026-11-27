# PARCOURS UTILISATEURS & UX FLOW
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-PROMO-005  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document de référence UX — à valider avec le responsable produit  

---

## CONVENTIONS

```
[Écran]          → Page ou vue de l'application
(Action)         → Action utilisateur (clic, saisie, scroll)
{Condition}      → Condition logique (connecté ? abonné ?)
«API»            → Appel API ou vérification système
→                → Transition directe
⤷                → Transition conditionnelle / sous-flux
✦                → Point de décision
⚠                → État d'erreur ou cas d'échec
✅               → Résultat positif / accès accordé
❌               → Accès refusé / redirection
```

---

## 1. ARCHITECTURE DE NAVIGATION GLOBALE

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          PLATEFORME CT                                  │
│                                                                         │
│  HEADER ──────────────────────────────────────────────────────────────  │
│  [Logo CT]  [Politique] [Économie] [Société] [Sports] [Plus ▼]          │
│             [Fact-Check] [Multimédia] [Kiosque]    [🔍] [S'abonner]     │
│  ─────────────────────────────────────────────────────────────────────  │
│                                                                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │  Accueil │  │ Rubrique │  │ Article  │  │ Kiosque  │  │ Gouv.    │ │
│  │  /       │  │ /[slug]  │  │ /[slug]  │  │ /kiosque │  │ /gouv.   │ │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  └──────────┘ │
│                                                                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │Personnalités│ │Multimédia│ │Fact-Check│ │  Emplois │  │Recherche │ │
│  │/personnali.│ │/multimedia│ │/ct-verifie│ │ /emplois │  │ /search  │ │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  └──────────┘ │
│                                                                         │
│  ┌──────────┐  ┌──────────┐                                             │
│  │Abonnement│  │  Compte  │                                             │
│  │/subscript│  │ /account │                                             │
│  └──────────┘  └──────────┘                                             │
│                                                                         │
│  FOOTER ──────────────────────────────────────────────────────────────  │
│  [À propos] [Contact] [Mentions légales] [Plan du site]                 │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. PARCOURS 1 — VISITEUR EN DÉCOUVERTE

**Profil :** Internaute arrivant pour la première fois sur CT  
**Objectif :** Lire l'actualité, découvrir la plateforme  

```
[Accueil /]
    │
    ├── (Scroll) → Voit le fil d'actualité, les blocs rubriques
    │                  ↓
    │             (Clic sur article standard)
    │                  ↓
    │             [Article /articles/[slug]]
    │                  ├── Lit l'article en intégralité ✅
    │                  ├── (Clic partager) → Copie lien / Ouvre réseau social
    │                  ├── (Clic rubrique) → [Rubrique /[slug]]
    │                  └── (Scroll bas) → Voir articles liés → (Clic) → [Article]
    │
    ├── (Clic sur article PREMIUM) ──────────────────────────────────────┐
    │                                                                     ▼
    │                                                    [Article — Aperçu partiel]
    │                                                    ┌─────────────────────────┐
    │                                                    │ 2-3 paragraphes visibles │
    │                                                    │ ─────────────────────── │
    │                                                    │  🔒 CONTENU PREMIUM      │
    │                                                    │                         │
    │                                                    │  [S'abonner — 3 offres] │
    │                                                    │  [Se connecter]         │
    │                                                    └─────────────────────────┘
    │                                                         │          │
    │                                                         ↓          ↓
    │                                                 → Flux 4       → Flux 3
    │                                                 (Abonnement)   (Connexion)
    │
    ├── (Clic menu [Kiosque]) → [Kiosque /kiosque]
    │       └── Voit la couverture + liste éditions (aperçu uniquement)
    │
    ├── (Clic [🔍 Recherche]) → [Barre de recherche apparaît]
    │       └── (Saisie mot-clé) → [Résultats /search?q=...]
    │               └── Résultats avec badges PREMIUM visibles
    │
    └── (Clic [S'abonner] header) → → → Flux 4 (Abonnement)
```

**États d'interface clés :**
- Chargement initial : squelettes (skeleton loaders) pendant 1-2s
- Aucun article disponible : composant `<EmptyState>` avec illustration
- Erreur réseau : message "Contenu temporairement indisponible" + bouton "Réessayer"

---

## 3. PARCOURS 2 — LECTEUR EN NAVIGATION RUBRIQUES

**Profil :** Visiteur ou lecteur inscrit qui navigue par thématique  
**Objectif :** Trouver des articles sur un sujet précis  

```
[Accueil /]
    │
    (Clic rubrique dans le menu : ex. "Politique")
    │
    ▼
[Rubrique /politique]
    │
    ├── Bannière héros rubrique (couleur #F21F26 pour Politique)
    ├── Barre de sous-rubriques : [Assemblée Nationale] [Partis] [Élections] [Tous]
    │       └── (Clic sous-rubrique) → Filtre la liste d'articles
    │
    ├── Liste d'articles (cartes : image + titre + date + auteur + badge)
    │       │
    │       ├── (Scroll) → Chargement progressif des articles suivants
    │       │               «API: GET /articles?rubrique=politique&page=N»
    │       │
    │       └── (Clic article) → [Article /articles/[slug]]
    │               │
    │               ✦ Article premium ?
    │               ├── Non → Lecture intégrale ✅
    │               └── Oui → {Connecté et abonné ?}
    │                           ├── Oui → Lecture intégrale ✅
    │                           └── Non → Paywall → Flux 4
    │
    └── Menu "Plus ▼" → Sous-rubriques : Régions, International, Culture,
                         Gouvernement, Grands Événements
```

---

## 4. PARCOURS 3 — CONNEXION (SESSION PARTAGÉE CT ↔ ABONNEMENT)

**Profil :** Utilisateur ayant déjà un compte sur la plateforme Abonnement  
**Objectif :** S'authentifier sur CT via la session partagée  

```
[N'importe quelle page CT]
    │
    (Clic "Se connecter" ou tentative d'accès contenu premium)
    │
    ▼
✦ Token JWT valide en cookie ?
    │
    ├── Oui ──────────────────────────────────────────────────────────────┐
    │                                                                     ▼
    │                                               «Vérification silencieuse token»
    │                                               «API Abonnement: GET /api/me»
    │                                                     │
    │                                               ✦ Token valide ?
    │                                               ├── Oui → Utilisateur reconnu ✅
    │                                               │         Header affiche nom/avatar
    │                                               └── Non → Token expiré → Continuer ↓
    │
    └── Non ───────────────────────────────────────────────────────────────
    │
    ▼
[Redirection → Plateforme Abonnement /login]
    │
    ├── (Paramètre redirect_url=https://ct.domain/chemin/original)
    │
    ▼
[Page Login — Plateforme Abonnement]
    │
    ├── (Saisie email + mot de passe)
    │       └── (Clic "Se connecter")
    │               «API Abonnement: POST /api/auth/login»
    │               │
    │               ✦ Identifiants valides ?
    │               ├── Non → ⚠ Message d'erreur "Email ou mot de passe incorrect"
    │               │           Formulaire reste ouvert
    │               └── Oui → JWT généré + Cookie posé (domaine partagé)
    │                           │
    │                           ▼
    │               [Redirection automatique → CT /chemin/original]
    │                           │
    │                           ▼
    │               [Page CT originale]
    │                           │
    │                   ✦ Page demandée = article premium ?
    │                   ├── Non → Affichage normal ✅
    │                   └── Oui → «Vérification abonnement»
    │                               «API: GET /api/me/subscription»
    │                               ├── Abonnement actif → Article déverrouillé ✅
    │                               └── Pas d'abonnement → Paywall + CTA upgrade
    │
    └── (Pas de compte) → Clic "Créer un compte" → [Inscription Abonnement]
                              └── Après inscription → Retour flux connexion
```

**États intermédiaires :**
- Pendant redirection : spinner + "Vérification en cours..."
- Si la plateforme Abonnement est indisponible : message d'erreur + lien vers contact

---

## 5. PARCOURS 4 — SOUSCRIPTION À UN ABONNEMENT

**Profil :** Visiteur ou lecteur non abonné qui souhaite accéder au contenu premium  
**Objectif :** Choisir et payer un abonnement  

```
Depuis n'importe quelle page CT :
    │
    ├── Depuis le paywall d'un article → CTA "S'abonner"
    ├── Depuis le header → Bouton "S'abonner"
    └── Depuis /kiosque → CTA "Accéder au kiosque"
    │
    ▼
[Page Abonnement /subscription]
    │
    ├── Section héros : édition du jour en vedette
    │
    ├── Grille des 4 offres :
    │       ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
    │       │  NUMÉRIQUE  │  │   KIOSQUE   │  │   COMBINÉ   │  │  ENTREPRISE │
    │       │  Articles   │  │  PDF seul   │  │  Articles   │  │  Multi-user │
    │       │  premium    │  │             │  │  + Kiosque  │  │             │
    │       │  XXXF/mois  │  │  XXXF/mois  │  │  XXXF/mois  │  │  Sur devis  │
    │       └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘
    │               │                │                │                │
    │       (Clic "Choisir")         │         (Clic "Choisir")        │
    │               │                │                │         (Clic "Contacter")
    │               ▼                ▼                ▼                │
    │       ✦ Utilisateur connecté ?                                   │
    │       ├── Non → Flux 3 (Connexion/Inscription) → Retour ici      │
    │       └── Oui → [Redirection → Paiement sur Plateforme Abonnement]
    │                       │
    │                 (Saisie infos paiement)
    │                 (Mobile Money / Carte)
    │                       │
    │                 ✦ Paiement accepté ?
    │                 ├── Non → ⚠ Erreur paiement → Réessayer
    │                 └── Oui → Abonnement activé
    │                             JWT mis à jour avec nouveaux droits
    │                             [Redirection → CT avec accès déverrouillé] ✅
    │
    ├── Section "Abonnement équipe" (CTA → formulaire de contact)
    │
    └── FAQ abonnements (accordéon)
```

---

## 6. PARCOURS 5 — LECTURE D'UN ARTICLE PREMIUM (ABONNÉ)

**Profil :** Utilisateur authentifié avec abonnement actif  
**Objectif :** Lire un article premium sans friction  

```
[Article /articles/[slug]]
    │
    «Vérification token au chargement»
    «GET /api/me/subscription»
    │
    ✦ Abonnement valide et inclut les articles premium ?
    │
    ├── Oui ──────────────────────────────────────────────────────────────
    │       │
    │       ▼
    │   [Article — Accès complet]
    │       ├── Image de couverture pleine largeur
    │       ├── Fil d'Ariane (Accueil > Rubrique > Titre)
    │       ├── Titre H1 + chapeau
    │       ├── Auteur + date + temps de lecture
    │       ├── Barre d'outils : [Mode lecture] [Taille police] [Partager] [Favori]
    │       ├── Corps de l'article (blocs Strapi : texte, images, vidéos, citations)
    │       ├── Encart auteur (bio + photo)
    │       ├── Tags & mots-clés
    │       └── "Articles liés" (3-5 articles de la même rubrique)
    │
    └── Non ─────────────────────────────────────────────────────────────
            │
            ✦ Token présent mais abonnement insuffisant ?
            ├── Oui → Paywall "Votre abonnement actuel ne couvre pas ce contenu"
            │           CTA "Mettre à niveau mon abonnement" → Flux 4
            │
            ✦ Token expiré ?
            └── Oui → Redirection silencieuse vers reconnexion → Retour article
```

**Interactions sur la page article :**

```
[Mode lecture]
    (Clic icône lune/soleil)
    ├── Thème clair → Thème sombre (fond #121826, texte blanc)
    └── Taille police (A- | A | A+) → localStorage persiste le choix

[Favoris]
    (Clic ♡)
    ├── {Connecté ?}
    │   ├── Non → Modal "Connectez-vous pour sauvegarder" → Flux 3
    │   └── Oui → Article ajouté aux favoris + icône pleine ♥
    └── (Re-clic) → Article retiré des favoris

[Partager]
    (Clic icône partage)
    └── Menu contextuel :
        ├── [📋 Copier le lien] → Toast "Lien copié !"
        ├── [f Facebook] → Nouvelle fenêtre
        ├── [𝕏 Twitter/X] → Nouvelle fenêtre
        └── [📧 Email] → Mailto
```

---

## 7. PARCOURS 6 — KIOSQUE NUMÉRIQUE (ABONNÉ KIOSQUE)

**Profil :** Utilisateur avec abonnement Kiosque ou Combiné  
**Objectif :** Lire l'édition du jour ou une édition des archives  

```
[Kiosque /kiosque]
    │
    ├── Section "Édition du Jour" (hero)
    │       ├── Couverture animée (hover effect)
    │       ├── Numéro + date + nombre de pages
    │       ├── [Ouvrir le Kiosque] → Scroll vers catalogue
    │       └── [Achat unitaire / Lire] → ✦
    │
    ✦ Utilisateur abonné kiosque ?
    ├── Oui → [KiosqueReader — Lecteur PDF intégré]
    │               │
    │               ├── Navigation pages (◀ ▶ ou slider)
    │               ├── Zoom (pinch ou boutons)
    │               ├── Mode plein écran
    │               └── Bouton [Télécharger PDF]
    │                       «API: GET /api/kiosque-editions/[id]/download»
    │                       └── Téléchargement du fichier PDF
    │
    └── Non ─────────────────────────────────────────────────────────────
            ├── Visiteur → "Aperçu" (3 pages max) + CTA Abonnement → Flux 4
            └── Lecteur inscrit → CTA "Passer à l'abonnement Kiosque" → Flux 4
    │
    ├── Section "Catalogue des éditions"
    │       ├── Onglets : [Toutes] [Cameroon Tribune] [Nyanga] [CT Weekend]
    │       ├── Barre de recherche (numéro, date)
    │       ├── Filtres (Année, Mois)
    │       └── Grille d'éditions :
    │               (Clic sur une édition)
    │               → Modal ou page détail édition
    │               → Mêmes règles d'accès que ci-dessus
    │
    └── (Clic [Archives]) → [Archives /kiosque/archives]
            └── Catalogue étendu depuis 1974
                Filtre par décennie + année + mois
```

---

## 8. PARCOURS 7 — RECHERCHE GLOBALE

**Profil :** Tout utilisateur  
**Objectif :** Trouver un article, une personnalité ou une offre d'emploi  

```
(Clic icône 🔍 dans le header)
    │
    ▼
[Barre de recherche — apparition avec animation]
    │
    (Saisie du mot-clé)
    │
    ✦ Longueur ≥ 3 caractères ?
    └── Oui → Suggestions en temps réel (dropdown)
                «API: GET /api/articles?search=... &limit=5»
                ├── Titres d'articles correspondants
                ├── Personnalités trouvées
                └── "Voir tous les résultats pour [mot-clé]"
    │
    (Touche Entrée ou clic "Voir tous les résultats")
    │
    ▼
[Page Résultats /search?q=[mot-clé]]
    │
    ├── Nombre de résultats affiché : "X résultats pour « [mot-clé] »"
    │
    ├── Filtres :
    │       ├── Type : [Articles] [Personnalités] [Emplois] [Tous]
    │       ├── Rubrique : dropdown
    │       └── Période : [Aujourd'hui] [7 jours] [30 jours] [Tout]
    │
    ├── Résultats (liste verticale) :
    │       ├── Articles standard → accessibles
    │       ├── Articles premium → badge 🔒 + aperçu titre seulement
    │       │       (Clic) → Article → Paywall si non abonné
    │       ├── Personnalités → lien vers profil
    │       └── Offres d'emploi → lien vers offre
    │
    └── Aucun résultat → Illustration + "Aucun résultat" + suggestions de rubriques
```

---

## 9. PARCOURS 8 — GOUVERNEMENT & PERSONNALITÉS

**Profil :** Tout utilisateur  
**Objectif :** Consulter l'actualité institutionnelle et les profils  

```
[Menu → Gouvernement]
    │
    ▼
[Page Gouvernement /gouvernement]
    │
    ├── En-tête : Présidence de la République + photo du Président
    │
    ├── Tableau de bord gouvernemental
    │       ├── Filtre par ministère (dropdown ou onglets)
    │       └── Grille de membres (photo + nom + titre + ministère)
    │               (Clic sur un membre)
    │               ▼
    │           [Profil membre /gouvernement/[slug]]
    │               ├── Photo, nom, titre
    │               ├── Biographie
    │               ├── Historique des fonctions (mandats)
    │               └── Articles liés (actualité récente du ministre)
    │
    ├── Événements gouvernementaux récents (3 derniers)
    │       └── (Clic) → Article de l'événement
    │
    └── CTA "Voir tous les ministères"

[Menu → Personnalités]
    │
    ▼
[Page Personnalités /personnalites]
    │
    ├── Barre de recherche par nom
    ├── Filtre par domaine (Politique, Sport, Culture, Économie, Diplomatie...)
    ├── Grille de personnalités (photo + nom + domaine)
    │       (Clic)
    │       ▼
    │   [Profil personnalité /personnalites/[slug]]
    │       ├── Photo, nom, domaine
    │       ├── Biographie
    │       └── Articles CT mentionnant cette personnalité
    │
    └── Navigation alphabétique (A B C ... Z)
```

---

## 10. PARCOURS 9 — EMPLOIS & APPELS D'OFFRES

**Profil :** Visiteur, lecteur inscrit, recruteur/annonceur  
**Objectif :** Consulter ou publier des opportunités  

```
[Menu → Emplois]
    │
    ▼
[Page Emplois /emplois]
    │
    ├── Section "Offres d'emploi"
    │       ├── Filtres : Secteur / Ville / Type (CDI, CDD, Stage, Freelance) / Niveau
    │       ├── Liste d'offres (carte : titre + entreprise + lieu + date limite)
    │       │       │
    │       │       (Clic sur une offre)
    │       │       ▼
    │       │   [Détail offre /emplois/[code]]
    │       │       ├── Description complète
    │       │       ├── Compétences requises
    │       │       ├── Logo entreprise
    │       │       └── [Postuler]
    │       │               ✦ {Connecté ?}
    │       │               ├── Non → Flux 3 (Connexion) → Retour offre
    │       │               └── Oui → Formulaire de candidature
    │       │                           (Upload CV + lettre motivation)
    │       │                           → Confirmation envoi ✅
    │       │
    │       └── [Publier une offre] (visible recruteur/annonceur seulement)
    │               → Flux portail recruteur
    │
    └── Section "Appels d'offres"
            ├── Filtres : Secteur / Organisme / Date limite
            ├── Liste d'AO (carte : titre + organisme + date limite)
            └── (Clic) → Détail AO
                            ├── Description complète
                            ├── Documents téléchargeables
                            └── Contact / soumission
```

---

## 11. PARCOURS 10 — ESPACE PERSONNEL (COMPTE)

**Profil :** Lecteur inscrit / abonné  
**Objectif :** Gérer son compte, ses favoris, son abonnement  

```
(Clic avatar/nom dans le header)
    │
    ▼
[Espace personnel /account]
    │
    ├── Tableau de bord :
    │       ├── Nom + avatar
    │       ├── Statut abonnement (plan actif + date d'expiration)
    │       └── Raccourcis : [Favoris] [Historique] [Gérer abonnement]
    │
    ├── Onglet [Mes Favoris]
    │       └── Liste des articles sauvegardés
    │               (Clic article) → [Article]
    │               (Clic 🗑) → Suppression du favori
    │
    ├── Onglet [Historique de lecture]
    │       └── Articles lus récemment (30 derniers jours)
    │
    ├── Onglet [Mes éditions] (si abonné kiosque)
    │       └── Éditions achetées à l'unité + éditions de l'abonnement
    │               (Clic) → Lecteur kiosque
    │
    ├── Onglet [Mon abonnement]
    │       └── → Redirection vers espace personnel Plateforme Abonnement
    │               (Modification plan, renouvellement, factures)
    │
    └── [Se déconnecter]
            → Révocation token JWT
            → Cookie supprimé
            → Déconnexion synchronisée Plateforme Abonnement
            → Redirection vers [Accueil /]
```

---

## 12. PARCOURS 11 — RÉDACTEUR (PUBLICATION CMS)

**Profil :** Journaliste / éditeur utilisant Strapi  
**Objectif :** Créer et publier un article  

```
[Strapi Admin — https://srv1603650.hstgr.cloud:1338/admin]
    │
    (Connexion compte rédacteur)
    │
    ▼
[Dashboard Strapi]
    │
    ├── Content Manager → [Articles] → [+ Créer une entrée]
    │       │
    │       ▼
    │   [Formulaire Article]
    │       ├── Titre (H1)
    │       ├── Accroche (chapeau)
    │       ├── Image de couverture (Media Library)
    │       ├── Rubrique (relation → Rubric)
    │       ├── Auteur (relation → Author)
    │       ├── Contenu (Blocks Editor — texte riche)
    │       │       Blocs disponibles :
    │       │       ├── Paragraphe
    │       │       ├── Titre H2/H3
    │       │       ├── Image (avec légende)
    │       │       ├── Citation (blockquote)
    │       │       ├── Liste (ul/ol)
    │       │       └── Lien
    │       ├── Tags / mots-clés
    │       ├── Premium (toggle oui/non)
    │       ├── Article en vedette (toggle)
    │       ├── SEO (meta title, meta description, OG image)
    │       └── Date de publication (planification possible)
    │
    ├── [Enregistrer en brouillon] → Article créé, non visible sur le site
    │
    ├── [Prévisualiser] → Aperçu dans une iframe (si configuré)
    │
    └── [Publier] → Article en ligne immédiatement
                    «API CT revalide le cache Next.js»
                    → Article visible sur le site next-journal-numerique en < 60 secondes
```

---

## 13. ÉTATS D'INTERFACE TRANSVERSAUX

### 13.1 États de chargement

```
┌─────────────────────────────────────────┐
│  Skeleton loader (pendant fetch API)    │
│  ┌────────────────────────────────────┐ │
│  │ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ │  ← Image placeholder
│  └────────────────────────────────────┘ │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░         │  ← Titre
│  ░░░░░░░░░░░░░░░░░░                     │  ← Date
└─────────────────────────────────────────┘
Durée : affichage pendant max 3s
Si > 3s sans réponse : message "Chargement en cours..."
Si > 10s : message d'erreur + bouton "Réessayer"
```

### 13.2 États d'erreur

| Situation | Message affiché | Action proposée |
|---|---|---|
| API strapi-journal-numerique indisponible | "Contenu temporairement indisponible" | Bouton "Actualiser" |
| Article non trouvé (404) | "Cet article n'existe plus ou a été déplacé" | Lien vers Accueil |
| Accès non autorisé (401) | "Reconnectez-vous pour accéder à ce contenu" | Bouton "Se connecter" |
| Erreur paiement | "Votre paiement n'a pas pu être traité" | "Réessayer" + contact support |
| Connexion perdue (réseau) | Bannière "Vous êtes hors ligne" | Auto-disparaît à la reconnexion |

### 13.3 Transitions et animations

| Élément | Animation | Durée |
|---|---|---|
| Navigation entre pages | Fade in/out | 200ms |
| Ouverture Modal / Drawer | Slide up + overlay | 300ms |
| Apparition paywall | Fade in progressif au scroll | 400ms |
| Breaking News (défilement) | Scroll horizontal continu | 20s/cycle |
| Kiosque — hover couverture | Scale up + rotation légère | 700ms |
| Menu mobile | Slide from left | 300ms |
| Toast notification | Slide from bottom right | 250ms |
| Skeleton → Contenu | Fade | 200ms |

---

## 14. FLUX DE NAVIGATION MOBILE

```
HEADER MOBILE
┌──────────────────────────────────────┐
│ [☰]  Logo CT             [🔍] [Abo] │
└──────────────────────────────────────┘

(Tap ☰)
▼
MENU DRAWER (slide depuis la gauche)
┌──────────────────────┐
│ [× Fermer]           │
│                      │
│ 📰 Accueil           │
│ 🏛 Politique         │
│ 💰 Économie          │
│ 👥 Société           │
│ ⚽ Sports            │
│ ──────────────────── │
│ 🌍 International     │
│ 🎭 Culture           │
│ 🗺 Régions           │
│ ──────────────────── │
│ ✓ CT Vérifie        │
│ 📹 Multimédia        │
│ 📰 Kiosque           │
│ 👤 Personnalités     │
│ 🏛 Gouvernement      │
│ 💼 Emplois           │
│ ──────────────────── │
│ 👤 Mon compte        │
│ ⭐ S'abonner         │
└──────────────────────┘

Navigation article mobile :
- Swipe horizontal → Article suivant / précédent (si disponible)
- Tap barre du haut → Scroll en haut de page
- Bottom bar flottante : [← Retour] [♡ Favori] [↗ Partager]
```

---

## 15. DIAGRAMME DE FLUX COMPLET (VUE D'ENSEMBLE)

```
ENTRÉE UTILISATEUR
        │
        ▼
   [Accueil CT]
        │
   ┌────┴────────────────────────────────────────────┐
   │                                                 │
   ▼                                                 ▼
[Articles]                                      [Kiosque]
   │                                                 │
   ✦ Premium ?                               ✦ Abonné kiosque ?
   ├─ Non → Lecture ✅                        ├─ Oui → Lecteur PDF ✅
   └─ Oui → ✦ Abonné ?                       └─ Non → Paywall/Achat
               ├─ Oui → Lecture ✅                    │
               └─ Non → Paywall                       │
                           │                          │
                    ┌──────┴──────────────────────────┘
                    │
                    ▼
             ✦ Connecté ?
             ├─ Oui → [Page next-abonnement-numerique]
             │              │
             │         [Redirection Paiement
             │          Plateforme Abonnement]
             │              │
             │         ✦ Paiement OK ?
             │         ├─ Oui → JWT mis à jour → Accès ✅
             │         └─ Non → Erreur → Réessayer
             │
             └─ Non → [Redirection Connexion Abonnement]
                             │
                       (Login / Inscription)
                             │
                       JWT Cookie posé
                             │
                       [Retour page CT] ──→ Boucle verification
```

---

*Document vivant — à mettre à jour à chaque modification majeure du parcours. Synchroniser avec les wireframes et le backlog Jira.*
