export interface SubscriberEmailTemplateDefinition {
  key: string;
  label: string;
  description: string;
  notificationTitle: string;
  notificationType: 'info' | 'warning' | 'success';
  subject: string;
  body: string;
}

export const DEFAULT_SUBSCRIBER_EMAIL_TEMPLATES: SubscriberEmailTemplateDefinition[] = [
  {
    key: 'renewal_reminder',
    label: 'Rappel de renouvellement',
    description: 'Invite l’abonné à renouveler son accès avant l’expiration.',
    notificationTitle: 'Rappel de renouvellement',
    notificationType: 'warning',
    subject: 'Votre abonnement Cameroon Tribune expire le {{expiryDate}}',
    body: 'Bonjour {{subscriberName}},\n\nVotre abonnement {{subscriptionLabel}} arrive à échéance le {{expiryDate}}. Nous vous invitons à renouveler votre accès afin de continuer à lire nos éditions numériques sans interruption.\n\nPour toute assistance, notre équipe reste disponible à l’adresse {{contactEmail}}.\n\nCordialement,\n{{platformName}}',
  },
  {
    key: 'payment_followup',
    label: 'Relance de paiement',
    description: 'Relance un abonné après un paiement en attente ou incomplet.',
    notificationTitle: 'Relance de paiement',
    notificationType: 'warning',
    subject: 'Action requise sur votre abonnement Cameroon Tribune',
    body: 'Bonjour {{subscriberName}},\n\nNous constatons qu’une action de paiement reste attendue sur votre abonnement {{subscriptionLabel}}. Merci de régulariser votre situation afin de maintenir votre accès actif.\n\nSi vous avez déjà effectué le paiement, merci d’ignorer ce message ou de nous écrire à {{contactEmail}}.\n\nBien cordialement,\n{{platformName}}',
  },
  {
    key: 'new_edition_highlight',
    label: 'Nouvelle édition disponible',
    description: 'Annonce la mise en ligne d’une nouvelle édition ou d’un contenu à lire.',
    notificationTitle: 'Nouvelle édition disponible',
    notificationType: 'info',
    subject: 'Une nouvelle édition vous attend sur {{platformName}}',
    body: 'Bonjour {{subscriberName}},\n\nUne nouvelle édition « {{editionTitle}} » est maintenant disponible sur votre espace abonné.\n\nVous pouvez la lire directement en cliquant sur le bouton ci-dessous, ou via le lien :\n{{readLink}}\n\nBonne lecture,\n{{platformName}}',
  },
  {
    key: 'account_reactivation',
    label: 'Réactivation du compte',
    description: 'Informe l’abonné que son compte peut être réactivé ou l’est à nouveau.',
    notificationTitle: 'Réactivation du compte',
    notificationType: 'success',
    subject: 'Votre compte Cameroon Tribune peut être réactivé',
    body: 'Bonjour {{subscriberName}},\n\nVotre compte abonné est prêt à être réactivé. Dès validation de votre situation, vous pourrez reprendre l’accès à votre abonnement {{subscriptionLabel}}.\n\nPour finaliser la réactivation, contactez-nous à {{contactEmail}}.\n\nCordialement,\n{{platformName}}',
  },
  {
    key: 'support_followup',
    label: 'Suivi support',
    description: 'Envoie un message de suivi ou de prise en charge du support.',
    notificationTitle: 'Message du support',
    notificationType: 'info',
    subject: 'Votre demande a bien été prise en charge',
    body: 'Bonjour {{subscriberName}},\n\nNotre équipe a bien pris en charge votre demande et reviendra vers vous dans les meilleurs délais.\n\nSi vous souhaitez ajouter des précisions, répondez directement à cet email ou écrivez-nous à {{contactEmail}}.\n\nMerci de votre confiance,\n{{platformName}}',
  },
];

export function getDefaultSubscriberEmailTemplates() {
  return DEFAULT_SUBSCRIBER_EMAIL_TEMPLATES.map((template) => ({ ...template }));
}

export function normalizeSubscriberEmailTemplates(
  value: unknown
): SubscriberEmailTemplateDefinition[] {
  if (!Array.isArray(value)) {
    return getDefaultSubscriberEmailTemplates();
  }

  const customTemplates = value.filter(
    (entry): entry is Partial<SubscriberEmailTemplateDefinition> & { key: string } =>
      !!entry && typeof entry === 'object' && typeof (entry as { key?: unknown }).key === 'string'
  );

  return DEFAULT_SUBSCRIBER_EMAIL_TEMPLATES.map((fallbackTemplate) => {
    const customTemplate = customTemplates.find(
      (entry) => entry.key === fallbackTemplate.key
    );

    return {
      ...fallbackTemplate,
      ...customTemplate,
    };
  });
}