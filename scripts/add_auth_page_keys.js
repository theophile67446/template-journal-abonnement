const fs = require('fs');
const frPath = 'C:/app/cameroun tribune/ct/next-journal-numerique/messages/fr.json';
const enPath = 'C:/app/cameroun tribune/ct/next-journal-numerique/messages/en.json';
const fr = JSON.parse(fs.readFileSync(frPath, 'utf8'));
const en = JSON.parse(fs.readFileSync(enPath, 'utf8'));

fr.authPage = {
  hero: {
    title1: "L'information de référence,",
    title2: "à portée de main.",
    desc: "Connectez-vous pour accéder à votre espace personnel, gérer vos abonnements et profiter de l'expérience Cameroon Tribune.",
    benefits: [
      "Accédez à vos articles sauvegardés",
      "Gérez votre abonnement et vos préférences",
      "Participez aux discussions et commentaires",
      "Recevez des alertes personnalisées"
    ],
    privacy: "Vos données sont protégées conformément à la loi camerounaise sur la protection des données personnelles."
  },
  login: {
    subtitle: "Accédez à votre espace Cameroon Tribune.",
    continueGoogle: "Continuer avec Google",
    continueFacebook: "Continuer avec Facebook",
    orEmail: "ou par e-mail",
    subscribePrompt: "Vous souhaitez vous abonner ?",
    subscribeLink: "Découvrir nos offres d'abonnement"
  },
  register: {
    backToLogin: "Retour à la connexion",
    subtitle: "Rejoignez la communauté Cameroon Tribune. C'est gratuit.",
    firstName: "Prénom *",
    firstNamePlaceholder: "Jean",
    lastName: "Nom *",
    lastNamePlaceholder: "Kamga",
    emailPlaceholder: "jean.kamga@email.com",
    phone: "Téléphone *",
    passwordDesc: "Minimum 8 caractères",
    confirmPassword: "Confirmer le mot de passe *",
    confirmPasswordPlaceholder: "Retapez votre mot de passe",
    passwordsMismatch: "Les mots de passe ne correspondent pas",
    strength: {
      tooShort: "Trop court",
      weak: "Faible",
      good: "Correct",
      strong: "Fort"
    },
    termsPrefix: "J'accepte les",
    cgu: "Conditions Générales d'Utilisation",
    andThe: "et la",
    privacyPolicy: "Politique de Confidentialité",
    ofSopecam: "de la SOPECAM. *",
    newsletterOptIn: "Je souhaite recevoir la newsletter quotidienne de Cameroon Tribune (facultatif)",
    createAccountBtn: "Créer mon compte",
    creating: "Création...",
    alreadyHaveAccount: "Déjà un compte ?"
  },
  forgot: {
    title: "Mot de passe oublié ?",
    desc: "Entrez l'adresse e-mail associée à votre compte. Nous vous enverrons un lien pour réinitialiser votre mot de passe.",
    sendLink: "Envoyer le lien de réinitialisation",
    sending: "Envoi..."
  },
  forgotSent: {
    title: "E-mail envoyé !",
    desc1: "Un lien de réinitialisation a été envoyé à",
    desc2: "Vérifiez votre boîte de réception (et vos spams). Le lien est valide pendant 24 heures.",
    notReceived: "Pas reçu ?",
    resend: "Renvoyer l'e-mail",
    fallbackEmail: "votre adresse e-mail"
  },
  loginSuccess: {
    title: "Connexion réussie !",
    welcome: "Bienvenue,",
    connected: ". Vous êtes maintenant connecté.",
    goHome: "Aller à l'accueil",
    mySpace: "Mon espace",
    fallbackUser: "utilisateur"
  },
  registerSuccess: {
    title: "Compte créé avec succès !",
    welcome: "Bienvenue dans la communauté Cameroon Tribune,",
    checkEmailTitle: "Vérifiez votre e-mail",
    checkEmailDesc1: "Un e-mail de confirmation a été envoyé à",
    checkEmailDesc2: ". Cliquez sur le lien pour activer votre compte.",
    startReading: "Commencer à lire",
    discoverSubs: "Découvrir les abonnements",
    goToSpace: "Accéder à mon espace →"
  }
};

en.authPage = {
  hero: {
    title1: "Reference information,",
    title2: "at your fingertips.",
    desc: "Log in to access your personal space, manage your subscriptions and enjoy the Cameroon Tribune experience.",
    benefits: [
      "Access your saved articles",
      "Manage your subscription and preferences",
      "Participate in discussions and comments",
      "Receive personalized alerts"
    ],
    privacy: "Your data is protected in accordance with Cameroonian law on personal data protection."
  },
  login: {
    subtitle: "Access your Cameroon Tribune space.",
    continueGoogle: "Continue with Google",
    continueFacebook: "Continue with Facebook",
    orEmail: "or by email",
    subscribePrompt: "Do you want to subscribe?",
    subscribeLink: "Discover our subscription offers"
  },
  register: {
    backToLogin: "Back to login",
    subtitle: "Join the Cameroon Tribune community. It's free.",
    firstName: "First Name *",
    firstNamePlaceholder: "John",
    lastName: "Last Name *",
    lastNamePlaceholder: "Doe",
    emailPlaceholder: "john.doe@email.com",
    phone: "Phone *",
    passwordDesc: "Minimum 8 characters",
    confirmPassword: "Confirm password *",
    confirmPasswordPlaceholder: "Retype your password",
    passwordsMismatch: "Passwords do not match",
    strength: {
      tooShort: "Too short",
      weak: "Weak",
      good: "Good",
      strong: "Strong"
    },
    termsPrefix: "I accept the",
    cgu: "Terms of Service",
    andThe: "and the",
    privacyPolicy: "Privacy Policy",
    ofSopecam: "of SOPECAM. *",
    newsletterOptIn: "I wish to receive the daily Cameroon Tribune newsletter (optional)",
    createAccountBtn: "Create my account",
    creating: "Creating...",
    alreadyHaveAccount: "Already have an account?"
  },
  forgot: {
    title: "Forgot password?",
    desc: "Enter the email address associated with your account. We will send you a link to reset your password.",
    sendLink: "Send reset link",
    sending: "Sending..."
  },
  forgotSent: {
    title: "Email sent!",
    desc1: "A reset link has been sent to",
    desc2: "Check your inbox (and spam). The link is valid for 24 hours.",
    notReceived: "Not received?",
    resend: "Resend email",
    fallbackEmail: "your email address"
  },
  loginSuccess: {
    title: "Login successful!",
    welcome: "Welcome,",
    connected: ". You are now logged in.",
    goHome: "Go to home",
    mySpace: "My space",
    fallbackUser: "user"
  },
  registerSuccess: {
    title: "Account successfully created!",
    welcome: "Welcome to the Cameroon Tribune community,",
    checkEmailTitle: "Check your email",
    checkEmailDesc1: "A confirmation email has been sent to",
    checkEmailDesc2: ". Click the link to activate your account.",
    startReading: "Start reading",
    discoverSubs: "Discover subscriptions",
    goToSpace: "Go to my space →"
  }
};

fs.writeFileSync(frPath, JSON.stringify(fr, null, 2));
fs.writeFileSync(enPath, JSON.stringify(en, null, 2));

console.log('AuthPage translation keys added successfully.');
