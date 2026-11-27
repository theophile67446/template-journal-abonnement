export type Verdict =
  | "Vrai"
  | "Faux"
  | "Trompeur"
  | "Incomplet"
  | "Impossible à vérifier";

export interface FactCheckSource {
  label: string;
  url?: string;
}

export interface FactCheckItem {
  id: string;
  slug: string;
  claim: string;
  verdict: Verdict;
  summary: string;
  explanation: string;
  date: string;
  publishedDate: string;
  tags: string[];
  image: string;
  sources: FactCheckSource[];
}

const STRAPI_BASE =
  typeof window === "undefined"
    ? process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337"
    : process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

export function resolveFactCheckImage(m: unknown): string {
  if (!m || typeof m !== "object") return "";
  const obj = m as Record<string, unknown>;
  const url =
    (obj.url as string) ||
    ((obj.attributes as Record<string, unknown>)?.url as string) ||
    ((obj.data as Record<string, unknown>)?.url as string) ||
    (((obj.data as Record<string, unknown>)?.attributes as Record<string, unknown>)?.url as string);
  if (!url || typeof url !== "string") return "";
  return url.startsWith("http") ? url : `${STRAPI_BASE}${url}`;
}

export const VERDICT_MAP: Record<string, Verdict> = {
  vrai: "Vrai",
  faux: "Faux",
  trompeur: "Trompeur",
  incomplet: "Incomplet",
  "impossible-a-verifier": "Impossible à vérifier",
  "en-contexte": "Incomplet",
  "non-verifie": "Impossible à vérifier",
  imprecis: "Trompeur",
};

export function mapFactCheckItem(item: Record<string, unknown>): FactCheckItem {
  const rawVerdict = String(item.verdict || "").toLowerCase().trim();
  const verdict: Verdict = VERDICT_MAP[rawVerdict] ?? "Impossible à vérifier";

  const rawSources = Array.isArray(item.sources) ? item.sources : [];
  const sources: FactCheckSource[] = rawSources.map((s: unknown) => {
    if (typeof s === "string") return { label: s };
    const src = s as Record<string, unknown>;
    return {
      label: String(src.label || src.name || s),
      url: src.url ? String(src.url) : undefined,
    };
  });

  const publishedDate = item.publishedDate ? String(item.publishedDate) : "";

  return {
    id: String(item.slug || item.id || ""),
    slug: String(item.slug || item.id || ""),
    claim: String(item.claim || ""),
    verdict,
    summary: String(item.summary || ""),
    explanation:
      typeof item.explanation === "string"
        ? item.explanation
        : (item.explanation as { blocks?: { children?: { text?: string }[] }[] })?.blocks
            ?.map((b) => (b.children ?? []).map((c) => c.text ?? "").join(""))
            .join("\n\n") || "",
    date: publishedDate
      ? new Date(publishedDate).toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "",
    publishedDate,
    tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
    image: resolveFactCheckImage(item.image),
    sources,
  };
}
