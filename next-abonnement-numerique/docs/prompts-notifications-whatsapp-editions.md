# Prompts — Notifications WhatsApp des nouvelles éditions

> **Fichier** : `abonnement/docs/prompts-notifications-whatsapp-editions.md`  
> **Cahier des charges source** : [`../../cahier-des-charges-notifications-whatsapp-editions.md`](../../cahier-des-charges-notifications-whatsapp-editions.md)  
> **Projet** : `abonnement/` (Next.js 16, App Router) + `strapi-abonnement-numerique/` (Strapi)  
> **Règle d'usage** : exécuter **un seul prompt à la fois**. Ne passer au suivant qu'après validation de la checklist du prompt courant.  
> **Contrainte impérative** : l'email existant reste le canal par défaut. Aucune régression sur le lifecycle édition existant.

---

## Guide d'utilisation pour l'agent IA

| Principe | Application |
|---|---|
| **Un prompt = une micro-tâche** | Ne jamais fusionner deux prompts ; ne pas anticiper les phases suivantes |
| **Lire avant d'agir** | Ouvrir et lire **tous** les fichiers listés dans « Fichiers à lire obligatoirement » |
| **Ne pas inventer** | Réutiliser les helpers, types et conventions existants ; pas de nouvelle lib sans justification |
| **Ne pas casser l'existant** | Lifecycle édition existant, template `new_edition_highlight`, envoi email batché, frontend admin/abonné existant |
| **Ne jamais exposer les secrets** | Token WhatsApp, `STRAPI_API_TOKEN` — jamais côté client, jamais dans les logs, jamais dans les réponses frontend |
| **Scope minimal** | Modifier uniquement les fichiers cités dans le prompt ; pas de refactor hors sujet |
| **Valider** | Cocher la checklist avant de passer au prompt suivant |
| **Commits** | Un commit par prompt validé (message français, impératif) — **uniquement si l'utilisateur le demande** |

### Template interne de chaque prompt

```
RÔLE → CONTEXTE → FICHIERS À LIRE → TÂCHE → CONTRAINTES → LIVRABLES → VALIDATION → INTERDITS
```

### Ordre d'exécution

| Phase | Prompts | Priorité |
|---|---|---|
| 0 — Audit baseline | PROMPT 0 | Bloquant |
| 1 — Schéma et service backend | PROMPT 1, 2 | Bloquant |
| 2 — Routes admin backend | PROMPT 3 | Bloquant |
| 3 — Lifecycle édition | PROMPT 4 | Bloquant |
| 4 — Admin frontend | PROMPT 5, 6, 7 | Bloquant |
| 5 — Abonné frontend | PROMPT 8 | Bloquant |
| 6 — Journalisation et logs | PROMPT 9 | Bloquant |
| 7 — Tests et recette | PROMPT 10 | Validation |

### Surfaces à ne pas régresser

| Surface | Fichier / route | Comportement à préserver |
|---|---|---|
| Lifecycle édition Strapi | `strapi-abonnement-numerique/src/api/edition/content-types/edition/lifecycles.ts` | Déclenchement création publiée + brouillon → publié |
| Envoi email existant | Fonction envoi template `new_edition_highlight` | Envoi batché aux abonnés actifs, template, lien de lecture |
| Admin paramètres | `abonnement/app/admin/parametres/page.tsx` | Sections existantes (email, plateforme) intactes |
| Admin abonnés | `abonnement/app/admin/abonnes/` | CRUD abonné existant non altéré |
| Profil abonné | `abonnement/app/(user)/espace-abonne/profil/` | Informations personnelles intactes |
| Modèle subscriber | `strapi-abonnement-numerique/src/api/subscriber/` | Champs existants inchangés |
| Publication édition | Aucun blocage de publication | Erreur WhatsApp → fallback email, jamais stop |

---

## PROMPT 0 — Audit de baseline (lecture seule)

**Type** : exploration — **aucune modification de code**.

