type StrapiInstance = any;

const SUBSCRIBER_UID = 'api::subscriber.subscriber' as const;

const RELATED_COLLECTIONS: Array<{ uid: string; field: string }> = [
  { uid: 'api::payment-transaction.payment-transaction', field: 'subscriberId' },
  { uid: 'api::renewal-intent.renewal-intent', field: 'subscriberId' },
  { uid: 'api::invoice.invoice', field: 'subscriberId' },
  { uid: 'api::device.device', field: 'subscriberId' },
  { uid: 'api::notification.notification', field: 'subscriberId' },
  { uid: 'api::password-reset.password-reset', field: 'subscriberId' },
  { uid: 'api::support-ticket.support-ticket', field: 'subscriberId' },
  { uid: 'api::subscription.subscription', field: 'subscriberId' },
  { uid: 'api::campaign-recipient.campaign-recipient', field: 'subscriberId' },
  { uid: 'api::subscriber-favorite.subscriber-favorite', field: 'subscriberId' },
  { uid: 'api::subscriber-reading-history.subscriber-reading-history', field: 'subscriberId' },
];

async function deleteByFilter(strapi: StrapiInstance, uid: string, filters: Record<string, unknown>) {
  const rows =
    (await strapi.documents(uid).findMany({
      filters,
      limit: -1,
    })) ?? [];

  for (const row of rows) {
    await strapi.documents(uid).delete({ documentId: row.documentId });
  }

  return rows.length;
}

export async function permanentDeleteSubscriber(strapi: StrapiInstance, subscriberId: string) {
  const subscriber = await strapi.documents(SUBSCRIBER_UID).findOne({ documentId: subscriberId });
  if (!subscriber) {
    throw new Error('Abonné introuvable.');
  }

  const deleted: Record<string, number> = {};

  for (const { uid, field } of RELATED_COLLECTIONS) {
    try {
      deleted[uid] = await deleteByFilter(strapi, uid, { [field]: subscriberId });
    } catch (error) {
      strapi.log.warn(
        `[subscriber-cascade] Échec suppression ${uid} pour ${subscriberId}: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
      deleted[uid] = 0;
    }
  }

  if (subscriber.email) {
    try {
      deleted['api::signup-otp.signup-otp'] = await deleteByFilter(strapi, 'api::signup-otp.signup-otp', {
        email: String(subscriber.email).trim().toLowerCase(),
      });
    } catch (error) {
      strapi.log.warn(
        `[subscriber-cascade] Échec suppression signup-otp pour ${subscriber.email}: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
      deleted['api::signup-otp.signup-otp'] = 0;
    }
  }

  await strapi.documents(SUBSCRIBER_UID).delete({ documentId: subscriberId });

  return {
    subscriberId,
    email: subscriber.email ?? '',
    deleted,
  };
}
