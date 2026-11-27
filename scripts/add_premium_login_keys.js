const fs = require('fs');
const frPath = 'C:/app/cameroun tribune/ct/next-journal-numerique/messages/fr.json';
const enPath = 'C:/app/cameroun tribune/ct/next-journal-numerique/messages/en.json';
const fr = JSON.parse(fs.readFileSync(frPath, 'utf8'));
const en = JSON.parse(fs.readFileSync(enPath, 'utf8'));

fr.premiumLoginModal = {
  errors: {
    fillFields: "Veuillez remplir tous les champs.",
    invalidCredentials: "Identifiants incorrects.",
    networkError: "Erreur réseau. Veuillez réessayer."
  },
  aria: {
    close: "Fermer la fenêtre de connexion",
    hidePassword: "Masquer le mot de passe",
    showPassword: "Afficher le mot de passe"
  },
  header: {
    title: "Accès abonné",
    readArticle: "Pour lire",
    connectToAccess: "Connectez-vous pour accéder au contenu premium."
  },
  success: {
    title: "Connexion réussie",
    desc: "Vérification de vos droits de lecture…"
  },
  form: {
    loginViaPortal: "Se connecter via mon espace abonnement",
    orWithEmail: "ou avec votre e-mail",
    email: "Adresse e-mail",
    emailPlaceholder: "votre@email.cm",
    password: "Mot de passe",
    passwordPlaceholder: "••••••••",
    connecting: "Connexion en cours…",
    connect: "Se connecter"
  },
  footer: {
    notSubscribed: "Pas encore abonné ?",
    seeOffers: "Voir les offres",
    forgotPassword: "Mot de passe oublié ?"
  }
};

en.premiumLoginModal = {
  errors: {
    fillFields: "Please fill in all fields.",
    invalidCredentials: "Invalid credentials.",
    networkError: "Network error. Please try again."
  },
  aria: {
    close: "Close the login window",
    hidePassword: "Hide password",
    showPassword: "Show password"
  },
  header: {
    title: "Subscriber access",
    readArticle: "To read",
    connectToAccess: "Log in to access premium content."
  },
  success: {
    title: "Login successful",
    desc: "Verifying your reading rights…"
  },
  form: {
    loginViaPortal: "Log in via my subscription space",
    orWithEmail: "or with your email",
    email: "Email address",
    emailPlaceholder: "your@email.cm",
    password: "Password",
    passwordPlaceholder: "••••••••",
    connecting: "Logging in…",
    connect: "Log in"
  },
  footer: {
    notSubscribed: "Not subscribed yet?",
    seeOffers: "See offers",
    forgotPassword: "Forgot password?"
  }
};

fs.writeFileSync(frPath, JSON.stringify(fr, null, 2));
fs.writeFileSync(enPath, JSON.stringify(en, null, 2));

console.log('PremiumLoginModal translation keys added successfully.');
