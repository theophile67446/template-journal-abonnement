import type { Core } from '@strapi/strapi';
import { BREAKING_WEBSOCKET_ENABLED } from '../../../config/breaking-flags';
import {
  subscribeBreakingEvents,
  type BreakingStreamEvent,
} from '../services/breaking-event-hub';

function writeSse(res: NodeJS.WritableStream, event: BreakingStreamEvent | null) {
  if (event) {
    (res as any).write(`event: ${event.type}\n`);
    (res as any).write(`data: ${JSON.stringify(event)}\n\n`);
  } else {
    (res as any).write(`: ping\n\n`);
  }
}

/**
 * GET /api/breaking-news/stream — SSE temps réel (M14)
 */
export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async stream(ctx: any) {
    if (!BREAKING_WEBSOCKET_ENABLED) {
      return ctx.notFound('SSE breaking news désactivé');
    }

    ctx.set({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    ctx.status = 200;
    ctx.respond = false;

    const res = ctx.res;
    const req = ctx.req;

    writeSse(res, null);
    (res as any).write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

    const onEvent = (event: BreakingStreamEvent) => writeSse(res, event);
    const unsubscribe = subscribeBreakingEvents(onEvent);

    const heartbeat = setInterval(() => writeSse(res, null), 25000);

    const cleanup = () => {
      clearInterval(heartbeat);
      unsubscribe();
    };

    req.on('close', cleanup);
    req.on('error', cleanup);

    strapi.log.debug('[breaking-stream] Client SSE connecté');
  },
});
