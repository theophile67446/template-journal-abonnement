import type { ApiDocContent } from "@/components/admin/ApiHelpDialog";

export const OPENAI_DOC: ApiDocContent = {
  title: "Configurer OpenAI",
  intro:
    "OpenAI fournit GPT (analyse, résumé), Whisper (transcription), TTS (synthèse vocale) et DALL·E. Suivez ces étapes pour obtenir votre clé API.",
  prerequisites: [
    "Compte OpenAI Platform (différent du compte ChatGPT grand public).",
    "Carte bancaire ou crédits ajoutés (les appels API sont payants).",
  ],
  steps: [
    {
      title: "Créer un compte OpenAI Platform",
      body: "Rendez-vous sur platform.openai.com et inscrivez-vous (ou connectez-vous).",
      link: { href: "https://platform.openai.com/signup", label: "Ouvrir OpenAI Platform" },
    },
    {
      title: "Ajouter un moyen de paiement",
      body: "Dans Settings → Billing, ajoutez un moyen de paiement et créditez le compte (5 $ minimum recommandés).",
      link: { href: "https://platform.openai.com/account/billing", label: "Page Billing" },
    },
    {
      title: "Créer une clé API",
      body: "Dans API keys, cliquez sur « Create new secret key », nommez-la (ex: cameroon-tribune-prod), puis copiez-la immédiatement (elle ne sera plus affichée).",
      link: { href: "https://platform.openai.com/api-keys", label: "Gérer les clés API" },
    },
    {
      title: "Coller la clé dans Cameroon Tribune",
      body: "Cliquez sur « Ajouter une clé API » dans la carte OpenAI ci-dessous, collez la clé puis Valider. Testez la connectivité avec le bouton « Tester ».",
      code: "sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
    },
    {
      title: "(Optionnel) Définir des limites de dépense",
      body: "Dans Billing → Limits, configurez une limite mensuelle pour éviter les dépassements imprévus.",
      link: { href: "https://platform.openai.com/account/limits", label: "Limites de dépense" },
    },
  ],
  troubleshooting: [
    {
      problem: "« Invalid API key »",
      solution:
        "Régénérez la clé sur la page API keys. Vérifiez l'absence d'espaces avant/après lors du collage.",
    },
    {
      problem: "« You exceeded your current quota »",
      solution: "Ajoutez des crédits ou augmentez la limite mensuelle dans Billing.",
    },
  ],
  links: [
    { href: "https://platform.openai.com/docs", label: "Documentation officielle OpenAI" },
    { href: "https://platform.openai.com/docs/models", label: "Liste des modèles" },
  ],
};

export const GOOGLE_VISION_DOC: ApiDocContent = {
  title: "Configurer Google Cloud Vision",
  intro:
    "Google Cloud Vision est utilisé pour l'OCR (extraction de texte des PDF). Vous obtiendrez une clé API depuis Google Cloud Console.",
  prerequisites: [
    "Compte Google.",
    "Projet Google Cloud avec facturation activée (un quota gratuit mensuel est offert).",
  ],
  steps: [
    {
      title: "Créer un projet Google Cloud",
      body: "Ouvrez la console et créez un nouveau projet (ex: cameroon-tribune).",
      link: { href: "https://console.cloud.google.com/projectcreate", label: "Créer un projet" },
    },
    {
      title: "Activer l'API Cloud Vision",
      body: "Dans le menu APIs & Services → Library, cherchez « Cloud Vision API » puis cliquez sur Activer.",
      link: {
        href: "https://console.cloud.google.com/apis/library/vision.googleapis.com",
        label: "Activer Cloud Vision",
      },
    },
    {
      title: "Activer la facturation",
      body: "L'API ne fonctionne qu'avec un compte de facturation associé (1 000 requêtes/mois gratuites ensuite payant).",
      link: { href: "https://console.cloud.google.com/billing", label: "Configurer la facturation" },
    },
    {
      title: "Créer une clé API",
      body: "APIs & Services → Credentials → Create Credentials → API key. Restreignez la clé à l'API Cloud Vision pour la sécuriser.",
      link: {
        href: "https://console.cloud.google.com/apis/credentials",
        label: "Page Credentials",
      },
      code: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
    },
    {
      title: "Coller la clé dans Cameroon Tribune",
      body: "Carte Google Vision → Ajouter une clé API → coller → Valider → Tester.",
    },
  ],
  troubleshooting: [
    {
      problem: "« API not enabled »",
      solution: "Vérifiez que Cloud Vision API est bien activée pour le projet associé à la clé.",
    },
    {
      problem: "« Permission denied »",
      solution: "La facturation n'est pas activée ou la clé est restreinte à un autre service.",
    },
  ],
  links: [
    { href: "https://cloud.google.com/vision/docs/setup", label: "Guide officiel Cloud Vision" },
    { href: "https://cloud.google.com/vision/pricing", label: "Tarifs Cloud Vision" },
  ],
};

