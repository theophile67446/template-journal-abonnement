import type { EditionReaderPage } from "@/lib/data";

const MAX_PAGE_TEXT_CHARS = 12_000;

type ReaderPageRecord = {
  pageNumber?: number;
  text?: string;
  paragraphs?: string[];
  sourceType?: string;
  title?: string;
  section?: string;
  header?: string;
  footer?: string;
  keywords?: string[];
  entities?: string[];
  articleId?: string;
  articleTitle?: string;
  articleSummary?: string;
  searchText?: string;
  confidence?: number;
  blocks?: unknown[];
};

export function normalizeReaderPages(value: unknown, options?: { slimText?: boolean }): EditionReaderPage[] {
  if (!Array.isArray(value)) {
    if (typeof value === "string") {
      try {
        return normalizeReaderPages(JSON.parse(value) as unknown, options);
      } catch {
        return [];
      }
    }
    return [];
  }

  return value.map((entry, index) => {
    const record = (entry ?? {}) as ReaderPageRecord;
    const paragraphs = Array.isArray(record.paragraphs)
      ? record.paragraphs.filter(
          (paragraph): paragraph is string => typeof paragraph === "string" && paragraph.trim().length > 0
        )
      : [];
    let text = typeof record.text === "string" ? record.text : paragraphs.join("\n\n");
    if (options?.slimText && text.length > MAX_PAGE_TEXT_CHARS) {
      text = text.slice(0, MAX_PAGE_TEXT_CHARS);
    }
    const pageNumber = Number.isFinite(record.pageNumber) ? Number(record.pageNumber) : index + 1;

    return {
      pageNumber,
      text,
      paragraphs: options?.slimText
        ? paragraphs.map((p) => (p.length > 4000 ? p.slice(0, 4000) : p))
        : paragraphs,
      sourceType: record.sourceType as EditionReaderPage["sourceType"],
      title: record.title,
      section: record.section,
      header: record.header,
      footer: record.footer,
      keywords: Array.isArray(record.keywords)
        ? record.keywords.filter((v): v is string => typeof v === "string")
        : undefined,
      entities: Array.isArray(record.entities)
        ? record.entities.filter((v): v is string => typeof v === "string")
        : undefined,
      articleId: record.articleId,
      articleTitle: record.articleTitle,
      articleSummary: record.articleSummary,
      searchText: record.searchText,
      confidence: typeof record.confidence === "number" ? record.confidence : undefined,
      blocks: Array.isArray(record.blocks) ? (record.blocks as EditionReaderPage["blocks"]) : undefined,
    };
  });
}
