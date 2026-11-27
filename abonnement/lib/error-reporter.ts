/**
 * Lightweight client-side error reporter.
 * Captures unhandled errors & promise rejections and sends them
 * to /api/errors for server-side logging.
 *
 * To swap for Sentry, replace `reportError` with Sentry.captureException().
 */

const ERROR_ENDPOINT = "/api/errors";
const MAX_QUEUE = 20;

let queue: Array<{ message: string; stack?: string; source?: string; ts: number }> = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function flush() {
    if (queue.length === 0) return;
    const batch = [...queue];
    queue = [];
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        navigator.sendBeacon(ERROR_ENDPOINT, JSON.stringify({ errors: batch }));
    } else {
        fetch(ERROR_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ errors: batch }),
            keepalive: true,
        }).catch(() => {});
    }
}

export function reportError(error: unknown, source?: string) {
    if (typeof window === "undefined") return;
    const entry = {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack?.slice(0, 500) : undefined,
        source: source?.slice(0, 100),
        ts: Date.now(),
    };
    if (queue.length < MAX_QUEUE) queue.push(entry);
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, 1000);
}

export function initErrorReporter() {
    if (typeof window === "undefined") return;

    window.addEventListener("error", (event) => {
        reportError(event.error || event.message, event.filename);
    });

    window.addEventListener("unhandledrejection", (event) => {
        reportError(event.reason, "unhandledrejection");
    });

    window.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") flush();
    });
}
