import { sendTransactionalEmail } from '../../../../utils/mailer';
import { normalizeSubscriberEmailTemplates } from '../../../../utils/subscriber-email-templates';
import { isPushEnabled, sendPushToSubscriber } from '../../../../utils/push';
import { sendWhatsAppTemplateMessage } from '../../../../utils/whatsapp';

type MutableRecord = Record<string, unknown>;

/**
 * Helper: crée une entrée de log notification sans bloquer l'envoi.
 */
async function createNotificationLog(params: {
  subscriberId?: string;
  subscriberEmail?: string;
  subscriberPhone?: string;
  editionId?: string;
  editionTitle?: string;
  channel: "email" | "whatsapp";
  requestedChannel: "email" | "whatsapp";
  status: "sent" | "failed" | "fallback_email_sent" | "fallback_email_failed" | "skipped";
  provider?: string;
  providerMessageId?: string;
  fallbackUsed?: boolean;
  errorMessage?: string;
}) {
  try {
    await (strapi.documents("api::notification-log.notification-log" as any) as any).create({
      data: {
        ...params,
        fallbackUsed: params.fallbackUsed ?? false,
        sentAt: new Date().toISOString(),
      },
    });
  } catch {
    // Ne jamais bloquer l'envoi si la création du log échoue
  }
}

/**
 * Set of edition documentIds that are transitioning from draft → published
 * and therefore need a "new edition" notification after the update completes.
 * Using a module-level Set is safe because lifecycle hooks run synchronously
 * in sequence for a given request in Node.js (single-threaded event loop).
 */
const pendingNewEditionNotify = new Set<string>();

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function extractMediaId(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && /^\d+$/.test(value)) {
    return Number(value);
  }

  if (Array.isArray(value) && value.length > 0) {
    return extractMediaId(value[0]);
  }

  if (value && typeof value === 'object') {
    const record = value as MutableRecord;

    if ('id' in record) {
      const fromId = extractMediaId(record.id);
      if (fromId !== null) {
        return fromId;
      }
    }

    if ('connect' in record) {
      return extractMediaId(record.connect);
    }

    if ('set' in record) {
      return extractMediaId(record.set);
    }
  }

  return null;
}

async function resolveUploadUrl(mediaId: number): Promise<string | null> {
  const file = await strapi.db.query('plugin::upload.file').findOne({
    where: { id: mediaId },
    select: ['url'],
  });

  const url = file?.url;
  return isNonEmptyString(url) ? url : null;
}

async function syncEditionMediaUrls(
  data: MutableRecord,
  options: { requirePdf: boolean }
) {
  const coverId = extractMediaId(data.cover);
  if (!isNonEmptyString(data.coverUrl) && coverId !== null) {
    const coverUrl = await resolveUploadUrl(coverId);
    if (coverUrl) {
      data.coverUrl = coverUrl;
    }
  }

  const pdfId = extractMediaId(data.pdfFile);
  if (!isNonEmptyString(data.pdfUrl) && pdfId !== null) {
    const pdfUrl = await resolveUploadUrl(pdfId);
    if (pdfUrl) {
      data.pdfUrl = pdfUrl;
    }
  }

  const hasPdf = isNonEmptyString(data.pdfUrl) || pdfId !== null;
  if (options.requirePdf && !hasPdf) {
    throw new Error("Le PDF de l'edition est obligatoire avant enregistrement.");
  }

  if (hasPdf && (data.processingStatus === undefined || data.processingStatus === 'missing')) {
    data.processingStatus = 'ready';
    data.processingError = '';
  }
}

/**
 * Notifie tous les abonnés actifs de la sortie d'une nouvelle édition.
 */
