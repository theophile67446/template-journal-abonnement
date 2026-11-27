# WORKFLOW MÉTIER DÉTAILLÉ
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-METIER-001  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document de référence opérationnel — à valider avec la direction éditoriale et technique  

---

## CONVENTIONS

```
[Acteur]         → Rôle humain ou système impliqué
(Action)         → Opération effectuée
{Condition}      → Branchement logique
«API»            → Appel automatique backend / Strapi
→                → Étape suivante
⤷                → Branche conditionnelle
✅               → Processus validé / succès
⚠                → Cas d'erreur ou alerte
🤖               → Étape automatisée (sans intervention humaine)
✋               → Validation manuelle requise
📧               → Déclenchement email automatique
```

**Acteurs principaux**

| Code | Rôle | Responsabilité |
|---|---|---|
| `VIS` | Visiteur | Internaute non authentifié |
| `LEC` | Lecteur inscrit | Compte actif sans abonnement |
| `ABO` | Abonné | Compte avec plan actif |
| `RED` | Rédacteur | Journaliste — crée le contenu |
| `EDT` | Éditeur | Valide et publie le contenu |
| `ADM` | Administrateur | Gestion technique et paramétrages |
| `SYS` | Système | Traitement automatisé Strapi / cron |
| `PAY` | Passerelle paiement | Service tiers (CinetPay / Stripe) |

---

## SOMMAIRE DES WORKFLOWS

| Réf. | Workflow | Domaine |
|---|---|---|
| WF-01 | Cycle de vie d'un article | Éditorial |
| WF-02 | Gestion du Breaking News | Éditorial |
| WF-03 | Inscription & activation du compte | Compte utilisateur |
| WF-04 | Processus d'abonnement payant | Monétisation |
| WF-05 | Accès paywall — lecture article premium | Monétisation |
| WF-06 | Kiosque — mise en ligne & achat d'édition | Kiosque |
| WF-07 | Application code promo | Monétisation |
| WF-08 | Renouvellement & gestion du cycle d'abonnement | Monétisation |
| WF-09 | Publication offre d'emploi / appel d'offres | Emplois |
| WF-10 | Processus Fact-Check | Éditorial |
| WF-11 | Newsletter — inscription & envoi | Communication |
| WF-12 | Multimédia — mise en ligne | Éditorial |
| WF-13 | Publicité — soumission & diffusion | Publicité |

---

## WF-01 — CYCLE DE VIE D'UN ARTICLE

### Vue d'ensemble

```
[RED] Création brouillon
         │
         ▼
[RED] Rédaction (titre, body, rubrique, tags, cover)
         │
         ▼
[RED] Soumission pour relecture
         │
         ▼
[EDT] ✋ Révision éditoriale
         │
    {Corrections ?}
    ├── OUI → Renvoi [RED] avec commentaires
    └── NON ──────────────────────────────────►
                                               │
                                    [EDT] Paramétrage publication
                                         - isPremium ?
                                         - isFeatured ?
                                         - isBreaking ?
                                         - isSponsored ?
                                         - publishedDate
                                               │
                                               ▼
                                    [EDT] Publication → statut "published"
                                               │
                                     🤖 «API» Strapi indexe l'article
                                               │
                                     🤖 Invalidation cache Next.js (ISR)
                                               │
                                               ▼
                                    ✅ Article visible sur la plateforme
                                               │
                              {isBreaking = true ?}
                              ├── OUI → → → [WF-02]
                              └── NON → fin
```

### Statuts Strapi

| Statut | Visibilité | Qui peut modifier |
|---|---|---|
| `draft` | Invisible (CMS seulement) | RED, EDT, ADM |
| `published` | Visible selon isPremium | EDT, ADM |
| (archivage manuel) | Invisible | ADM |

### Règles de validation éditoriale

- Titre : 10–120 caractères
- Sous-titre : 20–200 caractères
- Corps : minimum 300 mots
- Image de couverture : obligatoire (format ≥ 800×500 px)
- Rubrique : obligatoire (une seule)
- Auteur : obligatoire
- Catégorie : obligatoire (`actualite`, `decryptage`, `dossier`, `communique`)
- Tags : 2 minimum, 8 maximum
- `readTime` : calculé automatiquement (200 mots/min) 🤖
- `slug` : généré depuis le titre, normalisé (ASCII, tirets) 🤖

### Automatisations