```
RÔLE
Tu es un ingénieur full-stack Next.js / Strapi. Tu audites le système existant
de notification des nouvelles éditions avant d'y greffer le canal WhatsApp.

CONTEXTE
Le cahier des charges est dans :
  C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md
Le système actuel envoie un email transactionnel aux abonnés actifs lors de la
publication d'une édition, via le lifecycle Strapi de l'entité édition.
Tu dois confirmer le flux existant avant toute modification.

FICHIERS À LIRE OBLIGATOIREMENT
- C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md (intégralité)
- strapi-abonnement-numerique/src/api/edition/content-types/edition/lifecycles.ts
- strapi-abonnement-numerique/src/api/subscriber/content-types/subscriber/schema.json
- strapi-abonnement-numerique/src/api/platform-setting/content-types/platform-setting/schema.json
- strapi-abonnement-numerique/src/api/platform-setting/services/platform-setting.ts
- abonnement/components/pages/admin/AdminSettings.tsx (ou AdminParametres)
- abonnement/components/pages/admin/AdminSubscriberForm.tsx
- abonnement/app/admin/abonnes/nouveau/page.tsx
- abonnement/app/admin/abonnes/[id]/modifier/page.tsx
- abonnement/app/(user)/espace-abonne/profil/page.tsx
- abonnement/lib/data.ts (types Subscriber, PlatformSetting)
- abonnement/contexts/AppContext.tsx (gestion state subscriber)

TÂCHE
1. Identifier la fonction exacte qui déclenche l'envoi email dans le lifecycle édition (nom, fichier, ligne).
2. Lister le payload exact de l'email envoyé (template utilisé, variables).
3. Documenter le schéma subscriber actuel : tous les champs, types, présence d'un champ phone/téléphone.
4. Documenter le schéma platform-setting actuel.
5. Vérifier si un mécanisme de log de notification existe déjà.
6. Vérifier le formulaire admin création/modification abonné : sections, champs, validation.
7. Vérifier la structure de la page profil abonné : cartes, sections, API appelées.
8. Lister toutes les API routes frontend Next.js liées aux abonnés (CRUD, import).
9. Produire un résumé ≤ 30 lignes : état confirmé, divergences, champs téléphone manquants, risques.

CONTRAINTES
- Ne modifier aucun fichier.
- Citer les chemins de fichiers et numéros de ligne quand possible.
- Signaler toute divergence entre le cahier des charges et le code actuel.

LIVRABLE
Rapport texte structuré : Confirmé / Divergences / Champs manquants / Risques / Fichiers impactés.

VALIDATION
- [ ] Aucun fichier modifié
- [ ] Fonction d'envoi email identifiée (fichier, nom, ligne)
- [ ] Schéma subscriber documenté (tous les champs)
- [ ] Présence ou absence de champ phone confirmée
- [ ] Schéma platform-setting documenté
- [ ] Structure AdminSubscriberForm documentée
- [ ] Structure page profil abonné documentée
- [ ] Modèle de log existant identifié ou absence confirmée

INTERDITS
- Proposer du code
- Lancer une implémentation
- Modifier un fichier
```

---

## PROMPT 1 — Migration schéma `subscriber` (ajout `newEditionNotificationChannel`)

**Fichier à modifier** : `strapi-abonnement-numerique/src/api/subscriber/content-types/subscriber/schema.json`

```
RÔLE
Tu es un développeur Strapi. Tu ajoutes le champ newEditionNotificationChannel
au modèle subscriber pour permettre le choix du canal de notification.

CONTEXTE
Le cahier des charges exige un champ énumération sur le subscriber :
- Nom : newEditionNotificationChannel
- Type : enumeration (email | whatsapp)
- Défaut : email
- Non obligatoire (rétrocompatibilité)

FICHIERS À LIRE OBLIGATOIREMENT
- strapi-abonnement-numerique/src/api/subscriber/content-types/subscriber/schema.json
- C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md (section 4.1)

TÂCHE
1. Ajouter le champ newEditionNotificationChannel au schéma JSON du subscriber.
2. Configurer type enumeration avec valeurs ["email", "whatsapp"].
3. Définir default: "email", required: false, private: false.

CONTRAINTES
- Ne pas supprimer ni renommer de champ existant.
- La valeur par défaut "email" garantit la rétrocompatibilité.

LIVRABLES
- schema.json modifié

VALIDATION
- [ ] Champ présent avec enum ["email", "whatsapp"]
- [ ] default: "email", non requis
- [ ] Aucun champ existant supprimé
- [ ] npm run build strapi-abonnement-numerique sans erreur

INTERDITS
- Modifier d'autres champs du subscriber
- Exposer le champ sans vérifier les permissions
```

---

## PROMPT 2 — Service WhatsApp transactionnel (`whatsapp.ts`)

**Fichier à créer** : `strapi-abonnement-numerique/src/utils/whatsapp.ts`