async function notifySubscribersOfNewEdition(edition: any) {
  try {
    // 1. Récupérer les paramètres de la plateforme
    const settings = await (strapi.documents('api::platform-setting.platform-setting' as any) as any).findFirst();

    // On vérifie si la notification est activée dans les paramètres
    if (!settings || !settings.notifNewEdition) {
      return;
    }

    // 2. Récupérer tous les abonnés actifs
    const activeSubscribers = await (strapi.documents('api::subscriber.subscriber' as any) as any).findMany({
      filters: { accountStatus: 'actif' },
      limit: -1,
    });

    if (!activeSubscribers || activeSubscribers.length === 0) {
      return;
    }

    // 3. Préparer le template
    const templates = normalizeSubscriberEmailTemplates(settings.subscriberEmailTemplates);
    const template = templates.find((t: any) => t.key === 'new_edition_highlight');

    if (!template) {
      return;
    }

    const platformName = settings.platformName || 'Cameroon Tribune';
    const pushOn = await isPushEnabled(strapi).catch(() => false);
    const frontendUrl = (
      process.env.FRONTEND_URL || 'https://srv1603650.hstgr.cloud'
    ).replace(/\/+$/, '');
    const editionId = String(edition?.documentId ?? edition?.id ?? '');
    const editionTitle = edition?.title || 'Nouvelle édition';
    const readLink = editionId
      ? `${frontendUrl}/espace-abonne/lecture/${editionId}`
      : `${frontendUrl}/espace-abonne/kiosque`;

    // 4. Envoi des e-mails par lots pour éviter les timeouts
    // NOTE: on n'envoie l'email qu'aux abonnés qui n'ont PAS choisi WhatsApp
    const batchSize = 10;
    for (let i = 0; i < activeSubscribers.length; i += batchSize) {
      const batch = activeSubscribers.slice(i, i + batchSize);
      await Promise.allSettled(
        batch.map(async (sub: any) => {
          if (!sub.email) return;
          // Ne pas envoyer d'email si l'abonné a choisi WhatsApp comme canal principal
          if ((sub as any).newEditionNotificationChannel === 'whatsapp') return;

          const subject = template.subject
            .replace(/{{platformName}}/g, platformName)
            .replace(/{{editionTitle}}/g, editionTitle);

          const body = template.body
            .replace(/{{subscriberName}}/g, sub.name || 'Abonné')
            .replace(/{{platformName}}/g, platformName)
            .replace(/{{subscriptionLabel}}/g, sub.subscription || 'votre abonnement')
            .replace(/{{editionTitle}}/g, editionTitle)
            .replace(/{{readLink}}/g, readLink);

          try {
            await sendTransactionalEmail({
              to: sub.email,
              subject: subject,
              heading: template.notificationTitle || 'Nouvelle édition',
              body: body,
              cta: {
                label: 'Lire l’édition',
                url: readLink,
              },
            });

            await createNotificationLog({
              subscriberId: sub.documentId ?? sub.id,
              subscriberEmail: sub.email,
              editionId: edition?.documentId ?? edition?.id,
              editionTitle,
              channel: "email",
              requestedChannel: sub.newEditionNotificationChannel ?? "email",
              status: "sent",
              provider: settings?.mailProvider,
            });
          } catch (emailError: any) {
            await createNotificationLog({
              subscriberId: sub.documentId ?? sub.id,
              subscriberEmail: sub.email,
              editionId: edition?.documentId ?? edition?.id,
              editionTitle,
              channel: "email",
              requestedChannel: sub.newEditionNotificationChannel ?? "email",
              status: "failed",
              provider: settings?.mailProvider,
              errorMessage: emailError?.message?.substring(0, 500),
            });
          }

          if (pushOn) {
            try {
              await sendPushToSubscriber(strapi, sub.id ?? sub.documentId, {
                title: template.notificationTitle || 'Nouvelle édition disponible',
                body: `${platformName} — ${edition?.title || 'Une nouvelle édition vient de paraître.'}`,
                clickAction: '/espace-abonne/kiosque',
                data: { kind: 'edition', editionId: String(edition?.documentId ?? edition?.id ?? '') },
              });
            } catch (e) {
              /* ignore individual push errors */
            }
          }
        })
      );
    }

    // 5. Envoi WhatsApp pour les abonnés ayant choisi ce canal
    const whatsAppEnabled = settings?.whatsappNotificationsEnabled === true;
    if (whatsAppEnabled) {
      const templateName = (settings?.whatsappTemplateNewEdition as string) || 'new_edition_highlight';
      const languageCode = (settings?.whatsappTemplateLanguage as string) || 'fr';
      const editionDate = edition?.date || new Date().toLocaleDateString('fr-FR');

      for (const sub of activeSubscribers) {
        const channel = (sub as any).newEditionNotificationChannel;
        if (channel !== 'whatsapp') continue;

        const phone = (sub as any).phone || (sub as any).phoneNumber;
        if (!phone) {
          strapi.log.warn(`[whatsapp] Abonné ${sub.documentId ?? sub.id} : canal WhatsApp mais pas de téléphone`);
          await createNotificationLog({
            subscriberId: sub.documentId ?? sub.id,
            subscriberEmail: sub.email,
            editionId: edition?.documentId ?? edition?.id,
            editionTitle,
            channel: "whatsapp",
            requestedChannel: "whatsapp",
            status: "skipped",
            errorMessage: "Pas de numéro de téléphone",
          });
          continue;
        }

        try {
          const result = await sendWhatsAppTemplateMessage({
            to: String(phone),
            templateName,
            languageCode,
            components: [
              {
                type: 'body',
                parameters: [
                  { type: 'text', text: sub.name || 'Abonné' },
                  { type: 'text', text: platformName },
                  { type: 'text', text: editionTitle },
                  { type: 'text', text: editionDate },
                ],
              },
              {
                type: 'button',
                sub_type: 'url',
                index: '0',
                parameters: [{ type: 'text', text: readLink }],
              },
            ],
          });

          if (result.success) {
            await createNotificationLog({
              subscriberId: sub.documentId ?? sub.id,
              subscriberPhone: String(phone),
              subscriberEmail: sub.email,
              editionId: edition?.documentId ?? edition?.id,
              editionTitle,
              channel: "whatsapp",
              requestedChannel: "whatsapp",
              status: "sent",
              provider: "whatsapp_cloud_api",
              providerMessageId: result.messageId,
            });
          } else {
            strapi.log.warn(
              `[whatsapp] Échec envoi à ${sub.documentId ?? sub.id} : ${result.error}. Fallback email.`
            );
            // Fallback email
            if (sub.email) {
              const fallbackSubject = template.subject
                .replace(/{{platformName}}/g, platformName)
                .replace(/{{editionTitle}}/g, editionTitle);
              const fallbackBody = template.body
                .replace(/{{subscriberName}}/g, sub.name || 'Abonné')
                .replace(/{{platformName}}/g, platformName)
                .replace(/{{subscriptionLabel}}/g, sub.subscription || 'votre abonnement')
                .replace(/{{editionTitle}}/g, editionTitle)
                .replace(/{{readLink}}/g, readLink);

              try {
                await sendTransactionalEmail({
                  to: sub.email,
                  subject: fallbackSubject,
                  heading: template.notificationTitle || 'Nouvelle édition',
                  body: fallbackBody,
                  cta: {
                    label: 'Lire l\'édition',
                    url: readLink,
                  },
                });

                await createNotificationLog({
                  subscriberId: sub.documentId ?? sub.id,
                  subscriberEmail: sub.email,
                  subscriberPhone: String(phone),
                  editionId: edition?.documentId ?? edition?.id,
                  editionTitle,
                  channel: "whatsapp",
                  requestedChannel: "whatsapp",
                  status: "fallback_email_sent",
                  fallbackUsed: true,
                  provider: settings?.mailProvider,
                  errorMessage: result.error?.substring(0, 500),
                });
              } catch {
                await createNotificationLog({
                  subscriberId: sub.documentId ?? sub.id,
                  subscriberEmail: sub.email,
                  subscriberPhone: String(phone),
                  editionId: edition?.documentId ?? edition?.id,
                  editionTitle,
                  channel: "whatsapp",
                  requestedChannel: "whatsapp",
                  status: "fallback_email_failed",
                  fallbackUsed: true,
                  errorMessage: result.error?.substring(0, 500),
                });
              }
            } else {
              await createNotificationLog({
                subscriberId: sub.documentId ?? sub.id,
                subscriberPhone: String(phone),
                editionId: edition?.documentId ?? edition?.id,
                editionTitle,
                channel: "whatsapp",
                requestedChannel: "whatsapp",
                status: "failed",
                errorMessage: result.error?.substring(0, 500),
              });
            }
          }
        } catch (e: any) {
          strapi.log.error(`[whatsapp] Exception envoi à ${sub.documentId ?? sub.id} : ${e}`);
          await createNotificationLog({
            subscriberId: sub.documentId ?? sub.id,
            subscriberPhone: String(phone),
            subscriberEmail: sub.email,
            editionId: edition?.documentId ?? edition?.id,
            editionTitle,
            channel: "whatsapp",
            requestedChannel: "whatsapp",
            status: "failed",
            errorMessage: String(e).substring(0, 500),
          });
        }
      }
    }
  } catch (error) {
    console.error('[Lifecycle Edition] Erreur lors de la notification des abonnés :', error);
  }
}

