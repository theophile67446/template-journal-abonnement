import type { EditionArticleHighlight, EditionReaderPage } from "@/lib/data";
import {
  buildEditorialHighlightsFromPages,
  isEditorialNoiseTitle,
  normalizeAccents,
  normalizeEditorialSection,
  orderSectionLabels,
  parseEditionSections,
  pickCoverHighlight,
  postProcessEditorialHighlights,
  type EditorialArticleHighlight,
} from "@/lib/edition-editorial";

export type { EditorialArticleHighlight };

export type EditionTocEntry = {
  id: string;
  pageNumber: number;
  pageEnd?: number;
  title: string;
  subtitle?: string;
  section: string;
  preview: string;
  keywords?: string[];
  source: "highlights" | "heuristic" | "editorial";
  importance?: "high" | "medium" | "low";
  contentType?: EditionArticleHighlight["contentType"];
};

export type EditionToc = {
  entries: EditionTocEntry[];
  pageCount: number;
  primarySource: "highlights" | "heuristic" | "editorial" | "empty";
  sectionOrder: string[];
  coverEntry: EditionTocEntry | null;
};

export type TocReaderPage = Pick<
  EditionReaderPage,
  | "pageNumber"
  | "text"
  | "paragraphs"
  | "title"
  | "section"
  | "articleTitle"
  | "articleSummary"
  | "keywords"
  | "blocks"
>;

const SECTION_LABELS: Record<string, string> = {
  politique: "Politique",
  economie: "Économie",
  sport: "Sports",
  culture: "Culture",
  societe: "Société",
  international: "International",
  education: "Éducation",
  sante: "Santé",
  environnement: "Environnement",
  justice: "Justice",
  opinion: "Opinion",
  editorial: "Éditorial",
  actualite: "Actualité",
  actualites: "Actualités",
  "faits divers": "Faits divers",
  technologie: "Technologie",
  diplomatie: "Diplomatie",
  tribune: "Tribune",
  courrier: "Courrier",
  annonces: "Annonces",
  publicite: "Publicité",
  "point de vue": "Point de vue",
  dossier: "Dossier",
  enquete: "Enquête",
  interview: "Interview",
  portrait: "Portrait",
  chronique: "Chronique",
  reportage: "Reportage",
  focus: "Focus",
  actu: "Actu",
};

const NOISE_RE =
  /^(directeur|publisher|publi|imprim|web\s*:|www\.|http|tel\.?|fax|b\.?p\.?|cameroon tribune|prix|price|fcfa|cfa|\d{2,4}\s*fcfa|n[°o]\s*\d|\d+\s*e\s*ann)/i;