```
RÔLE
Tu es un développeur backend Node.js. Tu crées le service d'envoi transactionnel
WhatsApp via l'API Cloud Meta (WhatsApp Business Platform).

CONTEXTE
Le service WhatsApp doit :
- Lire la configuration depuis platform-setting
- Normaliser les numéros au format international (+2376XXXXXXXX)
- Construire le payload JSON attendu par /v20.0/{phone-number-id}/messages
- Appeler l'API avec le token d'authentification
- Retourner un résultat structuré { success, messageId?, error? }
- Ne jamais exposer le token dans les logs ou les erreurs

FICHIERS À LIRE OBLIGATOIREMENT
- C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md (section 10)
- strapi-abonnement-numerique/src/api/platform-setting/services/platform-setting.ts
- strapi-abonnement-numerique/src/utils/ (utilitaires existants, style de code)
- strapi-abonnement-numerique/package.json (node-fetch ou axios disponible ?)

TÂCHE
1. Créer strapi-abonnement-numerique/src/utils/whatsapp.ts.
2. Exporter sendWhatsAppTemplateMessage(params):

interface WhatsAppSendParams {
  to: string;              // 2376XXXXXXXX
  templateName: string;
  languageCode: string;
  components?: Array<{
    type: "header" | "body" | "button";
    parameters: Array<{ type: "text"; text: string }>;
  }>;
}

interface WhatsAppSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

3. Normalisation du numéro :
   - Supprimer espaces, +, -, parenthèses
   - Si commence par 237 → international
   - Si commence par 6 → préfixer 237
   - Sinon → erreur "format invalide"

4. Appel API :
   - URL : {WHATSAPP_API_BASE_URL}/{WHATSAPP_PHONE_NUMBER_ID}/messages
   - Headers : Authorization Bearer {token}, Content-Type application/json
   - Body JSON conforme au cahier des charges section 10.1

5. Gestion erreurs : réseau, API 4xx/5xx, token manquant — toujours retour structuré.
6. Masquer le token dans tous les logs.

CONTRAINTES
- Utiliser fetch natif (Node 20).
- Ne pas ajouter de nouvelle dépendance.
- Token jamais loggé (même en debug).
- Ne jamais crasher le processus appelant.

LIVRABLES
- strapi-abonnement-numerique/src/utils/whatsapp.ts

VALIDATION
- [ ] sendWhatsAppTemplateMessage exportée
- [ ] Normalisation : +237 6 99 88 77 66 → 237699887766
- [ ] Normalisation : 699887766 → 237699887766
- [ ] Numéro invalide → erreur "format invalide"
- [ ] Payload JSON conforme Meta Cloud API
- [ ] Aucun log contenant le token
- [ ] TypeScript compile sans erreur

INTERDITS
- Logger le token WhatsApp
- Bloquer le processus sur erreur API
- Utiliser une dépendance externe non listée
```

---

## PROMPT 3 — Route backend test WhatsApp admin

**Fichier à créer** : `strapi-abonnement-numerique/src/api/whatsapp-test/`

```
RÔLE
Tu es un développeur Strapi. Tu crées une route admin sécurisée pour tester
l'envoi WhatsApp depuis les paramètres de la plateforme.

CONTEXTE
Le cahier des charges exige un bouton "Tester WhatsApp" (section 5.3).
Le test doit : demander un numéro, appeler une route backend, envoyer un message
de test, afficher succès/erreur, ne jamais exposer le token.

FICHIERS À LIRE OBLIGATOIREMENT
- C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md (section 5.3)
- strapi-abonnement-numerique/src/utils/whatsapp.ts (PROMPT 2)
- strapi-abonnement-numerique/src/api/platform-setting/services/platform-setting.ts

TÂCHE
1. Créer une route Strapi personnalisée : POST /api/whatsapp/test (admin uniquement).
   Structure : routes/whatsapp-test.ts, controllers/whatsapp-test.ts

2. Le controller :
   - Reçoit { phoneNumber: string }
   - Lit la configuration WhatsApp depuis platform-setting
   - Vérifie whatsappNotificationsEnabled === true
   - Vérifie config complète (token, phoneNumberId)
   - Appelle sendWhatsAppTemplateMessage avec message de test
   - Retourne { success, messageId?, error? } sans exposer le token

CONTRAINTES
- Route protégée admin (token admin requis).
- Token jamais dans la réponse.
- Timeout 15s max sur l'appel API WhatsApp.

LIVRABLES
- Route POST /api/whatsapp/test fonctionnelle
- Controller WhatsApp test

VALIDATION
- [ ] POST accessible avec token admin
- [ ] 401 sans token ou token invalide
- [ ] 400 si phoneNumber absent/invalide
- [ ] 400 si WhatsApp non activé ou config incomplète
- [ ] 200 + { success: true, messageId } si envoi réussi
- [ ] Aucun token dans les réponses

INTERDITS
- Rendre la route publique
- Logger le token dans le contrôleur
- Hardcoder le numéro de téléphone de test
```