/**
 * Génère le numéro d'édition (ex: "12845 / 4064") automatiquement
 * si aucun champ `num` n'est fourni manuellement.
 */
async function autoGenerateEditionNum(
  data: MutableRecord,
  strapi: any
): Promise<void> {
  // Ne pas écraser si fourni manuellement
  if (typeof data.num === 'string' && data.num.trim().length > 0) {
    return;
  }

  try {
    const typeKey = (data.type as string) || 'CT';

    // Compte les éditions déjà publiées pour ce type + 1 pour la nouvelle
    const existingCount = await strapi.db
      .query('api::edition.edition')
      .count({ where: { type: typeKey, publicationStatus: 'published' } });

    const editionNumber = existingCount + 1;

    // Volume: basé sur le nombre total d'éditions + un offset historique (~4064)
    const totalCount = await strapi.db
      .query('api::edition.edition')
      .count({ where: { type: typeKey } });

    // Volume historique estimé (à ajuster selon les données réelles)
    const TOTAL_EDITION_OFFSET = 2800; // offset estimé pour atteindre ~4064
    const volume = totalCount + TOTAL_EDITION_OFFSET + 1;

    data.num = `${editionNumber} / ${volume}`;
  } catch (e) {
    strapi.log.warn(
      `[Lifecycle Edition] Impossible de générer le numéro d'édition: ${e}. Utilisation du fallback.`
    );
    // Fallback: utiliser le documentId tronqué
    data.num = data.title ? String(data.title).replace(/^Cameroon Tribune\s*[-–—N]?\s*/i, '').trim() : '—';
  }
}

