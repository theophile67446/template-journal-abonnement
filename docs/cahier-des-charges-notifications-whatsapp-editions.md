# Cahier des charges — Notifications WhatsApp des nouvelles éditions

## 1. Objectif

Ajouter un canal WhatsApp au système actuel de notification des nouvelles éditions, en complément du canal email existant.

La fonctionnalité doit permettre :

- de configurer l’API WhatsApp depuis les paramètres de la plateforme ;
- de permettre à chaque abonné de choisir son canal de notification préféré pour les nouvelles éditions ;
- de conserver l’email comme canal par défaut pour tous les abonnés existants ou sans préférence configurée ;
- d’envoyer automatiquement une notification WhatsApp lorsqu’une édition est publiée, si l’abonné a choisi ce canal ;
- de maintenir le comportement actuel d’envoi email sans régression.

## 2. Contexte fonctionnel existant

Le système actuel envoie une notification aux abonnés actifs lorsqu’une édition est publiée.

Le déclenchement principal se fait côté backend, dans le lifecycle Strapi de l’entité édition :

- à la création d’une édition déjà publiée ;
- lors du passage d’une édition de brouillon à publiée.

Aujourd’hui, le canal utilisé est l’email. Le backend récupère les abonnés actifs, applique le template `new_edition_highlight`, puis appelle le service d’envoi email transactionnel.

La nouvelle fonctionnalité doit s’intégrer dans ce flux existant, sans modifier le principe de déclenchement de publication.

## 3. Périmètre fonctionnel

La fonctionnalité couvre les éléments suivants :

- ajout d’une configuration WhatsApp dans les paramètres administrateur ;
- ajout d’une préférence de canal de notification sur chaque abonné ;
- choix du canal lors de la création ou modification d’un abonné par l’admin ;
- choix du canal par l’abonné depuis son profil ;
- envoi automatique par WhatsApp lors de la publication d’une nouvelle édition ;
- fallback email lorsque WhatsApp est indisponible, mal configuré ou non applicable ;
- journalisation minimale des erreurs d’envoi.

La fonctionnalité ne couvre pas, dans cette première version :

- les campagnes marketing WhatsApp ;
- les notifications WhatsApp pour les paiements, rappels d’expiration ou support ;
- la gestion conversationnelle entrante WhatsApp ;
- l’opt-in WhatsApp avancé par double confirmation, sauf si imposé par le fournisseur utilisé.

## 4. Modèle de données

### 4.1. Abonné

Ajouter un champ au modèle `subscriber` :

```text
newEditionNotificationChannel
```

Caractéristiques :

- type : énumération ;
- valeurs autorisées : `email`, `whatsapp` ;
- valeur par défaut : `email` ;
- champ non obligatoire pour compatibilité avec les abonnés existants.

Règle métier :

- si la valeur est absente, vide ou invalide, le système doit considérer `email` ;
- le canal WhatsApp ne peut être utilisé que si l’abonné dispose d’un numéro de téléphone exploitable ;
- le téléphone doit être normalisé au format international avant l’envoi.

### 4.2. Paramètres plateforme

Ajouter les champs suivants au modèle `platform-setting` :

```text
whatsappNotificationsEnabled
whatsappProvider
whatsappPhoneNumberId
whatsappBusinessAccountId
whatsappAccessToken
whatsappSenderName
whatsappTemplateNewEdition
whatsappTemplateLanguage
whatsappApiBaseUrl
```

Caractéristiques recommandées :

- `whatsappNotificationsEnabled` : booléen, défaut `false` ;
- `whatsappProvider` : énumération, défaut `meta-cloud-api` ;
- `whatsappPhoneNumberId` : chaîne ;
- `whatsappBusinessAccountId` : chaîne optionnelle ;
- `whatsappAccessToken` : chaîne privée ou masquée côté interface ;
- `whatsappSenderName` : chaîne, défaut `Cameroon Tribune` ;
- `whatsappTemplateNewEdition` : chaîne, défaut `new_edition_highlight` ;
- `whatsappTemplateLanguage` : chaîne, défaut `fr` ;
- `whatsappApiBaseUrl` : chaîne, défaut `https://graph.facebook.com/v20.0`.

## 5. Configuration administrateur WhatsApp

Ajouter une section “API WhatsApp” dans les paramètres administrateur, immédiatement après la section de configuration email.

La section doit permettre :

- d’activer ou désactiver les notifications WhatsApp ;
- de sélectionner le fournisseur WhatsApp ;
- de renseigner les identifiants API ;
- de renseigner le numéro WhatsApp Business émetteur ;
- de définir le template WhatsApp utilisé pour les nouvelles éditions ;
- de définir la langue du template ;
- d’envoyer un message WhatsApp de test.

