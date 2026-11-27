import { errors } from '@strapi/utils';
import {
  legacyLevelToPriority,
  priorityToLegacyLevel,
  normalizeDisplayModeList,
  sanitizeDisplayModes,
  type Priority,
} from './display-rules';

const ACTIVE_STATUSES = new Set(['active']);

function inferAlertStatusFromDates(data: Record<string, any>): string | null {
  if (data.archivedAt) return 'archived';
  const startRaw = data.startAt || data.publishedDate;
  if (!startRaw) return null;
  const start = new Date(startRaw);
  if (Number.isNaN(start.getTime())) return null;
  if (start.getTime() > Date.now()) return 'scheduled';
  return null;
}

/** CDC §8.1 — réexport via display-rules */

function syncTitleText(data: Record<string, any>) {
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  const text = typeof data.text === 'string' ? data.text.trim() : '';

  if (title && !text) data.text = title;
  if (text && !title) data.title = text;
}

function syncUrls(data: Record<string, any>) {
  if (data.url && !data.link) data.link = data.url;
  if (data.externalUrl && !data.link) data.link = data.externalUrl;
  if (data.link && !data.externalUrl) data.externalUrl = data.link;
}

function syncPriorityLevel(data: Record<string, any>, incoming?: Record<string, any>) {
  const src = incoming ?? data;

  if (src.priority !== undefined) {
    data.priority = src.priority;
    data.level = priorityToLegacyLevel(src.priority as Priority);
  } else if (src.level !== undefined) {
    data.level = src.level;
    data.priority = legacyLevelToPriority(src.level);
  } else {
    if (!data.priority) data.priority = 'normal';
    if (!data.level) {
      data.level = priorityToLegacyLevel(data.priority as Priority);
    }
  }
}

function syncStatusIsActive(data: Record<string, any>, incoming?: Record<string, any>) {
  const src = incoming ?? data;
  const incomingHasAlertStatus = src.status !== undefined;

  if (src.isActive !== undefined) {
    data.isActive = src.isActive;
    if (!incomingHasAlertStatus) {
      data.status = src.isActive ? 'active' : 'disabled';
    }
  } else if (incomingHasAlertStatus) {
    data.status = src.status;
    if (src.isActive === undefined) {
      data.isActive = ACTIVE_STATUSES.has(src.status);
    }
  }

  if (data.isActive === undefined) data.isActive = true;
  if (data.status === undefined) data.status = data.isActive ? 'active' : 'disabled';

  if (data.isActive === false && data.status === 'active') {
    data.status = 'disabled';
  }

  if (!incomingHasAlertStatus) {
    const inferred = inferAlertStatusFromDates(data);
    if (inferred === 'scheduled') {
      data.status = 'scheduled';
      data.isActive = false;
    } else if (inferred === 'archived') {
      data.status = 'archived';
      data.isActive = false;
    } else if (data.isActive === true) {
      data.status = 'active';
    }
  }
}

function syncSortOrder(data: Record<string, any>) {
  if (data.sortOrder !== undefined && data.order === undefined) {
    data.order = data.sortOrder;
  }
  if (data.order !== undefined && data.sortOrder === undefined) {
    data.sortOrder = data.order;
  }
  if (data.order === undefined) data.order = 0;
  if (data.sortOrder === undefined) data.sortOrder = data.order;
}

function syncDates(data: Record<string, any>) {
  if (data.startAt && !data.publishedDate) data.publishedDate = data.startAt;
  if (data.publishedDate && !data.startAt) data.startAt = data.publishedDate;
}

function enforceDisplayModes(data: Record<string, any>) {
  const priority = (data.priority ?? 'normal') as Priority;
  const modes = normalizeDisplayModeList(data.displayModes);
  data.displayModes = sanitizeDisplayModes(priority, modes.length ? modes : ['ticker']);
}

const SYNC_FIELDS = [
  'text',
  'title',
  'link',
  'externalUrl',
  'level',
  'priority',
  'isActive',
  'status',
  'order',
  'sortOrder',
  'publishedDate',
  'startAt',
  'displayModes',
] as const;

/**
 * Synchronise champs legacy ↔ v2 (bidirectionnel).
 * Mutates `data` in place and returns it.
 */
export function syncBreakingNewsFields(
  data: Record<string, any>,
  incoming?: Record<string, any>
): Record<string, any> {
  syncTitleText(data);
  syncUrls(data);
  syncPriorityLevel(data, incoming);
  syncStatusIsActive(data, incoming);
  syncSortOrder(data);
  syncDates(data);
  enforceDisplayModes(data);
  return data;
}

export function validateBreakingNewsFields(data: Record<string, any>): void {
  const title = String(data.title || data.text || '').trim();
  if (!title) {
    throw new errors.ApplicationError('Le titre est obligatoire');
  }
  if (title.length > 200) {
    throw new errors.ApplicationError('Le titre ne peut pas dépasser 200 caractères');
  }

  const subtitle = String(data.subtitle || '').trim();
  if (subtitle.length > 300) {
    throw new errors.ApplicationError('Le sous-titre ne peut pas dépasser 300 caractères');
  }

  const summary = String(data.summary || '').trim();
  if (summary.length > 250) {
    throw new errors.ApplicationError('Le résumé ne peut pas dépasser 250 caractères');
  }

  const modes = normalizeDisplayModeList(data.displayModes);
  if (modes.length === 0) {
    throw new errors.ApplicationError('Au moins un mode d\'affichage est requis');
  }

  const needsSummary = modes.includes('web_push') || modes.includes('mobile_push');
  if (needsSummary && !summary) {
    throw new errors.ApplicationError(
      'Le résumé est obligatoire lorsque les notifications push sont activées'
    );
  }
}

export function pickSyncedPayload(data: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const key of SYNC_FIELDS) {
    if (data[key] !== undefined) out[key] = data[key];
  }
  return out;
}

export async function loadExistingBreakingNews(
  where: Record<string, unknown>
): Promise<Record<string, any> | null> {
  const query = (strapi as any).db.query('api::breaking-news.breaking-news');
  if (where.documentId) {
    return query.findOne({ where: { documentId: where.documentId } });
  }
  if (where.id) {
    return query.findOne({ where: { id: where.id } });
  }
  return null;
}