---

## PROMPT 4 — Modification du lifecycle édition (canal dual)

**Fichier à modifier** : `strapi-abonnement-numerique/src/api/edition/content-types/edition/lifecycles.ts`

```
RÔLE
Tu es un développeur Strapi. Tu modifies le lifecycle de l'entité édition pour
supporter l'envoi WhatsApp en complément de l'email, avec fallback email obligatoire.

CONTEXTE
Le lifecycle édition actuel détecte création publiée ou brouillon → publié.
Pour chaque abonné actif, il envoie un email via le template new_edition_highlight.
Tu ajoutes la branche WhatsApp SANS casser le flux email existant.

FICHIERS À LIRE OBLIGATOIREMENT
- strapi-abonnement-numerique/src/api/edition/content-types/edition/lifecycles.ts
- strapi-abonnement-numerique/src/utils/whatsapp.ts (PROMPT 2)
- strapi-abonnement-numerique/src/api/platform-setting/services/platform-setting.ts
- C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md (sections 8, 12)

TÂCHE
1. Localiser la fonction actuelle qui itère sur les abonnés et envoie l'email.
2. NE PAS supprimer la logique d'envoi email existante.
3. Ajouter, APRÈS la boucle email, une logique par abonné :

Pour chaque abonné actif :
  a. Lire newEditionNotificationChannel (défaut email si absent)
  b. Si email → déjà traité (ne pas envoyer 2 fois)
  c. Si whatsapp :
     - Vérifier whatsappNotificationsEnabled
     - Vérifier config complète (token, phoneNumberId)
     - Récupérer et normaliser le téléphone
     - Si téléphone absent/invalide → log, fallback email
     - Si OK → sendWhatsAppTemplateMessage avec template new_edition_highlight
     - Si échec → fallback email

4. Composants du template WhatsApp :
   - subscriberName, platformName ("Cameroon Tribune"), editionTitle,
     date (JJ/MM/AAAA), lien de lecture (/espace-abonne/lecture/{editionId})

5. Journaliser chaque erreur : subscriberId, email, téléphone, editionId,
   canal demandé, canal utilisé, erreur, date.

CONTRAINTES
- La publication d'une édition ne doit JAMAIS échouer à cause de WhatsApp.
- Envoi WhatsApp wrappé dans try/catch.
- Email = comportement par défaut inchangé.
- Pas de double envoi email à un même abonné.
- Lien de lecture identique à l'email.

LIVRABLES
- lifecycles.ts modifié

VALIDATION
- [ ] Lifecycle email existant non modifié
- [ ] Abonné canal=whatsapp + config OK → appel sendWhatsAppTemplateMessage
- [ ] Abonné canal=whatsapp + config KO → fallback email
- [ ] Abonné canal=email → email uniquement (pas de doublon)
- [ ] Abonné sans champ → email (défaut)
- [ ] WhatsApp désactivé globalement → tous en email
- [ ] Erreur WhatsApp → log + fallback + continue
- [ ] npm run build sans erreur

INTERDITS
- Supprimer ou altérer la logique email existante
- Bloquer la publication si WhatsApp échoue
- Doublon email + WhatsApp pour un même abonné
- Logger le token WhatsApp dans le lifecycle
```

---

## PROMPT 5 — Section configuration WhatsApp dans paramètres admin

**Fichiers à modifier** : composants admin paramètres (identifiés au PROMPT 0)

