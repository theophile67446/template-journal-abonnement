/**
 * Hub événements breaking news — SSE (PROMPT 9.1, CDC §11.3)
 */

export type BreakingStreamEventType =
  | 'BREAKING_CREATED'
  | 'BREAKING_UPDATED'
  | 'BREAKING_EXPIRED';

export interface BreakingStreamEvent {
  type: BreakingStreamEventType;
  payload: {
    documentId?: string;
    status?: string;
    updatedAt?: string;
    [key: string]: unknown;
  };
  at: string;
}

type Listener = (event: BreakingStreamEvent) => void;

const listeners = new Set<Listener>();

export function subscribeBreakingEvents(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitBreakingEvent(
  type: BreakingStreamEventType,
  payload: BreakingStreamEvent['payload'] = {}
) {
  const event: BreakingStreamEvent = {
    type,
    payload,
    at: new Date().toISOString(),
  };
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      /* ignore subscriber errors */
    }
  }
}

export function breakingEventPayload(record: Record<string, unknown>) {
  return {
    documentId:
      typeof record.documentId === 'string' ? record.documentId : undefined,
    status: typeof record.status === 'string' ? record.status : undefined,
    updatedAt:
      typeof record.updatedAt === 'string'
        ? record.updatedAt
        : new Date().toISOString(),
    isActive: record.isActive,
    priority: record.priority,
    level: record.level,
  };
}
