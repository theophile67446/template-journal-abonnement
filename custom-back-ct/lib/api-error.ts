/**
 * Normalise une réponse d'erreur API (Strapi ou interne) en message string.
 * Évite de rendre un objet directement dans JSX (React error #31).
 */
export function normalizeApiError(json: unknown): string {
  if (!json || typeof json !== "object") return "Erreur inconnue";

  const obj = json as Record<string, unknown>;

  // error peut être une string simple
  const err = obj.error;
  if (typeof err === "string" && err.length > 0) return err;

  // error peut être un objet { message, name, status, details, ... }
  if (err && typeof err === "object") {
    const e = err as Record<string, unknown>;
    if (typeof e.message === "string" && e.message.length > 0) return e.message;
    if (typeof e.name === "string" && e.name.length > 0) return e.name;
    // Strapi v5 renvoie parfois error.details.errors[0].message
    const details = e.details;
    if (details && typeof details === "object") {
      const d = details as Record<string, unknown>;
      const errors = Array.isArray(d.errors) ? d.errors : [];
      for (const item of errors) {
        if (item && typeof item === "object" && typeof (item as any).message === "string") {
          return (item as any).message;
        }
      }
    }
    return "Erreur serveur";
  }

  // message direct dans la réponse
  if (typeof obj.message === "string" && obj.message.length > 0) return obj.message;

  return "Erreur inconnue";
}
