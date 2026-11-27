# 📝 Tâches Restantes — Priorisation

**Statut global** : 90% implémenté · 10% à finaliser

---

## 🔴 Critiques (Affectent la monétisation)

### 1. Payment Gateway — Abonnements payants
**Priorité** : 🔴 CRITIQUE  
**Effort** : 40h  
**Impact** : Revenus annuels ~ FCFA

**À faire :**
- [ ] Choisir provider : Stripe / Paytech / Paysafe / MTN Money
- [ ] Intégrer SDK payment dans front-abonnement
- [ ] API backend pour créer transactions
- [ ] Webhook pour valider paiement
- [ ] Dashboard admin pour gérer transactions
- [ ] Tests paiement (test/prod)
- [ ] Documentation intégration

**Fichiers concernés :**
- `front-abonnement/` (intégration checkout)
- `strapi-abonnement-numerique/` (API transactions)
- `react-dashboard-journal-numerique/` (dashboard transactions)

**Note** : Les modèles `subscription-plan` et `promo-code` sont déjà prêts.

---

### 2. Email Service — Notifications + Newsletter
**Priorité** : 🔴 CRITIQUE  
**Effort** : 30h  
**Impact** : Engagement utilisateurs, newsletter

**À faire :**
- [ ] Choisir provider : SendGrid / AWS SES / Brevo / Mailgun
- [ ] Configuration API keys
- [ ] Implémenter templates email (activation, newsletter, reset)
- [ ] Cronjob pour envoi newsletter
- [ ] Double opt-in RGPD
- [ ] Tracking opens/clicks
- [ ] Dashboard admin : stats newsletters

**Fichiers concernés :**
- `strapi-journal-numerique/` (API envoi email)
- `strapi-abonnement-numerique/` (confirmation abonnement)
- `react-dashboard-journal-numerique/` (gestion newsletters)

**Note** : Collection `newsletter-subscriber` existe, manque service d'envoi.

---

## 🟡 Importants (Core features)

### 3. Affichage Publicités — Rendre les réservations visibles
**Priorité** : 🟡 IMPORTANT  
**Effort** : 15h  
**Impact** : Revenus publicitaires

**À faire :**
- [ ] Intégrer `AdPlaceholder.tsx` dans articles
- [ ] Intégrer dans sidebars (rubriques)
- [ ] Intégrer hero section (homepage)
- [ ] Styles responsive pour différents placements
- [ ] Tracking impressions/clics
- [ ] Dashboard analytics (react-dashboard-journal-numerique)

**Fichiers concernés :**
- `next-journal-numerique/components/AdPlaceholder.tsx` (existe)
- `next-journal-numerique/app/article/[slug]/page.tsx`
- `next-journal-numerique/app/rubrique/[slug]/page.tsx`
- `next-journal-numerique/app/page.tsx`

**Note** : `AdPlaceholder.tsx` et réservations existent, manque intégration UI.

---

### 4. Commentaires — UI Frontend complet
**Priorité** : 🟡 IMPORTANT  
**Effort** : 20h  
**Impact** : Engagement lecteurs

**À faire :**
- [ ] Implémenter `CommentSection` dans `article/[slug]/page.tsx`
- [ ] Formulaire créer commentaire
- [ ] Affichage commentaires imbriqués
- [ ] Tri : récents / populaires / pertinents
- [ ] Votes like/dislike
- [ ] Pagination commentaires
- [ ] Modération (épinglage visible)

**Fichiers concernés :**
- `next-journal-numerique/components/CommentSection.tsx` (existe)
- `next-journal-numerique/components/CommentItem.tsx` (existe)
- `next-journal-numerique/components/CommentForm.tsx` (existe)
- `next-journal-numerique/app/article/[slug]/page.tsx`

**Note** : Composants existent, manque intégration dans article.tsx.

---

## 🟠 Nice-to-have (Améliorations)

### 5. Timeline Gouvernement interactive
**Priorité** : 🟠 MOYEN  
**Effort** : 12h  
**Impact** : UX section gouvernement

**À faire :**
- [ ] Timeline visuelle des événements gouvernementaux
- [ ] Filtres par année/type d'événement
- [ ] Zoom/déplacement sur timeline
- [ ] Liens vers articles associés

**Technos** : Framer Motion (déjà disponible)  
**Fichiers** : `next-journal-numerique/app/gouvernement/page.tsx`

---

### 6. Recherche avancée — Facettes + Pagination backend
**Priorité** : 🟠 MOYEN  
**Effort** : 20h  
**Impact** : Perf recherche pour larges datasets

**À faire :**
- [ ] Ajouter pagination backend (offset/limit)
- [ ] Facettes : filtrer après recherche
- [ ] Boost pertinence (titre > description)
- [ ] Suggestions autocomplete
- [ ] Caching CDN (Cache-Control headers)

