# Document de recette M12 — Landing SOPECAM `/promote`

> **Version** : 1.0  
> **Date** : 2026-06-12  
> **Rôle** : QA / Lead dev  
> **Périmètre** : `next-journal-numerique` `/promote`, proxy `strapi-abonnement-numerique`, admin `abonnement`  
> **Contact admin de référence** : mimb.nout@gmail.com  
>
> **Légende résultats** : ✅ PASS · ❌ FAIL · ⚠️ PARTIAL · ⏳ À TESTER

---

## SL-01 — Isolation page `/promote`

> La page ne doit exposer ni le Header ni le Footer de Cameroon Tribune.

### Procédure

1. Ouvrir `https://<CT_DOMAIN>/promote` dans un navigateur.
2. Vérifier visuellement l'absence de la barre de navigation CT (logo + menu principal) et du footer CT (liens légaux, réseaux sociaux).
3. Vérifier que `<title>` et `<meta name="description">` correspondent au contenu SOPECAM, pas au site CT générique.

### Vérification code

- `app/promote/layout.tsx` : aucun import `Header` ni `Footer`.
- `app/layout.tsx` : injecte uniquement `<Providers>{children}</Providers>`.

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Header absent de `/promote` | ⏳ | |
| Footer absent de `/promote` | ⏳ | |
| Title ≠ titre CT générique | ⏳ | |

---

## SL-01b — Aucun lien site vers `/promote`

> La page doit être orpheline : aucun lien entrant depuis le site CT.

### Procédure

Exécuter depuis la racine du repo :

```bash
grep -r "/promote" ct/next-journal-numerique/components ct/next-journal-numerique/src-pages ct/next-journal-numerique/lib \
  --include="*.ts" --include="*.tsx" -n
```

Résultat attendu : **zéro ligne** (ou uniquement des commentaires JSDoc non navigables).

### Référence

Voir `ct/documentation/sopecam-landing-isolation-checklist.md` — dernière vérification : **PASS** (0 lien entrant).

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Header.tsx — pas de lien `/promote` | ✅ | Vérifié Prompt 2.4 |
| Footer.tsx — pas de lien `/promote` | ✅ | Vérifié Prompt 2.4 |
| institutionalPages.tsx — propre | ✅ | Vérifié Prompt 2.4 |
| landing-links.ts — propre | ✅ | Vérifié Prompt 2.4 |
| Re-vérification pré-prod | ⏳ | Relancer le grep ci-dessus |

---

## SL-01c — Métadonnées `robots: noindex`

> La page doit être exclue des moteurs de recherche.

### Vérification code

`app/promote/layout.tsx` doit contenir :

```ts
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  // ...
};
```

### Vérification HTTP

```bash
curl -s https://<CT_DOMAIN>/promote | grep -i "robots"
# Attendu : <meta name="robots" content="noindex,nofollow">
```

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| `metadata.robots` présent dans le code | ✅ | `app/promote/layout.tsx` — confirmé Prompt 2.4 |
| Balise `<meta name="robots">` dans le HTML rendu | ⏳ | Vérifier sur l'URL de prod |

---

## SL-02 — Contenu intégral verbatim (textes + montants vs Annexe A)

> Tous les textes et montants définis dans l'Annexe A du cahier des charges doivent être présents à l'identique.

### Procédure

Parcourir `https://<CT_DOMAIN>/promote` section par section et comparer avec `prompts-landing-sopecam-abonnement.md` § Annexe A.

### Points de contrôle montants critiques

| Produit | Montant attendu | Montant affiché | Résultat |
|---|---|---|---|
| ABO-STANDARD-1M | 10 000 FCFA HT / mois | ⏳ | ⏳ |
| ABO-STANDARD-3M | 25 000 FCFA HT | ⏳ | ⏳ |
| ABO-STANDARD-6M | 45 000 FCFA HT | ⏳ | ⏳ |
| ABO-PREMIUM-1M | 20 000 FCFA HT / mois | ⏳ | ⏳ |
| ABO-PREMIUM-3M | 50 000 FCFA HT | ⏳ | ⏳ |
| ABO-PREMIUM-6M | **90 000 FCFA HT** | ⏳ | ⏳ |
| PUB-BANNER-HOME | Selon grille pub | ⏳ | ⏳ |

