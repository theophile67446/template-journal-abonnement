// Backend Strapi auto-hébergé sur VPS Hostinger. Exposé en HTTPS sur le port 1337.
// Surchargeable via la variable d'environnement EXPO_PUBLIC_STRAPI_BASE_URL au build.
const PRODUCTION_URL = "https://srv1603650.hstgr.cloud:1337";

export const STRAPI_BASE_URL = (
    process.env.EXPO_PUBLIC_STRAPI_BASE_URL ?? PRODUCTION_URL
).replace(/\/$/, "");

export const STRAPI_API_TOKEN = process.env.EXPO_PUBLIC_STRAPI_API_TOKEN ?? "";

/** Site public Cameroon Tribune (returnUrl post-login → navigateur système). */
export const CT_PUBLIC_BASE_URL = (
  process.env.EXPO_PUBLIC_CT_PUBLIC_URL ?? "https://srv1603650.hstgr.cloud:444"
).replace(/\/$/, "");

/** Portail web abonnement (deep links + returnUrl internes). */
export const ABONNEMENT_WEB_BASE_URL = (
  process.env.EXPO_PUBLIC_ABONNEMENT_WEB_URL ?? "https://srv1603650.hstgr.cloud"
).replace(/\/$/, "");

export const APP_NAME = "Cameroon Tribune";