export const XAI_DOC: ApiDocContent = {
  title: "Configurer xAI / Grok",
  intro:
    "xAI fournit le modèle Grok (LLM), idéal pour l'analyse sémantique et la génération. Obtenez votre clé sur la console xAI.",
  prerequisites: ["Compte xAI Console.", "Crédits ajoutés (les appels sont payants après la période d'essai)."],
  steps: [
    {
      title: "Créer un compte xAI Console",
      body: "Rendez-vous sur console.x.ai et inscrivez-vous.",
      link: { href: "https://console.x.ai", label: "Ouvrir xAI Console" },
    },
    {
      title: "Ajouter des crédits",
      body: "Settings → Credits → ajoutez un montant (5 $ minimum). Sans crédits, les appels échoueront.",
    },
    {
      title: "Créer une clé API",
      body: "Section API Keys → Create New Key → nommez-la → copiez-la immédiatement.",
      code: "xai-XXXXXXXXXXXXXXXXXXXXXXXXXXXX",
    },
    {
      title: "Coller la clé dans Cameroon Tribune",
      body: "Carte xAI / Grok → Ajouter une clé API → coller → Valider → Tester.",
    },
  ],
  troubleshooting: [
    {
      problem: "« 403 Forbidden »",
      solution: "Aucun crédit disponible. Rechargez le compte sur la page Credits.",
    },
  ],
  links: [
    { href: "https://docs.x.ai", label: "Documentation xAI" },
    { href: "https://x.ai/api", label: "Présentation API Grok" },
  ],
};

export const GMAIL_DOC: ApiDocContent = {
  title: "Configurer Gmail (SMTP)",
  intro:
    "Gmail peut envoyer des emails via SMTP en utilisant un mot de passe d'application (différent du mot de passe principal). La validation 2 étapes est obligatoire.",
  prerequisites: [
    "Compte Gmail / Google Workspace.",
    "Validation en 2 étapes activée sur le compte.",
  ],
  steps: [
    {
      title: "Activer la validation 2 étapes",
      body: "Sans 2FA, Google n'autorise pas la création de mots de passe d'application.",
      link: { href: "https://myaccount.google.com/security", label: "Sécurité Google" },
    },
    {
      title: "Créer un mot de passe d'application",
      body: "Allez sur la page « Mots de passe des applications », créez-en un dédié à Cameroon Tribune (16 caractères).",
      link: {
        href: "https://myaccount.google.com/apppasswords",
        label: "Mots de passe d'application",
      },
      code: "abcd efgh ijkl mnop",
    },
    {
      title: "Configurer dans Cameroon Tribune",
      body: "Carte Gmail (SMTP) → Modifier → Adresse email = votre Gmail, Mot de passe d'application = celui généré → Valider → Tester.",
    },
  ],
  troubleshooting: [
    {
      problem: "« Username and Password not accepted »",
      solution:
        "Le mot de passe principal a été utilisé au lieu d'un mot de passe d'application. Régénérez-en un.",
    },
    {
      problem: "Quota d'envoi atteint",
      solution: "Gmail limite à ~500 emails/jour. Pour plus de volume, utilisez Resend ou MailerSend.",
    },
  ],
  links: [
    {
      href: "https://support.google.com/mail/answer/185833",
      label: "Aide Google – Mots de passe d'application",
    },
  ],
};

