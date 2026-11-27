/**
 * Exclusivité des emplacements breaking (CDC §8.3) — ticker exclu.
 * Une alerte active/planifiée ne peut partager un canal non-ticker
 * sur une période qui chevauche une autre alerte.
 */
import { errors } from '@strapi/utils';
import {
  ALL_DISPLAY_MODES,
  normalizeDisplayModeList,
  type DisplayMode,
} from './display-rules';

const BREAKING_UID = 'api::breaking-news.breaking-news';

/** Canaux à exclusivité temporelle (ticker = plusieurs alertes autorisées). */
export const EXCLUSIVE_DISPLAY_MODES: readonly DisplayMode[] = ALL_DISPLAY_MODES.filter(
  (m) => m !== 'ticker'
);

export const SLOT_BLOCKING_STATUSES = new Set(['scheduled', 'active']);

const CHANNEL_LABELS: Record<DisplayMode, string> = {
  ticker: 'Ticker',
  banner: 'Bandeau fixe',
  hero: 'Hero',
  popup: 'Popup',
  web_push: 'Notification web',
  mobile_push: 'Notification mobile',
};

export interface BreakingSlotWindow {
  startMs: number;
  endMs: number | null;
}

export interface BreakingSlotConflict {
  channel: DisplayMode;
  documentId: string;
  title: string;
  status: string;
  startAt: string | null;
  expiresAt: string | null;
}

export interface BreakingSlotCandidate {
  displayModes?: unknown;
  startAt?: unknown;
  expiresAt?: unknown;
  publishedDate?: unknown;
  status?: unknown;
  isActive?: unknown;
  documentId?: unknown;
  title?: unknown;
  text?: unknown;
}

