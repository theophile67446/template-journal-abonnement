const fs = require('fs');
const frPath = 'C:/app/cameroun tribune/ct/next-journal-numerique/messages/fr.json';
const enPath = 'C:/app/cameroun tribune/ct/next-journal-numerique/messages/en.json';
const fr = JSON.parse(fs.readFileSync(frPath, 'utf8'));
const en = JSON.parse(fs.readFileSync(enPath, 'utf8'));

const userAccountFr = {
  breadcrumb: "Mon compte",
  header: {
    kiosqueBtn: "Kiosque",
    manageBtn: "Gérer l'abonnement",
    memberSince: "Membre depuis {date}",
    plan: "ABONNÉ INTÉGRAL"
  },
  tabs: {
    dashboard: "Tableau de bord",
    library: "Mon Kiosque",
    profile: "Mon profil",
    subscription: "Abonnement",
    saved: "Articles sauvegardés",
    history: "Historique de lecture",
    notifications: "Notifications",
    security: "Sécurité",
    invoices: "Factures & Paiements"
  },
  dashboard: {
    stats: {
      read: "Articles lus",
      readSub: "ce mois",
      saved: "Sauvegardés",
      savedSub: "articles",
      sub: "Abonnement",
      subStatus: "Actif",
      subPlan: "Intégrale",
      nextPayment: "Prochain paiement"
    },
    quickAccess: {
      recentReading: "Lectures récentes",
      savedArticles: "Articles sauvegardés",
      viewAll: "Tout voir"
    },
    subscription: {
      planLabel: "OFFRE INTÉGRALE",
      planDesc: "Articles Premium + Journal Numérique",
      renewal: "Prochain renouvellement le {date} à {price} FCFA/mois",
      manageBtn: "Gérer ?"
    }
  },
  library: {
    title: "Ma Bibliothèque Numérique",
    subtitle: "Accédez à vos éditions achetées et abonnements.",
    searchPlaceholder: "Rechercher par date ou numéro...",
    noEditions: "Aucune édition trouvée",
    noEditionsDesc: "Vos éditions achetées apparaîtront ici.",
    secureAccess: "Accès sécurisé exclusivement",
    secureDesc: "Pour des raisons de sécurité et de protection des droits, les éditions PDF sont consultables uniquement via notre lecteur interactif haute définition. Le téléchargement local n'est plus autorisé."
  },
  profile: {
    title: "Informations personnelles",
    successMsg: "Vos informations ont été mises à jour avec succès.",
    edit: "Modifier",
    cancel: "Annuler",
    save: "Enregistrer les modifications",
    fields: {
      firstName: "Prénom",
      lastName: "Nom",
      email: "Adresse e-mail",
      phone: "Téléphone",
      city: "Ville",
      country: "Pays"
    },
    preferences: {
      title: "Préférences de contenu",
      desc: "Sélectionnez les rubriques qui vous intéressent pour personnaliser votre fil d'actualités."
    }
  },
  subscriptionTab: {
    currentPlan: "Articles Premium + Journal Numérique (e-Reader)",
    active: "ACTIF",
    period: "Période",
    amount: "Montant",
    nextPayment: "Prochain paiement",
    paymentMethod: "Moyen de paiement",
    included: "Inclus dans votre abonnement",
    features: {
      premiumArticles: "Articles premium illimités",
      pdfJournal: "Journal numérique quotidien",
      archives: "Archives complètes",
      noAds: "Navigation sans publicité",
      newsletter: "Newsletters exclusives",
      earlyAccess: "Accès anticipé aux éditions"
    },
    autoRenewal: "Renouvellement automatique",
    autoRenewalDesc: "Votre abonnement sera renouvelé automatiquement à la date d'échéance.",
    changePlan: "Changer de formule",
    changePayment: "Modifier le moyen de paiement",
    cancelBtn: "Résilier l'abonnement",
    otherPlans: "Autres formules disponibles",
    premiumPlan: {
      title: "Articles Premium",
      desc: "Accès illimité aux contenus exclusifs du site.",
      price: "{price} FCFA/mois"
    },
    digitalPlan: {
      title: "Journal Numérique",
      desc: "Éditions numériques complètes + archives.",
      price: "{price} FCFA/mois"
    },
    cancelModal: {
      title: "Résilier l'abonnement ?",
      warningTitle: "Vous perdrez l'accès à :",
      warningFeatures: [
        "Articles premium exclusifs",
        "Journal numérique PDF quotidien",
        "Archives complètes",
        "Navigation sans publicité"
      ],
      info: "Votre abonnement restera actif jusqu'au {date}. Vous ne serez pas remboursé pour la période en cours.",
      keepBtn: "Garder mon abonnement",
      confirmBtn: "Confirmer la résiliation"
    }
  },
  saved: {
    title: "Articles sauvegardés ({count})",
    filters: {
      all: "Tous"
    }
  },
  history: {
    title: "Historique de lecture",
    clearBtn: "Effacer l'historique",
    read: "Lu"
  },
  notifications: {
    title: "Préférences de notifications",
    subtitle: "Choisissez les alertes et newsletters que vous souhaitez recevoir.",
    securityNote: "Vous pouvez modifier ces préférences à tout moment. Nous ne partageons jamais vos données avec des tiers."
  },
  security: {
    successMsg: "Votre mot de passe a été modifié avec succès.",
    passwordTitle: "Modifier le mot de passe",
    currentPassword: "Mot de passe actuel",
    newPassword: "Nouveau mot de passe",
    newPasswordPlaceholder: "Minimum 8 caractères",
    confirmPassword: "Confirmer le nouveau mot de passe",
    updatePasswordBtn: "Mettre à jour le mot de passe",
    sessionsTitle: "Sessions actives",
    disconnectAll: "Déconnecter toutes les sessions",
    currentSession: "ACTUELLE",
    disconnectSession: "Déconnecter",
    twoFactorTitle: "Authentification à deux facteurs (2FA)",
    twoFactorSubtitle: "Protection supplémentaire",
    twoFactorDesc: "Ajoutez une couche de sécurité à votre compte en activant la vérification par SMS lors de la connexion.",
    enableTwoFactor: "Activer la 2FA",
    deleteTitle: "Supprimer mon compte",
    deleteDesc: "Cette action est irréversible. Toutes vos données, articles sauvegardés et historique seront définitivement supprimés.",
    deleteBtn: "Supprimer définitivement mon compte"
  },
  invoices: {
    paymentMethodTitle: "Moyen de paiement",
    defaultBadge: "PAR DÉFAUT",
    editBtn: "Modifier",
    addMethod: "+ Ajouter un moyen de paiement",
    historyTitle: "Historique des factures",
    downloadAll: "Tout télécharger",
    table: {
      invoiceNo: "N° Facture",
      date: "Date",
      desc: "Description",
      amount: "Montant",
      payment: "Paiement",
      status: "Statut",
      action: "Action"
    },
    paid: "Payée",
    totalPaid: "Total payé sur les 12 derniers mois : {amount} FCFA",
    invoiceCount: "{count} factures"
  }
};

