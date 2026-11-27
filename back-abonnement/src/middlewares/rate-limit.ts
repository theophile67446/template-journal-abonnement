/**
 * Simple in-memory rate limiter middleware for Strapi.
 *
 * Protects sensitive endpoints (login, password reset, emails)
 * from brute-force attacks.
 */
import type { Core } from '@strapi/strapi';

interface RateEntry {
    count: number;
    resetAt: number;
}

const store = new Map<string, RateEntry>();

function matchesPath(pattern: string, requestPath: string) {
    if (!pattern.includes(':')) {
        return requestPath.startsWith(pattern);
    }

    const escaped = pattern
        .split('/')
        .map((part) => part.startsWith(':') ? '[^/]+' : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('/');
    return new RegExp(`^${escaped}$`).test(requestPath);
}

// Clean up expired entries every 5 minutes
setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
        if (entry.resetAt < now) {
            store.delete(key);
        }
    }
}, 5 * 60 * 1000);

export default (config: any, { strapi }: { strapi: Core.Strapi }) => {
    const windowMs = config?.windowMs ?? 15 * 60 * 1000; // 15 minutes
    const maxRequests = config?.max ?? 10;
    const paths: string[] = config?.paths ?? [];

    return async (ctx: any, next: () => Promise<void>) => {
        const requestPath: string = ctx.request.path;

        // Only apply to configured paths
        const shouldLimit = paths.some((p: string) => matchesPath(p, requestPath));
        if (!shouldLimit) {
            return next();
        }

        const clientIp = ctx.request.ip || ctx.request.headers['x-forwarded-for'] || 'unknown';
        const key = `${clientIp}:${requestPath}`;
        const now = Date.now();

        let entry = store.get(key);
        if (!entry || entry.resetAt < now) {
            entry = { count: 0, resetAt: now + windowMs };
            store.set(key, entry);
        }

        entry.count++;

        ctx.set('X-RateLimit-Limit', String(maxRequests));
        ctx.set('X-RateLimit-Remaining', String(Math.max(0, maxRequests - entry.count)));
        ctx.set('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));

        if (entry.count > maxRequests) {
            strapi.log.warn(`[rate-limit] Blocked ${clientIp} on ${requestPath} (${entry.count} requests)`);
            ctx.status = 429;
            ctx.body = {
                error: 'Trop de requêtes. Veuillez réessayer dans quelques minutes.',
            };
            return;
        }

        return next();
    };
};
