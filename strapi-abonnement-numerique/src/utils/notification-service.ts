import { sendPasswordResetEmail, sendTransactionalEmail } from './mailer';

type ResetChannel = 'email' | 'code' | 'sms' | 'whatsapp';

type SubscriberLike = {
  email?: string;
  name?: string;
};

type PasswordResetNotificationPayload = {
  channel: ResetChannel;
  subscriber: SubscriberLike;
  resetUrl?: string;
  expiresAt: string;
};

function formatExpiry(expiresAt: string) {
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return 'prochainement';
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function sendPasswordResetNotification({
  channel,
  subscriber,
  resetUrl,
  expiresAt,
}: PasswordResetNotificationPayload) {
  if (!subscriber.email) {
    throw new Error("Adresse e-mail abonné manquante.");
  }

  if (channel === 'sms' || channel === 'whatsapp') {
    throw new Error(`Canal ${channel} non implémenté.`);
  }

  if (channel === 'email') {
    if (!resetUrl) {
      throw new Error('Lien de réinitialisation manquant.');
    }
    await sendPasswordResetEmail({
      to: subscriber.email,
      subscriberName: subscriber.name || 'Abonné',
      resetUrl,
    });
    return;
  }

  await sendTransactionalEmail({
    to: subscriber.email,
    toName: subscriber.name || 'Abonné',
    subject: 'Réinitialisation de votre mot de passe — Cameroon Tribune',
    heading: 'Réinitialisation initiée par un administrateur',
    body:
      `Bonjour ${subscriber.name || 'Abonné'},\n\n` +
      "Un administrateur Cameroon Tribune a généré un code d'accès temporaire pour votre compte. " +
      "Ce code vous sera transmis par un agent habilité et expirera le " +
      `${formatExpiry(expiresAt)}.\n\n` +
      "Si vous n'êtes pas à l'origine de cette demande, contactez immédiatement le support.",
  });
}