```
RÔLE
Tu es un développeur frontend Next.js. Tu ajoutes une section "API WhatsApp"
dans la page des paramètres administrateur.

CONTEXTE
La page paramètres admin doit afficher une nouvelle section après la config email.
Cette section permet d'activer/désactiver WhatsApp, configurer les identifiants
API Meta, et tester l'envoi.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/app/admin/parametres/page.tsx (ou AdminSettings)
- C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md (sections 5, 5.1, 5.2, 5.3)
- strapi-abonnement-numerique/src/api/platform-setting/content-types/platform-setting/schema.json
- abonnement/lib/api-client.ts (appels API admin)

TÂCHE
1. Identifier le composant de la page paramètres admin.

2. Créer WhatsAppSettingsSection.tsx dans abonnement/components/admin/ :
   - Titre : "API WhatsApp"
   - Description : "Configuration des notifications WhatsApp pour les nouvelles éditions"

3. Champs du formulaire :
   - Activation : switch whatsappNotificationsEnabled
   - Fournisseur : select whatsappProvider (meta-cloud-api)
   - Phone Number ID : input whatsappPhoneNumberId
   - Business Account ID : input whatsappBusinessAccountId (optionnel)
   - Access Token : input password avec état "Token configuré" / "Token non configuré"
     → Si token existe : badge vert, champ vide pour nouvelle valeur
     → Champ vide à la soumission : ne pas écraser le token existant
   - Nom expéditeur : input whatsappSenderName (défaut "Cameroon Tribune")
   - Template : input whatsappTemplateNewEdition (défaut "new_edition_highlight")
   - Langue : select whatsappTemplateLanguage (fr, en)
   - URL API : input whatsappApiBaseUrl (défaut "https://graph.facebook.com/v20.0")

4. Bouton "Tester WhatsApp" :
   - Ouvre un dialogue demandant un numéro destinataire
   - Appelle POST /api/whatsapp/test (PROMPT 3)
   - Affiche toast succès ou erreur
   - Token jamais dans le frontend

5. Intégrer le composant dans la page paramètres, après la section email.

CONTRAINTES
- Réutiliser les composants UI existants.
- Token géré côté backend : frontend ne reçoit jamais sa valeur.
- Bouton test désactivé si config incomplète.
- Sauvegarde via l'API platform-setting existante.

LIVRABLES
- WhatsAppSettingsSection.tsx créé
- Page paramètres modifiée

VALIDATION
- [ ] Section "API WhatsApp" visible dans /admin/parametres
- [ ] Tous les champs présents et fonctionnels
- [ ] Token masqué après sauvegarde, badge "Token configuré" affiché
- [ ] Token non exposé dans le HTML
- [ ] Bouton test fonctionnel (dialogue + appel route + résultat)
- [ ] Bouton test désactivé si config incomplète

INTERDITS
- Afficher le token WhatsApp en clair
- Envoyer le token dans une réponse frontend
- Modifier la structure des autres sections
```

---

## PROMPT 6 — Choix du canal dans le formulaire admin abonné

**Fichiers à modifier** : composants formulaire abonné admin (identifiés au PROMPT 0)

```
RÔLE
Tu es un développeur frontend Next.js. Tu ajoutes le champ newEditionNotificationChannel
dans les formulaires admin de création et de modification d'un abonné.

CONTEXTE
Le cahier des charges (sections 6.1, 6.2) exige que l'admin puisse choisir
Email ou WhatsApp lors de la création et voir/modifier ce choix en modification.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/components/pages/admin/AdminSubscriberForm.tsx
- abonnement/app/admin/abonnes/nouveau/page.tsx
- abonnement/app/admin/abonnes/[id]/modifier/page.tsx
- abonnement/lib/data.ts (types Subscriber)
- C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md (sections 6.1, 6.2)

TÂCHE
1. Ajouter une section "Notifications" avec un champ select/radio :
   - Label : "Canal pour les nouvelles éditions"
   - Options : Email, WhatsApp
   - Défaut : Email
   - Visible dès l'ouverture du formulaire

2. Validation :
   - Si WhatsApp → téléphone obligatoire et format international valide
   - Si téléphone absent → message "Un numéro de téléphone valide est requis"
   - Si téléphone invalide → message "Format international requis : +237 6XX XXX XXX"
   - Bloquer la soumission si WhatsApp + téléphone invalide

3. Formulaire modification : pré-remplir la valeur enregistrée, permettre changement.

4. Envoyer le champ dans le payload API création ET modification.

CONTRAINTES
- Email sélectionné par défaut.
- Réutiliser les composants de formulaire existants.
- Messages d'erreur en français.

LIVRABLES
- Formulaire création modifié (section Notifications)
- Formulaire modification modifié (pré-rempli)

VALIDATION
- [ ] Section "Notifications" visible dans les deux formulaires
- [ ] Email sélectionné par défaut à la création
- [ ] WhatsApp → téléphone requis, bloqué si invalide
- [ ] Modification pré-remplit la valeur enregistrée
- [ ] Valeur sauvegardée en base après création ET modification

INTERDITS
- Rendre le champ obligatoire (null accepté = email)
- Casser la validation existante du formulaire
```

