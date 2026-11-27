/**
 * Logique éditoriale partagée (client + serveur) : rubriques, titres, sommaire.
 */

import type { EditionArticleHighlight, EditionReaderPage } from "@/lib/data";

export type EditorialContentType =
  | "cover"
  | "article"
  | "dossier"
  | "breve"
  | "interview"
  | "annonce"
  | "pub"
  | "other";

export type EditorialImportance = "high" | "medium" | "low";

export type EditorialArticleHighlight = EditionArticleHighlight & {
  pageEnd?: number;
  subtitle?: string;
  importance?: EditorialImportance;
  contentType?: EditorialContentType;
  author?: string;
  confidence?: number;
};

/** Ordre éditorial par défaut (Cameroon Tribune). */
export const DEFAULT_SECTION_ORDER: string[] = [
  "À la une",
  "Politique",
  "Actu",
  "Économie",
  "Société",
  "Sports",
  "International",
  "Culture",
  "Dossier",
  "Éditorial",
  "Opinion",
  "Tribune",
  "Spécial 20 Mai",
  "Focus",
  "Annonces",
  "Publicité",
];

const SECTION_ALIASES: Record<string, string> = {
  politique: "Politique",
  politics: "Politique",
  actu: "Actu",
  actualite: "Actu",
  actualites: "Actu",
  economie: "Économie",
  economy: "Économie",
  societe: "Société",
  society: "Société",
  sport: "Sports",
  sports: "Sports",
  international: "International",
  culture: "Culture",
  annonces: "Annonces",
  annonce: "Annonces",
  publicite: "Publicité",
  pub: "Publicité",
  ads: "Publicité",
  editorial: "Éditorial",
  opinion: "Opinion",
  dossier: "Dossier",
  interview: "Interview",
  portrait: "Portrait",
  reportage: "Reportage",
  chronique: "Chronique",
  tribune: "Tribune",
  focus: "Focus",
  "special 20 mai": "Spécial 20 Mai",
  "special 20 Mai": "Spécial 20 Mai",
  "a la une": "À la une",
  "une": "À la une",
};

const NOISE_TITLE_RE =
  /^(directeur|publisher|publi|imprim|web\s*:|www\.|cameroon tribune|prix|fcfa|cfa|n[°o]\s*\d|oi-\d|matricule|service\s+de|le\s+ministre\s+de\s+la\s+communication)/i;
const ADMIN_CODE_RE = /^[A-Z]{2,4}-\d{6,}\//i;
const SENTENCE_BODY_RE =
  /^(les|la|le|un|une|des|il|elle|ils|elles|nous|vous|on|ce|cette|ces|dans|pour|avec|sans|mais|car|donc|or|ni)\s/i;

export function normalizeAccents(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function normalizeEditorialSection(section: string): string {
  const trimmed = section.trim();
  if (!trimmed) return "";
  const norm = normalizeAccents(trimmed);
  if (SECTION_ALIASES[norm]) return SECTION_ALIASES[norm];
  for (const [key, label] of Object.entries(SECTION_ALIASES)) {
    if (norm === key || norm.startsWith(key + " ") || norm.endsWith(" " + key)) {
      return label;
    }
  }
  if (/politique\s+actu/i.test(trimmed)) return "Politique";
  if (/politics\s+actu/i.test(trimmed)) return "Politique";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function isEditorialNoiseTitle(title: string): boolean {
  const t = title.trim();
  if (t.length < 8) return true;
  if (t.length > 220) return true;
  if (ADMIN_CODE_RE.test(t)) return true;
  if (NOISE_TITLE_RE.test(normalizeAccents(t))) return true;
  if (/^\d+[\s./-]/.test(t) && t.length < 40) return true;
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length >= 12 && SENTENCE_BODY_RE.test(t) && !/[«""]/.test(t)) return true;
  if ((t.match(/[.!?]/g) || []).length > 1) return true;
  return false;
}

export function parseEditionSections(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === "string" ? normalizeEditorialSection(item) : ""))
      .filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    try {
      return parseEditionSections(JSON.parse(value) as unknown);
    } catch {
      return value
        .split(/[,;|]/)
        .map((s) => normalizeEditorialSection(s))
        .filter(Boolean);
    }
  }
  return [];
}

export function orderSectionLabels(
  detected: string[],
  preferredOrder: string[] = DEFAULT_SECTION_ORDER
): string[] {
  const unique = new Map<string, string>();
  for (const label of preferredOrder) {
    const norm = normalizeAccents(label);
    unique.set(norm, label);
  }
  for (const section of detected) {
    const normalized = normalizeEditorialSection(section);
    if (!normalized) continue;
    unique.set(normalizeAccents(normalized), normalized);
  }
  const ordered: string[] = [];
  const seen = new Set<string>();
  for (const label of preferredOrder) {
    const key = normalizeAccents(label);
    if (unique.has(key) && !seen.has(key)) {
      ordered.push(unique.get(key)!);
      seen.add(key);
    }
  }
  for (const [, label] of unique) {
    const key = normalizeAccents(label);
    if (!seen.has(key)) {
      ordered.push(label);
      seen.add(key);
    }
  }
  return ordered;
}

