/**
 * Push notification helpers for the mobile app.
 *
 * Uses Expo Notifications to request permission, fetch the device token,
 * and register it with the Strapi backend so the same Firebase pipeline
 * used on web can deliver push messages to mobile users.
 *
 * Important: This module dynamically requires `expo-notifications` and
 * `expo-device` so the rest of the app keeps working if those packages
 * are missing in a given build (e.g. Expo Go on SDK 54, where remote
 * push is no longer supported).
 */

import { Platform } from "react-native";
import { STRAPI_BASE_URL } from "./config";

// Lazy/optional imports — keep the rest of the bundle resilient if
// expo-notifications or expo-device are not installed yet.
type ExpoNotificationsModule = typeof import("expo-notifications");
type ExpoDeviceModule = typeof import("expo-device");

let Notifications: ExpoNotificationsModule | null = null;
let Device: ExpoDeviceModule | null = null;
try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Notifications = require("expo-notifications") as ExpoNotificationsModule;
} catch {
    Notifications = null;
}
try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Device = require("expo-device") as ExpoDeviceModule;
} catch {
    Device = null;
}

let handlerConfigured = false;
function configureHandlerOnce() {
    if (handlerConfigured || !Notifications) return;
    try {
        Notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldShowAlert: true,
                shouldShowBanner: true,
                shouldShowList: true,
                shouldPlaySound: true,
                shouldSetBadge: false,
            }),
        });
        handlerConfigured = true;
    } catch {
        /* ignore */
    }
}

export type PushPlatform = "android" | "ios" | "web";

export type PushRegistrationResult = {
    ok: boolean;
    token?: string;
    platform?: PushPlatform;
    error?: string;
};

function detectPlatform(): PushPlatform | null {
    if (Platform.OS === "ios") return "ios";
    if (Platform.OS === "android") return "android";
    return null;
}

/**
 * Requests notification permission from the user. Returns true if granted.
 */
export async function ensurePushPermission(): Promise<boolean> {
    if (!Notifications) return false;
    try {
        const settings = await Notifications.getPermissionsAsync();
        if (
            settings.granted ||
            settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
        ) {
            return true;
        }
        const ask = await Notifications.requestPermissionsAsync({
            ios: {
                allowAlert: true,
                allowBadge: true,
                allowSound: true,
                allowAnnouncements: true,
            },
        });
        return Boolean(
            ask.granted ||
            ask.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
        );
    } catch {
        return false;
    }
}

async function ensureAndroidChannel() {
    if (!Notifications || Platform.OS !== "android") return;
    try {
        await Notifications.setNotificationChannelAsync("default", {
            name: "Notifications Cameroon Tribune",
            importance: Notifications.AndroidImportance.HIGH,
            sound: "default",
            vibrationPattern: [0, 250, 250, 250],
            lightColor: "#0e6b3f",
        });
    } catch {
        /* ignore */
    }
}

/**
 * Retrieves the device-level (FCM/APNs) push token. We use this rather
 * than the Expo push token so the Strapi backend can target devices via
 * Firebase Admin directly, matching the web flow.
 */
async function getDeviceToken(): Promise<string | null> {
    if (!Notifications) return null;
    try {
        if (Device && !Device.isDevice) {
            // Push tokens are not available on simulators.
            return null;
        }
        const result = await Notifications.getDevicePushTokenAsync();
        return typeof result?.data === "string" ? result.data : null;
    } catch {
        return null;
    }
}

/**
 * Full registration pipeline: permission → token → POST to Strapi.
 * Returns ok:false silently when prerequisites are missing.
 */
export async function registerForPushNotifications(args: {
    subscriberId?: string;
    userAgent?: string;
}): Promise<PushRegistrationResult> {
    if (!Notifications) {
        return { ok: false, error: "expo-notifications-missing" };
    }
    const platform = detectPlatform();
    if (!platform) {
        return { ok: false, error: "unsupported-platform" };
    }

    configureHandlerOnce();
    await ensureAndroidChannel();

    const granted = await ensurePushPermission();
    if (!granted) {
        return { ok: false, platform, error: "permission-denied" };
    }

    const token = await getDeviceToken();
    if (!token) {
        return { ok: false, platform, error: "no-token" };
    }

    try {
        const res = await fetch(`${STRAPI_BASE_URL}/api/push/register-token`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                token,
                platform,
                subscriberId: args.subscriberId,
                userAgent: args.userAgent ?? `expo-abonnement-numerique/${Platform.OS}`,
            }),
        });
        if (!res.ok) {
            return {
                ok: false,
                platform,
                token,
                error: `http-${res.status}`,
            };
        }
        return { ok: true, token, platform };
    } catch (err: any) {
        return { ok: false, platform, token, error: err?.message ?? "network-error" };
    }
}

/**
 * Subscribes to incoming notifications while the app is open.
 * Returns an unsubscribe function.
 */
export function listenForPushNotifications(
    onReceive: (data: Record<string, any>) => void,
    onTap?: (data: Record<string, any>) => void
): () => void {
    if (!Notifications) return () => undefined;
    configureHandlerOnce();
    const sub1 = Notifications.addNotificationReceivedListener((event) => {
        onReceive(event.request.content.data ?? {});
    });
    const sub2 = onTap
        ? Notifications.addNotificationResponseReceivedListener((event) => {
            onTap(event.notification.request.content.data ?? {});
        })
        : null;
    return () => {
        try { sub1.remove(); } catch { /* ignore */ }
        try { sub2?.remove(); } catch { /* ignore */ }
    };
}
