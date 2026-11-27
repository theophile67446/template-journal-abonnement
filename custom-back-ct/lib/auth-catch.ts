import { redirect } from "next/navigation";

export class StrapiAuthError extends Error {
  constructor() {
    super("STRAPI_401");
    this.name = "StrapiAuthError";
  }
}

/**
 * Usage in server page.tsx:
 *   const data = await listEntries(...).catch(authCatch({ results: [], pagination: {} }));
 *
 * If Strapi returned 401 (token expired), redirects to /connexion.
 * For other errors, returns the fallback value silently.
 */
export function authCatch<T>(fallback: T): (err: unknown) => T {
  return (err: unknown): T => {
    if (err instanceof StrapiAuthError) {
      redirect("/connexion?expired=1");
    }
    return fallback;
  };
}
