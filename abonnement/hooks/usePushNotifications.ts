"use client";

import { useCallback, useEffect, useState } from "react";
import { listenForegroundMessages, registerWebPush, type FirebaseWebConfig } from "@/lib/push-web";

type FirebasePublicConfig = FirebaseWebConfig & {
    vapidKey?: string;
    pushEnabled?: boolean;
};

export type PushStatus = "idle" | "loading" | "granted" | "denied" | "unsupported" | "error";

/**
 * Hook that exposes push-notification state for the current user.
 * - Loads the public Firebase config from /api/firebase-config.
 * - On manual call to subscribe(), requests permission, registers the SW,
 *   acquires a token and ships it to the backend.
 * - Listens for foreground messages and forwards them to onForeground.
 */
export function usePushNotifications(args?: {
    subscriberId?: string;
    onForeground?: (m: { title?: string; body?: string; data?: Record<string, string> }) => void;
}) {
    const [config, setConfig] = useState<FirebasePublicConfig | null>(null);
    const [status, setStatus] = useState<PushStatus>("idle");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await fetch("/api/firebase-config", { cache: "no-store" });
                if (!res.ok) return;
                const data = (await res.json()) as FirebasePublicConfig;
                if (cancelled) return;
                if (!data.apiKey || !data.appId || !data.messagingSenderId) {
                    setStatus("unsupported");
                    return;
                }
                setConfig(data);
                if (typeof Notification !== "undefined") {
                    if (Notification.permission === "granted") setStatus("granted");
                    else if (Notification.permission === "denied") setStatus("denied");
                }
            } catch {
                /* noop */
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!config || status !== "granted" || !args?.onForeground) return;
        const stop = listenForegroundMessages(config, args.onForeground);
        return stop;
    }, [config, status, args]);

    const subscribe = useCallback(async () => {
        if (!config) {
            setError("firebase-config-missing");
            setStatus("error");
            return false;
        }
        if (!config.pushEnabled) {
            setError("push-disabled");
            setStatus("unsupported");
            return false;
        }
        setStatus("loading");
        const result = await registerWebPush({
            config,
            vapidKey: config.vapidKey ?? "",
            subscriberId: args?.subscriberId,
        });
        if (!result.ok) {
            setError(result.error ?? "unknown");
            setStatus(result.permission === "denied" ? "denied" : "error");
            return false;
        }
        setStatus("granted");
        setError(null);
        return true;
    }, [config, args?.subscriberId]);

    return {
        config,
        status,
        error,
        subscribe,
        isReady: Boolean(config?.apiKey && config?.appId && config?.pushEnabled),
    };
}