| Déclencheur | Action SYS | 
|---|---|
| Création article | Génération slug normalisé |
| Publication article | Invalidation cache Next.js (`revalidatePath`) |
| `isPremium = true` | Activation paywall (vérification token à la lecture) |
| `isFeatured = true` | Remontée en position « À la une » sur la page rubrique |

---

## WF-02 — GESTION DU BREAKING NEWS

### Flux de déclenchement

```
[EDT/ADM] Création Breaking News dans Strapi
     - text (max 280 caractères)
     - link (article associé, optionnel)
     - isActive = true
          │
          ▼
🤖 «API» SYS : Récupération via GET /api/breaking-news?filters[isActive]=true
          │
          ▼
[SYS] Bandeau défilant activé sur TOUTES les pages (header)
          │
     {Plusieurs items actifs ?}
     └── OUI → Rotation en carousel (ordre : date DESC)
          │
[EDT/ADM] Désactivation manuelle : isActive = false
          │
          ▼
🤖 Invalidation cache → bandeau disparaît
```

### Règles

- Un seul Breaking News en `isActive = true` est recommandé (l'interface gère la rotation si plusieurs).
- Durée de vie typique : 2–6 heures (désactivation manuelle obligatoire).
- Pas d'expiration automatique — responsabilité de l'éditeur de service.

---

## WF-03 — INSCRIPTION & ACTIVATION DU COMPTE

### Flux complet

```
[VIS] Clic "S'abonner" ou "Créer un compte"
     │
     ▼
[VIS] Formulaire inscription (email, mot de passe, prénom, nom)
     │
🤖 «API» POST /api/auth/local/register
     │
{Email déjà utilisé ?}
├── OUI → ⚠ Message "Email déjà enregistré" → Lien connexion
└── NON ──────────────────────────────────────────────────────►
                                                               │
                                               🤖 Création compte Strapi Users
                                               🤖 confirmed = false
                                                               │
                                               📧 Email de confirmation (lien token 24h)
                                                               │
                                         [LEC] Clic lien de confirmation
                                                               │
                                               🤖 «API» GET /api/auth/email-confirmation
                                               🤖 confirmed = true
                                                               │
                                                    ✅ Compte actif
                                                               │
                                               🤖 Session JWT créée (stockée cookies httpOnly)
                                                               │
                                                    [LEC] Redirigé vers compte /account
```

### Gestion des erreurs

| Erreur | Traitement |
|---|---|
| Email invalide | Validation côté client (regex) + erreur API |
| Mot de passe trop faible | Règle ≥ 8 cars, 1 maj, 1 chiffre |
| Lien de confirmation expiré (>24h) | Bouton "Renvoyer le lien" → nouveau token |
| Email non confirmé après 7 jours | 🤖 Email de rappel automatique J+3, J+7 |

### Authentification (connexion)

```
[LEC/ABO] POST /api/auth/local  { identifier, password }
     │
{Credentials valides ?}
├── NON → ⚠ Erreur 400 — 3 tentatives max → blocage 15 min 🤖
└── OUI → JWT renvoyé → stocké httpOnly cookie
            │
     {confirmed = true ?}
     ├── NON → ⚠ "Confirmez votre email" + renvoi lien
     └── OUI → ✅ Connecté → accès selon profil
```

---

## WF-04 — PROCESSUS D'ABONNEMENT PAYANT

### Flux principal

```
[VIS/LEC] Page /abonnements → Sélection plan
     │
     ▼
[VIS/LEC] {Connecté ?}
     ├── NON → Redirection /inscription (retour automatique après)
     └── OUI ──────────────────────────────────────────────────►
                                                                │
                                             Récapitulatif commande
                                             {Code promo ?} → [WF-07]
                                                                │
                                             ▼
                                        Sélection mode paiement
                                        - Mobile Money (Orange / MTN)
                                        - Carte bancaire
                                        - (Virement entreprise pour ENT)
                                                                │
                                             ▼
                                 🤖 Initialisation session PAY (CinetPay)
                                 → Redirection page paiement sécurisée PAY
                                                                │
                                         [ABO] Paiement
                                                                │
                               {Paiement réussi ?}
                               ├── NON ──────────────────────────►
                               │                                 │
                               │               ⚠ Notification échec
                               │               📧 Email "Paiement non abouti"
                               │               → Retour page abonnements
                               │
                               └── OUI ────────────────────────►
                                                                │
                               🤖 Webhook PAY → POST /api/subscriptions/confirm
                               🤖 Création Subscription (Strapi)
                                    - user
                                    - plan (SubscriptionPlan.documentId)
                                    - status = 'active'
                                    - startDate = now()
                                    - endDate = now() + plan.duration
                                    - paymentReference
                                                                │
                               📧 Email confirmation abonnement + reçu PDF
                                                                │
                               ✅ Accès débloqué selon plan
                               🤖 JWT mis à jour avec rôle ABO/KIO/ENT
```

### Plans et durées

| Code plan | Label | Durée | Accès articles | Accès kiosque |
|---|---|---|---|---|
| `DIGITAL_MENSUEL` | Numérique Mensuel | 30 j | ✅ Premium | ❌ |
| `DIGITAL_ANNUEL` | Numérique Annuel | 365 j | ✅ Premium | ❌ |
| `KIOSQUE_MENSUEL` | Kiosque Mensuel | 30 j | ✅ Premium | ✅ PDF |
| `COMBINE_ANNUEL` | Combiné Annuel | 365 j | ✅ Premium | ✅ PDF |
| `CORPORATE` | Entreprise | 365 j | ✅ Multi-users | ✅ PDF |

---

## WF-05 — ACCÈS PAYWALL (LECTURE ARTICLE PREMIUM)

### Flux côté lecteur

```
[VIS/LEC] Clic sur article → GET /api/articles/[slug]
     │
{isPremium = true ?}
├── NON → ✅ Article complet affiché
└── OUI ──────────────────────────────────────────────►
                                                       │
                                    {JWT valide en cookie ?}
                                    ├── NON → Paywall affiché
                                    │         - Preview 1er paragraphe
                                    │         - CTA "S'abonner" + "Se connecter"
                                    │         → [WF-04] si clic abonnement
                                    │
                                    └── OUI ────────────────►
                                                             │
                                    🤖 Vérification rôle utilisateur
                                         GET /api/users/me
                                                             │
                                    {abonnement actif ?}
                                         (subscription.status = 'active'
                                          AND endDate > now())
                                    ├── NON → Paywall affiché (abonnement expiré)
                                    │         CTA "Renouveler mon abonnement"
                                    │
                                    └── OUI → ✅ Article intégral affiché
                                                             │
                                    🤖 Incrément compteur views (PATCH article)
```

### Règles paywall

- Preview = 1er paragraphe + image de couverture (jamais la totalité du corps)
- La balise meta `description` est toujours visible (SEO)
- Les articles sponsored (`isSponsored = true`) sont accessibles même sans abonnement
- L'impression d'article premium nécessite un abonnement actif

---

## WF-06 — KIOSQUE : MISE EN LIGNE & ACHAT D'ÉDITION

### Flux éditeur (mise en ligne)

```
[EDT/ADM] Création KiosqueEdition dans Strapi
     - editionId (ex: "CT-2026-05-25")
     - title
     - cover (image)
     - pdfFile (fichier PDF uploadé)
     - publicationDate
     - price (FCFA)
     - isFeatured
          │
          ▼
[EDT/ADM] Status → published
          │
🤖 Apparition automatique sur /kiosque (tri par publicationDate DESC)
🤖 Edition du jour → mise en avant sur la homepage si isFeatured = true
```

### Flux lecteur (achat & téléchargement)

```
[VIS/LEC] Page /kiosque → Sélection édition
     │
     ▼
{Connecté ?}
├── NON → Redirection /inscription
└── OUI ─────────────────────────────────────────────────────►
                                                              │
                              {Abonnement Kiosque/Combiné actif ?}
                              ├── OUI → ✅ Téléchargement direct PDF (lien signé S3)
                              └── NON ──────────────────────────►
                                                              │
                                        Achat unitaire (price)
                                        🤖 Initialisation PAY
                                                              │
                                        {Paiement OK ?}
                                        ├── NON → ⚠ Echec notifié
                                        └── OUI ──────────────►
                                                              │
                                        🤖 Enregistrement achat (Orders)
                                        🤖 Génération lien signé PDF (expiration 24h)
                                        📧 Email avec lien de téléchargement
                                                              │
                                        ✅ Téléchargement PDF disponible
```

### Règles techniques

- Fichiers PDF stockés en stockage objet sécurisé (non accessible directement par URL publique)
- Lien de téléchargement = URL signée, valide 24h, liée au compte utilisateur
- Un abonné Kiosque peut télécharger toutes les éditions publiées pendant la durée de son abonnement

---

## WF-07 — APPLICATION D'UN CODE PROMO

### Flux

```
[LEC] Saisie code promo sur page abonnements
     │
🤖 «API» POST /api/promo-codes/validate  { code, planCode }
     │
{Code existe ?}
├── NON → ⚠ "Code invalide"
└── OUI ──────────────────────────────────────────────────────►
                                                               │
                             {isActive = true ?}
                             ├── NON → ⚠ "Code expiré ou désactivé"
                             └── OUI ─────────────────────────►
                                                               │
                             {usageCount < maxUsage ?}
                             ├── NON → ⚠ "Code épuisé"
                             └── OUI ─────────────────────────►
                                                               │
                             {validUntil > now() ?}
                             ├── NON → ⚠ "Code expiré"
                             └── OUI ─────────────────────────►
                                                               │
                             {Applicable au plan sélectionné ?}
                             ├── NON → ⚠ "Code non valable pour ce plan"
                             └── OUI ─────────────────────────►
                                                               │
                             ✅ Réduction appliquée
                             🤖 Affichage nouveau prix (montant - discount%)
                             [LEC] Confirmation commande → [WF-04]
                                                               │
                             🤖 POST PAIEMENT :
                             usageCount += 1 (PATCH PromoCode)
```

### Types de codes promo

| Type | Description | Exemple |
|---|---|---|
| `PERCENT` | Réduction en % | 20% sur plan annuel |
| `FIXED` | Réduction montant fixe | -5 000 FCFA |
| `FREE_TRIAL` | Essai gratuit N jours | 7 jours offerts |
| `GIFT` | Cadeau (abonnement offert) | Plan mensuel gratuit |

---

## WF-08 — RENOUVELLEMENT & GESTION DU CYCLE D'ABONNEMENT

### Cycle de vie d'un abonnement

```
status = 'active'
     │
     │← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─
     │                                                          │
     ▼                                                     Renouvellement
🤖 CRON J-7 : email "Votre abonnement expire dans 7 jours" 📧
🤖 CRON J-3 : email de rappel 📧
🤖 CRON J-1 : email "Dernière chance" 📧
     │
     ▼
🤖 CRON à endDate :
     │
{Renouvellement auto activé ?}
├── OUI ──────────────────────────────────────────────────────►
│                                                              │
│    🤖 Tentative débit automatique (PAY)
│    │
│    {Paiement OK ?}
│    ├── OUI → 🤖 endDate += durée plan
│    │          📧 Reçu renouvellement
│    │          status reste 'active' ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─►
│    └── NON → 🤖 status = 'payment_failed'
│               📧 Email "Paiement échoué — Mettre à jour CB"
│               🤖 Retry J+1, J+3 (max 3 tentatives)
│               Après 3 échecs → status = 'expired'
│
└── NON ──────────────────────────────────────────────────────►
                                                               │
                                         🤖 status = 'expired'
                                         📧 Email "Abonnement expiré"
                                         CTA "Renouveler" → [WF-04]
                                                               │
                               {Renouvellement dans les 30 jours ?}
                               ├── OUI → ✅ Accès rétabli
                               └── NON → Compte reste LEC (lecteur inscrit)
```

### Statuts d'abonnement

| Statut | Description | Accès premium |
|---|---|---|
| `active` | Abonnement en cours | ✅ |
| `payment_failed` | Paiement auto échoué (en retry) | ✅ (grace period 3j) |
| `expired` | Expiré sans renouvellement | ❌ |
| `cancelled` | Résilié par l'utilisateur | ❌ (jusqu'à fin période) |
| `suspended` | Suspendu par ADM | ❌ |