### 5.1. Champs affichés

Champs visibles dans l’interface :

- activation des notifications WhatsApp ;
- fournisseur WhatsApp ;
- Phone Number ID ;
- Business Account ID ;
- Access Token ;
- nom d’expéditeur ;
- nom du template nouvelle édition ;
- langue du template ;
- URL API si nécessaire.

### 5.2. Sécurité de la configuration

Le token WhatsApp ne doit jamais être exposé en clair après enregistrement.

L’interface doit afficher un état du type :

- “Token configuré” ;
- “Token non configuré”.

Lorsqu’un admin souhaite remplacer le token, il doit saisir une nouvelle valeur. Une valeur vide ne doit pas écraser le token existant.

### 5.3. Test d’envoi

Ajouter un bouton “Tester WhatsApp”.

Le test doit :

- demander un numéro destinataire ;
- appeler une route backend sécurisée ;
- envoyer un message de test via l’API WhatsApp ;
- afficher le succès ou l’erreur retournée ;
- ne jamais exposer le token dans la réponse frontend.

## 6. Gestion du canal côté admin

Le back-office administrateur doit permettre de définir et modifier le canal de notification des nouvelles éditions pour chaque abonné.

Cette exigence concerne obligatoirement deux écrans :

- la page de création d’un nouvel abonné ;
- la page de modification d’un abonné existant.

Dans les deux cas, l’admin doit pouvoir choisir explicitement entre Email et WhatsApp.

### 6.1. Création d’un abonné

Dans le formulaire de création d’un abonné, ajouter une section “Notifications”.

Champ :

```text
Canal pour les nouvelles éditions
```

Options :

- Email ;
- WhatsApp.

Règles :

- Email est sélectionné par défaut ;
- le champ est visible dès la création, pas uniquement après création de l’abonné ;
- l’admin doit pouvoir choisir le canal avant d’enregistrer le nouvel abonné ;
- la valeur choisie doit être persistée dans la fiche abonné dès la création ;
- si WhatsApp est sélectionné, le téléphone devient obligatoire ;
- si le téléphone est invalide, l’abonné ne peut pas être enregistré avec WhatsApp comme canal ;
- l’admin peut revenir à Email à tout moment.

### 6.2. Modification d’un abonné

Dans le formulaire de modification d’un abonné, afficher la même section “Notifications”.

Cette section doit être disponible sur la page de modification d’un abonné existant, afin que l’admin puisse changer le mode de réception des nouvelles éditions sans passer par une opération technique ou une modification directe en base.

Règles :

- afficher la valeur actuellement enregistrée ;
- si aucune valeur n’existe, afficher Email ;
- permettre à l’admin de passer de Email à WhatsApp ;
- permettre à l’admin de passer de WhatsApp à Email ;
- sauvegarder immédiatement le nouveau choix dans la fiche abonné lors de l’enregistrement ;
- utiliser ce nouveau choix dès la prochaine publication d’édition ;
- appliquer les mêmes validations que lors de la création.

### 6.3. Import par lot

L’import par lot doit accepter une colonne optionnelle :

```text
notificationChannel
```

Valeurs acceptées :

- `email` ;
- `mail` ;
- `whatsapp` ;
- `whatsap` ;
- `wa`.

Normalisation :

- `mail` devient `email` ;
- `whatsap` et `wa` deviennent `whatsapp` ;
- toute valeur absente ou invalide devient `email`.

Si une ligne contient `whatsapp` sans téléphone valide, la ligne doit être rejetée ou automatiquement rebasculée sur `email`, selon le mode retenu. Le comportement recommandé est le rejet avec message explicite, afin d’éviter une configuration silencieusement incorrecte.

## 7. Gestion du canal côté abonné

Dans le profil de l’espace abonné, ajouter une carte “Préférences de notification”.

Cette carte doit permettre à l’abonné de choisir le canal de réception des nouvelles éditions :

- Email ;
- WhatsApp.

Contrairement aux informations personnelles classiques, cette préférence doit être modifiable directement par l’abonné, sans passer par une demande support.

### 7.1. Règles d’affichage

La carte doit afficher :

- le canal actuellement sélectionné ;
- l’adresse email utilisée pour Email ;
- le numéro de téléphone utilisé pour WhatsApp ;
- un message d’aide expliquant que cette préférence concerne uniquement les nouvelles éditions.

### 7.2. Règles de validation

