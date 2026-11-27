---
title: Architecture Technique Plateforme Cameroon Tribune
---

> Structure Strapi + Next.js + Schéma de base de données
>
> Version 1.0 \| Date : Avril 2025 \| **Confidentiel**
>
> **STRAPI NEXT.JS POSTGRESQL GOOGLE CLOUD VERCEL**

# Introduction

> Ce document présente l\'architecture technique détaillée pour le
> développement de la plateforme de gestion des abonnements numériques
> de Cameroon Tribune. Il définit les choix technologiques, la structure
> des applications Frontend et Backend, les flux métiers de base, ainsi
> que le modèle de données complet.
>
> **Destinataires :** Équipe de développement, Lead Tech, Ingénieurs
> DevOps et Product Owner.

# Architecture Globale

> Le système repose sur une architecture découplée (Headless) moderne et
> performante, garantissant sécurité et évolutivité.

-   **Frontend :** Next.js 14 + Tailwind CSS + TypeScript

-   **Backend/CMS :** Strapi v5 (Node.js + PostgreSQL)

-   **Stockage fichiers :** Google Cloud Storage (GCS)

-   **Hébergement Frontend :** Vercel

-   **Hébergement Backend :** Google Cloud Run ou VM (Compute Engine)

-   **Base de données :** PostgreSQL (Cloud SQL ou géré sur VM)

-   **Emails transactionnels :** Nodemailer (via SendGrid, Mailgun ou
    SMTP local)

-   **Authentification :** JWT + Refresh Token sécurisés

## Diagramme de communication des couches {#diagramme-de-communication-des-couches .unnumbered}

##  {#section .unnumbered}

# Architecture Backend (Strapi)

## Collections Strapi à créer

+-----------------+----------------------------+----------------------+
| **Collection**  | > **Description**          | > **Relations        |
|                 |                            | > principales**      |
+=================+============================+======================+
| > users         | > Natif Strapi (étendu     | > -\> subscribers    |
|                 | > pour les rôles           | > (1:1), devices     |
|                 | > admin/abonnés).          | > (1:N)              |
+-----------------+----------------------------+----------------------+
| > subscribers   | > Fiches des abonnés       | > -\> users (1:1),   |
|                 | > (informations métier).   | > subscriptions      |
|                 |                            | > (1:N)              |
+-----------------+----------------------------+----------------------+
| > subs          | > Catalogue des offres     | > -\> subscriptions  |
| cription-offers | > d\'abonnement.           | > (1:N)              |
+-----------------+----------------------------+----------------------+
| subscriptions   | > Historique et            | > -\> subscribers    |
|                 | > abonnements actifs.      | > (N:1), offers      |
|                 |                            | > (N:1)              |
+-----------------+----------------------------+----------------------+
| edition-types   | > Catégories de            | > -\> editions (1:N) |
|                 | > publications (ex: CT,    |                      |
|                 | > Nyanga).                 |                      |
+-----------------+----------------------------+----------------------+

+-----------------+----------------------------+----------------------+
| **Collection**  | > **Description**          | > **Relations        |
|                 |                            | > principales**      |
+=================+============================+======================+
| > editions      | > Éditions PDF publiées.   | > -\> edition-types  |
|                 |                            | > (N:1)              |
+-----------------+----------------------------+----------------------+
| > devices       | > Appareils enregistrés    | > -\> users (N:1)    |
|                 | > pour un utilisateur      |                      |
|                 | > (anti-abus).             |                      |
+-----------------+----------------------------+----------------------+
| > payments      | > Transactions             | > -\> subscribers    |
|                 | > financières.             | > (N:1),             |
|                 |                            | > subscriptions      |
|                 |                            | > (N:1)              |
+-----------------+----------------------------+----------------------+
| > invoices      | > Factures générées.       | > -\> payments       |
|                 |                            | > (1:1), subscribers |
|                 |                            | > (N:1)              |
+-----------------+----------------------------+----------------------+
| > notifications | > Messages système et      | > -\> subscribers    |
|                 | > métier (email, in-app).  | > (N:1)              |
+-----------------+----------------------------+----------------------+
| email-campaigns | > Campagnes marketing.     | > -\> users          |
|                 |                            | > (créateur)         |
+-----------------+----------------------------+----------------------+
| > activity-logs | > Traçabilité des actions  | > -\> users (acteur) |
|                 | > sensibles.               |                      |
+-----------------+----------------------------+----------------------+
| support-tickets | > Demandes d\'assistance   | > -\> subscribers    |
|                 | > des utilisateurs.        | > (N:1)              |
+-----------------+----------------------------+----------------------+

