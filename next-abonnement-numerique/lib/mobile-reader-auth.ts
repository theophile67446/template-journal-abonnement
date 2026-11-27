import "server-only";

import { NextRequest } from "next/server";

/**
 * Valide l'authentification mobile pour le lecteur.
 * L'app mobile envoie :
 *   Authorization: Bearer {STRAPI_API_TOKEN}
 *   X-Account-Id: {subscriberId}
 *   X-Account-Type: subscriber
 *
 * On vérifie que le token correspond au STRAPI_API_TOKEN du serveur,
 * ce qui garantit que la requête vient bien de l'app configurée.
 * L'access check par edition est effectué séparément via checkSubscriberReaderAccess.
 */
export interface MobileSession {
  subscriberId: string;
}

export function getMobileSessionFromRequest(request: NextRequest): MobileSession | null {
  try {
    const authHeader = request.headers.get("authorization") ?? "";
    const accountId = request.headers.get("x-account-id")?.trim();
    const accountType = request.headers.get("x-account-type")?.trim();

    if (accountType !== "subscriber" || !accountId) return null;

    // Valider le bearer token = STRAPI_API_TOKEN
    const serverToken = process.env.STRAPI_API_TOKEN?.trim();
    if (!serverToken) return null;

    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) return null;
    const clientToken = match[1].trim();

    if (clientToken !== serverToken) return null;

    return { subscriberId: accountId };
  } catch {
    return null;
  }
}