const userAccountEn = {
  breadcrumb: "My account",
  header: {
    kiosqueBtn: "Newsstand",
    manageBtn: "Manage subscription",
    memberSince: "Member since {date}",
    plan: "FULL SUBSCRIBER"
  },
  tabs: {
    dashboard: "Dashboard",
    library: "My Newsstand",
    profile: "My profile",
    subscription: "Subscription",
    saved: "Saved articles",
    history: "Reading history",
    notifications: "Notifications",
    security: "Security",
    invoices: "Invoices & Payments"
  },
  dashboard: {
    stats: {
      read: "Articles read",
      readSub: "this month",
      saved: "Saved",
      savedSub: "articles",
      sub: "Subscription",
      subStatus: "Active",
      subPlan: "Full",
      nextPayment: "Next payment"
    },
    quickAccess: {
      recentReading: "Recent reading",
      savedArticles: "Saved articles",
      viewAll: "View all"
    },
    subscription: {
      planLabel: "FULL OFFER",
      planDesc: "Premium Articles + Digital Newspaper",
      renewal: "Next renewal on {date} at {price} FCFA/month",
      manageBtn: "Manage?"
    }
  },
  library: {
    title: "My Digital Library",
    subtitle: "Access your purchased editions and subscriptions.",
    searchPlaceholder: "Search by date or number...",
    noEditions: "No editions found",
    noEditionsDesc: "Your purchased editions will appear here.",
    secureAccess: "Exclusive secure access",
    secureDesc: "For security and copyright reasons, PDF editions are only viewable through our high-definition interactive reader. Local downloading is no longer allowed."
  },
  profile: {
    title: "Personal information",
    successMsg: "Your information has been successfully updated.",
    edit: "Edit",
    cancel: "Cancel",
    save: "Save changes",
    fields: {
      firstName: "First Name",
      lastName: "Last Name",
      email: "Email address",
      phone: "Phone",
      city: "City",
      country: "Country"
    },
    preferences: {
      title: "Content preferences",
      desc: "Select the sections that interest you to personalize your news feed."
    }
  },
  subscriptionTab: {
    currentPlan: "Premium Articles + Digital Newspaper (e-Reader)",
    active: "ACTIVE",
    period: "Period",
    amount: "Amount",
    nextPayment: "Next payment",
    paymentMethod: "Payment method",
    included: "Included in your subscription",
    features: {
      premiumArticles: "Unlimited premium articles",
      pdfJournal: "Daily digital newspaper",
      archives: "Full archives",
      noAds: "Ad-free browsing",
      newsletter: "Exclusive newsletters",
      earlyAccess: "Early access to editions"
    },
    autoRenewal: "Auto-renewal",
    autoRenewalDesc: "Your subscription will automatically renew on the due date.",
    changePlan: "Change plan",
    changePayment: "Change payment method",
    cancelBtn: "Cancel subscription",
    otherPlans: "Other available plans",
    premiumPlan: {
      title: "Premium Articles",
      desc: "Unlimited access to the site's exclusive content.",
      price: "{price} FCFA/month"
    },
    digitalPlan: {
      title: "Digital Newspaper",
      desc: "Full digital editions + archives.",
      price: "{price} FCFA/month"
    },
    cancelModal: {
      title: "Cancel subscription?",
      warningTitle: "You will lose access to:",
      warningFeatures: [
        "Exclusive premium articles",
        "Daily digital PDF newspaper",
        "Full archives",
        "Ad-free browsing"
      ],
      info: "Your subscription will remain active until {date}. You will not be refunded for the current period.",
      keepBtn: "Keep my subscription",
      confirmBtn: "Confirm cancellation"
    }
  },
  saved: {
    title: "Saved articles ({count})",
    filters: {
      all: "All"
    }
  },
  history: {
    title: "Reading history",
    clearBtn: "Clear history",
    read: "Read"
  },
  notifications: {
    title: "Notification preferences",
    subtitle: "Choose the alerts and newsletters you wish to receive.",
    securityNote: "You can change these preferences at any time. We never share your data with third parties."
  },
  security: {
    successMsg: "Your password has been successfully changed.",
    passwordTitle: "Change password",
    currentPassword: "Current password",
    newPassword: "New password",
    newPasswordPlaceholder: "Minimum 8 characters",
    confirmPassword: "Confirm new password",
    updatePasswordBtn: "Update password",
    sessionsTitle: "Active sessions",
    disconnectAll: "Disconnect all sessions",
    currentSession: "CURRENT",
    disconnectSession: "Disconnect",
    twoFactorTitle: "Two-factor authentication (2FA)",
    twoFactorSubtitle: "Extra protection",
    twoFactorDesc: "Add a layer of security to your account by enabling SMS verification upon login.",
    enableTwoFactor: "Enable 2FA",
    deleteTitle: "Delete my account",
    deleteDesc: "This action is irreversible. All your data, saved articles, and history will be permanently deleted.",
    deleteBtn: "Permanently delete my account"
  },
  invoices: {
    paymentMethodTitle: "Payment method",
    defaultBadge: "DEFAULT",
    editBtn: "Edit",
    addMethod: "+ Add payment method",
    historyTitle: "Invoice history",
    downloadAll: "Download all",
    table: {
      invoiceNo: "Invoice No.",
      date: "Date",
      desc: "Description",
      amount: "Amount",
      payment: "Payment",
      status: "Status",
      action: "Action"
    },
    paid: "Paid",
    totalPaid: "Total paid over the last 12 months: {amount} FCFA",
    invoiceCount: "{count} invoices"
  }
};

fr.userAccount = userAccountFr;
en.userAccount = userAccountEn;

fs.writeFileSync(frPath, JSON.stringify(fr, null, 2));
fs.writeFileSync(enPath, JSON.stringify(en, null, 2));

console.log('Translation keys added successfully.');