### Résiliation

```
[ABO] Demande résiliation → /account → "Résilier mon abonnement"
     │
🤖 status = 'cancelled'
🤖 cancelledAt = now()
📧 Email confirmation résiliation
     │
✅ Accès maintenu jusqu'à endDate (pas de remboursement au prorata)
🤖 À endDate → status = 'expired' → accès coupé
```

---

## WF-09 — PUBLICATION OFFRE D'EMPLOI / APPEL D'OFFRES

### Flux recruteur / institution

```
[ANN] Espace /recruteur → Formulaire publication
     │
     Champs Emploi :
     - title, description, companyName, companyLogo
     - location, contractType, salary, deadline
     - requirements, applicationEmail
     - jobCode (généré automatiquement 🤖)
          │
          ▼
[ANN] Soumission + Paiement publication (tarif selon durée)
     │
🤖 Initialisation PAY → [flux paiement WF-04 simplifié]
     │
{Paiement OK ?}
├── NON → ⚠ Offre non publiée, email notification
└── OUI ──────────────────────────────────────────────────────►
                                                               │
                               [ADM/EDT] ✋ Validation manuelle (modération)
                               - Vérification contenu légal
                               - Conformité avec la charte CT
                                                               │
                               {Approuvé ?}
                               ├── NON → 📧 Email refus avec motif → Remboursement
                               └── OUI ─────────────────────────►
                                                               │
                               🤖 Status → 'published'
                               ✅ Offre visible sur /emplois ou /appels-offres
                                                               │
                               🤖 CRON quotidien : vérification deadline
                               🤖 À deadline : status → 'expired', retrait listing
                               📧 Email "Votre offre a expiré" + CTA renouveler
```