const PHONE_RE = /\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}/;
const FRAGMENTS_RE = /^[\d\s\-–—.,:;!?()[\]{}#@&/*+=|\\<>]+$/;

export { normalizeAccents };

function isNoiseLine(text: string): boolean {
  const t = text.trim();
  if (t.length < 5) return true;
  if (FRAGMENTS_RE.test(t)) return true;
  if (PHONE_RE.test(t)) return true;
  if (NOISE_RE.test(normalizeAccents(t))) return true;
  const digits = (t.match(/\d/g) || []).length;
  if (digits > t.length * 0.4 && t.length < 80) return true;
  return false;
}

function cleanOcrText(text: string): string {
  return text
    .replace(/\s*-\s+/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

export function detectSection(paragraphs: string[]): string {
  for (const p of paragraphs.slice(0, 6)) {
    const norm = normalizeAccents(p.trim());
    if (norm.length > 50) continue;
    for (const kw of Object.keys(SECTION_LABELS)) {
      if (
        norm === kw ||
        norm.startsWith(kw + " ") ||
        norm.endsWith(" " + kw) ||
        norm.includes(kw + " actu") ||
        norm.includes("actu " + kw)
      ) {
        return SECTION_LABELS[kw];
      }
    }
  }
  for (const p of paragraphs.slice(0, 5)) {
    const norm = normalizeAccents(p.trim());
    for (const kw of Object.keys(SECTION_LABELS)) {
      const kwRe = new RegExp(`\\b${kw}\\b`);
      if (kwRe.test(norm) && norm.length <= 80) {
        return SECTION_LABELS[kw];
      }
    }
  }
  return "";
}

export function detectTitle(paragraphs: string[]): string {
  for (const p of paragraphs) {
    const cleaned = cleanOcrText(p);
    if (isNoiseLine(cleaned) || isEditorialNoiseTitle(cleaned)) continue;
    if (
      cleaned.length >= 12 &&
      cleaned.length <= 160 &&
      /^[A-ZÀ-ÖØ-öø-ÿ«"']/.test(cleaned) &&
      cleaned.split(/\s+/).length >= 2 &&
      cleaned.split(/\s+/).length <= 14
    ) {
      return cleaned.replace(/[.!?]+$/, "").trim();
    }
  }
  return "";
}

function buildPreview(paragraphs: string[], title: string): string {
  const previewParts: string[] = [];
  const normTitle = normalizeAccents(title);
  for (const p of paragraphs) {
    const cleaned = cleanOcrText(p);
    if (isNoiseLine(cleaned)) continue;
    if (cleaned.length < 25) continue;
    if (normalizeAccents(cleaned).startsWith(normTitle.slice(0, 30))) continue;
    previewParts.push(cleaned);
    if (previewParts.join(" ").length >= 180) break;
  }
  const text = previewParts.join(" ").trim();
  return text.length > 220 ? text.slice(0, 220).replace(/\s+\S*$/, "") + "…" : text;
}

function highlightToEntry(
  item: EditorialArticleHighlight,
  index: number,
  source: EditionTocEntry["source"]
): EditionTocEntry {
  return {
    id: `e-${item.pageNumber}-${index}`,
    pageNumber: item.pageNumber,
    pageEnd: item.pageEnd,
    title: item.title,
    subtitle: item.subtitle,
    section: normalizeEditorialSection(item.section) || "Contenu",
    preview: item.summary || "",
    keywords: item.keywords,
    source,
    importance: item.importance,
    contentType: item.contentType,
  };
}

export function parseArticleHighlights(value: unknown): EditorialArticleHighlight[] {
  if (Array.isArray(value)) {
    const parsed: EditorialArticleHighlight[] = [];
    for (const item of value) {
      const record = (item ?? {}) as Record<string, unknown>;
      const pageNumber = Number(record.pageNumber ?? record.page_number);
      const title = String(record.title ?? "").trim();
      if (!Number.isFinite(pageNumber) || pageNumber < 1 || !title) continue;

      const pageEndRaw = record.pageEnd ?? record.page_end;
      const pageEnd = pageEndRaw != null ? Number(pageEndRaw) : undefined;

      parsed.push({
        pageNumber,
        pageEnd: Number.isFinite(pageEnd) && pageEnd! >= pageNumber ? pageEnd : undefined,
        title,
        subtitle: String(record.subtitle ?? "").trim() || undefined,
        section: String(record.section ?? "").trim(),
        summary: String(record.summary ?? "").trim(),
        keywords: Array.isArray(record.keywords)
          ? record.keywords.filter((k): k is string => typeof k === "string")
          : undefined,
        importance: record.importance as EditorialArticleHighlight["importance"],
        contentType: (record.contentType ?? record.content_type) as EditorialArticleHighlight["contentType"],
        author: String(record.author ?? "").trim() || undefined,
        confidence: typeof record.confidence === "number" ? record.confidence : undefined,
      });
    }
    return parsed;
  }

  if (typeof value === "string" && value.trim()) {
    try {
      return parseArticleHighlights(JSON.parse(value) as unknown);
    } catch {
      return [];
    }
  }

  return [];
}

function buildTocFromReaderPages(readerPages: TocReaderPage[]): EditionTocEntry[] {
  const editorial = buildEditorialHighlightsFromPages(readerPages);
  return editorial.map((item, index) => highlightToEntry(item, index, "heuristic"));
}

export function groupTocBySection(
  entries: EditionTocEntry[],
  sectionOrder: string[]
): Map<string, EditionTocEntry[]> {
  const sections = new Map<string, EditionTocEntry[]>();
  for (const entry of entries) {
    const key = entry.section || "Contenu";
    if (!sections.has(key)) sections.set(key, []);
    sections.get(key)!.push(entry);
  }

  const ordered = new Map<string, EditionTocEntry[]>();
  const placed = new Set<string>();

  for (const label of sectionOrder) {
    if (sections.has(label)) {
      ordered.set(label, sections.get(label)!);
      placed.add(label);
    }
  }
  for (const [label, list] of sections) {
    if (!placed.has(label)) ordered.set(label, list);
  }
  return ordered;
}

export function buildEditionToc(input: {
  readerPages?: TocReaderPage[];
  articleHighlights?: unknown;
  editionSections?: unknown;
  pageCount?: number;
}): EditionToc {
  const readerPages = input.readerPages ?? [];
  const pageCount =
    input.pageCount ??
    (readerPages.length > 0
      ? Math.max(...readerPages.map((p) => p.pageNumber))
      : 0);

  const storedHighlights = parseArticleHighlights(input.articleHighlights);
  const processedHighlights = postProcessEditorialHighlights(storedHighlights, pageCount);

  let entries: EditionTocEntry[] = [];
  let primarySource: EditionToc["primarySource"] = "empty";

  if (processedHighlights.length > 0) {
    entries = processedHighlights.map((item, index) =>
      highlightToEntry(item, index, "editorial")
    );
    primarySource = "editorial";
  } else if (readerPages.length > 0) {
    entries = buildTocFromReaderPages(readerPages);
    primarySource = entries.length > 0 ? "heuristic" : "empty";
  }

  const coverHighlight = pickCoverHighlight(
    entries.map((e) => ({
      pageNumber: e.pageNumber,
      pageEnd: e.pageEnd,
      title: e.title,
      section: e.section,
      summary: e.preview,
      keywords: e.keywords,
      importance: e.importance,
      contentType: e.contentType,
    }))
  );

  let coverEntry: EditionTocEntry | null = null;
  if (coverHighlight) {
    const match = entries.find(
      (e) =>
        e.pageNumber === coverHighlight.pageNumber &&
        normalizeAccents(e.title) === normalizeAccents(coverHighlight.title)
    );
    coverEntry = match ?? highlightToEntry(coverHighlight, -1, primarySource === "empty" ? "heuristic" : primarySource);
    entries = entries.filter((e) => e.id !== coverEntry?.id);
  }

  const detectedSections = entries.map((e) => e.section);
  const preferred = parseEditionSections(input.editionSections);
  const sectionOrder = orderSectionLabels(
    [...preferred, ...detectedSections, coverEntry?.section ?? ""].filter(Boolean)
  );

  return {
    entries,
    pageCount,
    primarySource,
    sectionOrder,
    coverEntry,
  };
}
