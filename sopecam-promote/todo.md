# SOPECAM PROMOTE — Todo

## Phase 1 : Configuration & Identité visuelle
- [x] Configurer les couleurs institutionnelles SOPECAM (vert, rouge, jaune) dans index.css
- [x] Ajouter les polices Google Fonts (Montserrat + Lato)
- [x] Créer le schéma DB : table subscriptions
- [x] Uploader le logo Cameroon Tribune

## Phase 2 : Landing Page
- [x] Section Hero (logo + slogan + 2 CTA)
- [x] Section Chiffres clés (450k abonnés, 18M vues, 10 pays)
- [x] Section Produits SOPECAM (5 titres presse)
- [x] Configurateur interactif : sélecteur type d'offre (Abonnement / Publicité)
- [x] Configurateur interactif : sélecteur produit/format
- [x] Configurateur interactif : sélecteur durée/plateforme
- [x] Affichage dynamique du tarif en FCFA
- [x] Section Avantages

## Phase 3 : Formulaire Multi-étapes
- [x] Étape 1 : Informations personnelles (nom, prénom, email, téléphone, ville)
- [x] Étape 2 : Détails de l'offre (récapitulatif + choix paiement)
- [x] Étape 3 : Récapitulatif complet avec validation
- [x] Validation des champs à chaque étape
- [x] Barre de progression des étapes
- [x] Page de confirmation avec instructions de paiement

## Phase 4 : Backend & Intégrations
- [x] Procédure tRPC : soumission de souscription
- [x] Génération de reçu PDF téléchargeable (jsPDF)
- [x] Envoi email de confirmation à l'utilisateur avec reçu en pièce jointe
- [x] Notification interne admin SOPECAM à chaque nouvelle souscription
- [x] Stockage des souscriptions en base de données

## Phase 5 : Tests & Livraison
- [x] Tests Vitest pour les procédures backend
- [x] Vérification responsive mobile/tablette/desktop
- [x] Checkpoint et livraison

## Tableau de bord administrateur
- [x] Route /admin protégée par rôle admin (adminProcedure)
- [x] Procédure tRPC : lister les souscriptions avec pagination et filtres
- [x] Procédure tRPC : statistiques globales (total, montant, répartition par type)
- [x] Procédure tRPC : mise à jour du statut d'une souscription
- [x] Procédure tRPC : export CSV des souscriptions filtrées
- [x] Page AdminDashboard : tableau des souscriptions avec pagination
- [x] Filtres : type d'offre, statut, période, recherche texte
- [x] Cartes de statistiques (total souscriptions, montant total, en attente, validées)
- [x] Vue détail d'une souscription avec lien vers le reçu PDF
- [x] Bouton de changement de statut (En attente → Validé → Annulé)
- [x] Export CSV téléchargeable
- [x] Protection de la route admin (redirection si non admin)
- [x] Tests Vitest pour les procédures admin
- [x] Checkpoint et livraison