**Note** : API consolidée existe, peut être étendue.

---

### 7. Analytics — Dashboard de performance
**Priorité** : 🟠 MOYEN  
**Effort** : 25h  
**Impact** : Data-driven decisions

**À faire :**
- [ ] Tracker : pageviews, clics, temps lecture
- [ ] Dashboard analytics admin
- [ ] Graphiques : articles populaires, sources trafic
- [ ] CSV export

**Technos** : Recharts (déjà dispo)  
**Fichiers** : `react-dashboard-journal-numerique/app/admin/analytics/`

---

## 🔵 Futur (Long-term)

### 8. ElasticSearch — Full-text search
**Priorité** : 🔵 FUTUR  
**Effort** : 40h  
**Impact** : Recherche floue, performance massive datasets

**Note** : À considérer si > 10k articles.

---

### 9. Multilingue (FR/EN)
**Priorité** : 🔵 FUTUR  
**Effort** : 50h  
**Impact** : Atteindre audience anglophone

**À faire** :
- [ ] i18n framework (next-intl)
- [ ] Traductions contenu
- [ ] URL par langue

---

### 10. Progressive Web App (PWA)
**Priorité** : 🔵 FUTUR  
**Effort** : 20h  
**Impact** : Offline access, installation mobile

**À faire** :
- [ ] Service worker
- [ ] Manifest.json
- [ ] Offline caching
- [ ] App shell

---

## 📅 Roadmap suggérée

```
SEMAINE 1-2 (CRITIQUE)
├─ Payment gateway (Stripe)
├─ Email service (SendGrid)
└─ Intégration ads

SEMAINE 3-4 (IMPORTANT)
├─ Commentaires UI
├─ Dashboard analytics
└─ Timeline gouvernement

MOIS 2 (POLISH)
├─ Recherche avancée
├─ Perf optimisations
└─ Tests E2E

MOIS 3+ (FUTUR)
├─ ElasticSearch
├─ Multilingue
└─ PWA
```

---

## 📊 Effort total estimé

| Catégorie | Heures | Semaines |
|-----------|--------|----------|
| Critique | 70h | 2 semaines (3 devs) |
| Important | 35h | 1.5 semaines (2 devs) |
| Nice-to-have | 60h | 2 semaines (1-2 devs) |
| Futur | 110h | 3-4 semaines |
| **TOTAL** | **275h** | **2-3 mois (équipe 2-3 devs)** |

---

## 🎯 Quick wins (Low effort, high impact)

Ces tâches peuvent être faites rapidement :

1. **Intégrer ads dans articles** — 4h
   ```tsx
   // Dans article/[slug]/page.tsx, après le texte
   <AdPlaceholder placement="in-article" />
   ```

2. **Afficher commentaires** — 3h
   ```tsx
   // Dans article/[slug]/page.tsx
   <CommentSection articleId={article.id} />
   ```

3. **Analytics basique** — 6h
   ```
   - Tracker pageviews avec POST /api/analytics
   - Chart Articles populaires dans react-dashboard-journal-numerique
   ```

4. **Newsletter basic** — 5h
   ```
   - Form subscribe dans footer (existe)
   - Cron job pour envoi manuel (SendGrid)
   ```

---

## ⚠️ Points d'attention

### Dépendances externes
- ⚠️ Payment gateway : choisir avant de coder (API différentes)
- ⚠️ Email service : impact sur architecture (async jobs)
- ⚠️ Analytics : peut être cher (vérifier pricing)

### Données critiques
- 🔒 PCI compliance si payment cards
- 🔒 RGPD : double opt-in email, droit oubli
- 🔒 Secrets : API keys en .env, pas en git

### Tests
- [ ] Tests E2E paiement (test mode)
- [ ] Tests email (sandbox)
- [ ] Load tests si traffic élevé

---

## 📞 Contacts / Ressources

| Service | Lien |
|---------|------|
| Stripe | https://stripe.com |
| Paytech | https://www.paytech.sn |
| SendGrid | https://sendgrid.com |
| AWS SES | https://aws.amazon.com/fr/ses |
| Brevo | https://www.brevo.com |
| Framer Motion | https://www.framer.com/motion |
| Next.js i18n | https://next-intl-docs.vercel.app |

---

## 📝 Notes de développement

- Les modèles Strapi sont **prêts** (subscription-plan, promo-code, newsletter-subscriber)
- Les composants React **existent** (CommentSection, AdPlaceholder, etc.)
- Les routes **existent** mais peuvent être **vides ou partielles**
- La **priorité est la monétisation** (payment + ads)
- Les **données utilisateur doivent être sécurisées** (RGPD, PCI)

---

**Última atualización** : 2026-05-29  
**Responsable** : Équipe Tech CT  
**Fréquence de révision** : Hebdomadaire

