# NOTE DE CADRAGE
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-PROMO-001  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document de référence — approbation requise  
**Auteur** : Direction du projet numérique  

---

## FICHE D'IDENTITÉ DU PROJET

| Champ | Valeur |
|---|---|
| **Nom du projet** | Plateforme Numérique Cameroon Tribune |
| **Code projet** | CT-DIGITAL-2026 |
| **Maîtrise d'ouvrage** | SOPECAM — Société de Presse et d'Éditions du Cameroun |
| **Maîtrise d'œuvre** | Équipe technique projet (Chef de projet + développeurs) |
| **Date de lancement** | Janvier 2026 |
| **Date de livraison cible** | Juin 2026 (24 semaines) |
| **Budget enveloppe** | 14 700 000 FCFA |
| **Environnement de prod** | srv1603650.hstgr.cloud (VPS Hostinger) |
| **URL production** | https://srv1603650.hstgr.cloud:444 |

---

## 1. CONTEXTE ET ENJEUX

### 1.1 Contexte institutionnel

La Société de Presse et d'Éditions du Cameroun (SOPECAM), organe de presse nationale créé en 1974, édite le **Cameroon Tribune**, principal quotidien bilingue du Cameroun. Fort de plus de 50 ans d'existence, le journal fait face à la mutation accélérée des habitudes de lecture vers le numérique.

La SOPECAM a engagé depuis 2025 un programme de transformation numérique structuré en deux volets complémentaires :

1. **Plateforme d'abonnement** (`next-abonnement-numerique`) — Gestion des abonnements, kiosque numérique, paiement en ligne. Déployée et opérationnelle depuis fin 2025.
2. **Plateforme éditoriale CT** (le présent projet) — Site éditorial complet : articles, rubriques, multimédia, personnalités, gouvernement, emplois, fact-check.

### 1.2 Enjeux stratégiques

| Enjeu | Description | Niveau de priorité |
|---|---|---|
| **Audience** | Conquérir les lecteurs nativement numériques (18-45 ans, diaspora) | Critique |
| **Souveraineté éditoriale** | Disposer d'un outil 100% maîtrisé, sans dépendance aux réseaux sociaux | Élevé |
| **Monétisation** | Générer des revenus via abonnements premium, publicité ciblée, emplois | Critique |
| **Autorité** | Devenir la référence numérique de l'information institutionnelle camerounaise | Élevé |
| **Continuité** | Assurer la continuité de service 24h/24, 7j/7 sur tous les terminaux | Critique |

### 1.3 Problème à résoudre

Le Cameroon Tribune ne dispose pas actuellement d'une plateforme éditoriale numérique propre. La présence digitale se limite aux réseaux sociaux (non maîtrisés) et à un site obsolète. Ce projet comble ce manque en dotant la rédaction d'un outil complet de publication, de monétisation et de fidélisation.

---

## 2. VISION ET OBJECTIFS

### 2.1 Vision

> *« Faire de Cameroon Tribune la référence numérique incontournable de l'information camerounaise — accessible partout, à tout moment, sur tous les supports, avec un modèle économique durable. »*

### 2.2 Objectifs SMART

| # | Objectif | Mesure | Échéance | Cible |
|---|---|---|---|---|
| O1 | Lancer la plateforme éditoriale complète | Mise en production | Juin 2026 | 100% des modules livrés |
| O2 | Atteindre une audience initiale | Visiteurs uniques/mois | 3 mois post-lancement | 50 000 VU/mois |
| O3 | Convertir les lecteurs en abonnés | Taux de conversion | 6 mois post-lancement | 2% du trafic |
| O4 | Activer la régie publicitaire | Campagnes actives | 2 mois post-lancement | 5 annonceurs actifs |
| O5 | Alimenter le kiosque numérique | Éditions publiées/mois | Dès le lancement | 100% des parutions |
| O6 | Garantir la disponibilité | Uptime mensuel | En continu | ≥ 99% |

---

## 3. PÉRIMÈTRE DU PROJET

### 3.1 Inclus dans le projet

- **Front-end éditorial** (`next-journal-numerique`) : Application Next.js — lecture d'articles, navigation, profils, kiosque, recherche
- **Back-end éditorial** (`strapi-journal-numerique`) : CMS Strapi v5 — gestion de tous les contenus éditoriaux
- **Intégration avec la plateforme d'abonnement** : Session partagée, vérification des droits, redirection abonnement
- **Nginx** : Reverse proxy — routage des requêtes, SSL, ports dédiés (444 front, 1338 back)
- **Infrastructure VPS** : Configuration, déploiement Docker, backup, monitoring
- **Documentation** : Technique, exploitation, administration

### 3.2 Hors périmètre (projet « Abonnement »)