## Configuration Strapi

### Plugins recommandés :

> ,

### Middleware personnalisé :

(GCS provider),

> .
>
> : Vérifie la limite de 3 appareils max par utilisateur.
>
> : Intercepte les requêtes de téléchargement PDF selon la validité de
> l\'abonnement.

### Cron Jobs (Node-cron) :

-   Vérification quotidienne des expirations (J-7, J-3, J-1, J0).

-   Génération des alertes de renouvellement.

## API Endpoints principaux

+----------+---------------------------+-------------------------------+
| **M      | **Endpoint**              | **Description**               |
| éthode** |                           |                               |
+==========+===========================+===============================+
| POST     | > /api/auth/local         | Authentification utilisateur  |
|          |                           | (retourne JWT).               |
+----------+---------------------------+-------------------------------+

+----------+---------------------------+-------------------------------+
| **M      | **Endpoint**              | **Description**               |
| éthode** |                           |                               |
+==========+===========================+===============================+
| POST     | >                         | Réinitialisation de mot de    |
|          |  /api/auth/reset-password | passe.                        |
+----------+---------------------------+-------------------------------+
| GET      | > /api/editions           | Liste des éditions filtrée    |
|          |                           | pour le kiosque.              |
+----------+---------------------------+-------------------------------+
| GET      | > /                       | Génère une URL signée GCS si  |
|          | api/editions/:id/download | droits valides.               |
+----------+---------------------------+-------------------------------+
| GET      | > /api/subscribers/me     | Infos du profil abonné.       |
+----------+---------------------------+-------------------------------+
| PUT      | > /api/subscribers/me     | Mise à jour du profil abonné. |
+----------+---------------------------+-------------------------------+
| GET      | > /api/subscriptions/me   | Liste et statut des           |
|          |                           | abonnements de                |
|          |                           | l\'utilisateur.               |
+----------+---------------------------+-------------------------------+
| POST     | > /api/devices/register   | Enregistre l\'empreinte de    |
|          |                           | l\'appareil courant.          |
+----------+---------------------------+-------------------------------+
| DELETE   | > /api/devices/:id        | Supprime un appareil          |
|          |                           | (révocation).                 |
+----------+---------------------------+-------------------------------+
| POST     | > /api/support-tickets    | Création d\'un ticket de      |
|          |                           | support.                      |
+----------+---------------------------+-------------------------------+

# Architecture Frontend (Next.js)

## Structure des pages et routes (App Router)

## Composants principaux

##  {#section-1 .unnumbered}

+-----------------------------+----------------------------------------+
| **Composant**               | **Rôle / Description**                 |
+=============================+========================================+
| > AuthGuard /               | HOC/Wrappers de protection de routes   |
| >                           | (redirige si non loggé ou expiré).     |
| > SubscriptionGuard         |                                        |
+-----------------------------+----------------------------------------+
| > Navbar , Sidebar ,        | Structure principale de l\'interface   |
| >                           | utilisateur.                           |
| > DashboardLayout           |                                        |
+-----------------------------+----------------------------------------+
| > KioskGrid , EditionCard , | Affichage et filtrage des éditions     |
| >                           | numériques.                            |
| > FilterBar                 |                                        |
+-----------------------------+----------------------------------------+
| > PDFReader                 | Intégration de react-pdf ou iframe     |
|                             | sécurisée pour lecture fluide.         |
+-----------------------------+----------------------------------------+
| > SubscriptionStatus ,      | Alertes d\'expiration et résumé du     |
| >                           | statut actuel.                         |
| > RenewalBanner             |                                        |
+-----------------------------+----------------------------------------+
| > DeviceList                | Gestion des appareils (affichage,      |
|                             | révocation).                           |
+-----------------------------+----------------------------------------+

## Gestion d\'état et Sécurité Frontend

-   **Data Fetching :** Utilisation de et la validation.

> ou
>
> pour la mise en cache

-   **État global :** (ou React Context simple) pour stocker les

> informations utilisateur non critiques.