---

## PROMPT 7 — Import par lot : colonne `notificationChannel`

**Fichiers à modifier** : logique d'import abonné (identifiée au PROMPT 0)

```
RÔLE
Tu es un développeur frontend/backend. Tu ajoutes la prise en charge de la colonne
optionnelle notificationChannel dans l'import CSV/Excel des abonnés.

CONTEXTE
Le cahier des charges (section 6.3) exige l'acceptation de : email, mail,
whatsapp, whatsap, wa. Normalisation : mail→email, whatsap→wa→whatsapp.
Si whatsapp sans téléphone valide → rejet de la ligne avec message explicite.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/app/api/import/preview/route.ts
- abonnement/app/api/import/execute/route.ts
- C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md (section 6.3)

TÂCHE
1. Localiser la logique d'import par lot.
2. Ajouter colonne optionnelle notificationChannel :
   - Absente → email
   - Normaliser : mail→email, whatsap→whatsapp, wa→whatsapp
   - Invalide → email
3. Validation WhatsApp + téléphone :
   - Si whatsapp sans téléphone valide → REJET avec message explicite
   - "Ligne X : WhatsApp sélectionné mais téléphone absent ou invalide"
4. Mettre à jour la preview pour afficher le canal.

CONTRAINTES
- Colonne strictement optionnelle.
- Rejet explicite (pas de fallback silencieux).
- Ne pas modifier le format des imports existants.

LIVRABLES
- Logique d'import modifiée (preview + execute)

VALIDATION
- [ ] Import sans colonne → toutes les lignes en email
- [ ] mail → normalisé en email
- [ ] whatsap / wa → normalisé en whatsapp
- [ ] whatsapp + téléphone valide → accepté
- [ ] whatsapp + téléphone absent → rejeté avec message
- [ ] Aucune régression sur imports existants

INTERDITS
- Rendre la colonne obligatoire
- Accepter WhatsApp sans téléphone
```

---

## PROMPT 8 — Carte préférences notification dans le profil abonné

**Fichiers à modifier** : page profil abonné (identifiée au PROMPT 0)

```
RÔLE
Tu es un développeur frontend Next.js. Tu ajoutes une carte "Préférences de
notification" dans le profil abonné.

CONTEXTE
Le cahier des charges (section 7) exige que l'abonné puisse choisir son canal
de réception des nouvelles éditions depuis son profil.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/app/(user)/espace-abonne/profil/page.tsx
- abonnement/components/pages/user/ (composants profil existants)
- abonnement/lib/data.ts (types Subscriber)
- abonnement/contexts/AppContext.tsx
- C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md (section 7)

TÂCHE
1. Créer NotificationPreferencesCard.tsx dans abonnement/components/user/ :
   - Titre : "Préférences de notification"
   - Sous-titre : "Choisissez comment recevoir les alertes de nouvelles éditions"

2. Contenu :
   - Canal actuel affiché (Email ou WhatsApp avec icône)
   - Sélecteur Email / WhatsApp
   - Si Email : afficher l'adresse email
   - Si WhatsApp : afficher le numéro de téléphone
   - Message d'aide : "Cette préférence concerne uniquement les notifications
     de nouvelles éditions."

3. Validation :
   - WhatsApp choisi → vérifier téléphone présent et format international
   - Si absent → "Aucun numéro de téléphone enregistré. Contactez le support."
   - Si invalide → "Format international requis. Contactez le support."
   - Bloquer le changement si téléphone invalide
   - Email choisi → aucune validation supplémentaire

4. Sauvegarde : PATCH API subscriber, toast confirmation, refresh AppContext.

5. Intégrer la carte dans la page profil.

CONTRAINTES
- Responsive, réutiliser les composants UI existants.
- Ne pas permettre WhatsApp sans téléphone valide.
- Ne pas modifier le téléphone depuis cette carte.

LIVRABLES
- NotificationPreferencesCard.tsx créé
- Page profil modifiée

VALIDATION
- [ ] Carte visible dans le profil
- [ ] Canal actuel correctement affiché
- [ ] Changement WhatsApp : validation téléphone, bloqué si invalide
- [ ] Changement Email : immédiat
- [ ] Message d'aide visible
- [ ] Sauvegarde persistée, toast affiché

INTERDITS
- Permettre WhatsApp sans téléphone valide
- Modifier le téléphone de l'abonné
```