### Règles de modération

- Délai de validation : ≤ 24h ouvrées
- Contenu interdit : annonces discriminatoires, offres frauduleuses, contenu hors périmètre
- Tarification : selon durée (7j, 15j, 30j) et type (emploi standard vs. featured)

---

## WF-10 — PROCESSUS FACT-CHECK

### Flux de production

```
[RED] Sélection affirmation à vérifier
(source externe, déclaration publique, rumeur virale)
     │
     ▼
[RED] Recherche & investigation
     - Consultation sources primaires (institutions, documents officiels)
     - Recueil de témoignages contradictoires
     - Consultation experts si nécessaire (≥ 2 sources indépendantes)
     │
     ▼
[RED] Rédaction dans Strapi (FactCheck) :
     - claim (affirmation vérifiée)
     - verdict : VRAI | FAUX | TROMPEUR | INCOMPLET | IMPOSSIBLE_A_VERIFIER
     - explanation (corps de l'article)
     - sources (liste URLs + citations)
     - claimSource (origine de l'affirmation)
     - claimDate
     │
     ▼
[EDT] ✋ Relecture éditoriale & juridique
     │
{Corrections ?}
├── OUI → Renvoi [RED]
└── NON ──────────────────────────────────────────────────────►
                                                               │
                               [EDT] Publication → status = 'published'
                               ✅ Visible sur /ct-verifie
                               🤖 Badge verdict affiché (couleur codée)
```