> ⚠️ **Point de vigilance** : ABO-PREMIUM-6M = 90 000 FCFA HT (corrigé lors du Prompt 3.4 — valeur précédente erronée 55 000).

### Textes Annexe A à vérifier

| Texte attendu | Présent | Résultat |
|---|---|---|
| Titre héro « Partenariat SOPECAM × Cameroon Tribune » (ou équivalent) | ⏳ | ⏳ |
| Phrase accroche presse | ⏳ | ⏳ |
| Statistiques (tirage, lectorat, ancienneté) | ⏳ | ⏳ |
| Liste prestations disponibles | ⏳ | ⏳ |
| Bloc contact (email, téléphone SOPECAM) | ⏳ | ⏳ |

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Tous les montants conformes Annexe A | ⏳ | |
| ABO-PREMIUM-6M = 90 000 (non 55 000) | ⏳ | Correction appliquée `content.ts` — vérifier rendu |
| Textes presse verbatim | ⏳ | |
| Statistiques exactes | ⏳ | |
| Bloc contact exact | ⏳ | |

---

## SL-02b — Style conforme Annexe D

> La mise en forme doit respecter la charte définie en Annexe D : titres, tableaux, stats, bloc contact.

### Procédure

Inspecter visuellement chaque composant à `https://<CT_DOMAIN>/promote`.

| Élément | Critère Annexe D | Résultat | Erreur / Observation |
|---|---|---|---|
| Titres de section | Uppercase, border-left ou séparateur vert `#066833` | ⏳ | |
| Section abonnement | Fond vert clair, bordure gauche verte (highlight) | ⏳ | |
| Tableaux pricing | Colonnes alignées, ligne sélectionnée ring vert | ⏳ | |
| Bloc stats | Grille 3 colonnes, chiffres grands | ⏳ | |
| Bloc contact | Encadré avec icônes téléphone/email | ⏳ | |
| Palette couleurs | Vert `#066833`, Gold `#D4AF37`, gris neutres | ⏳ | |

---

## SL-03 — Hero : CTA « Voir les offres d'abonnement » scroll OK

> Le bouton CTA dans le héro doit déclencher un scroll fluide vers la section abonnement.

### Procédure

1. Ouvrir `/promote`.
2. Cliquer « Voir les offres d'abonnement » dans le héro.
3. Vérifier que la page scrolle vers la section `id="abonnement"` (ou équivalent).
4. Vérifier que la section est pleinement visible sans overlap du sticky bar.

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Scroll déclenché au clic | ⏳ | |
| Section abonnement atteinte | ⏳ | |
| Section visible (pas masquée par sticky) | ⏳ | |

---

## SL-04 — Section abonnement visuellement prioritaire + boutons « Souscrire »

> La section abonnement doit être mise en avant (highlight visuel) et chaque ligne doit comporter un bouton actionnable.

### Procédure

1. Observer le contraste visuel de la section abonnement vs les autres sections.
2. Vérifier la présence d'un bouton « Souscrire » (ou équivalent) sur chaque ligne produit.
3. Vérifier que les boutons sont actifs (pas `disabled`).

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Section abonnement visuellement distincte | ⏳ | Fond vert clair + bordure gauche `#066833` |
| Boutons « Souscrire » présents sur chaque ligne | ⏳ | |
| Boutons non désactivés par défaut | ⏳ | |

---

## SL-05 — Clic « Souscrire » → modal avec récap produit

> Un clic sur un bouton « Souscrire » doit ouvrir la modale de formulaire avec le récapitulatif du produit sélectionné.

### Procédure

1. Cliquer « Souscrire » sur la ligne ABO-PREMIUM-3M.
2. Vérifier l'ouverture de la modale.
3. Vérifier que le récap affiche bien « ABO-PREMIUM-3M » / « 50 000 FCFA HT ».
4. Répéter pour ABO-STANDARD-1M.

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Modale s'ouvre au clic | ⏳ | |
| Récap produit correct (label + prix) | ⏳ | |
| Modale fermable (Escape + bouton ×) | ⏳ | |
| Focus trapped dans la modale | ⏳ | |
| Scroll body bloqué quand modale ouverte | ⏳ | |

---