function pickTitleFromBlocks(
  blocks: EditionReaderPage["blocks"] | undefined,
  fallback?: string
): string {
  if (!blocks?.length) return fallback?.trim() ?? "";
  for (const kind of ["title", "heading", "cover_title", "rubric_banner"] as const) {
    const hit = blocks.find((b) => b.kind === kind && b.text?.trim());
    if (hit && !isEditorialNoiseTitle(hit.text)) return hit.text.trim();
  }
  return fallback?.trim() ?? "";
}

export function buildEditorialHighlightsFromPages(
  pages: Array<
    Pick<
      EditionReaderPage,
      | "pageNumber"
      | "title"
      | "section"
      | "paragraphs"
      | "articleTitle"
      | "articleSummary"
      | "keywords"
      | "blocks"
    >
  >
): EditorialArticleHighlight[] {
  const articles: EditorialArticleHighlight[] = [];
  let current: EditorialArticleHighlight | null = null;

  const flush = () => {
    if (current && !isEditorialNoiseTitle(current.title)) {
      articles.push(current);
    }
    current = null;
  };

  for (const page of pages) {
    const blockTitle = pickTitleFromBlocks(page.blocks, page.articleTitle || page.title);
    const section = normalizeEditorialSection(page.section || "") || "Contenu";
    const summary = (page.articleSummary || "").trim();

    if (!blockTitle || isEditorialNoiseTitle(blockTitle)) {
      if (current && page.pageNumber === (current.pageEnd ?? current.pageNumber) + 1) {
        current.pageEnd = page.pageNumber;
      }
      continue;
    }

    const sameArticle =
      current &&
      normalizeAccents(current.section) === normalizeAccents(section) &&
      (normalizeAccents(current.title).slice(0, 24) === normalizeAccents(blockTitle).slice(0, 24) ||
        page.pageNumber === (current.pageEnd ?? current.pageNumber) + 1);

    if (sameArticle && current) {
      current.pageEnd = page.pageNumber;
      if (!current.summary && summary) current.summary = summary;
      continue;
    }

    flush();
    current = {
      pageNumber: page.pageNumber,
      pageEnd: page.pageNumber,
      title: blockTitle,
      section: page.pageNumber === 1 ? "À la une" : section,
      summary,
      keywords: page.keywords,
      importance: page.pageNumber === 1 ? "high" : "medium",
      contentType: page.pageNumber === 1 ? "cover" : "article",
      confidence: 0.55,
    };
  }

  flush();
  return articles.slice(0, 80);
}

export function postProcessEditorialHighlights(
  highlights: EditorialArticleHighlight[],
  pageCount: number
): EditorialArticleHighlight[] {
  const seen = new Set<string>();
  const result: EditorialArticleHighlight[] = [];

  for (const raw of highlights) {
    const title = raw.title.trim();
    if (!title || isEditorialNoiseTitle(title)) continue;

    const pageNumber = Math.max(1, Math.min(pageCount || 999, raw.pageNumber));
    const pageEnd = raw.pageEnd
      ? Math.max(pageNumber, Math.min(pageCount || 999, raw.pageEnd))
      : pageNumber;

    let section = normalizeEditorialSection(raw.section);
    if (raw.contentType === "cover" || pageNumber === 1) {
      section = section || "À la une";
    }
    if (!section) section = "Contenu";

    const dedupeKey = `${normalizeAccents(section)}|${normalizeAccents(title).slice(0, 48)}|${pageNumber}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    result.push({
      ...raw,
      title,
      section,
      pageNumber,
      pageEnd: pageEnd > pageNumber ? pageEnd : undefined,
      summary: raw.summary?.trim().slice(0, 320) ?? "",
      importance: raw.importance ?? (pageNumber === 1 ? "high" : "medium"),
      contentType: raw.contentType ?? (pageNumber === 1 ? "cover" : "article"),
    });
  }

  return result.sort((a, b) => a.pageNumber - b.pageNumber);
}

export function pickCoverHighlight(
  highlights: EditorialArticleHighlight[]
): EditorialArticleHighlight | null {
  const cover =
    highlights.find((h) => h.contentType === "cover") ??
    highlights.find((h) => h.pageNumber === 1 && h.importance === "high") ??
    highlights.find((h) => h.pageNumber === 1);
  return cover ?? null;
}

export function formatPageRange(pageStart: number, pageEnd?: number): string {
  if (!pageEnd || pageEnd <= pageStart) return `p.${pageStart}`;
  return `p.${pageStart}–${pageEnd}`;
}

export type PageDigest = {
  page_number: number;
  title: string;
  section: string;
  headings: string[];
  preview: string;
  keywords: string[];
};

export function buildPageDigests(
  pages: Array<
    Pick<
      EditionReaderPage,
      "pageNumber" | "title" | "section" | "text" | "paragraphs" | "keywords" | "blocks"
    >
  >
): PageDigest[] {
  return pages.map((page) => {
    const headings =
      page.blocks
        ?.filter((b) => b.kind === "title" || b.kind === "heading" || b.kind === "cover_title")
        .map((b) => b.text.trim())
        .filter((t) => t.length > 0 && !isEditorialNoiseTitle(t))
        .slice(0, 4) ?? [];

    const preview = (page.text || page.paragraphs?.join(" ") || "").replace(/\s+/g, " ").trim().slice(0, 500);

    return {
      page_number: page.pageNumber,
      title: (page.title || headings[0] || "").trim(),
      section: normalizeEditorialSection(page.section || ""),
      headings,
      preview,
      keywords: (page.keywords ?? []).slice(0, 8),
    };
  });
}
