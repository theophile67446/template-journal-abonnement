/**
 * Simple privacy-friendly analytics tracker.
 * Logs page views and events to the server for aggregate data.
 * No external services, no PII stored, no cookies required.
 *
 * To integrate an external provider (Plausible, Umami, etc.),
 * replace the trackEvent body to forward to that service.
 */

const ANALYTICS_ENDPOINT = "/api/analytics";

interface AnalyticsEvent {
    type: "pageview" | "event";
    page?: string;
    name?: string;
    props?: Record<string, string | number | boolean>;
}

let queue: AnalyticsEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function flush() {
    if (queue.length === 0) return;
    const batch = [...queue];
    queue = [];
    // Fire-and-forget beacon
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        navigator.sendBeacon(ANALYTICS_ENDPOINT, JSON.stringify({ events: batch }));
    } else {
        fetch(ANALYTICS_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ events: batch }),
            keepalive: true,
        }).catch(() => {});
    }
}

function enqueue(event: AnalyticsEvent) {
    if (typeof window === "undefined") return;
    queue.push({ ...event, props: { ...event.props, ts: Date.now() } });
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, 2000);
}

export function trackPageView(page?: string) {
    enqueue({
        type: "pageview",
        page: page || (typeof window !== "undefined" ? window.location.pathname : "/"),
    });
}

export function trackEvent(name: string, props?: Record<string, string | number | boolean>) {
    enqueue({ type: "event", name, props });
}

// Flush on page unload
if (typeof window !== "undefined") {
    window.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") flush();
    });
}