Si l’abonné choisit WhatsApp :

- le système vérifie qu’un téléphone existe ;
- le système vérifie que le téléphone est au format international ou peut être normalisé ;
- si le téléphone est invalide, l’enregistrement est bloqué ;
- un message explique à l’abonné qu’il doit demander la correction de son téléphone avant d’utiliser WhatsApp.

Si l’abonné choisit Email :

- aucune validation supplémentaire n’est requise, car l’email est déjà obligatoire sur le compte.

## 8. Règles métier d’envoi

Lorsqu’une édition est publiée, le backend doit notifier les abonnés actifs.

Pour chaque abonné actif :

1. lire `newEditionNotificationChannel` ;
2. si la valeur est absente ou invalide, utiliser `email` ;
3. si la valeur est `email`, envoyer l’email actuel ;
4. si la valeur est `whatsapp`, vérifier que WhatsApp est activé et correctement configuré ;
5. si WhatsApp est disponible, envoyer le message WhatsApp ;
6. si WhatsApp est indisponible ou échoue, utiliser l’email comme fallback si possible ;
7. journaliser les erreurs sans bloquer la publication.

La publication d’une édition ne doit jamais échouer à cause d’un problème de notification.

## 9. Message WhatsApp nouvelle édition

L’envoi WhatsApp doit utiliser un template WhatsApp Business validé par Meta.

Template recommandé :

```text
new_edition_highlight
```

Variables recommandées :

- nom de l’abonné ;
- titre de l’édition ;
- date de l’édition ;
- nom de la plateforme ;
- lien de lecture.

Exemple de contenu fonctionnel :

```text
Bonjour {{subscriberName}}, une nouvelle édition de {{platformName}} est disponible : {{editionTitle}}.
Lire l’édition : {{readLink}}
```

Le lien de lecture doit pointer vers :

- `/espace-abonne/lecture/{editionId}` lorsque l’identifiant d’édition est disponible ;
- `/espace-abonne/kiosque` comme fallback.

## 10. Intégration API WhatsApp

Créer un service backend dédié, par exemple :

```text
strapi-abonnement-numerique/src/utils/whatsapp.ts
```

Le service doit exposer une fonction d’envoi transactionnel, par exemple :

```text
sendWhatsAppTemplateMessage(...)
```

Responsabilités du service :

- lire ou recevoir la configuration WhatsApp ;
- valider les champs obligatoires ;
- normaliser le numéro destinataire ;
- construire le payload attendu par l’API WhatsApp ;
- appeler l’API fournisseur ;
- retourner un résultat structuré ;
- masquer les informations sensibles dans les logs.

### 10.1. Fournisseur recommandé

La première intégration doit cibler WhatsApp Cloud API de Meta.

Endpoint type :

```text
POST /{phone-number-id}/messages
```

Payload type :

```json
{
  "messaging_product": "whatsapp",
  "to": "2376XXXXXXXX",
  "type": "template",
  "template": {
    "name": "new_edition_highlight",
    "language": {
      "code": "fr"
    },
    "components": []
  }
}
```

Les composants du template doivent être adaptés au template réellement validé dans Meta Business Manager.

## 11. Intégration dans le lifecycle édition

Le lifecycle existant doit être modifié sans changer la logique de déclenchement actuelle.

Le flux attendu :

- détecter la création publiée ou le passage brouillon vers publié ;
- récupérer les paramètres plateforme ;
- récupérer les abonnés actifs ;
- préparer le template de notification ;
- calculer le lien de lecture ;
- choisir le canal par abonné ;
- envoyer par email ou WhatsApp ;
- appliquer le fallback email si nécessaire ;
- continuer le traitement même si certains envois échouent.

L’envoi doit rester batché afin d’éviter de saturer le backend ou le fournisseur.

## 12. Fallback email

Le fallback email est obligatoire dans les cas suivants :

- WhatsApp désactivé au niveau plateforme ;
- configuration WhatsApp incomplète ;
- numéro abonné absent ;
- numéro abonné invalide ;
- erreur API WhatsApp ;
- template WhatsApp non accepté par le fournisseur.

Si aucun email n’est disponible, l’échec doit être journalisé.

## 13. Journalisation et traçabilité

Le système doit journaliser les envois échoués avec au minimum :

- identifiant abonné ;
- email abonné ;
- téléphone abonné ;
- identifiant édition ;
- canal demandé ;
- canal réellement utilisé ;
- message d’erreur ;
- date de l’erreur.

Recommandation forte : ajouter un modèle de log de notification ou étendre le modèle existant afin de tracer :

