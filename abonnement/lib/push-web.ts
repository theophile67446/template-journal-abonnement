"use client";

/**
 * Web push notifications via Firebase Cloud Messaging.
 *
 * Firebase modules are loaded dynamically so they never end up in the
 * server bundle. The web firebaseConfig + VAPID key are pulled from the
 * platform settings exposed by /api/firebase-config.
 */

export type FirebaseWebConfig = {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket?: string;
    messagingSenderId: string;
    appId: string;
};

// Firebase types are loaded dynamically; we don't statically import them so
// that the package doesn't need to be present at build time on the server.
type FirebaseAppType = unknown;
type MessagingType = unknown;

let app: FirebaseAppType | null = null;
let messaging: MessagingType | null = null;

function isConfigComplete(c: Partial<FirebaseWebConfig>): c is FirebaseWebConfig {
    return Boolean(c.apiKey && c.authDomain && c.projectId && c.messagingSenderId && c.appId);
}

// We bypass the bundler's static analysis with new Function so that the
// firebase package only needs to be resolvable at runtime in the browser.
const dynamicImport = new Function("specifier", "return import(specifier)") as (s: string) => Promise<any>;

async function loadFirebaseApp(): Promise<any> {
    return await dynamicImport("firebase/app");
}
async function loadFirebaseMessaging(): Promise<any> {
    return await dynamicImport("firebase/messaging");
}

export async function initFirebaseWeb(config: Partial<FirebaseWebConfig>): Promise<MessagingType | null> {
    if (typeof window === "undefined") return null;
    if (!isConfigComplete(config)) return null;

    const messagingMod = await loadFirebaseMessaging();
    if (!(await messagingMod.isSupported().catch(() => false))) return null;

    if (!app) {
        const appMod = await loadFirebaseApp();
        app = appMod.getApps()[0] ?? appMod.initializeApp(config as FirebaseWebConfig);
    }
    if (!messaging) {
        messaging = messagingMod.getMessaging(app);
    }
    return messaging;
}

export async function ensureServiceWorker(): Promise<ServiceWorkerRegistration | null> {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
    try {
        // The SW must be served at the site root with the exact name expected by FCM.
        const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
            scope: "/",
        });
        await navigator.serviceWorker.ready;
        return reg;
    } catch (err) {
        console.warn("[push] Service worker registration failed", err);
        return null;
    }
}

export async function requestPushPermission(): Promise<NotificationPermission> {
    if (typeof Notification === "undefined") return "denied";
    if (Notification.permission === "granted" || Notification.permission === "denied") {
        return Notification.permission;
    }
    return Notification.requestPermission();
}

export type RegisterPushArgs = {
    config: Partial<FirebaseWebConfig>;
    vapidKey: string;
    subscriberId?: string;
};

export type RegisterPushResult = {
    ok: boolean;
    token?: string;
    permission: NotificationPermission;
    error?: string;
};

export async function registerWebPush(args: RegisterPushArgs): Promise<RegisterPushResult> {
    const { config, vapidKey, subscriberId } = args;

    if (!isConfigComplete(config)) {
        return { ok: false, permission: "default", error: "firebase-config-missing" };
    }
    if (!vapidKey) {
        return { ok: false, permission: "default", error: "vapid-key-missing" };
    }

    const permission = await requestPushPermission();
    if (permission !== "granted") {
        return { ok: false, permission, error: "permission-denied" };
    }

    const sw = await ensureServiceWorker();
    if (!sw) {
        return { ok: false, permission, error: "service-worker-failed" };
    }

    const m = await initFirebaseWeb(config);
    if (!m) {
        return { ok: false, permission, error: "firebase-init-failed" };
    }

    try {
        const messagingMod = await loadFirebaseMessaging();
        const token = await messagingMod.getToken(m, { vapidKey, serviceWorkerRegistration: sw });
        if (!token) {
            return { ok: false, permission, error: "token-empty" };
        }

        // Send the token to the backend so we can target this device later.
        await fetch("/api/push/register-token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                token,
                platform: "web",
                subscriberId: subscriberId ?? null,
                userAgent: navigator.userAgent,
            }),
            credentials: "include",
        }).catch((err) => {
            console.warn("[push] Failed to register token with backend", err);
        });

        return { ok: true, permission, token };
    } catch (err: any) {
        return {
            ok: false,
            permission,
            error: err?.message ?? "token-error",
        };
    }
}

/**
 * Subscribe to foreground push messages (when the tab is open). Background
 * messages are handled by firebase-messaging-sw.js.
 */
export function listenForegroundMessages(
    config: Partial<FirebaseWebConfig>,
    handler: (payload: { title?: string; body?: string; data?: Record<string, string> }) => void
): () => void {
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    void (async () => {
        const m = await initFirebaseWeb(config);
        if (!m || cancelled) return;
        const messagingMod = await loadFirebaseMessaging();
        unsubscribe = messagingMod.onMessage(m, (payload: any) => {
            handler({
                title: payload.notification?.title,
                body: payload.notification?.body,
                data: payload.data as Record<string, string> | undefined,
            });
        });
    })();

    return () => {
        cancelled = true;
        if (unsubscribe) unsubscribe();
    };
}