export const RESEND_DOC: ApiDocContent = {
  title: "Configurer Resend",
  intro:
    "Resend est un service moderne d'envoi d'emails transactionnels. Quota gratuit généreux : 3 000 emails/mois.",
  prerequisites: [
    "Compte Resend.",
    "Domaine personnalisé recommandé (sinon utilisez le domaine onboarding par défaut).",
  ],
  steps: [
    {
      title: "Créer un compte Resend",
      body: "Inscription via Google ou email.",
      link: { href: "https://resend.com/signup", label: "S'inscrire à Resend" },
    },
    {
      title: "(Recommandé) Vérifier votre domaine",
      body: "Domains → Add Domain → ajoutez les enregistrements DNS (SPF, DKIM, DMARC) fournis. Sans cela, vous ne pouvez envoyer qu'à votre propre adresse.",
      link: { href: "https://resend.com/domains", label: "Gérer les domaines" },
    },
    {
      title: "Créer une clé API",
      body: "API Keys → Create API Key → permission « Sending access » → copiez la clé (commence par re_).",
      link: { href: "https://resend.com/api-keys", label: "Page API Keys" },
      code: "re_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
    },
    {
      title: "Configurer dans Cameroon Tribune",
      body: "Carte Resend → Clé API + Email d'expédition (ex: noreply@votre-domaine.cm) + Nom d'expédition → Valider → Tester.",
    },
  ],
  troubleshooting: [
    {
      problem: "« The domain is not verified »",
      solution:
        "Attendez la propagation DNS (jusqu'à 24h) ou utilisez onboarding@resend.dev pour les tests.",
    },
  ],
  links: [
    { href: "https://resend.com/docs/introduction", label: "Documentation Resend" },
    { href: "https://resend.com/pricing", label: "Tarifs Resend" },
  ],
};

export const MAILERSEND_DOC: ApiDocContent = {
  title: "Configurer MailerSend",
  intro:
    "MailerSend est une plateforme d'envoi transactionnel avec un quota gratuit de 3 000 emails/mois et un excellent éditeur de templates.",
  prerequisites: ["Compte MailerSend.", "Domaine vérifié (obligatoire pour envoyer en production)."],
  steps: [
    {
      title: "Créer un compte MailerSend",
      body: "Inscription gratuite, vérification de l'email requise.",
      link: { href: "https://www.mailersend.com/signup", label: "S'inscrire à MailerSend" },
    },
    {
      title: "Ajouter et vérifier un domaine",
      body: "Domains → Add domain → ajoutez les enregistrements DNS (SPF, DKIM, Return-Path). La vérification doit être verte avant d'envoyer.",
      link: { href: "https://app.mailersend.com/domains", label: "Page Domains" },
    },
    {
      title: "Créer un jeton API",
      body: "Integrations → API tokens → Generate new token → permissions « Email full access » → copiez (commence par mlsn.).",
      link: { href: "https://app.mailersend.com/api-tokens", label: "API tokens" },
      code: "mlsn.XXXXXXXXXXXXXXXXXXXXXXXXXXX",
    },
    {
      title: "Configurer dans Cameroon Tribune",
      body: "Carte MailerSend → Clé API + Email d'expédition (avec le domaine vérifié) + Nom → Valider → Tester.",
    },
  ],
  troubleshooting: [
    {
      problem: "« 422 Domain not verified »",
      solution: "Le domaine d'envoi n'est pas vérifié. Repassez par Domains → Verify.",
    },
    {
      problem: "« Trial account limitation »",
      solution: "Les comptes en essai ne peuvent envoyer qu'aux adresses des admins du compte.",
    },
  ],
  links: [
    { href: "https://developers.mailersend.com/", label: "Documentation MailerSend" },
    { href: "https://www.mailersend.com/pricing", label: "Tarifs" },
  ],
};

