# Migration « Mon compte CT » → Édition numérique (abonnement)

**Prompt** : PROMPT 4.1 — Inventaire des options `UserAccount` CT à migrer  
**Date** : 2026-05-27  
**Principe directeur** : les fonctionnalités exposées à l’abonné doivent être **fonctionnelles** (données réelles, persistance compte), pas des écrans de démo.

---

## Synthèse exécutive

| Zone | État actuel | Cible |
|------|-------------|-------|
| `ct/next-journal-numerique/src-pages/UserAccount.tsx` | **9 onglets, quasi tout en mock** (`userData`, `savedArticles`, `readHistory`, `invoices`…) | **Ne plus servir de hub** — `/account` redirige déjà vers abonnement (`app/account/page.tsx`) |
| Favoris CT réels | **Fonctionnels** via `useFavorites` + `/favorites` (localStorage navigateur) | Persistance compte abonné (Phases 5.1 → 5.3) + menu Édition numérique (4.2) |
| Historique CT réel | **Partiel** : `useReadingHistory` ne stocke que des **rubriques visitées**, pas des articles | Nouveau modèle article + UI (Phases 5.1 → 5.3) |
| Espace abonné web | **Fonctionnel** (Strapi / `strapi-abonnement-numerique`, session `ct-session`) | Hub unique + section **Édition numérique** pour le reste |

### Écart critique à corriger

`UserAccount` affiche des **articles sauvegardés et un historique fictifs** alors que le site CT possède déjà :

- une page **`/favorites`** branchée sur `useFavorites` (localStorage, CRUD réel) ;
- un bouton **Sauvegarder** sur les articles (`Article.tsx`) ;
- un hook **`useReadingHistory`** limité aux rubriques (pas au niveau article).

**Conséquence** : tant que les Phases 5.x ne sont pas livrées, les favoris restent **fonctionnels mais locaux** (perdus au changement d’appareil). L’onglet « Articles sauvegardés » de `UserAccount` est **trompeur** (mock) et ne doit pas être migré tel quel.

---

## Tableau de correspondance — onglets `UserAccount`

Légende **État CT** : `Mock` = données statiques / actions sans effet · `Partiel` = logique réelle incomplète · `Fonctionnel` = comportement utilisable · `Redirect` = plus affiché côté CT.

Légende **État abonnement** : `OK` = implémenté et branché · `À créer` = route / écran / API à livrer.