---

## PROMPT 9 — Modèle de log et journalisation des envois

**Fichiers à créer/modifier** : content-type `notification-log` Strapi + lifecycle

```
RÔLE
Tu es un développeur Strapi. Tu crées un modèle de log pour tracer les envois
de notifications (email et WhatsApp) et l'intègres dans le lifecycle édition.

CONTEXTE
Le cahier des charges (section 13) exige une journalisation structurée.
Statuts : sent, failed, fallback_email_sent, fallback_email_failed, skipped.

FICHIERS À LIRE OBLIGATOIREMENT
- C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md (section 13)
- strapi-abonnement-numerique/src/api/edition/content-types/edition/lifecycles.ts (PROMPT 4)

TÂCHE
1. Créer le content-type notification-log avec les champs :
   - subscriberId (string), subscriberEmail (string?), subscriberPhone (string?)
   - editionId (string), editionTitle (string?)
   - channel (enum: email, whatsapp)
   - requestedChannel (enum: email, whatsapp)
   - status (enum: sent, failed, fallback_email_sent, fallback_email_failed, skipped)
   - provider (string), providerMessageId (string?)
   - fallbackUsed (boolean), errorMessage (text?)
   - sentAt (datetime)

2. Dans le lifecycle édition (PROMPT 4), après chaque tentative d'envoi :
   - Créer une entrée notification-log avec tous les champs applicables
   - Ne pas bloquer si la création du log échoue (try/catch)

3. Rendre le modèle accessible dans l'admin Strapi.

CONTRAINTES
- Log créé de manière asynchrone (ne pas ralentir l'envoi).
- Token WhatsApp jamais dans errorMessage.
- Logs créés pour email ET WhatsApp.

LIVRABLES
- Content-type notification-log créé
- Lifecycle mis à jour avec création de logs

VALIDATION
- [ ] Content-type créé avec tous les champs
- [ ] Log créé pour chaque envoi réussi (email + WhatsApp)
- [ ] Log créé pour chaque fallback et échec
- [ ] Aucun token dans les logs
- [ ] Échec création log ne bloque pas l'envoi
- [ ] Liste visible dans l'admin Strapi

INTERDITS
- Logger le token WhatsApp
- Bloquer l'envoi si création log échoue
```

---

## PROMPT 10 — Tests et recette finale

**Type** : validation — tests manuels et automatisés.

```
RÔLE
Tu es un ingénieur QA. Tu exécutes la recette complète selon les critères
d'acceptation du cahier des charges (section 16).

CONTEXTE
Tous les prompts 0 à 9 ont été exécutés et validés. Recette finale.

FICHIERS À LIRE OBLIGATOIREMENT
- C:/app/cameroun tribune/cahier-des-charges-notifications-whatsapp-editions.md (section 16)
- Tous les fichiers modifiés par les prompts 1 à 9

TÂCHE
Exécuter les tests ci-dessous. Noter : ✓ OK, ✗ ÉCHEC, ⚠ PARTIEL.

**Tests admin paramètres :**
1. [ ] Section "API WhatsApp" visible dans /admin/parametres
2. [ ] Tous les champs présents et fonctionnels
3. [ ] Token masqué après sauvegarde (badge "Token configuré")
4. [ ] Champ token vide ne l'efface pas
5. [ ] Bouton "Tester WhatsApp" fonctionnel avec numéro valide
6. [ ] Bouton test affiche erreur avec numéro invalide
7. [ ] Bouton test désactivé si config incomplète

**Tests formulaire création abonné :**
8. [ ] Section "Notifications" visible
9. [ ] Email sélectionné par défaut
10. [ ] WhatsApp sélectionnable, téléphone requis
11. [ ] WhatsApp + téléphone absent → bloqué avec message
12. [ ] WhatsApp + téléphone valide → création OK
13. [ ] Canal sauvegardé après création

**Tests formulaire modification abonné :**
14. [ ] Canal actuel affiché
15. [ ] Changement Email ↔ WhatsApp possible
16. [ ] Changement sauvegardé après rechargement

**Tests profil abonné :**
17. [ ] Carte "Préférences de notification" visible
18. [ ] Canal actuel correctement affiché
19. [ ] Changement WhatsApp : validation téléphone
20. [ ] Changement Email : immédiat

**Tests envoi notification :**
21. [ ] Abonné sans préférence → reçoit email (pas de régression)
22. [ ] Abonné configuré Email → reçoit email
23. [ ] Abonné configuré WhatsApp + config OK → reçoit WhatsApp
24. [ ] Abonné configuré WhatsApp + config KO → fallback email
25. [ ] WhatsApp désactivé globalement → tous en email
26. [ ] Erreur API WhatsApp → ne bloque pas la publication
27. [ ] Modification édition déjà publiée → pas de nouvelle notification
28. [ ] Log créé pour chaque envoi (email ET WhatsApp)

**Tests import par lot :**
29. [ ] Colonne absente → toutes les lignes email
30. [ ] Colonne whatsapp + téléphone valide → import OK
31. [ ] Colonne whatsapp + téléphone absent → rejet avec message

LIVRABLE
Rapport de recette avec statut de chaque test et anomalies documentées.

VALIDATION
- [ ] Tous les tests cochés ou anomalies documentées avec plan d'action
- [ ] Aucune régression sur l'envoi email existant
- [ ] Token WhatsApp jamais exposé côté frontend ou dans les logs

INTERDITS
- Marquer un test OK sans l'avoir exécuté
- Ignorer une anomalie
- Modifier du code pendant la recette (sauf correctif critique documenté)
```