### Code couleur des verdicts

| Verdict | Couleur | Signification |
|---|---|---|
| `VRAI` | 🟢 Vert | L'affirmation est exacte |
| `FAUX` | 🔴 Rouge | L'affirmation est fausse |
| `TROMPEUR` | 🟠 Orange | Partiellement vrai, contexte trompeur |
| `INCOMPLET` | 🟡 Jaune | Vrai mais incomplet ou hors contexte |
| `IMPOSSIBLE_A_VERIFIER` | ⚪ Gris | Sources insuffisantes |

### Règles éditoriales spécifiques

- Minimum 2 sources vérifiables et indépendantes
- L'affirmation d'origine doit être citée textuellement (pas de paraphrase)
- Droit de réponse : toute personnalité citée peut être contactée avant publication
- Délai de production : 24–72h selon complexité du sujet

---

## WF-11 — NEWSLETTER : INSCRIPTION & ENVOI

### Flux inscription

```
[VIS/LEC] Formulaire newsletter (email + sélection thématiques)
     │
🤖 «API» POST /api/subscriptions  (type = 'newsletter')
     │
{Email déjà inscrit ?}
├── OUI → ⚠ "Vous êtes déjà abonné" (pas d'erreur bloquante)
└── NON ──────────────────────────────────────────────────────►
                                                               │
                               🤖 Enregistrement Subscription (status = 'newsletter_pending')
                               📧 Email double opt-in (confirmation 48h)
                                                               │
                               [VIS] Clic lien confirmation
                               🤖 status = 'newsletter_active'
                               📧 Email de bienvenue (contenu éditorial recommandé)
                               ✅ Inscrit aux envois
```

### Flux envoi automatique