| Option CT (`UserAccount`) | Sous-fonctionnalités | État CT | Destination abonnement | État abonnement | Source données cible | Priorité | Rendre fonctionnel (prompts) |
|---|---|---|---|---|---|---|---|
| **Tableau de bord** | Stats (articles lus, sauvegardés, abonnement, paiement) | Mock | `/espace-abonne` (`UserDashboard`) | OK | Strapi : `subscribers`, `subscriptions`, `editions`, `notifications`, `devices` | P0 | — (déjà fonctionnel côté abonnement) |
| | Lectures récentes (liste articles) | Mock | `/espace-abonne/edition-numerique/historique` | À créer | `subscriber-activity` / `reading-history` (strapi-abonnement-numerique) | P1 | 5.1 → 5.2 → 5.3 |
| | Articles sauvegardés (aperçu) | Mock | `/espace-abonne/edition-numerique/favoris` | À créer | `subscriber-activity` / `favorites` (strapi-abonnement-numerique) | P1 | 5.1 → 5.2 → 5.3 |
| | Résumé abonnement | Mock | `/espace-abonne/abonnement` | OK | Strapi : `subscriptions`, `subscription-offers` | P0 | — |
| **Mon Kiosque** (`library`) | Bibliothèque PDF / lecteur | Partiel (éditions Strapi + `localStorage` `ct_purchased_editions` + IDs par défaut hardcodés) | `/espace-abonne/kiosque` (+ `/kiosque/[type]`) | OK | Strapi : `editions`, `edition-types`, droits via `subscriptions` | P0 | — (abonnement = source de vérité) |
| | Lien header « Kiosque » | Redirect externe | `/espace-abonne/kiosque` | OK | idem | P0 | — |
| **Mon profil** (`profile`) | Identité (nom, email, téléphone, ville, pays) | Mock (formulaire sans API) | `/espace-abonne/profil` (`UserProfile`) | OK (lecture Strapi ; modification via ticket support) | Strapi : `subscribers` ; tickets : `support-tickets` | P0 | — |
| | Photo / avatar | Mock | `/espace-abonne/profil` (initiales) | OK | Dérivé `subscriber.name` | P2 | Upload avatar (hors scope sync) |
| | Préférences de contenu (rubriques) | Mock (checkboxes locales) | `/espace-abonne/edition-numerique/preferences` | À créer | Nouveau : préférences lecteur (Strapi ou champ subscriber) | P2 | 4.2 (placeholder) puis modèle dédié |
| **Abonnement** (`subscription`) | Plan actif, features, dates, renouvellement auto | Mock | `/espace-abonne/abonnement` (`UserSubscription`) | OK | Strapi : `subscriptions`, `offers`, `renewal-intents`, `payment-transactions` | P0 | — |
| | Changer de formule / payer | Mock (lien `/subscription`) | `/espace-abonne/abonnement` + `/espace-abonne/paiement/abonnement/[offerId]` | OK | Strapi + passerelle paiement | P0 | — |
| | Résiliation | Mock (modal sans effet) | `/espace-abonne/abonnement` (flux support / admin) | Partiel | `subscriptions`, `support-tickets` | P1 | Vérifier parcours résiliation métier |
| **Articles sauvegardés** (`saved`) | Liste, filtres rubrique, suppression | **Mock dans UserAccount** | `/espace-abonne/edition-numerique/favoris` | À créer | **CT fonctionnel ailleurs** : `localStorage` → puis Strapi | P1 | 5.1 → 5.2 → 5.3 |
| **Historique de lecture** (`history`) | Liste articles, progression %, effacer | **Mock dans UserAccount** | `/espace-abonne/edition-numerique/historique` | À créer | Nouveau modèle article (hook actuel = rubriques seulement) | P1 | 5.1 → 5.2 → 5.3 |
| **Notifications** (`notifications`) | Alertes breaking, newsletters, rubriques, promos | Mock (état React local) | **Deux destinations distinctes** | Partiel | Voir tableau détaillé ci-dessous | P1 | 4.2 + backend prefs |
| **Sécurité** (`security`) | Changer mot de passe | Mock (toast local) | `/espace-abonne/profil` (section sécurité) | OK | `POST /api/auth/change-password` | P0 | — |
| | Sessions actives | Mock | `/espace-abonne/appareils` (`UserDevices`) | OK | Strapi : `devices` + fingerprint client | P0 | — |
| | 2FA SMS | Mock | — | À créer | Service auth externe | P3 | Hors scope immédiat |
| | Suppression de compte | Mock | `/espace-abonne/support` (demande) ou API dédiée | À créer | Procédure RGPD / admin | P2 | À définir produit |
| **Factures & Paiements** (`invoices`) | Moyen de paiement, historique factures, PDF | Mock | `/espace-abonne/facturation` (`UserBilling`) | OK | Strapi : `invoices` ; PDF `downloadInvoicePDF` | P0 | — |
| **Déconnexion** | Sidebar / header | Redirect → login abonnement | Session `ct-session` | OK | Cookies partagés + `/api/auth/logout` | P0 | 3.3 (livré) |

---

## Tableau — fonctionnalités CT hors `UserAccount` (à intégrer à l’édition numérique)

| Fonctionnalité CT | Fichiers | État CT | Destination abonnement | État abonnement | Source données | Priorité | Prompts |
|---|---|---|---|---|---|---|---|
| Page **Mes favoris** | `src-pages/Favorites.tsx`, `hooks/useFavorites.ts`, `app/favorites/page.tsx` | **Fonctionnel** (localStorage `cameroon_tribune_favorites`) | `/espace-abonne/edition-numerique/favoris` | À créer | Strapi favoris par `subscriber` | P1 | 4.2, 5.1, 5.2, 5.3 |
| Bouton **Sauvegarder** article | `src-pages/Article.tsx` | **Fonctionnel** (même hook) | idem (sync cross-app) | À créer | idem | P1 | 5.2 (API + merge localStorage à la connexion) |
| Compteur favoris header | `components/Header.tsx` | **Fonctionnel** (local) | Badge optionnel menu Édition numérique | À créer | idem | P2 | 5.2 |
| **Historique rubriques** | `hooks/useReadingHistory.ts` | **Partiel** (10 rubriques max, pas d’articles) | `/espace-abonne/edition-numerique/preferences` ou historique | À créer | Extension modèle 5.1 | P1 | 5.1 (redéfinir le hook article) |
| **Accès éditions achetées** | `lib/editionAccess.ts`, onglet library | **Partiel** (localStorage) | `/espace-abonne/kiosque` | OK | Strapi `subscriptions` + achats | P0 | Ne pas dupliquer — lier depuis menu Édition numérique |
| Redirect **Mon compte** | `app/account/page.tsx` | **Redirect** → `buildAccountUrl()` | `/espace-abonne` ou profil | OK | — | P0 | 4.2 (hub édition numérique si souhaité) |

---

## Tableau — détail « Notifications » (ne pas fusionner à l’aveugle)