-   **Sécurité des Tokens :** Le JWT doit être stocké dans un cookie
    géré par les API Routes (Next.js) pour éviter les attaques XSS.

-   **Middleware Next.js :** Protection des routes serveur avant rendu.

# Flux Applicatifs Clés

## Flux 1 : Authentification {#flux-1-authentification .unnumbered}

au niveau

> Saisie Login/Password → Appel API Strapi → Validation → Strapi renvoie
> JWT
>
> → Next.js stocke JWT en cookie httpOnly → Redirection Dashboard selon
> droits.

## Flux 2 : Publication d\'une édition (Admin) {#flux-2-publication-dune-édition-admin .unnumbered}

##  {#section-2 .unnumbered}

> Upload du PDF dans Strapi → Validation unicité (Type + Date) → Upload
> fichier vers Cloud Storage → Génération automatique de la cover →
> Sauvegarde
>
> BDD → Déclenchement hook notification abonnés.

## Flux 3 : Accès au kiosque (Utilisateur) {#flux-3-accès-au-kiosque-utilisateur .unnumbered}

> Accès page Kiosque → Middleware vérifie l\'abonnement → Appel API avec
> JWT → Strapi filtre les éditions retournées selon la période de
> l\'abonnement → Affichage grille.

## Flux 4 : Téléchargement / Lecture PDF sécurisée {#flux-4-téléchargement-lecture-pdf-sécurisée .unnumbered}

> Clic sur \"Lire\" → Appel avec JWT → Backend
>
> vérifie les droits stricts → Backend génère une URL signée Cloud
> Storage (expiration 15 min) → Frontend charge l\'URL dans la liseuse
> PDF.

## Flux 5 : Gestion des appareils {#flux-5-gestion-des-appareils .unnumbered}

> Login réussi → Récupération empreinte navigateur (User-Agent, IP) →
>
> Vérification table → Si \> 3, compte flagué suspendu & alertes →
> Sinon, appareil enregistré.

## Flux 6 : Expiration d\'abonnement {#flux-6-expiration-dabonnement .unnumbered}

> Cron quotidien → Détecte abonnements à J-7/J-3/J-1 → Envoi email
> rappel → À J0 minuit, statut passe à \"expiré\" → Révocation
> automatique des accès kiosque.

# Schéma de Base de Données

## Table : users

  ------------------------------------------------------------------------
  **Champs**   id, email, password_hash, role, status, created_at,
               updated_at, last_login
  ------------ -----------------------------------------------------------
  **Index**    email (UNIQUE)

  ------------------------------------------------------------------------

## Table : subscribers

##  {#section-3 .unnumbered}

  -------------------------------------------------------------------------
  **Champs**   id, user_id (FK), first_name, last_name, email, phone,
               category (ENUM: institution, entreprise,
               organisation_internationale, personnel, vip), status (ENUM:
               actif, suspendu, inactif), created_by, created_at,
               updated_at
  ------------ ------------------------------------------------------------
  **Index**    user_id (UNIQUE), email (UNIQUE), status, category

  -------------------------------------------------------------------------

1.  **Table : subscription_offers**

  -----------------------------------------------------------------------
  **Champs**        id, name, duration_months, price_fcfa, access_types
                    (JSON), is_active, created_at
  ----------------- -----------------------------------------------------
  **Données         6 mois / 26 250 FCFA, 12 mois / 52 500 FCFA
  initiales**       

  -----------------------------------------------------------------------

## Table : subscriptions

  ---------------------------------------------------------------------------
  **Champs**        id, subscriber_id (FK), offer_id (FK), start_date,
                    end_date, status (ENUM: actif, expiré, suspendu),
                    renewed_from (self FK nullable), created_at, updated_at
  ----------------- ---------------------------------------------------------
  **Contraintes**   end_date \> start_date

  **Index**         subscriber_id, status, end_date
  ---------------------------------------------------------------------------

2.  **Table : edition_types**

  -----------------------------------------------------------------------
  **Champs**    id, name, code, description, is_active, sort_order,
                created_at
  ------------- ---------------------------------------------------------

  -----------------------------------------------------------------------