```
🤖 CRON planifié (fréquence par thématique) :
     - Politique : tous les jours ouvrés (07h00)
     - Économie : lundi, mercredi, vendredi (07h00)
     - Sports : mardi, jeudi, samedi (08h00)
     - Culture : vendredi (17h00)
     - International : mercredi (07h00)
          │
          ▼
🤖 Sélection articles (publiés dans les dernières 24h ou 48h)
     - Filtre par thématique souscrite
     - Tri : isFeatured DESC, views DESC, publishedDate DESC
     - Limite : 5 articles par email
          │
          ▼
🤖 Rendu template email (HTML responsive)
🤖 Envoi via provider email (SendGrid / Nodemailer)
          │
{Bounces > 3 ?}
├── OUI → 🤖 status = 'newsletter_bounced' (désinscription auto)
└── NON → ✅ Envoi comptabilisé (taux ouverture trackable)
```

### Désinscription

```
[LEC] Clic "Se désinscrire" (lien footer email ou /account)
     │
🤖 status = 'newsletter_cancelled'
📧 Email de confirmation désinscription
✅ Suppression de toutes les listes d'envoi (conformité RGPD)
```

---

## WF-12 — MULTIMÉDIA : MISE EN LIGNE

### Flux éditeur

```
[RED/EDT] Création MultimediaItem dans Strapi
     - title
     - type : VIDEO | PODCAST | GALLERY | INFOGRAPHIC
     - description
     - videoUrl (YouTube / Dailymotion embed, si type = VIDEO)
     - audioUrl (URL fichier audio, si type = PODCAST)
     - images (galerie, si type = GALLERY)
     - thumbnailMedia (image de couverture)
     - rubric (relation)
     - isPremium
          │
          ▼
[EDT] Status → published
          │
🤖 Visible sur /multimedia et sur la page rubrique associée
🤖 Si isPremium = true → paywall [WF-05]
```

### Règles techniques

| Type | Source vidéo | Hébergement fichier |
|---|---|---|
| `VIDEO` | Embed YouTube / Dailymotion | Aucun fichier direct stocké |
| `PODCAST` | — | Fichier MP3 uploadé dans Strapi |
| `GALLERY` | — | Images uploadées dans Strapi |
| `INFOGRAPHIC` | — | Image haute résolution uploadée |

- Taille max fichier audio : 150 MB
- Formats audio acceptés : MP3, M4A, WAV
- Durée max podcast : 3h (au-delà → découpage en épisodes)

---

## WF-13 — PUBLICITÉ : SOUMISSION & DIFFUSION

### Flux annonceur

```
[ANN] Page /publicite → Sélection AdPackage
     - code (ex: BANNER_HP_PREMIUM)
     - placement (homepage, article, rubrique, sidebar)
     - format (dimensions)
     - price, duration
          │
          ▼
[ANN] Formulaire campagne :
     - companyName, contactEmail
     - creativeUrl (visuel bannière)
     - targetUrl (lien de destination)
     - startDate, endDate
          │
          ▼
[ANN] Soumission → Paiement → [WF-04 simplifié]
          │
[ADM] ✋ Validation créative :
     - Conformité technique (dimensions, poids)
     - Conformité légale (pas de contenu interdit)
     - Alignement avec charte éditoriale CT
          │
{Approuvé ?}
├── NON → 📧 Refus motivé + demande de correction créative
└── OUI ──────────────────────────────────────────────────────►
                                                               │
               🤖 Campagne activée (startDate → endDate)
               🤖 Injection bannière dans les zones de placement
               ✅ Diffusion en cours
                                                               │
               🤖 CRON daily : comptage impressions & clics
               📧 Rapport hebdomadaire annonceur (impressions, CTR)
                                                               │
               🤖 À endDate : campagne désactivée automatiquement
               📧 Rapport final + CTA "Renouveler la campagne"
```

### Zones de placement

| Code placement | Emplacement | Format |
|---|---|---|
| `BANNER_HP_TOP` | Homepage — header | 970×90 px |
| `BANNER_HP_MID` | Homepage — milieu | 728×90 px |
| `BANNER_ARTICLE` | Pages article — entre paragraphes | 300×250 px |
| `BANNER_RUBRIQUE` | Pages rubrique — sidebar | 300×600 px |
| `BANNER_MOBILE` | Mobile — interstitiel | 320×50 px |
| `SPONSORED_ARTICLE` | Article sponsorisé (`isSponsored = true`) | Format article |

---

## RÉCAPITULATIF DES AUTOMATISATIONS (CRON & WEBHOOKS)