| Option CT (`UserAccount.notifications`) | Nature | État CT | Destination abonnement | État abonnement | Notes |
|---|---|---|---|---|---|
| Alertes Breaking News | Préférence éditoriale / push | Mock | `/espace-abonne/edition-numerique/preferences` | À créer | Pas dans `UserNotifications` actuel |
| Newsletter quotidienne / hebdo | Email marketing | Mock | idem ou outil newsletter externe | À créer | — |
| Alertes par rubrique (politique, économie…) | Personnalisation fil | Mock | `/espace-abonne/edition-numerique/preferences` | À créer | — |
| Offres et promotions | Marketing | Mock | `/espace-abonne/notifications` (optionnel) | Partiel | Peut rester campagnes admin |
| **Notifications abonnement** (expiration, paiement, device…) | — | N/A côté CT | `/espace-abonne/notifications` (`UserNotifications`) | **OK** | Strapi `notifications` + `persistEntity` |

---

## Tableau — menu abonnement existant (référence)

| Entrée `UserSidebar` | Route | État | Équivalent CT `UserAccount` |
|---|---|---|---|
| Accueil | `/espace-abonne` | OK | Tableau de bord |
| Kiosque | `/espace-abonne/kiosque` | OK | Mon Kiosque |
| Recherche | `/espace-abonne/recherche` | OK (si `enableAdvancedSearch`) | — (pas dans UserAccount) |
| Mon Abonnement | `/espace-abonne/abonnement` | OK | Abonnement |
| Facturation | `/espace-abonne/facturation` | OK | Factures & Paiements |
| Mon Profil | `/espace-abonne/profil` | OK | Profil + mot de passe |
| Appareils | `/espace-abonne/appareils` | OK | Sécurité → sessions |
| Notifications | `/espace-abonne/notifications` | OK | Notifications **abonnement** (pas newsletters CT) |
| Support | `/espace-abonne/support` | OK | — |
| Organisation | `/espace-abonne/organisation` | OK (B2B) | — |

**À ajouter (PROMPT 4.2)** — section **Édition numérique** :

| Entrée cible | Route | État | Données |
|---|---|---|---|
| Lire sur Cameroon Tribune | lien externe `NEXT_PUBLIC_CT_URL` | À créer | — |
| Mes favoris | `/espace-abonne/edition-numerique/favoris` | À créer | Phase 5 |
| Mon historique | `/espace-abonne/edition-numerique/historique` | À créer | Phase 5 |
| Préférences de lecture | `/espace-abonne/edition-numerique/preferences` | À créer (placeholder acceptable) | Phase 5+ |

---

## Plan pour tout rendre fonctionnel (pas mocké)

Ordre recommandé (aligné `promp-synchronisation.md`) :

```
4.1 ✅ Inventaire (ce document)
4.2   Menu Édition numérique + routes (stubs seulement si API pas prête)
5.1   Content-types Strapi favoris + historique article
5.2   API abonnement `/api/reader/favorites` + `/api/reader/history`
      + migration hooks CT (session → serveur, merge localStorage)
5.3   Pages abonnement favoris/historique avec CRUD réel
```

### Critères « fonctionnel » par feature

| Feature | Critère de done |
|---|---|
| Favoris | Ajout sur CT → visible dans espace abonné ; survit déconnexion / autre appareil ; visiteur anonyme garde localStorage |
| Historique articles | Chaque lecture article enregistre slug + titre + date + progression ; liste + effacement dans abonnement |
| Profil / abonnement / factures / kiosque / appareils | **Déjà fonctionnels** dans abonnement — ne pas réimplémenter sur CT |
| Préférences newsletters / rubriques | Backend + UI dédiée ; jusqu’alors placeholder explicite « Bientôt disponible » |
| UserAccount.tsx | **Déprécié** — garder le fichier pour référence UI ou le retirer du routage ; seule entrée `/account` = redirect |

---

## Fichiers de référence

| Rôle | Chemin |
|---|---|
| Mock complet (à ne pas exposer) | `ct/next-journal-numerique/src-pages/UserAccount.tsx` |
| Redirect compte | `ct/next-journal-numerique/app/account/page.tsx` |
| Favoris fonctionnels CT | `ct/next-journal-numerique/hooks/useFavorites.ts`, `src-pages/Favorites.tsx` |
| Historique partiel CT | `ct/next-journal-numerique/hooks/useReadingHistory.ts` |
| Sidebar abonnement | `abonnement/components/UserSidebar.tsx` |
| Pages abonné | `abonnement/app/(user)/espace-abonne/**` |
| Données Strapi | `abonnement/lib/api.ts` (`fetchAppData`) |

---

## Validation PROMPT 4.1

- [x] Tous les onglets `UserAccount` listés (9 onglets + sous-sections)
- [x] Chaque ligne a une destination claire (abonnement existant, nouvelle route Édition numérique, ou « à créer »)
- [x] Distinction mock / partiel / fonctionnel documentée
- [x] Chemin explicite pour rendre favoris et historique **fonctionnels** (Phases 5.x)
