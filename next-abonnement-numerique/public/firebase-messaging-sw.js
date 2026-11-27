/* eslint-env serviceworker */
/* global importScripts, firebase */

// Firebase messaging service worker — handles background push notifications.
// The Firebase Web config is injected at runtime by /api/firebase-config so
// platform admins can rotate keys without redeploying.

importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js");

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

async function loadFirebaseConfig() {
  try {
    const res = await fetch("/api/firebase-config", { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn("[firebase-sw] config fetch failed", err);
    return null;
  }
}

(async () => {
  const config = await loadFirebaseConfig();
  if (!config || !config.apiKey || !config.projectId || !config.messagingSenderId || !config.appId) {
    console.warn("[firebase-sw] missing config — push messages will not be received");
    return;
  }

  firebase.initializeApp(config);

  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const title = (payload.notification && payload.notification.title) || "Cameroon Tribune";
    const options = {
      body: (payload.notification && payload.notification.body) || "",
      icon: (payload.notification && payload.notification.icon) || "/icon.png",
      badge: "/icon.png",
      data: payload.data || {},
      tag: (payload.data && payload.data.tag) || undefined,
    };
    self.registration.showNotification(title, options);
  });
})();

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.click_action) || "/espace-abonne/notifications";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(targetUrl) && "focus" in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
