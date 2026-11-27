import type { EditionReaderPage } from "@/lib/types";

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function tokenizeQuery(query: string): string[] {
  return normalizeSearchText(query)
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

export type SearchablePageFields = Pick<
  EditionReaderPage,
  "pageNumber" | "text" | "searchText" | "articleTitle" | "title" | "section" | "articleSummary" | "keywords" | "entities" | "paragraphs"
>;

export function buildPageSearchBlob(page: SearchablePageFields, extra = ""): string {
  return [
    page.searchText,
    page.articleTitle,
    page.title,
    page.section,
    page.articleSummary,
    page.keywords?.join(" "),
    page.entities?.join(" "),
    page.text,
    extra,
  ]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join("\n");
}

export function scoreTextMatch(blob: string, query: string): number {
  const normalizedBlob = normalizeSearchText(blob);
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return 0;

  let score = 0;
  const phrase = tokens.join(" ");

  if (phrase.length >= 3 && normalizedBlob.includes(phrase)) {
    score += 40;
  }

  for (const token of tokens) {
    if (!normalizedBlob.includes(token)) {
      return 0;
    }
    score += 12;
    const wordRe = new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
    if (wordRe.test(normalizedBlob)) {
      score += 4;
    }
  }

  return score;
}

export function scorePageMatch(page: SearchablePageFields, query: string, extra = ""): number {
  const blob = buildPageSearchBlob(page, extra);
  if (!blob.trim()) return 0;

  let score = scoreTextMatch(blob, query);

  const tokens = tokenizeQuery(query);
  const normTitle = normalizeSearchText(page.articleTitle || page.title || "");
  const normSection = normalizeSearchText(page.section || "");
  const normKeywords = normalizeSearchText((page.keywords ?? []).join(" "));

  for (const token of tokens) {
    if (normTitle.includes(token)) score += 18;
    if (normSection.includes(token)) score += 8;
    if (normKeywords.includes(token)) score += 10;
  }

  return score;
}

export function buildSearchExcerpt(text: string, query: string, contextLength = 120): string {
  const cleaned = text.replace(/\s{2,}/g, " ").trim();
  const normalizedCleaned = normalizeSearchText(cleaned);
  const normalizedQuery = normalizeSearchText(query);
  const idx = normalizedCleaned.indexOf(normalizedQuery);

  if (idx === -1) {
    const tokens = tokenizeQuery(query);
    for (const token of tokens) {
      const tokenIdx = normalizedCleaned.indexOf(token);
      if (tokenIdx !== -1) {
        const start = Math.max(0, tokenIdx - contextLength);
        const end = Math.min(cleaned.length, tokenIdx + token.length + contextLength);
        let excerpt = cleaned.slice(start, end).trim();
        if (start > 0) excerpt = "\u2026" + excerpt;
        if (end < cleaned.length) excerpt = excerpt + "\u2026";
        return excerpt;
      }
    }
    const fallback = cleaned.slice(0, contextLength * 2).trim();
    return fallback.length > contextLength * 2
      ? fallback.slice(0, contextLength * 2).replace(/\s+\S*$/, "") + "\u2026"
      : fallback;
  }

  const start = Math.max(0, idx - contextLength);
  const end = Math.min(cleaned.length, idx + query.length + contextLength);
  let excerpt = cleaned.slice(start, end).trim();
  if (start > 0) excerpt = "\u2026" + excerpt;
  if (end < cleaned.length) excerpt = excerpt + "\u2026";
  return excerpt;
}
