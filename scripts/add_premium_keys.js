const fs = require('fs');
const frPath = 'C:/app/cameroun tribune/ct/next-journal-numerique/messages/fr.json';
const enPath = 'C:/app/cameroun tribune/ct/next-journal-numerique/messages/en.json';
const fr = JSON.parse(fs.readFileSync(frPath, 'utf8'));
const en = JSON.parse(fs.readFileSync(enPath, 'utf8'));

fr.premiumPaywall = {
  loading: {
    title: "Vérification de votre accès",
    desc: "Merci de patienter pendant la confirmation de vos droits de lecture."
  },
  login: {
    titleLegal: "Consultation réservée",
    titlePremium: "Se connecter pour lire la suite",
    desc: "Vous avez lu un extrait de cet article premium. Identifiez-vous avec votre compte abonné pour accéder à l'intégralité du contenu.",
    btn: "Se connecter pour lire la suite",
    links: {
      login: "Se connecter via mon espace abonnement",
      offers: "Découvrir les offres"
    }
  },
  subscribe: {
    messages: {
      expiredTitle: "Votre abonnement numérique a expiré",
      expiredDesc: "Renouvelez votre formule pour retrouver l'accès aux articles premium de Cameroon Tribune{expiry}.",
      expirySuffix: " (échéance : {date})",
      suspendedTitle: "Accès temporairement suspendu",
      suspendedDesc: "Votre compte abonné est suspendu. Contactez le service client de Cameroon Tribune pour rétablir votre accès.",
      pendingTitle: "Abonnement en cours d'activation",
      pendingDesc: "Votre souscription est en attente de validation. Vous pourrez lire cet article dès l'activation de votre formule.",
      requiredTitle: "Formule articles premium requise",
      requiredDesc: "Vous êtes connecté, mais votre compte ne dispose pas encore d'un abonnement couvrant les articles numériques. Choisissez une offre adaptée pour poursuivre votre lecture."
    },
    offers: {
      legalBadge: "Recommandé pour professionnels",
      legalTitle: "PACK ANNONCES LÉGALES (ILLIMITÉ)",
      legalDesc: "Accès certifié à 100% des avis juridiques",
      premiumTitle: "Articles Premium",
      premiumPrice: "Dès 3 500 FCFA/mois",
      pdfTitle: "Journal PDF",
      pdfPrice: "Dès 4 375 FCFA/mois",
      bestBadge: "BEST",
      integralTitle: "Offre Intégrale",
      integralPrice: "Dès 6 500 FCFA/mois",
      btn: "Voir les formules d'abonnement"
    }
  }
};

en.premiumPaywall = {
  loading: {
    title: "Verifying your access",
    desc: "Please wait while we confirm your reading rights."
  },
  login: {
    titleLegal: "Reserved access",
    titlePremium: "Log in to read more",
    desc: "You have read an excerpt of this premium article. Log in with your subscriber account to access the full content.",
    btn: "Log in to read more",
    links: {
      login: "Log in via my subscription space",
      offers: "Discover offers"
    }
  },
  subscribe: {
    messages: {
      expiredTitle: "Your digital subscription has expired",
      expiredDesc: "Renew your plan to regain access to premium articles from Cameroon Tribune{expiry}.",
      expirySuffix: " (expiry: {date})",
      suspendedTitle: "Access temporarily suspended",
      suspendedDesc: "Your subscriber account is suspended. Contact Cameroon Tribune customer service to restore your access.",
      pendingTitle: "Subscription awaiting activation",
      pendingDesc: "Your subscription is awaiting validation. You will be able to read this article as soon as your plan is activated.",
      requiredTitle: "Premium articles plan required",
      requiredDesc: "You are logged in, but your account does not yet have a subscription covering digital articles. Choose a suitable offer to continue reading."
    },
    offers: {
      legalBadge: "Recommended for professionals",
      legalTitle: "LEGAL NOTICES PACK (UNLIMITED)",
      legalDesc: "Certified access to 100% of legal notices",
      premiumTitle: "Premium Articles",
      premiumPrice: "From 3 500 FCFA/month",
      pdfTitle: "PDF Newspaper",
      pdfPrice: "From 4 375 FCFA/month",
      bestBadge: "BEST",
      integralTitle: "Integral Offer",
      integralPrice: "From 6 500 FCFA/month",
      btn: "See subscription plans"
    }
  }
};

fs.writeFileSync(frPath, JSON.stringify(fr, null, 2));
fs.writeFileSync(enPath, JSON.stringify(en, null, 2));

console.log('PremiumPaywall translation keys added successfully.');