### Crons système

| ID | Fréquence | Action | Impact |
|---|---|---|---|
| CRON-01 | Quotidien — 07h00 | Envoi newsletter Politique | Communication |
| CRON-02 | Lun/Mer/Ven — 07h00 | Envoi newsletter Économie | Communication |
| CRON-03 | Mar/Jeu/Sam — 08h00 | Envoi newsletter Sports | Communication |
| CRON-04 | Vendredi — 17h00 | Envoi newsletter Culture | Communication |
| CRON-05 | Quotidien — 00h01 | Vérification abonnements expirant J+7, J+3, J+1 | Monétisation |
| CRON-06 | Quotidien — 01h00 | Débit renouvellement auto abonnements | Monétisation |
| CRON-07 | Quotidien — 02h00 | Expiration des offres d'emploi passées deadline | Emplois |
| CRON-08 | Quotidien — 03h00 | Vérification liens signés PDF kiosque expirés | Kiosque |
| CRON-09 | Quotidien — 06h00 | Rapport performances pub (impressions, CTR) | Publicité |
| CRON-10 | J+3, J+7 post-inscription | Email rappel confirmation compte | Compte |

### Webhooks

| Source | Événement | Action |
|---|---|---|
| CinetPay / PAY | `payment.success` | Création/renouvellement abonnement |
| CinetPay / PAY | `payment.failed` | Notification + retry scheduling |
| Strapi | Article `published` | Invalidation cache ISR Next.js |
| Strapi | Breaking News créé | Invalidation cache header global |
| Email provider | `email.bounced` | Mise à jour statut newsletter → bounced |

### Emails automatiques (synthèse)

| Déclencheur | Destinataire | Objet |
|---|---|---|
| Inscription | Nouvel utilisateur | Confirmez votre email |
| Email non confirmé J+3 | Nouvel utilisateur | Vous avez oublié de confirmer |
| Abonnement activé | ABO | Bienvenue — votre abonnement est actif |
| Abonnement J-7 | ABO | Votre abonnement expire dans 7 jours |
| Abonnement J-3 | ABO | Rappel — 3 jours restants |
| Abonnement J-1 | ABO | Dernier jour de votre abonnement |
| Paiement échoué | ABO | Action requise — paiement non abouti |
| Abonnement expiré | ex-ABO | Votre accès a expiré — Renouveler |
| Résiliation | ABO | Confirmation de résiliation |
| Achat kiosque | Acheteur | Votre édition est disponible [lien PDF] |
| Newsletter inscription | Nouvel abonné NL | Confirmez votre inscription |
| Désinscription NL | Désabonné | Vous êtes bien désinscrit |
| Offre emploi publiée | ANN | Votre offre est en ligne |
| Offre emploi expirée | ANN | Votre offre a expiré |
| Rapport pub hebdo | ANN | Performance de votre campagne |
| Reçu paiement | ABO/Acheteur | Reçu de votre transaction |

---

## RESPONSABILITÉS PAR WORKFLOW

| Workflow | Initiateur | Validateur | Automatisé par |
|---|---|---|---|
| WF-01 Article | RED | EDT | SYS (cache, slug, views) |
| WF-02 Breaking News | EDT/ADM | — (direct) | SYS (cache) |
| WF-03 Compte | VIS | SYS (email confirm) | SYS (JWT, emails) |
| WF-04 Abonnement | LEC | PAY (paiement) | SYS (activation, JWT) |
| WF-05 Paywall | SYS | — | SYS (JWT check) |
| WF-06 Kiosque | EDT (mise en ligne) / LEC (achat) | EDT | SYS (lien signé) |
| WF-07 Code promo | LEC | SYS | SYS (validation règles) |
| WF-08 Renouvellement | SYS (cron) | — | SYS (PAY, emails) |
| WF-09 Emplois | ANN | ADM/EDT | SYS (expiration, PAY) |
| WF-10 Fact-Check | RED | EDT | SYS (cache) |
| WF-11 Newsletter | VIS (inscription) / SYS (envoi) | SYS (double opt-in) | SYS (crons, envoi) |
| WF-12 Multimédia | RED/EDT | EDT | SYS (cache) |
| WF-13 Publicité | ANN | ADM | SYS (diffusion, rapport) |

---

*Document généré — Mai 2026. Toute modification de processus doit être reportée dans ce document et validée par le Directeur de la publication et le Responsable technique.*