## Table : editions

  ---------------------------------------------------------------------------
  **Champs**        id, title, slug, publication_date, edition_type_id (FK),
                    pdf_file_url, cover_image_url, storage_path, summary,
                    keywords (JSON), editorial_category, status (ENUM: draft,
                    published, archived), created_by (FK), created_at
  ----------------- ---------------------------------------------------------
  **Contraintes**   UNIQUE(edition_type_id, publication_date)

  **Index**         publication_date, edition_type_id, status
  ---------------------------------------------------------------------------

## Table : devices

  ---------------------------------------------------------------------------
  **Champs**        id, user_id (FK), device_name, device_type, browser,
                    ip_address, location_approx, last_active_at, is_blocked,
                    created_at
  ----------------- ---------------------------------------------------------
  **Contraintes**   Max 3 appareils non-bloqués par user_id

  **Index**         user_id, is_blocked
  ---------------------------------------------------------------------------

## Table : payments & 6.9 Table : invoices

+-----------+----------------------------------------------------------+
| **P       | > id, subscriber_id (FK), subscription_id (FK),          |
| ayments** | > amount_fcfa, payment_date, payment_method, reference,  |
|           | > status, notes                                          |
+===========+==========================================================+
| **I       | > id, payment_id (FK), subscriber_id (FK),               |
| nvoices** | > invoice_number (UNIQUE), issue_date, period_start,     |
|           | > period_end, amount_fcfa, pdf_url                       |
+-----------+----------------------------------------------------------+

## 6.10 Autres Tables (Notifications, Logs, Support) {#autres-tables-notifications-logs-support .unnumbered}

> : id, subscriber_id, type, title, message, is_read, sent_at
>
> : id, actor_id, action (ENUM), target_type, target_id, details,
>
> ip_address
>
> message
>
> : id, subscriber_id, subject, status (ouvert/résolu),

## Diagramme de Relations (Simplifié) {#diagramme-de-relations-simplifié .unnumbered}

# Sécurité Technique

### Authentification :

> en HttpOnly Cookie.

### Protection Fichiers PDF :

> JWT valide 15 min. Refresh Token de 7 jours
>
> Les PDF ne sont jamais exposés
>
> publiquement. Utilisation de *Signed URLs* Google Cloud Storage.

-   **Rate Limiting :** Mise en place d\'un limiteur de requêtes sur les
    endpoints d\'authentification pour éviter les attaques brute-force.

-   **Anti-abus :** Blocage automatique des comptes dépassant 3
    appareils différents.

-   **RBAC :** Rôles stricts pour l\'administration (Super Admin,
    Éditeur, Support, Marketing).

# Infrastructure et Déploiement

-   **Environnements :** Développement (local), Staging
    (pré-production), Production.

-   **CI/CD :** GitHub Actions déclenchant les tests, le build et le
    déploiement.

-   **Hébergement :** Frontend sur Vercel (déploiement auto via Git),
    Backend sur Google Cloud Run (conteneur Docker).

-   **Monitoring :** Sentry pour remonter les exceptions Front/Back,

> Google Cloud Monitoring pour l\'infra.

## Variables d\'environnement clés {#variables-denvironnement-clés .unnumbered}

# Recommandations Techniques

-   Assurer une optimisation sévère des PDF en amont de l\'upload ou via
    un script Backend pour garantir un chargement rapide sur mobile.

> Mettre en place la suppression logique (Soft Delete) au lieu de
>
> la suppression physique dans la BDD pour préserver l\'historique des
> abonnements.

-   Utiliser TypeScript rigoureusement sur le Frontend pour interfacer
    proprement avec les types générés par Strapi.

# Annexe -- Packages NPM Recommandés

+----------------+-----------------------------------------------------+
| **E            | **Packages Principaux**                             |
| nvironnement** |                                                     |
+================+=====================================================+
| **Frontend     | > react-pdf , zustand , swr , axios ,               |
| (Next.js)**    | > react-hook-form , zod                             |
|                |                                                     |
|                | , date-fns , tailwindcss , shadcn/ui (composants),  |
|                |                                                     |
|                | > js-cookie .                                       |
+----------------+-----------------------------------------------------+
| **Backend      | \@strapi/plugin-email , nodemailer , node-cron ,    |
| (Strapi)**     | sharp (pour génération preview cover),              |
|                | \@google-cloud/storage , uuid , bcryptjs .          |
+----------------+-----------------------------------------------------+

> Document Technique - Plateforme Cameroon Tribune \| Structure et
> Architecture de Données
