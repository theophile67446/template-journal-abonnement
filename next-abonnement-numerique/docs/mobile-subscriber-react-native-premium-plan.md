# Plan complet - Déclinaison mobile premium (React Native)

## 1) Objectif produit

Construire une application mobile premium pour la partie abonnée de Cameroon Tribune, centrée sur:
- la lecture rapide et fluide des éditions,
- la gestion claire de l’abonnement,
- une expérience haut de gamme (performance, design, personnalisation, assistance),
- une cohérence forte avec le back-office et les règles métier existantes.

Objectifs business:
- augmenter la rétention mensuelle,
- augmenter le taux de renouvellement,
- réduire les tickets support liés à la connexion, à la facturation et aux appareils.

---

## 2) Positionnement premium

Principes:
- Simplicité d’usage: moins d’actions, plus de contexte utile.
- Vitesse perçue: navigation instantanée, skeletons, préchargement intelligent.
- Confiance: sécurité visible, factures accessibles, appareils maîtrisés.
- Personnalisation: parcours et recommandations adaptées au profil lecteur.

Signature UX premium:
- Typographie éditoriale élégante,
- cartes aérées,
- micro-animations sobres,
- transitions fluides entre sections,
- mode hors-ligne robuste.

---

## 3) Architecture de navigation (React Native)

### 3.1 Structure recommandée

- Root Stack
  - Auth Stack
    - Splash
    - Connexion
    - Mot de passe oublié / Réinitialisation
    - Première connexion
  - Main App (abonné)
    - Bottom Tabs (5 onglets)
      1. Accueil
      2. Lire
      3. Bibliothèque
      4. Notifications
      5. Compte

- Chaque onglet ouvre un Stack local (pour détails et flows internes).

### 3.2 Pourquoi cette structure

- Conforme aux standards premium mobile (iOS/Android).
- Réduit la charge cognitive.
- Favorise la découverte de contenu tout en gardant les réglages dans Compte.

---

## 4) Organisation du menu (abonné)

## 4.1 Bottom tabs (niveau 1)

1. Accueil
- Résumé abonnement
- Dernière édition disponible
- Reprendre la lecture
- Recommandations éditoriales

2. Lire
- Édition du jour en priorité
- Lecteur PDF/texte immersive
- Mode article simplifié

3. Bibliothèque
- Historique des éditions lues
- Téléchargements hors-ligne
- Favoris / Marque-pages
- Recherche par date / type / mot-clé

4. Notifications
- Nouvelles éditions
- Alertes abonnement/facturation
- Messages support

5. Compte
- Profil
- Mon abonnement
- Facturation
- Appareils
- Support
- Paramètres

## 4.2 Menu Compte (niveau 2)

- Mon profil
- Mon abonnement
- Factures et paiements
- Gestion des appareils
- Sécurité (mot de passe, sessions)
- Notifications
- Aide et support
- Déconnexion

---

## 5) Fonctionnalités premium à implémenter

### 5.1 Lecture
- Lecteur PDF avec zoom optimisé.
- Mode lecture article (texte reflow).
- Reprise de lecture automatique (position sauvegardée).
- Marque-pages et surlignage léger.
- Lecture hors-ligne (édition du jour + favoris).

### 5.2 Abonnement et facturation
- Statut d’abonnement toujours visible.
- Renouvellement en 1 à 2 étapes.
- Historique des factures + téléchargement PDF.
- Moyens de paiement locaux et internationaux (selon backend/payment gateway).
- Alertes proactives avant expiration (J-30, J-7, J-1).

### 5.3 Appareils et sécurité
- Liste des appareils actifs.
- Déconnexion d’un appareil spécifique.
- Déconnexion de tous les autres appareils.
- Affichage clair de l’appareil courant.
- Gestion de la limite d’appareils avec messages explicites.

### 5.4 Support premium
- Centre d’aide intelligent (FAQ + recherche).
- Création de ticket en quelques taps.
- Suivi du statut du ticket.
- Canal prioritaire pour abonnés premium (si business le prévoit).

### 5.5 Notifications intelligentes
- Push segmentées (édition, facture, support, marketing).
- Préférences fines par type de notification.
- Deep links vers écran exact.

---

## 6) Parcours utilisateur (user journeys)

### 6.1 Parcours A - Première connexion
1. Ouverture app.
2. Connexion.
3. Vérification profil et abonnement.
4. Écran onboarding court (2 à 3 slides) avec bénéfices premium.
5. Arrivée sur Accueil avec CTA Lire l’édition du jour.

### 6.2 Parcours B - Lecture quotidienne
1. Push Nouvelle édition.
2. Tap push -> ouverture écran Lire.
3. Lecture avec reprise automatique.
4. Sauvegarde progression + suggestion édition connexe.