export default {
  async beforeCreate(event: { params: { data?: MutableRecord } }) {
    const data = event.params.data;
    if (!data) {
      return;
    }

    await syncEditionMediaUrls(data, { requirePdf: true });

    // Génération automatique du numéro d'édition
    await autoGenerateEditionNum(data, strapi);
  },

  async beforeUpdate(event: { params: { data?: MutableRecord; where?: Record<string, unknown> } }) {
    const data = event.params.data;
    if (!data) {
      return;
    }

    const updatesPdf =
      Object.prototype.hasOwnProperty.call(data, 'pdfUrl') ||
      Object.prototype.hasOwnProperty.call(data, 'pdfFile');

    await syncEditionMediaUrls(data, { requirePdf: updatesPdf });

    // Detect draft → published transition to avoid sending duplicate emails
    // when an already-published edition is re-saved (Strapi always includes
    // publishedAt in the payload for published documents).
    if (data.publishedAt) {
      const where = event.params.where ?? {};
      const docId = String((where.documentId ?? where.id) ?? '');
      if (docId) {
        try {
          const current = await (strapi.documents('api::edition.edition' as any) as any).findOne({
            documentId: docId,
          });
          // Only schedule a notification if the edition was NOT published before
          if (!current?.publishedAt) {
            pendingNewEditionNotify.add(docId);
          }
        } catch (e) {
          strapi.log.warn(`[Lifecycle Edition] beforeUpdate: could not fetch current state for ${docId}: ${e}`);
        }
      }
    }
  },

  async afterCreate(event: any) {
    const { result } = event;
    // Si l'édition est créée déjà publiée (cas de l'importation)
    if (result.publishedAt) {
      await notifySubscribersOfNewEdition(result);
    }
  },

  async afterUpdate(event: any) {
    const { result } = event;
    const docId = String(result?.documentId ?? result?.id ?? '');
    if (docId && pendingNewEditionNotify.has(docId)) {
      pendingNewEditionNotify.delete(docId);
      await notifySubscribersOfNewEdition(result);
    }
  },
};