- `subscriberId` ;
- `editionId` ;
- `channel` ;
- `status` ;
- `provider` ;
- `providerMessageId` ;
- `fallbackUsed` ;
- `errorMessage` ;
- `sentAt`.

Statuts recommandés :

- `sent` ;
- `failed` ;
- `fallback_email_sent` ;
- `fallback_email_failed` ;
- `skipped`.

## 14. Sécurité et conformité

Le système doit respecter les contraintes suivantes :

- ne jamais exposer le token WhatsApp côté frontend ;
- ne jamais logger le token WhatsApp ;
- valider les numéros avant appel API ;
- limiter l’accès aux routes de test WhatsApp aux administrateurs autorisés ;
- conserver l’email comme fallback opérationnel ;
- respecter les contraintes WhatsApp Business sur les templates approuvés ;
- éviter l’envoi de messages libres non template dans le flux automatique.

## 15. Expérience utilisateur

### 15.1. Admin

L’admin doit comprendre clairement :

- si WhatsApp est activé ou non ;
- si la configuration est complète ;
- quel template est utilisé ;
- si un test d’envoi fonctionne ;
- quel canal est configuré pour chaque abonné.

### 15.2. Abonné

L’abonné doit comprendre clairement :

- que le choix concerne les nouvelles éditions ;
- que l’email reste le canal par défaut ;
- que WhatsApp nécessite un numéro valide ;
- que le choix peut être modifié à tout moment depuis le profil.

## 16. Critères d’acceptation

La fonctionnalité est considérée comme complète lorsque :

- un abonné existant sans préférence reçoit toujours les nouvelles éditions par email ;
- la page admin de création d’un abonné affiche le choix du canal de notification des nouvelles éditions ;
- l’admin peut choisir Email ou WhatsApp avant d’enregistrer un nouvel abonné ;
- le canal choisi à la création est sauvegardé sur la fiche de l’abonné ;
- la page admin de modification d’un abonné affiche le choix du canal actuel ;
- l’admin peut modifier le canal d’un abonné existant depuis cette page ;
- le changement effectué par l’admin est utilisé dès la prochaine publication d’édition ;
- un nouvel abonné créé par l’admin peut être configuré en Email ou WhatsApp ;
- un abonné configuré en WhatsApp reçoit une notification WhatsApp lors de la publication d’une édition ;
- un abonné peut modifier son canal dans son profil ;
- le choix WhatsApp est bloqué si le téléphone est absent ou invalide ;
- le bouton de test WhatsApp fonctionne depuis les paramètres admin ;
- le token WhatsApp n’est jamais visible après sauvegarde ;
- une erreur WhatsApp ne bloque pas la publication ;
- une erreur WhatsApp déclenche un fallback email lorsque possible ;
- une simple modification d’une édition déjà publiée ne renvoie pas de notification ;
- les abonnés sans configuration explicite restent en email ;
- l’envoi email existant continue de fonctionner.

## 17. Points de vigilance

Le système actuel contient déjà un lifecycle fiable pour les notifications de nouvelles éditions. L’intégration WhatsApp doit donc s’y greffer directement.

Il existe aussi une logique cron liée aux nouvelles éditions, mais elle semble incohérente avec le modèle édition actuel. Il ne faut pas s’appuyer dessus pour cette fonctionnalité sans correction préalable, afin d’éviter les doublons ou les notifications non envoyées.

La préférence de canal doit être limitée aux nouvelles éditions dans cette version. Les autres notifications peuvent continuer à utiliser leurs canaux actuels.

Le fallback email doit être considéré comme un mécanisme de robustesse, pas comme un double envoi systématique.

## 18. Livrables attendus

Livrables backend :

- migration ou mise à jour du schéma `subscriber` ;
- mise à jour du schéma `platform-setting` ;
- service WhatsApp transactionnel ;
- route backend de test WhatsApp ;
- modification du lifecycle édition ;
- validation et normalisation des numéros ;
- logs d’erreur structurés.

Livrables frontend admin :

- section configuration WhatsApp dans les paramètres ;
- bouton de test WhatsApp ;
- choix du canal dans le formulaire abonné ;
- prise en charge du canal dans l’import par lot.

Livrables frontend abonné :

- carte “Préférences de notification” dans le profil ;
- modification directe du canal ;
- validation du téléphone pour WhatsApp.

Livrables qualité :

- tests du service WhatsApp avec configuration valide et invalide ;
- tests de fallback email ;
- tests du choix de canal ;
- test de non-régression email ;
- test de non-double notification lors d’une modification d’édition déjà publiée.
