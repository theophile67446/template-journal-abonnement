/**
 * CT-DOC-BREAKING-001 — Lifecycle runner breaking news (M3, PROMPT 4.1)
 *
 * Transitions :
 *   scheduled + startAt ≤ now → active
 *   active + expiresAt ≤ now  → expired (isActive=false, audit log)
 *
 * Idempotent : vérifie le statut courant avant chaque mutation.
 */

import type { Core } from '@strapi/strapi';
import { BREAKING_WEBSOCKET_ENABLED } from '../../../config/breaking-flags';
import {
  breakingEventPayload,
  emitBreakingEvent,
} from '../services/breaking-event-hub';
import { syncBreakingNewsFields } from './breaking-news-sync';

const BREAKING_UID = 'api::breaking-news.breaking-news';
const SYSTEM_ACTOR = 'system@cameroon-tribune.cm';

type BreakingStatus =
  | 'draft'
  | 'scheduled'
  | 'active'
  | 'expired'
  | 'archived'
  | 'disabled';

export interface BreakingLifecycleResult {
  processed: number;
  activated: number;
  expired: number;
  transitions: TransitionRecord[];
  errors: ErrorRecord[];
}

interface TransitionRecord {
  documentId: string;
  action: 'activated' | 'expired';
  previousStatus: string;
  newStatus: string;
}

interface ErrorRecord {
  documentId: string;
  action: string;
  message: string;
}

function snapshot(record: Record<string, unknown>) {
  return {
    documentId: record.documentId,
    text: record.text,
    title: record.title,
    status: record.status,
    isActive: record.isActive,
    startAt: record.startAt,
    expiresAt: record.expiresAt,
    priority: record.priority,
    level: record.level,
    displayModes: record.displayModes,
  };
}

async function logAudit(
  strapi: Core.Strapi,
  action: 'activated' | 'expired',
  previous: Record<string, unknown>,
  next: Record<string, unknown>
) {
  await strapi
    .service('api::breaking-news-audit-log.breaking-news-audit-log')
    .logBreakingAudit(action, next, SYSTEM_ACTOR, {
      previousSnapshot: snapshot(previous),
      newSnapshot: snapshot(next),
    });
}

async function applyUpdate(
  strapi: Core.Strapi,
  record: Record<string, unknown>,
  patch: Record<string, unknown>
) {
  const merged = { ...record, ...patch };
  syncBreakingNewsFields(merged, patch);

  await strapi.documents(BREAKING_UID).update({
    documentId: record.documentId as string,
    data: {
      status: merged.status as BreakingStatus,
      isActive: Boolean(merged.isActive),
      activatedAt: merged.activatedAt as string | undefined,
      expiredAt: merged.expiredAt as string | undefined,
      startAt: merged.startAt as string | undefined,
      publishedDate: merged.publishedDate as string | undefined,
      priority: merged.priority as 'critical' | 'elevated' | 'normal',
      level: merged.level as 'urgent' | 'major' | 'info' | 'minor',
      displayModes: merged.displayModes as string[],
    },
  });

  return merged;
}

async function activateScheduled(
  strapi: Core.Strapi,
  now: Date,
  result: BreakingLifecycleResult
) {
  const candidates = await (strapi as any).db.query(BREAKING_UID).findMany({
    where: { status: 'scheduled' },
  });

  for (const raw of candidates) {
    result.processed += 1;
    const documentId = raw.documentId as string;

    try {
      if (!raw.startAt || new Date(raw.startAt) > now) continue;

      const current = await (strapi as any).db.query(BREAKING_UID).findOne({
        where: { documentId },
      });
      if (!current || current.status !== 'scheduled') continue;

      const activatedAt = now.toISOString();
      const next = await applyUpdate(strapi, current, {
        status: 'active',
        isActive: true,
        activatedAt,
      });

      await logAudit(strapi, 'activated', current, next);

      result.activated += 1;
      result.transitions.push({
        documentId,
        action: 'activated',
        previousStatus: 'scheduled',
        newStatus: 'active',
      });

      if (BREAKING_WEBSOCKET_ENABLED) {
        emitBreakingEvent('BREAKING_UPDATED', breakingEventPayload(next));
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      result.errors.push({ documentId, action: 'activated', message });
      strapi.log.error(`[breaking-lifecycle] activate ${documentId}: ${message}`);
    }
  }
}

async function expireActive(
  strapi: Core.Strapi,
  now: Date,
  result: BreakingLifecycleResult
) {
  const candidates = await (strapi as any).db.query(BREAKING_UID).findMany({
    where: { status: 'active' },
  });

  for (const raw of candidates) {
    result.processed += 1;
    const documentId = raw.documentId as string;

    try {
      if (!raw.expiresAt || new Date(raw.expiresAt) > now) continue;

      const current = await (strapi as any).db.query(BREAKING_UID).findOne({
        where: { documentId },
      });
      if (!current || current.status !== 'active') continue;
      if (!current.expiresAt || new Date(current.expiresAt) > now) continue;

      const expiredAt = now.toISOString();
      const next = await applyUpdate(strapi, current, {
        status: 'expired',
        isActive: false,
        expiredAt,
      });

      await logAudit(strapi, 'expired', current, next);

      result.expired += 1;
      result.transitions.push({
        documentId,
        action: 'expired',
        previousStatus: 'active',
        newStatus: 'expired',
      });

      if (BREAKING_WEBSOCKET_ENABLED) {
        emitBreakingEvent('BREAKING_EXPIRED', breakingEventPayload(next));
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      result.errors.push({ documentId, action: 'expired', message });
      strapi.log.error(`[breaking-lifecycle] expire ${documentId}: ${message}`);
    }
  }
}

export async function runBreakingLifecycleTick(
  strapi: Core.Strapi
): Promise<BreakingLifecycleResult> {
  const now = new Date();
  const result: BreakingLifecycleResult = {
    processed: 0,
    activated: 0,
    expired: 0,
    transitions: [],
    errors: [],
  };

  strapi.log.info('[breaking-lifecycle] Tick démarré');

  await activateScheduled(strapi, now, result);
  await expireActive(strapi, now, result);

  strapi.log.info(
    `[breaking-lifecycle] Tick terminé — activé: ${result.activated}, expiré: ${result.expired}, erreurs: ${result.errors.length}`
  );

  return result;
}
