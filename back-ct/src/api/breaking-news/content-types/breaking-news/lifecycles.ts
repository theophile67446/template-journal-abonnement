/**
 * CDC §7.1 — sync legacy ↔ v2 avant persistance (PROMPT 3.1).
 * PROMPT 9.1 — émission SSE après create/update.
 */
import { BREAKING_WEBSOCKET_ENABLED } from '../../../../config/breaking-flags';
import {
  breakingEventPayload,
  emitBreakingEvent,
} from '../../services/breaking-event-hub';

export default {
  async beforeCreate(event: { params: { data: Record<string, any> } }) {
    const service = strapi.service('api::breaking-news.breaking-news') as {
      prepareCreateData: (data: Record<string, any>) => Promise<Record<string, any>>;
    };
    const incoming = { ...event.params.data };
    const preserveKeys = [
      'article',
      'image',
      'expiresAt',
      'popupDurationSec',
      'subtitle',
      'summary',
      'createdByAdmin',
    ] as const;
    const preserved: Record<string, unknown> = {};
    for (const key of preserveKeys) {
      if (incoming[key] !== undefined) preserved[key] = incoming[key];
    }
    const prepared = await service.prepareCreateData(incoming);
    Object.assign(event.params.data, prepared, preserved);
  },

  async beforeUpdate(event: {
    params: { data: Record<string, any>; where: Record<string, unknown> };
  }) {
    const service = strapi.service('api::breaking-news.breaking-news') as {
      prepareUpdateData: (
        data: Record<string, any>,
        where: Record<string, unknown>
      ) => Promise<Record<string, any>>;
    };
    const incoming = { ...event.params.data };
    const preserveKeys = [
      'article',
      'image',
      'expiresAt',
      'popupDurationSec',
      'subtitle',
      'summary',
      'createdByAdmin',
    ] as const;
    const preserved: Record<string, unknown> = {};
    for (const key of preserveKeys) {
      if (incoming[key] !== undefined) preserved[key] = incoming[key];
    }
    const prepared = await service.prepareUpdateData(
      incoming,
      event.params.where
    );
    Object.assign(event.params.data, prepared, preserved);
  },

  async afterCreate(event: { result: Record<string, unknown> }) {
    if (!BREAKING_WEBSOCKET_ENABLED || !event.result) return;
    emitBreakingEvent('BREAKING_CREATED', breakingEventPayload(event.result));
  },

  async afterUpdate(event: { result: Record<string, unknown> }) {
    if (!BREAKING_WEBSOCKET_ENABLED || !event.result) return;
    emitBreakingEvent('BREAKING_UPDATED', breakingEventPayload(event.result));
  },
};