## SL-06 — Parcours complet ≤ 3 clics jusqu'à envoi

> L'utilisateur doit pouvoir soumettre une demande en au maximum 3 clics depuis la page.

### Procédure

Mesurer le chemin : **Clic 1** : bouton « Souscrire » → **Clic 2** : remplissage du formulaire (saisie, pas un clic) → **Clic 3** : bouton « Envoyer ma demande ».

| Étape | Action | Nb clics cumulés |
|---|---|---|
| Ouverture modale | Clic « Souscrire » | 1 |
| Saisie nom / email / téléphone | Saisie clavier | — |
| Envoi | Clic « Envoyer ma demande » | 2 |

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Parcours ≤ 3 clics | ⏳ | Attendu : 2 clics (Souscrire + Envoyer) |
| Aucune étape intermédiaire obligatoire | ⏳ | |

---

## SL-07 — Validation champs obligatoires

> Le formulaire doit refuser la soumission si un champ obligatoire est vide ou invalide.

### Procédure

Tester les cas suivants depuis la modale ouverte (produit quelconque) :

| Cas | Action | Comportement attendu |
|---|---|---|
| Formulaire vide | Clic « Envoyer » | Erreurs sur nom, email, téléphone |
| Email invalide (`test@`) | Remplir + envoyer | Erreur format email |
| Téléphone court (`123`) | Remplir + envoyer | Erreur format téléphone |
| Tous champs valides | Remplir + envoyer | Soumission autorisée |

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Erreur si nom vide | ⏳ | |
| Erreur si email vide ou invalide | ⏳ | |
| Erreur si téléphone vide ou invalide | ⏳ | |
| Pas d'envoi réseau si validation échoue | ⏳ | |

---

## SL-08 — Soumission OK → lead enregistré en base

> Après soumission réussie, un lead doit être créé dans Strapi `strapi-abonnement-numerique`.

### Procédure

1. Remplir le formulaire avec des données valides (`Test QA`, `test@sopecam.cm`, `699000001`, produit ABO-STANDARD-1M).
2. Cliquer « Envoyer ma demande ».
3. Vérifier l'écran de succès (CheckCircle2, message de confirmation).
4. Dans l'admin abonnement `/admin/demandes-sopecam`, vérifier la présence du lead.

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Écran succès affiché après soumission | ⏳ | |
| Lead visible dans admin `/admin/demandes-sopecam` | ⏳ | |
| Champs `fullName`, `email`, `phone`, `productCode`, `status=pending` corrects | ⏳ | |
| `submittedAt` horodatage cohérent | ⏳ | |

---

## SL-09 — Email notification admin (mimb.nout@gmail.com)

> L'administrateur doit recevoir un email de notification à chaque nouveau lead.

### Prérequis

- Mailer `strapi-abonnement-numerique` configuré (SMTP ou service transactionnel).
- Destinataire : `mimb.nout@gmail.com`.

### Procédure

1. Soumettre un lead de test (cf. SL-08).
2. Vérifier la réception d'un email sur `mimb.nout@gmail.com` dans les 5 minutes.
3. Contrôler le contenu : nom, email, téléphone, produit sélectionné.

> ⚠️ **Note** : Ce scénario requiert que le service `sendTransactionalEmail` (ou équivalent) soit configuré dans `strapi-abonnement-numerique`. Si le mailer n'est pas encore branché, noter **⏳ PAS IMPLÉMENTÉ** et créer une issue.

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Email reçu sur mimb.nout@gmail.com | ⏳ | |
| Contenu email : nom, email, téléphone, produit | ⏳ | |
| Délai de réception < 5 min | ⏳ | |

---

## SL-10 — Accusé de réception client

> Le prospect doit recevoir un email de confirmation après soumission.

### Prérequis

Même prérequis mailer que SL-09.

### Procédure

1. Soumettre un lead avec `test@sopecam.cm`.
2. Vérifier la réception d'un accusé de réception sur cette adresse.
3. Vérifier la mise en forme (`sendTransactionalEmail`) et la présence du récapitulatif produit.

> ⚠️ **Note** : Comme SL-09, dépend du branchement mailer. Si absent : **⏳ PAS IMPLÉMENTÉ**.

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Email accusé reçu par le prospect | ⏳ | |
| Récapitulatif produit présent | ⏳ | |
| Format `sendTransactionalEmail` respecté | ⏳ | |