export const FIREBASE_DOC: ApiDocContent = {
  title: "Configurer Firebase Cloud Messaging (FCM) – Notifications push",
  intro:
    "Firebase Cloud Messaging permet d'envoyer des notifications push gratuites au navigateur web (PWA), Android et iOS. Vous aurez besoin de deux jeux de clés : la configuration Web (publique) et le compte de service (privé, côté serveur).",
  prerequisites: [
    "Compte Google.",
    "Projet Firebase (gratuit – plan Spark suffisant pour FCM).",
    "Pour iOS uniquement : un compte Apple Developer pour la clé APNs.",
  ],
  steps: [
    {
      title: "Créer un projet Firebase",
      body: "Ouvrez la console Firebase, créez un projet (ex: cameroon-tribune-prod). Acceptez ou refusez Google Analytics selon votre besoin.",
      link: { href: "https://console.firebase.google.com", label: "Console Firebase" },
    },
    {
      title: "Activer Cloud Messaging",
      body: "Dans le projet, allez dans Build → Cloud Messaging. FCM est activé automatiquement à la création du projet.",
    },
    {
      title: "Récupérer la configuration Web (clés publiques)",
      body: "Project settings (icône engrenage) → onglet General → section « Your apps » → cliquez sur l'icône </> pour ajouter une app Web. Donnez-lui un nom (ex: Cameroon Tribune Web). Copiez ensuite l'objet firebaseConfig.\n\nReportez : apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId dans la section Firebase ci-dessous.",
      code: `{
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "cameroon-tribune.firebaseapp.com",
  projectId: "cameroon-tribune",
  storageBucket: "cameroon-tribune.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
}`,
    },
    {
      title: "Générer la clé VAPID (Web Push)",
      body: "Project settings → onglet Cloud Messaging → section « Web configuration » → « Web Push certificates » → Generate key pair. Copiez la clé publique VAPID.",
      code: "BNxXXxxXXxxXXxxXXxxXXxxXXxxXXxxXXxxXXxxXXxx (88 caractères)",
    },
    {
      title: "Créer un compte de service (clés privées serveur)",
      body: "Project settings → onglet Service accounts → « Generate new private key » → confirmez. Un fichier JSON est téléchargé.\n\nDans ce JSON, repérez les champs project_id, client_email et private_key. Reportez-les dans Cameroon Tribune (champs Firebase Project ID, Client Email, Private Key).",
      code: `{
  "type": "service_account",
  "project_id": "cameroon-tribune",
  "client_email": "firebase-adminsdk-xxx@cameroon-tribune.iam.gserviceaccount.com",
  "private_key": "-----BEGIN PRIVATE KEY-----\\nMIIEv..."
}`,
      link: {
        href: "https://firebase.google.com/docs/admin/setup",
        label: "Documentation Admin SDK",
      },
    },
    {
      title: "(iOS uniquement) Ajouter la clé APNs",
      body: "Project settings → Cloud Messaging → APNs Authentication Key → Upload. Téléversez la clé .p8 obtenue depuis le portail Apple Developer (Keys → Apple Push Notifications service).",
      link: {
        href: "https://developer.apple.com/account/resources/authkeys/list",
        label: "Apple Developer – Keys",
      },
    },
    {
      title: "(Android) Télécharger google-services.json",
      body: "Pour l'app Android Expo : Project settings → Your apps → Add app → Android (package: com.cameroontribune.abonnement). Téléchargez google-services.json et placez-le à la racine du dossier expo-abonnement-numerique.",
    },
    {
      title: "Activer les notifications push dans Cameroon Tribune",
      body: "Une fois toutes les valeurs renseignées, activez le bouton « Notifications push » et testez l'envoi depuis la console Cloud Messaging ou via les flux email automatiques.",
    },
  ],
  troubleshooting: [
    {
      problem: "« Failed to fetch » lors de l'enregistrement du token web",
      solution:
        "Vérifiez que firebase-messaging-sw.js est bien servi à la racine (/firebase-messaging-sw.js). Le HTTPS est obligatoire (sauf localhost).",
    },
    {
      problem: "« messaging/permission-blocked »",
      solution: "L'utilisateur a refusé les notifications. Il doit les autoriser manuellement dans le navigateur.",
    },
    {
      problem: "« 401 Unauthenticated » côté serveur",
      solution:
        "Le client_email ou private_key est invalide. La private_key doit conserver les retours à la ligne (\\n).",
    },
    {
      problem: "Notifications iOS non reçues",
      solution: "Vérifiez que la clé APNs (.p8) est uploadée avec son Key ID et Team ID corrects.",
    },
  ],
  links: [
    {
      href: "https://firebase.google.com/docs/cloud-messaging",
      label: "Documentation Firebase Cloud Messaging",
    },
    {
      href: "https://firebase.google.com/docs/cloud-messaging/js/client",
      label: "FCM Web (JavaScript)",
    },
    {
      href: "https://docs.expo.dev/push-notifications/fcm-credentials/",
      label: "Expo – Configurer FCM",
    },
  ],
};