function parseMs(value: unknown): number | null {
  if (value == null || value === '') return null;
  const ms = new Date(String(value)).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function resolveStatus(entry: BreakingSlotCandidate): string {
  if (typeof entry.status === 'string' && entry.status) return entry.status;
  if (entry.isActive === true) return 'active';
  if (entry.isActive === false) return 'disabled';
  return 'draft';
}

/** Fenêtre temporelle effective d'une alerte pour le contrôle de chevauchement. */
export function resolveBreakingSlotWindow(
  entry: BreakingSlotCandidate,
  nowMs: number = Date.now()
): BreakingSlotWindow | null {
  const status = resolveStatus(entry);
  if (!SLOT_BLOCKING_STATUSES.has(status)) return null;

  const startRaw =
    parseMs(entry.startAt) ??
    parseMs(entry.publishedDate) ??
    (status === 'active' ? nowMs : null);

  if (startRaw == null) {
    if (status === 'active') {
      return { startMs: nowMs, endMs: parseMs(entry.expiresAt) };
    }
    return null;
  }

  return {
    startMs: startRaw,
    endMs: parseMs(entry.expiresAt),
  };
}

export function exclusiveChannelsForEntry(entry: BreakingSlotCandidate): DisplayMode[] {
  const modes = normalizeDisplayModeList(entry.displayModes);
  const exclusive = new Set(EXCLUSIVE_DISPLAY_MODES);
  return modes.filter((m) => exclusive.has(m));
}

export function timeWindowsOverlap(
  a: BreakingSlotWindow,
  b: BreakingSlotWindow
): boolean {
  const endA = a.endMs ?? Number.POSITIVE_INFINITY;
  const endB = b.endMs ?? Number.POSITIVE_INFINITY;
  return a.startMs < endB && b.startMs < endA;
}

export function findSharedExclusiveChannels(
  modesA: DisplayMode[],
  modesB: DisplayMode[]
): DisplayMode[] {
  const setB = new Set(modesB);
  return modesA.filter((m) => setB.has(m));
}

export function detectSlotConflicts(
  candidate: BreakingSlotCandidate,
  others: BreakingSlotCandidate[],
  options: { excludeDocumentId?: string | null; nowMs?: number } = {}
): BreakingSlotConflict[] {
  const nowMs = options.nowMs ?? Date.now();
  const excludeId = options.excludeDocumentId ?? null;
  const candidateWindow = resolveBreakingSlotWindow(candidate, nowMs);
  const candidateChannels = exclusiveChannelsForEntry(candidate);

  if (!candidateWindow || candidateChannels.length === 0) return [];

  const conflicts: BreakingSlotConflict[] = [];
  const seen = new Set<string>();

  for (const other of others) {
    const otherId = other.documentId ? String(other.documentId) : '';
    if (excludeId && otherId === excludeId) continue;

    const otherWindow = resolveBreakingSlotWindow(other, nowMs);
    if (!otherWindow) continue;

    const shared = findSharedExclusiveChannels(
      candidateChannels,
      exclusiveChannelsForEntry(other)
    );
    if (shared.length === 0) continue;
    if (!timeWindowsOverlap(candidateWindow, otherWindow)) continue;

    for (const channel of shared) {
      const key = `${channel}:${otherId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      conflicts.push({
        channel,
        documentId: otherId,
        title: String(other.title ?? other.text ?? 'Sans titre').trim(),
        status: resolveStatus(other),
        startAt: other.startAt ? String(other.startAt) : other.publishedDate ? String(other.publishedDate) : null,
        expiresAt: other.expiresAt ? String(other.expiresAt) : null,
      });
    }
  }

  return conflicts;
}

function formatDateFr(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatSlotConflictMessage(conflicts: BreakingSlotConflict[]): string {
  if (conflicts.length === 0) return '';

  const lines = conflicts.map((c) => {
    const period =
      c.startAt || c.expiresAt
        ? ` (${formatDateFr(c.startAt)} → ${c.expiresAt ? formatDateFr(c.expiresAt) : 'fin ouverte'})`
        : '';
    return `• ${CHANNEL_LABELS[c.channel]} : « ${c.title} » (${c.status}${period})`;
  });

  return (
    'Conflit d\'emplacement : un seul breaking news par canal (hors ticker) sur la même période.\n' +
    lines.join('\n')
  );
}

export async function fetchBlockingBreakingEntries(strapi: any) {
  const rows = await strapi.db.query(BREAKING_UID).findMany({});
  return rows.filter((row: BreakingSlotCandidate) =>
    SLOT_BLOCKING_STATUSES.has(resolveStatus(row))
  );
}

export async function findBreakingSlotConflicts(
  strapi: any,
  candidate: BreakingSlotCandidate,
  excludeDocumentId?: string | null
): Promise<BreakingSlotConflict[]> {
  const rows = await fetchBlockingBreakingEntries(strapi);
  return detectSlotConflicts(candidate, rows, { excludeDocumentId });
}

export async function assertNoBreakingSlotConflicts(
  strapi: any,
  candidate: BreakingSlotCandidate,
  excludeDocumentId?: string | null,
  existing?: BreakingSlotCandidate | null
): Promise<void> {
  const rows = await fetchBlockingBreakingEntries(strapi);
  const newConflicts = detectSlotConflicts(candidate, rows, { excludeDocumentId });
  if (newConflicts.length === 0) return;

  // On update: filter out conflicts that already existed before this modification.
  // A pre-existing conflict (same channel + same other entry) must not block editing.
  if (existing) {
    const preExisting = new Set(
      detectSlotConflicts(existing, rows, { excludeDocumentId })
        .map((c) => `${c.channel}:${c.documentId}`)
    );
    const introduced = newConflicts.filter(
      (c) => !preExisting.has(`${c.channel}:${c.documentId}`)
    );
    if (introduced.length === 0) return;

    throw new errors.ApplicationError(formatSlotConflictMessage(introduced), {
      status: 409,
      conflicts: introduced,
    });
  }

  throw new errors.ApplicationError(formatSlotConflictMessage(newConflicts), {
    status: 409,
    conflicts: newConflicts,
  });
}
