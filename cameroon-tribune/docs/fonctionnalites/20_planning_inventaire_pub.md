# Spécifications : Système de Gestion d'Inventaire Publicitaire (AIMS)

### 1. Introduction & Objectif
L'Inventaire Publicitaire est le moteur de rentabilité de la plateforme. Ce système (Ad Inventory Management System) permet de visualiser en temps réel quel espace est libre, réservé ou occupé, évitant ainsi le "Overbooking" (double réservation) et facilitant la planification commerciale sur 12 mois.

### 2. Architecture des Données (Backend)
Pour le développeur Backend, la structure de données suggérée est une table `advertising_slots` liée à une table `campaign_bookings`.

**Modèle `AdSlot`** :
*   `id` : unique_id
*   `slug` : (ex: `header-masthead`, `article-in-read`)
*   `max_concurrent_campaigns` : Nombre de bannières tournantes autorisées (ex: 3 pour un leaderboard).
*   `price_unit` : Prix de base.

**Modèle `Booking`** :
*   `slot_id` : Relation
*   `start_date` / `end_date` : Plage de réservation.
*   `status` : `PENDING` (Réservé mais non payé), `ACTIVE` (En cours), `COMPLETED`.
*   `advertiser_id` : Client.

### 3. Logique de Disponibilité (Algorithme)
Pour une période `[P_START, P_END]`, un emplacement est **DISPONIBLE** si :
`Count(ActiveBookings where dates overlap) < Slot.max_concurrent_campaigns`

### 4. Interface de Visualisation (Frontend Admin/Commercial)
*   **Vue Calendaire (Heatmap)** : Une grille montrant les 31 jours du mois. Chaque cellule change de couleur :
    *   🟢 **Vert** : 100% disponible.
    *   🟡 **Orange** : Partiellement occupé (ex: 1 slot restant sur 3).
    *   🔴 **Rouge** : Complet (Occupé).
*   **Timeline interactive** : Barre de progression horizontale montrant les noms des marques occupant l'espace sur le trimestre.

### 5. Simulateur de Réservation (Commercial Tool)
L'interface de la page `/publicite` doit permettre à l'annonceur ou au commercial de :
1.  Sélectionner une date de début et de fin.
2.  Lancer "Vérifier la disponibilité".
3.  Le système filtre instantanément les formats affichés pour ne garder que ceux qui ont de la place libre sur cette période précise.

### 6. Flux de Travail (Workflow)
1.  **Demande** : L'annonceur remplit le formulaire avec ses dates.
2.  **Option** : Le système bloque l'espace pendant 48h (Statut `PENDING`).
3.  **Validation** : Après paiement, le statut passe en `ACTIVE`.
4.  **Livraison** : Les créas sont uploadées et le planning est mis à jour.

### 7. Bénéfices Métier
*   **Zéro Erreur** : Impossible de vendre deux fois le même Header exclusif.
*   **Transparence** : L'annonceur sait exactement quand il peut passer sa campagne.
*   **Optimisation** : Identification rapide des "périodes creuses" pour proposer des promotions flash.

### 8. Intégration Article & Page Publicité
*   **Front-office** : Sur la page `/publicite`, ajout d'un widget "Disponibilité Live" sous chaque format.
*   **Back-office** : Dashboard dédié à la régie pour manipuler les dates.

---
*Note : Cette documentation sert de cahier des charges pour l'implémentation de l'API de réservation et du moteur de rendu calendaire.*