### 6.3 Parcours C - Expiration imminente
1. Notification J-7.
2. Accès direct Mon abonnement.
3. Renouvellement simplifié.
4. Confirmation paiement + facture instantanée.

### 6.4 Parcours D - Appareil bloqué (limite atteinte)
1. Connexion depuis nouvel appareil.
2. Message limite atteinte.
3. Redirection vers Gestion des appareils.
4. Déconnexion d’un ancien appareil.
5. Reconnexion validée.

### 6.5 Parcours E - Incident utilisateur
1. Accès Support.
2. Création ticket guidée.
3. Suivi du ticket en temps réel.
4. Notification lors de la réponse.

---

## 7) Disposition écrans (layout) et design system

## 7.1 Layout mobile premium
- Header compact, contextuel (titre + actions utiles).
- Cartes de contenu avec hiérarchie typographique nette.
- CTA primaire unique par écran.
- Espaces généreux, contraste fort, lisibilité 100%.

## 7.2 Composants clés
- Carte édition
- Carte abonnement
- Timeline notifications
- Liste appareils avec badge appareil actuel
- Ligne facture téléchargeable
- Empty states premium (guidés)

## 7.3 Motion
- Transitions courtes et fluides (180-250ms).
- Feedback tactile/visuel sur actions critiques.
- Skeleton loaders pour masquer latence réseau.

---

## 8) Architecture technique React Native

## 8.1 Stack recommandée
- React Native avec Expo (ou RN CLI selon contraintes natives).
- Navigation: React Navigation (Native Stack + Bottom Tabs).
- State serveur: TanStack Query.
- State UI local: Zustand (ou Context ciblé).
- Formulaires: React Hook Form + Zod.
- Observabilité: Sentry + analytics produit.
- Notifications push: Expo Notifications ou Firebase (FCM/APNs).

## 8.2 Modules app
- Auth module
- Editions module (liste + lecture + offline)
- Subscription module
- Billing module
- Devices module
- Notifications module
- Support module
- Settings/Profile module

## 8.3 Données et synchro
- Cache local des ressources critiques.
- Stratégie offline-first partielle pour lecture.
- Sync en arrière-plan au retour réseau.
- Politique de rafraîchissement intelligente par écran.

---

## 9) Contrats API et cohérence backend

Back-end à consolider pour mobile:
- Endpoint login + session stable.
- Endpoint devices/register + gestion limite.
- Endpoints facturation et téléchargements facture.
- Endpoint progression de lecture.
- Endpoint préférences notifications.
- Endpoint support (création, listing, détail).

Règles de cohérence:
- Même logique de statut abonnement web/mobile.
- Même règles de sécurité appareils.
- Même source de vérité pour factures et notifications.

---

## 10) Performance, qualité, sécurité

Performance:
- Time to interactive court sur Accueil.
- Images compressées et lazy-loading.
- Préchargement édition du jour.

Qualité:
- Tests unitaires services critiques.
- Tests E2E des parcours A, B, C, D, E.
- Monitoring crash-free sessions.

Sécurité:
- Token sécurisé en stockage chiffré.
- Rotation de session selon politique backend.
- Protection brute-force sur login.

---

## 11) Plan de livraison (roadmap)

### Phase 1 - Fondations (2-3 semaines)
- Setup projet React Native.
- Auth, navigation, design system de base.
- Intégration API principale.

### Phase 2 - Valeur coeur (3-4 semaines)
- Accueil, Lire, Bibliothèque.
- Reprise de lecture.
- Notifications de base.

### Phase 3 - Monétisation et support (2-3 semaines)
- Mon abonnement, facturation, renouvellement.
- Support et tickets.
- Appareils et sécurité.

### Phase 4 - Premium polish (2 semaines)
- Optimisation perf.
- Motion/UI premium.
- Tests E2E, observabilité, hardening.

---

## 12) KPI de succès

Produit:
- DAU/MAU abonné
- Temps moyen de lecture
- Taux de reprise de lecture

Business:
- Taux de renouvellement
- Churn mensuel
- Conversion relance expiration

Qualité:
- Crash-free sessions
- Temps de chargement écrans clés
- Taux de résolution support

---

## 13) Traductions menu FR/EN (référence produit)

- Accueil -> Home
- Lire -> Read
- Bibliothèque -> Library
- Notifications -> Notifications
- Compte -> Account
- Mon abonnement -> My Subscription
- Facturation -> Billing
- Appareils -> Devices
- Support -> Support
- Paramètres -> Settings

---

## 14) Recommandation finale

Pour une version mobile premium réellement différenciante:
1. Prioriser l’excellence du parcours Lecture + Abonnement (valeur directe).
2. Assurer une gestion appareils irréprochable (confiance, sécurité).
3. Livrer une UX premium mesurable (temps, fluidité, rétention).
4. Piloter l’évolution via KPI et feedback abonnés dès la bêta.
