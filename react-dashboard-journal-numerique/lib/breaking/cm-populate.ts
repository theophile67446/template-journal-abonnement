/** Paramètres populate Content Manager — relations article / image explicites. */
export const BREAKING_CM_POPULATE: Record<string, string> = {
  "populate[article][fields][0]": "documentId",
  "populate[article][fields][1]": "title",
  "populate[article][fields][2]": "slug",
  "populate[image][fields][0]": "id",
  "populate[image][fields][1]": "url",
};

/** Paramètres populate REST — fallback fiable pour l’édition. */
export function breakingRestPopulateQuery(): string {
  const p = new URLSearchParams();
  p.set("populate[article][fields][0]", "documentId");
  p.set("populate[article][fields][1]", "title");
  p.set("populate[article][fields][2]", "slug");
  p.set("populate[image][fields][0]", "id");
  p.set("populate[image][fields][1]", "url");
  return p.toString();
}