---

## Fichiers impactés — Vue d'ensemble

| Prompt | Fichier | Opération |
|---|---|---|
| 0 | Audit multisources | Lecture seule |
| 1 | `strapi-abonnement-numerique/src/api/subscriber/content-types/subscriber/schema.json` | Modification |
| 2 | `strapi-abonnement-numerique/src/utils/whatsapp.ts` | Création |
| 3 | `strapi-abonnement-numerique/src/api/whatsapp-test/` | Création |
| 4 | `strapi-abonnement-numerique/src/api/edition/content-types/edition/lifecycles.ts` | Modification |
| 5 | `abonnement/components/admin/WhatsAppSettingsSection.tsx` + page paramètres | Création + Modification |
| 6 | `abonnement/components/pages/admin/AdminSubscriberForm.tsx` | Modification |
| 7 | Logique import abonné (preview + execute) | Modification |
| 8 | `abonnement/components/user/NotificationPreferencesCard.tsx` + page profil | Création + Modification |
| 9 | Content-type `notification-log` Strapi + lifecycle | Création + Modification |
| 10 | Tous les fichiers ci-dessus | Validation |

---

## Checklist de non-régression (après CHAQUE prompt)

- [ ] Lifecycle édition existant : les emails continuent d'être envoyés
- [ ] Template `new_edition_highlight` : intact
- [ ] Formulaire création abonné : tous les champs existants toujours présents
- [ ] Formulaire modification abonné : toutes les sections existantes fonctionnelles
- [ ] Page paramètres admin : sections existantes intactes
- [ ] Page profil abonné : cartes existantes non altérées
- [ ] Aucun token exposé côté client
- [ ] Aucun token dans les logs
- [ ] `npm run build` sans erreur
- [ ] Aucune régression visuelle sur les pages modifiées

---

## Annexe — Messages de commit suggérés (si demandés)

| Prompt | Message |
|---|---|
| 0 | `docs(whatsapp): audit baseline notifications whatsapp editions` |
| 1 | `feat(whatsapp): ajout champ newEditionNotificationChannel sur subscriber` |
| 2 | `feat(whatsapp): service transactionnel WhatsApp via Meta Cloud API` |
| 3 | `feat(whatsapp): route admin test envoi WhatsApp` |
| 4 | `feat(whatsapp): lifecycle edition support dual canal email + whatsapp` |
| 5 | `feat(whatsapp): section configuration WhatsApp dans parametres admin` |
| 6 | `feat(whatsapp): choix canal notification dans formulaire admin abonne` |
| 7 | `feat(whatsapp): colonne notificationChannel dans import CSV abonnes` |
| 8 | `feat(whatsapp): carte preferences notification dans profil abonne` |
| 9 | `feat(whatsapp): modele notification-log + journalisation envois` |
| 10 | `test(whatsapp): recette complete notifications whatsapp editions` |

---

*Fin du fichier*