---

## SL-11 — Sticky bar mobile si produit sélectionné

> Sur mobile (< 640px), une barre sticky doit apparaître en bas d'écran dès qu'un produit est sélectionné.

### Procédure

1. Ouvrir `/promote` en viewport mobile (DevTools < 640px ou vrai mobile).
2. Cliquer « Souscrire » sur un produit.
3. Vérifier l'apparition de la sticky bar en bas.
4. Vérifier que le bouton « Finaliser ma demande » est visible et cliquable.
5. Vérifier le bouton de fermeture × (retour à l'état sans sélection).
6. Scroller — vérifier que la barre reste fixée.
7. Vérifier l'absence d'overlap avec le contenu (padding `pb-28` sur main).

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Sticky bar apparaît au clic « Souscrire » | ⏳ | |
| Sticky bar reste fixée au scroll | ⏳ | |
| Bouton « Finaliser ma demande » actionnable | ⏳ | |
| Bouton × ferme la sélection | ⏳ | |
| Pas d'overlap contenu / barre (pb-28) | ⏳ | |
| Prise en compte safe-area iOS (notch) | ⏳ | Tester sur Safari iOS |

---

## SL-12 — Admin : liste leads + changement statut

> L'interface admin doit permettre de lister les leads et de modifier leur statut.

### Procédure — Liste

1. Se connecter à `/admin` (compte avec rôle donnant accès à « Commercial »).
2. Naviguer vers `/admin/demandes-sopecam`.
3. Vérifier : tableau avec colonnes date, nom, email, téléphone, produit, prix, statut.
4. Tester le filtre par statut (pending → résultats filtrés).
5. Tester la recherche par nom / email.
6. Tester la pagination si > 20 leads.

### Procédure — Détail & changement statut

1. Cliquer sur un lead dans la liste → panel détail (ou page `/admin/demandes-sopecam/[documentId]`).
2. Changer le statut en « Contacté ».
3. Ajouter une note admin.
4. Cliquer « Sauvegarder ».
5. Vérifier la mise à jour optimiste dans la liste.
6. Recharger la page — vérifier persistance.

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Liste visible et paginée | ⏳ | |
| Filtre statut fonctionne | ⏳ | |
| Recherche nom/email fonctionne | ⏳ | |
| Clic ligne → détail correct | ⏳ | |
| Changement statut → sauvegardé en base | ⏳ | |
| Note admin → persistée | ⏳ | |
| Mise à jour optimiste visible sans reload | ⏳ | |

---

## SL-13 — Rate limit et honeypot anti-spam

### SL-13a — Rate limit (5 req / 15 min / IP)

**Procédure** :

1. Soumettre 5 leads valides rapidement depuis la même IP.
2. À la 6ème tentative, vérifier le retour HTTP 429 et le message d'erreur français dans l'UI.

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| 1-5 soumissions : statut 201 | ⏳ | |
| 6ème soumission : statut 429 | ⏳ | |
| Message d'erreur français dans l'UI | ⏳ | |

### SL-13b — Honeypot `companyWebsite`

**Procédure** (à tester via cURL ou Postman) :

```bash
curl -X POST https://<CT_DOMAIN>/api/promote/subscription-lead \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Bot Test",
    "email": "bot@test.cm",
    "phone": "699000002",
    "productCode": "ABO-STANDARD-1M",
    "productLabel": "Standard 1 mois",
    "productCategory": "abonnement",
    "companyWebsite": "https://spam.example.com"
  }'
```

Réponse attendue : HTTP 200 `{ "ok": true }` (succès silencieux — le lead n'est PAS créé en base).

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Honeypot rempli → réponse 200 silencieuse | ⏳ | |
| Honeypot rempli → lead absent en base | ⏳ | |
| Champ `companyWebsite` invisible dans l'UI | ⏳ | |

---

## SL-14 — Mobile : tableaux scrollables + touch targets 44px

> Sur mobile, les tableaux larges doivent être scrollables horizontalement, et tous les CTA doivent faire ≥ 44px de hauteur.

### Procédure

1. Ouvrir `/promote` sur mobile (< 640px).
2. Vérifier que les tableaux pricing sont scrollables horizontalement (pas de texte tronqué).
3. Inspecter la hauteur des boutons « Souscrire » avec DevTools (`min-h-[44px]`).
4. Vérifier la présence d'un hint scroll (`← Faites défiler →`) sous le tableau grille pub.

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| Tableau abonnement scrollable horizontalement | ⏳ | |
| Tableau grille pub scrollable horizontalement | ⏳ | |
| Hint scroll visible sous grille pub (mobile) | ⏳ | |
| Boutons CTA height ≥ 44px | ⏳ | |

---

## SL-15 — `productCode` invalide rejeté par l'API

> La route `POST /api/promote/subscription-lead` doit rejeter tout `productCode` absent de la liste blanche.

### Procédure (cURL / Postman)

```bash
curl -X POST https://<CT_DOMAIN>/api/promote/subscription-lead \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Test",
    "email": "test@test.cm",
    "phone": "699000003",
    "productCode": "CODE-INEXISTANT",
    "productLabel": "Fake",
    "productCategory": "abonnement"
  }'
```

Réponse attendue : HTTP 400, corps `{ "ok": false, "error": "validation_error" }`.

| Sous-test | Résultat | Erreur / Observation |
|---|---|---|
| productCode invalide → HTTP 400 | ⏳ | |
| Corps de réponse contient `error: "validation_error"` | ⏳ | |
| Lead absent en base après rejet | ⏳ | |

---

## Récapitulatif global

| ID | Scénario | Résultat | Erreur / Observation |
|---|---|---|---|
| SL-01 | `/promote` sans Header/Footer CT | ⏳ | |
| SL-01b | Aucun lien site vers `/promote` | ✅ | Grep Prompt 2.4 — 0 lien entrant |
| SL-01c | `robots` noindex présent | ✅ (code) / ⏳ (prod) | `metadata.robots` confirmé dans le code |
| SL-02 | Contenu verbatim + montants Annexe A | ⏳ | ABO-PREMIUM-6M = 90 000 corrigé |
| SL-02b | Style conforme Annexe D | ⏳ | |
| SL-03 | Hero CTA scroll vers abonnement | ⏳ | |
| SL-04 | Section abonnement prioritaire + boutons | ⏳ | |
| SL-05 | Clic « Souscrire » → modal + récap | ⏳ | |
| SL-06 | Parcours ≤ 3 clics | ⏳ | Attendu : 2 clics |
| SL-07 | Validation champs obligatoires | ⏳ | |
| SL-08 | Soumission → lead en base | ⏳ | |
| SL-09 | Email admin mimb.nout@gmail.com | ⏳ | Dépend du mailer strapi-abonnement-numerique |
| SL-10 | Accusé réception client | ⏳ | Dépend du mailer strapi-abonnement-numerique |
| SL-11 | Sticky bar mobile | ⏳ | |
| SL-12 | Admin liste + changement statut | ⏳ | |
| SL-13 | Rate limit + honeypot | ⏳ | |
| SL-14 | Mobile tableaux + touch 44px | ⏳ | |
| SL-15 | productCode invalide rejeté | ⏳ | |

---

## Notes de déploiement préalables

Ces scénarios nécessitent les variables d'environnement suivantes sur le VPS :

| Variable | Projet | Description |
|---|---|---|
| `CT_URL` | `next-journal-numerique` | URL publique du next-journal-numerique (runtime, non baked) |
| `NEXT_PUBLIC_STRAPI_ABONNEMENT_NUMERIQUE_URL` | `next-journal-numerique` | URL interne `strapi-abonnement-numerique` pour le proxy lead |
| `SMTP_*` ou équivalent | `strapi-abonnement-numerique` | Mailer pour SL-09 et SL-10 |
| `ADMIN_NOTIFICATION_EMAIL` | `strapi-abonnement-numerique` | Destinataire des alertes lead (mimb.nout@gmail.com) |

> **Rappel sécurité** : ne redémarrer que `strapi-journal-numerique`, `next-journal-numerique`, `react-dashboard-journal-numerique` — ne pas toucher aux 10+ autres projets du VPS.

---

*Rapport généré par le lead dev — à compléter lors de la recette en environnement de production/staging.*