- Gestion des plans d'abonnement et des tarifs
- Paiement en ligne (Mobile Money, carte bancaire)
- Gestion des comptes utilisateurs (base de données utilisateurs)
- Kiosque e-commerce (achat unitaire d'éditions)
- Application mobile native

### 3.3 Interface entre les deux projets

| Fonctionnalité | Responsable | Mécanisme |
|---|---|---|
| Authentification / connexion | Plateforme Abonnement | Redirection + JWT partagé |
| Vérification des droits d'accès premium | Plateforme Abonnement | API `GET /api/me/subscription` |
| Affichage des éditions kiosque | Plateforme CT (consommateur) | API kiosque-editions d'Abonnement |
| Souscription à un abonnement | Plateforme Abonnement | Redirection vers abonnement.ct |
| Codes promo | Plateforme Abonnement | API promo-codes |

---

## 4. LIVRABLES DU PROJET

| Livrable | Phase | Statut |
|---|---|---|
| Infrastructure VPS configurée | Phase 0 | ✅ Terminé |
| CMS strapi-journal-numerique opérationnel (Strapi) | Phase 1 | ✅ Terminé |
| Modèle de données complet (21 types) | Phase 1 | ✅ Terminé |
| next-journal-numerique — pages principales (Accueil, Rubrique, Article) | Phase 2-3 | ✅ Terminé |
| next-journal-numerique — Kiosque numérique | Phase 3 | ✅ Terminé |
| next-journal-numerique — Gouvernement & Personnalités | Phase 4 | ✅ Terminé |
| next-journal-numerique — Emplois & Appels d'offres | Phase 5 | 🔄 En cours |
| Intégration session partagée CT ↔ Abonnement | Phase 6 | 📅 Planifié |
| Régie publicitaire | Phase 7 | 📅 Planifié |
| Optimisation SEO & performance | Phase 8 | 📅 Planifié |
| Tests d'acceptance et recette | Phase 9 | 📅 Planifié |
| Documentation complète | Phase 10 | 🔄 En cours |
| Mise en production officielle | Phase 10 | 📅 Planifié |

---

## 5. ORGANISATION DU PROJET

### 5.1 Équipe projet

| Rôle | Responsabilités | Engagement |
|---|---|---|
| **Chef de projet / Product Owner** | Vision produit, priorisation, validation fonctionnelle, relation SOPECAM | Temps plein |
| **Développeur Full Stack** | Front-end Next.js, back-end Strapi, intégrations API | Temps plein |
| **DevOps** | Infrastructure VPS, Docker, CI/CD, monitoring, sécurité | Mi-temps |
| **Responsable éditorial** | Alimentation du CMS, formation rédaction, validation contenu | Mi-temps |
| **Designer UI/UX** | Maquettes, charte graphique, composants | Ponctuel |

### 5.2 Gouvernance

| Instance | Fréquence | Participants | Objet |
|---|---|---|---|
| **Comité de pilotage** | Mensuel | Direction SOPECAM + Chef de projet | Validation des avancements, arbitrages budgétaires |
| **Revue de sprint** | Bi-mensuelle | Équipe technique + PO | Démonstration des livrables, validation |
| **Point de suivi** | Hebdomadaire | Chef de projet + Dev | Suivi Jira, blocages, priorisation |
| **Réception partielle** | Par phase | PO + Client | Validation et signature des livrables de phase |

### 5.3 Outils de gestion

| Outil | Usage |
|---|---|
| **Jira** | Backlog, sprints, tickets, suivi |
| **GitHub** | Versioning du code (repos next-journal-numerique, strapi-journal-numerique) |
| **Docker / VPS** | Déploiement et infrastructure |
| **Strapi** | CMS de publication éditoriale |

---

## 6. PLANNING DE CADRAGE

```
Phase 0 — Infrastructure          ✅  Sem.  1- 2
Phase 1 — CMS & Modèle données    ✅  Sem.  3- 6
Phase 2 — next-journal-numerique Base           ✅  Sem.  7-10
Phase 3 — Kiosque & Multimédia    ✅  Sem. 11-13
Phase 4 — Gouvernement & Person.  ✅  Sem. 14-16
Phase 5 — Emplois & Appels offres 🔄  Sem. 17-18
Phase 6 — Session partagée        📅  Sem. 19-20
Phase 7 — Régie publicitaire      📅  Sem. 21-22
Phase 8 — SEO & Performance       📅  Sem. 23
Phase 9 — Tests & Recette         📅  Sem. 24
Phase 10 — Mise en prod officielle 📅  Sem. 24
```

**Date de lancement officiel cible : Juillet 2026**

---

## 7. BUDGET DE CADRAGE

| Poste | Coût estimé (FCFA) |
|---|---|
| Infrastructure VPS (12 mois) | 600 000 |
| Développement front-end (phases 2-8) | 7 200 000 |
| Développement back-end / CMS | 2 400 000 |
| DevOps & infrastructure | 1 200 000 |
| Design & UX | 800 000 |
| Tests & recette | 500 000 |
| Formation & documentation | 400 000 |
| Réserve pour aléas (10%) | 1 310 000 |
| **TOTAL** | **14 410 000** |

*Budget enveloppe validé : 14 700 000 FCFA*

---

## 8. CONTRAINTES DU PROJET

### 8.1 Contraintes techniques

| Contrainte | Impact | Mitigation |
|---|---|---|
| VPS unique partagé (CT + Abonnement + autres services) | Risque de saturation des ressources | Monitoring, allocation mémoire Docker |
| GitHub Actions désactivé (limites de facturation) | Pas de CI/CD automatique | Déploiement manuel via git pull + docker build |
| Strapi v5 (version récente, moins de documentation) | Courbe d'apprentissage | Documentation officielle + communauté |
| `NEXT_PUBLIC_*` baked au build time | Variables d'env figées au build | Pattern dual `STRAPI_URL` / `NEXT_PUBLIC_STRAPI_URL` |

### 8.2 Contraintes organisationnelles

- La rédaction doit être formée à l'utilisation du CMS avant le lancement
- Le contenu initial (articles de seed) doit être saisi avant le lancement public
- Les conventions de nommage et la charte éditoriale numérique doivent être définies par la rédaction

### 8.3 Contraintes réglementaires

- Conformité avec la loi camerounaise sur la presse et la communication
- Données personnelles des abonnés soumises aux réglementations en vigueur
- Contenu bilingue (français/anglais) requis pour certaines rubriques

---

## 9. RISQUES IDENTIFIÉS

| # | Risque | Probabilité | Impact | Mesure de mitigation |
|---|---|---|---|---|
| R1 | Retard dans la saisie du contenu initial | Élevée | Élevé | Désigner un responsable éditorial dédié |
| R2 | Panne serveur VPS en production | Moyenne | Critique | Backup quotidien, procédure de restauration documentée |
| R3 | Authentification partagée plus complexe que prévu | Élevée | Élevé | Prototyper tôt, prévoir 2 semaines de marge |
| R4 | Budget dépassé sur les phases de développement | Moyenne | Moyen | Prioriser le MVP, dépiler les fonctionnalités optionnelles |
| R5 | Résistance au changement de la rédaction | Moyenne | Moyen | Formation, accompagnement, interface CMS simplifiée |
| R6 | Performance insuffisante (temps de chargement) | Faible | Élevé | Optimisation Next.js (SSG, ISR), CDN pour les assets |
| R7 | Fuite de données utilisateurs | Faible | Critique | HTTPS, tokens JWT sécurisés, audit sécurité |
| R8 | Indisponibilité prolongée (maintenance VPS) | Faible | Élevé | Fenêtres de maintenance planifiées, communication utilisateurs |

---

## 10. DÉPENDANCES INTER-PROJETS

La plateforme CT dépend fonctionnellement de la plateforme d'Abonnement sur les points suivants :

```
Plateforme Abonnement (opérationnelle)
├── API utilisateurs → consommée par CT pour la session partagée
├── API kiosque-editions → consommée par CT pour le kiosque
├── API subscription-plans → consommée par CT pour l'affichage des offres
├── API promo-codes → consommée par CT pour la validation des codes
└── Authentification JWT → partagée entre les deux domaines
```

**Prérequis avant Phase 6 :** Définir et documenter le contrat d'API entre les deux plateformes (endpoints, format JWT, politique CORS).

---

## 11. CRITÈRES DE SUCCÈS

Le projet sera considéré comme réussi si, dans les 3 mois suivant le lancement officiel :

- [ ] La plateforme est accessible 24h/24 avec un uptime ≥ 99%
- [ ] Les 8 modules fonctionnels sont opérationnels et utilisés par la rédaction
- [ ] Au moins 30 000 visiteurs uniques ont été enregistrés le premier mois
- [ ] La session partagée CT ↔ Abonnement fonctionne sans friction pour l'utilisateur
- [ ] Le kiosque numérique affiche les nouvelles éditions dans les 2 heures suivant leur publication
- [ ] La rédaction publie de manière autonome (sans assistance technique)
- [ ] Les premiers revenus publicitaires ont été générés

---

## 12. APPROBATION

| Rôle | Nom | Signature | Date |
|---|---|---|---|
| Directeur général SOPECAM | | | |
| Directeur de la publication | | | |
| Chef de projet numérique | | | |
| Responsable technique | | | |

---

*Document de cadrage — toute modification substantielle du périmètre, du budget ou du calendrier doit faire l'objet d'un avenant validé par le comité de pilotage.*
