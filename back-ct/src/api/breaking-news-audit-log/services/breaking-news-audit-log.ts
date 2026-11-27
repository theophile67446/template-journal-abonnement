import { factories } from '@strapi/strapi';
import { errors } from '@strapi/utils';

const BREAKING_NEWS_UID = 'api::breaking-news.breaking-news';

export type BreakingAuditAction =
  | 'created'
  | 'updated'
  | 'activated'
  | 'deactivated'
  | 'expired'
  | 'archived'
  | 'duplicated'
  | 'push_sent'
  | 'deleted_soft';

const AUDIT_SNAPSHOT_FIELDS = [
  'documentId',
  'text',
  'title',
  'link',
  'externalUrl',
  'level',
  'priority',
  'status',
  'isActive',
  'displayModes',
  'startAt',
  'expiresAt',
  'order',
  'sortOrder',
] as const;

function resolveActorEmail(actor: string | { email?: string } | null | undefined): string {
  if (typeof actor === 'string' && actor.trim()) return actor.trim();
  if (actor && typeof actor === 'object' && actor.email?.trim()) return actor.email.trim();
  return 'system@cameroon-tribune.cm';
}

function toSnapshot(record: Record<string, unknown> | null | undefined) {
  if (!record) return null;
  const out: Record<string, unknown> = {};
  for (const key of AUDIT_SNAPSHOT_FIELDS) {
    if (record[key] !== undefined) out[key] = record[key];
  }
  return Object.keys(out).length > 0 ? out : null;
}

async function resolveBreakingNewsId(
  record: Record<string, unknown>
): Promise<number | null> {
  if (typeof record.id === 'number') return record.id;

  const documentId =
    typeof record.documentId === 'string' ? record.documentId : null;
  if (!documentId) return null;

  const found = await (strapi as any).db.query(BREAKING_NEWS_UID).findOne({
    where: { documentId },
  });
  return found?.id ?? null;
}

export default factories.createCoreService(
  'api::breaking-news-audit-log.breaking-news-audit-log',
  ({ strapi }) => ({
    /**
     * Append-only — crée une entrée d'audit (CDC §7.2, PROMPT 3.3).
     */
    async logBreakingAudit(
      action: BreakingAuditAction,
      record: Record<string, unknown>,
      actor: string | { email?: string },
      options: {
        previousSnapshot?: Record<string, unknown> | null;
        newSnapshot?: Record<string, unknown> | null;
      } = {}
    ) {
      const breakingNewsId = await resolveBreakingNewsId(record);
      if (!breakingNewsId) {
        throw new errors.ApplicationError(
          'logBreakingAudit: breaking news introuvable (id ou documentId requis)'
        );
      }

      const entry = await strapi.db
        .query('api::breaking-news-audit-log.breaking-news-audit-log')
        .create({
          data: {
            breakingNews: breakingNewsId,
            action,
            actorEmail: resolveActorEmail(actor),
            previousSnapshot: toSnapshot(options.previousSnapshot ?? null),
            newSnapshot: toSnapshot(options.newSnapshot ?? record),
            occurredAt: new Date().toISOString(),
          },
        });

      strapi.log.info(
        `[breaking-news-audit] ${action} → ${record.documentId ?? record.id} (${resolveActorEmail(actor)})`
      );

      return entry;
    },
  })
);

export { resolveActorEmail, toSnapshot, resolveBreakingNewsId };
