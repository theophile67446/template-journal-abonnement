import "server-only";

import { createCanvas } from "@napi-rs/canvas";
import { NextResponse } from "next/server";
import {
  buildPageDigests,
  normalizeEditorialSection,
  orderSectionLabels,
  postProcessEditorialHighlights,
  buildEditorialHighlightsFromPages,
  type EditorialArticleHighlight,
} from "@/lib/edition-editorial";
import { resolveGoogleVisionKey, resolveOpenAiKey, resolveXaiKey } from "@/lib/ai-keys";
import { PDFJS_SERVER_OPTIONS } from "@/lib/pdfjs-server";

type PdfTextItem = { str?: string; transform?: number[]; hasEOL?: boolean };
type PdfPageText = { text: string; paragraphs: string[]; lines: string[] };
type PdfPageHandle = Awaited<ReturnType<PdfDocumentHandle["getPage"]>>;
type PdfDocumentHandle = {
  numPages: number;
  getPage: (n: number) => Promise<{
    getTextContent: () => Promise<{ items: PdfTextItem[] }>;
    getViewport: (o: { scale: number }) => { width: number; height: number };
    render: (options: {
      canvasContext: CanvasRenderingContext2D;
      viewport: { width: number; height: number };
      canvas?: HTMLCanvasElement | null;
      canvasFactory?: unknown;
    }) => { promise: Promise<void> };
  }>;
  destroy: () => Promise<void>;
};

export type EditionProcessSource = "pdf_text" | "ocr_image" | "hybrid";

export type EditionProcessBlock = {
  kind:
    | "title"
    | "heading"
    | "paragraph"
    | "caption"
    | "header"
    | "footer"
    | "list_item"
    | "cover_title"
    | "rubric_banner"
    | "byline"
    | "other";
  text: string;
  confidence?: number;
};

export type EditionProcessPage = {
  pageNumber: number;
  text: string;
  paragraphs: string[];
  sourceType: EditionProcessSource;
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
  blocks?: EditionProcessBlock[];
};

import type { EditionArticleHighlight } from "@/lib/data";

export type { EditionArticleHighlight };

export type EditionProcessSummary = {
  summary: string;
  keywords: string[];
  sections: string[];
  notableEntities: string[];
  articleHighlights: EditionArticleHighlight[];
};

export type ProcessEditionOptions = {
  editionId: string;
  title?: string;
  date?: string;
  typeLabel?: string;
  pageCountHint?: number;
};

export type ProcessEditionResult = {
  pageCount: number;
  readerPages: EditionProcessPage[];
  summary: string;
  keywords: string[];
  sections: string[];
  notableEntities: string[];
  articleHighlights: EditionArticleHighlight[];
  coverImage?: string;
};

const PDFJS_OPTIONS = PDFJS_SERVER_OPTIONS;

const OCR_PAGE_TEXT_MIN_LENGTH = 120;
const OCR_ALPHA_MIN_RATIO = 0.35;

const SECTION_HINTS: Array<[string, string]> = [
  ["politique", "Politique"],
  ["economie", "Économie"],
  ["sport", "Sport"],
  ["culture", "Culture"],
  ["societe", "Société"],
  ["international", "International"],
  ["education", "Éducation"],
  ["sante", "Santé"],
  ["environnement", "Environnement"],
  ["justice", "Justice"],
  ["opinion", "Opinion"],
  ["editorial", "Éditorial"],
  ["actualite", "Actualité"],
  ["faits divers", "Faits divers"],
  ["technologie", "Technologie"],
  ["diplomatie", "Diplomatie"],
  ["tribune", "Tribune"],
  ["focus", "Focus"],
  ["interview", "Interview"],
  ["portrait", "Portrait"],
  ["reportage", "Reportage"],
  ["dossier", "Dossier"],
];

const NOISE_RE =
  /^(directeur|publisher|publi|imprim|web\s*:|www\.|http|tel\.?|fax|b\.?p\.?|cameroon tribune|prix|price|fcfa|cfa|\d{2,4}\s*fcfa|n[°o]\s*\d|\d+\s*e\s*ann)/i;
const FRAGMENTS_RE = /^[\d\s\-–—.,:;!?()[\]{}#@&/*+=|\\<>]+$/;
const PHONE_RE = /\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}/;

function normalizeValue(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function cleanText(value: string): string {
  return value
    .replace(/\s*-\s+/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function isNoiseLine(text: string): boolean {
  const t = text.trim();
  if (t.length < 5) return true;
  if (FRAGMENTS_RE.test(t)) return true;
  if (PHONE_RE.test(t)) return true;
  if (NOISE_RE.test(normalizeValue(t))) return true;
  const digits = (t.match(/\d/g) || []).length;
  if (digits > t.length * 0.4 && t.length < 80) return true;
  return false;
}

function detectSection(paragraphs: string[]): string {
  for (const paragraph of paragraphs.slice(0, 6)) {
    const norm = normalizeValue(paragraph);
    if (norm.length > 50) continue;
    for (const [needle, label] of SECTION_HINTS) {
      if (norm === needle || norm.startsWith(`${needle} `) || norm.endsWith(` ${needle}`)) {
        return label;
      }
    }
  }

  for (const paragraph of paragraphs.slice(0, 5)) {
    const norm = normalizeValue(paragraph);
    for (const [needle, label] of SECTION_HINTS) {
      const re = new RegExp(`\\b${needle}\\b`);
      if (re.test(norm) && norm.length <= 80) {
        return label;
      }
    }
  }

  return "";
}

function detectTitle(paragraphs: string[]): string {
  for (const paragraph of paragraphs) {
    const cleaned = cleanText(paragraph);
    if (isNoiseLine(cleaned)) continue;
    if (
      cleaned.length >= 15 &&
      cleaned.length <= 200 &&
      /^[A-ZÀ-ÖØ-öø-ÿ«"']/.test(cleaned) &&
      cleaned.split(/\s+/).length >= 2
    ) {
      const sentence = cleaned.match(/^[^.!?]{15,180}[.!?]?/);
      return sentence ? sentence[0].trim() : cleaned;
    }
  }

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (trimmed.length >= 10 && trimmed.length <= 200 && !isNoiseLine(trimmed)) {
      return trimmed;
    }
  }

  return "";
}

function buildPreview(paragraphs: string[], title: string): string {
  const previewParts: string[] = [];
  const normTitle = normalizeValue(title);
  for (const paragraph of paragraphs) {
    const cleaned = cleanText(paragraph);
    if (isNoiseLine(cleaned)) continue;
    if (cleaned.length < 25) continue;
    if (normTitle && normalizeValue(cleaned).startsWith(normTitle.slice(0, 30))) continue;
    previewParts.push(cleaned);
    if (previewParts.join(" ").length >= 220) break;
  }
  const text = previewParts.join(" ").trim();
  if (!text) return "";
  return text.length > 240 ? `${text.slice(0, 240).replace(/\s+\S*$/, "")}…` : text;
}

function splitIntoLines(items: PdfTextItem[]): string[] {
  const lines: string[] = [];
  let current = "";
  let currentY: number | null = null;

  for (const item of items) {
    const value = item.str?.replace(/\s+/g, " ").trim();
    if (!value) continue;
    const nextY = Array.isArray(item.transform) ? (item.transform[5] ?? null) : null;
    const lineBreak =
      current.length > 0 &&
      ((typeof nextY === "number" &&
        typeof currentY === "number" &&
        Math.abs(nextY - currentY) > 4) ||
        item.hasEOL === true);

    if (lineBreak) {
      lines.push(current.trim());
      current = value;
    } else {
      current = current ? `${current} ${value}` : value;
    }

    currentY = typeof nextY === "number" ? nextY : currentY;

    if (item.hasEOL && current) {
      lines.push(current.trim());
      current = "";
      currentY = null;
    }
  }

  if (current) lines.push(current.trim());
  return lines.filter(Boolean);
}

function linesToParagraphs(lines: string[]): string[] {
  const paragraphs: string[] = [];
  let current = "";

  for (const line of lines) {
    const normalized = line.trim();
    if (!normalized) continue;
    current = current ? `${current} ${normalized}` : normalized;
    if (/[.!?;:]$/.test(normalized) || current.length >= 420) {
      paragraphs.push(current);
      current = "";
    }
  }

  if (current) paragraphs.push(current);
  return paragraphs.length > 0 ? paragraphs : lines.filter(Boolean);
}

function normalizePdfPageText(items: PdfTextItem[]): PdfPageText {
  const lines = splitIntoLines(items);
  const paragraphs = linesToParagraphs(lines);
  return {
    text: cleanText(paragraphs.join("\n\n")),
    paragraphs,
    lines,
  };
}

async function loadPdfModule() {
  return import("pdfjs-dist/legacy/build/pdf.mjs");
}

function createCanvasSnapshot(width: number, height: number) {
  const canvas = createCanvas(Math.max(1, Math.floor(width)), Math.max(1, Math.floor(height)));
  const context = canvas.getContext("2d");
  return { canvas, context };
}

async function renderPdfPageToImage(
  page: PdfPageHandle,
  scale = 2
): Promise<string> {
  const viewport = page.getViewport({ scale });
  const { canvas, context } = createCanvasSnapshot(viewport.width, viewport.height);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: context as unknown as CanvasRenderingContext2D,
    viewport,
    canvas: canvas as unknown as HTMLCanvasElement,
  }).promise;

  const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
  const base64Data = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
  return `data:image/jpeg;base64,${base64Data}`;
}

function pickBestProviderName(primary?: string, fallback?: string): string | null {
  const p = (primary ?? "").trim().toLowerCase();
  const f = (fallback ?? "").trim().toLowerCase();
  if (p && p !== "auto") return p;
  if (f && f !== "auto") return f;
  return null;
}

async function hasGoogleVisionKey() {
  return Boolean(await resolveGoogleVisionKey());
}

async function resolveOcrProvider() {
  const configured = pickBestProviderName(
    process.env.EDITION_OCR_PROVIDER,
    process.env.AI_OCR_PROVIDER ?? process.env.AI_PROVIDER
  );
  if (configured) {
    return configured === "xai" || configured === "google-vision" ? configured : "openai";
  }

  if (await hasGoogleVisionKey()) {
    return "google-vision";
  }

  if (await resolveXaiKey()) {
    return "xai";
  }

  return "openai";
}

function makeOpenAiLikeUrl(provider: "openai" | "xai"): string {
  return provider === "xai" ? "https://api.x.ai/v1/responses" : "https://api.openai.com/v1/responses";
}

async function getProviderKey(provider: "openai" | "xai"): Promise<string | null> {
  return provider === "xai" ? await resolveXaiKey() : await resolveOpenAiKey();
}

function getAnalysisModel(provider: "openai" | "xai") {
  return provider === "xai"
    ? process.env.EDITION_XAI_ANALYSIS_MODEL ?? "grok-4.20-reasoning"
    : process.env.EDITION_OPENAI_ANALYSIS_MODEL ?? "gpt-4o-mini";
}

function buildEditionPageSchema() {
  return {
    type: "object",
    additionalProperties: false,
    properties: {
      title: { type: "string" },
      section: { type: "string" },
      header: { type: "string" },
      footer: { type: "string" },
      cleaned_text: { type: "string" },
      summary: { type: "string" },
      keywords: { type: "array", items: { type: "string" } },
      entities: { type: "array", items: { type: "string" } },
      confidence: { type: "number" },
      blocks: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            kind: {
              type: "string",
              enum: [
                "title",
                "heading",
                "paragraph",
                "caption",
                "header",
                "footer",
                "list_item",
                "cover_title",
                "rubric_banner",
                "byline",
                "other",
              ],
            },
            text: { type: "string" },
            confidence: { type: "number" },
          },
          required: ["kind", "text"],
        },
      },
    },
    required: ["cleaned_text", "keywords", "entities", "confidence", "blocks"],
  };
}

function buildEditorialStructureSchema() {
  return {
    type: "object",
    additionalProperties: false,
    properties: {
      summary: { type: "string" },
      keywords: { type: "array", items: { type: "string" } },
      sections: { type: "array", items: { type: "string" } },
      section_order: { type: "array", items: { type: "string" } },
      notable_entities: { type: "array", items: { type: "string" } },
      article_highlights: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            page_number: { type: "integer" },
            page_end: { type: "integer" },
            title: { type: "string" },
            subtitle: { type: "string" },
            section: { type: "string" },
            summary: { type: "string" },
            keywords: { type: "array", items: { type: "string" } },
            importance: { type: "string", enum: ["high", "medium", "low"] },
            content_type: {
              type: "string",
              enum: ["cover", "article", "dossier", "breve", "interview", "annonce", "pub", "other"],
            },
            author: { type: "string" },
            confidence: { type: "number" },
          },
          required: [
            "page_number",
            "page_end",
            "title",
            "subtitle",
            "section",
            "summary",
            "keywords",
            "importance",
            "content_type",
            "author",
            "confidence",
          ],
        },
      },
    },
    required: ["summary", "keywords", "sections", "section_order", "notable_entities", "article_highlights"],
  };
}

async function responsesApiJson<T>(
  provider: "openai" | "xai",
  model: string,
  systemPrompt: string,
  userInput: Array<{ type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail?: "low" | "high" | "auto" }>,
  schema: object
): Promise<T> {
  const apiKey = await getProviderKey(provider);
  if (!apiKey) {
    throw new Error(`Clé API manquante pour ${provider}. Configurez-la dans Administration → Paramètres → API.`);
  }

  const response = await fetch(makeOpenAiLikeUrl(provider), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...(provider === "xai" ? { "x-ai-api-key": apiKey } : {}),
    },
    body: JSON.stringify({
      model,
      input: [
        { role: "system", content: [{ type: "input_text", text: systemPrompt }] },
        { role: "user", content: userInput },
      ],
      text: {
        format: {
          type: "json_schema",
          strict: true,
          name: "edition_intelligence",
          schema,
        },
      },
      temperature: 0.1,
      max_output_tokens: 12000,
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (payload as { error?: { message?: string } } | null)?.error?.message ??
      (typeof payload === "string" ? payload : null) ??
      `Échec de l'appel ${provider} (${response.status}).`;
    throw new Error(message);
  }

  const text =
    (payload as { output_text?: string } | null)?.output_text ??
    extractResponseText(payload);

  if (!text) {
    throw new Error(`Réponse vide de ${provider}.`);
  }

  return JSON.parse(text) as T;
}

function extractResponseText(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const record = payload as Record<string, unknown>;

  if (typeof record.output_text === "string" && record.output_text.trim()) {
    return record.output_text;
  }

  const output = record.output;
  if (Array.isArray(output)) {
    const parts: string[] = [];
    for (const entry of output) {
      if (!entry || typeof entry !== "object") continue;
      const item = entry as Record<string, unknown>;
      const content = item.content;
      if (!Array.isArray(content)) continue;
      for (const part of content) {
        if (!part || typeof part !== "object") continue;
        const piece = part as Record<string, unknown>;
        if (typeof piece.text === "string") parts.push(piece.text);
        if (typeof piece.content === "string") parts.push(piece.content);
      }
    }
    return parts.join("");
  }

  if (Array.isArray(record.choices)) {
    const choice = record.choices[0] as Record<string, unknown> | undefined;
    const message = choice?.message as Record<string, unknown> | undefined;
    if (typeof message?.content === "string") return message.content;
    if (Array.isArray(message?.content)) {
      return (message.content as Array<Record<string, unknown>>)
        .map((part) => (typeof part.text === "string" ? part.text : ""))
        .join("");
    }
  }

  return "";
}

async function ocrPageWithGoogleVision(imageDataUrl: string) {
  const apiKey = await resolveGoogleVisionKey();
  if (!apiKey) {
    throw new Error("Clé Google Vision manquante. Configurez-la dans Administration → Paramètres → API.");
  }

  const content = imageDataUrl.split(",")[1] ?? "";
  const res = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      requests: [
        {
          image: { content },
          features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
          imageContext: { languageHints: ["fr"] },
        },
      ],
    }),
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      (payload as { error?: { message?: string } } | null)?.error?.message ??
      `Échec OCR Google Vision (${res.status}).`;
    throw new Error(message);
  }

  const fullText =
    (payload as { responses?: Array<{ fullTextAnnotation?: { text?: string } }> } | null)
      ?.responses?.[0]?.fullTextAnnotation?.text ?? "";

  return fullText.trim();
}

async function analyzePage(
  provider: "openai" | "xai",
  page: EditionProcessPage,
  imageDataUrl?: string
): Promise<Partial<EditionProcessPage>> {
  const model = getAnalysisModel(provider);
  const systemPrompt =
    "Tu analyses une page du journal Cameroon Tribune (français/anglais). " +
    "Ignore en-têtes/pieds de page répétitifs, publicités techniques et bruit OCR. " +
    "Le champ title doit être le TITRE DE PRESSE (court, informatif), jamais la première phrase du corps. " +
    "Détecte la rubrique (bandeau ou contexte). Classe les blocs (cover_title, rubric_banner, title, heading, byline, paragraph). " +
    "Ne fusionne pas plusieurs articles distincts.";
  const prompt =
    `Page ${page.pageNumber}.\n` +
    `Titre local: ${page.title ?? ""}\n` +
    `Rubrique locale: ${page.section ?? ""}\n` +
    `Texte:\n${page.text.slice(0, 3500)}`;

  const input = imageDataUrl
    ? [
      { type: "input_text" as const, text: prompt },
      { type: "input_image" as const, image_url: imageDataUrl, detail: "high" as const },
    ]
    : [{ type: "input_text" as const, text: prompt }];

  const result = await responsesApiJson<{
    title: string;
    section: string;
    header: string;
    footer: string;
    cleaned_text: string;
    summary: string;
    keywords: string[];
    entities: string[];
    confidence: number;
    blocks: EditionProcessBlock[];
  }>(provider, model, systemPrompt, input, buildEditionPageSchema());

  const cleanedParagraphs = result.cleaned_text
    .split(/\n{2,}/)
    .map((value) => value.trim())
    .filter(Boolean);

  return {
    title: result.title?.trim() || page.title,
    section: result.section?.trim() || page.section,
    header: result.header?.trim() || page.header,
    footer: result.footer?.trim() || page.footer,
    text: cleanText(result.cleaned_text || page.text),
    paragraphs: cleanedParagraphs.length > 0 ? cleanedParagraphs : page.paragraphs,
    keywords: uniqueStrings(result.keywords),
    entities: uniqueStrings(result.entities),
    confidence: typeof result.confidence === "number" ? result.confidence : page.confidence,
    blocks: Array.isArray(result.blocks) ? result.blocks : page.blocks,
    sourceType: imageDataUrl ? "ocr_image" : page.sourceType,
    searchText: buildSearchText({
      title: result.title,
      section: result.section,
      keywords: result.keywords,
      entities: result.entities,
      text: result.cleaned_text || page.text,
    }),
  };
}

function uniqueStrings(values: string[] | undefined): string[] {
  if (!Array.isArray(values)) return [];
  return Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter(Boolean)
    )
  );
}

function buildSearchText(input: {
  title?: string;
  section?: string;
  keywords?: string[];
  entities?: string[];
  text?: string;
}) {
  return [
    input.title,
    input.section,
    ...(input.keywords ?? []),
    ...(input.entities ?? []),
    input.text,
  ]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join("\n");
}

function detectRepeatedEdges(pages: PdfPageText[]) {
  const topCounts = new Map<string, number>();
  const bottomCounts = new Map<string, number>();
  const total = pages.length;

  for (const page of pages) {
    const topCandidates = page.paragraphs.slice(0, 2);
    const bottomCandidates = page.paragraphs.slice(-2);
    for (const candidate of topCandidates) {
      const norm = normalizeValue(candidate);
      if (isNoiseLine(candidate) || norm.length > 80) continue;
      topCounts.set(norm, (topCounts.get(norm) ?? 0) + 1);
    }
    for (const candidate of bottomCandidates) {
      const norm = normalizeValue(candidate);
      if (isNoiseLine(candidate) || norm.length > 80) continue;
      bottomCounts.set(norm, (bottomCounts.get(norm) ?? 0) + 1);
    }
  }

  const repeated = (counts: Map<string, number>) =>
    Array.from(counts.entries())
      .filter(([, count]) => count >= Math.max(3, Math.ceil(total * 0.55)))
      .map(([value]) => value);

  return {
    headers: repeated(topCounts),
    footers: repeated(bottomCounts),
  };
}

function removeRepeatedEdges(page: PdfPageText, edges: { headers: string[]; footers: string[] }) {
  const paragraphs = page.paragraphs.filter((paragraph, index) => {
    const normalized = normalizeValue(paragraph);
    if (index < 2 && edges.headers.includes(normalized)) return false;
    if (index >= page.paragraphs.length - 2 && edges.footers.includes(normalized)) return false;
    return true;
  });
  return {
    text: cleanText(paragraphs.join("\n\n")),
    paragraphs,
  };
}

function shouldRunOcr(page: Pick<PdfPageText, "text">) {
  const text = page.text.trim();
  if (!text) return true;
  const letters = (text.match(/[A-Za-zÀ-ÿ]/g) || []).length;
  const ratio = letters / Math.max(text.length, 1);
  return text.length < OCR_PAGE_TEXT_MIN_LENGTH || ratio < OCR_ALPHA_MIN_RATIO;
}

async function analyzeEditorialStructure(
  provider: "openai" | "xai",
  options: ProcessEditionOptions,
  pages: EditionProcessPage[],
  keyPageImages: Array<{ pageNumber: number; imageDataUrl: string }>
): Promise<EditionProcessSummary> {
  const model = getAnalysisModel(provider);
  const digests = buildPageDigests(pages);
  const knownSections = orderSectionLabels(
    pages.map((p) => p.section ?? "").filter(Boolean)
  );

  const systemPrompt =
    "Tu es le rédacteur en chef numérique de Cameroon Tribune. " +
    "À partir du digest de TOUTES les pages, produis un sommaire éditorial professionnel. " +
    "Règles: titres = titres de presse (pas des phrases du corps); une entrée par article distinct; " +
    "fusionne les pages consécutives d'un même dossier (page_end); détecte cover/dossier/breve/annonce/pub; " +
    "rubriques dynamiques réellement présentes; section_order = ordre de lecture; " +
    "ignore publicités techniques et listes administratives sauf rubrique Annonces; " +
    "résumés 1-2 phrases neutres en français.";

  const prompt =
    `Édition: ${options.title ?? "Cameroon Tribune"}\n` +
    `Date: ${options.date ?? ""}\n` +
    `Type: ${options.typeLabel ?? ""}\n` +
    `Nombre de pages: ${pages.length}\n` +
    `Rubriques connues (référence): ${knownSections.join(", ")}\n\n` +
    `Digest complet (${digests.length} pages):\n${JSON.stringify(digests)}`;

  const userContent: Array<
    { type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail?: "high" | "low" | "auto" }
  > = [{ type: "input_text", text: prompt }];

  for (const shot of keyPageImages.slice(0, 4)) {
    userContent.push({
      type: "input_text",
      text: `Référence visuelle page ${shot.pageNumber} (Une / rubriques principales):`,
    });
    userContent.push({ type: "input_image", image_url: shot.imageDataUrl, detail: "high" });
  }

  const result = await responsesApiJson<{
    summary: string;
    keywords: string[];
    sections: string[];
    section_order: string[];
    notable_entities: string[];
    article_highlights: Array<{
      page_number: number;
      page_end: number;
      title: string;
      subtitle: string;
      section: string;
      summary: string;
      keywords: string[];
      importance: "high" | "medium" | "low";
      content_type: EditorialArticleHighlight["contentType"];
      author: string;
      confidence: number;
    }>;
  }>(provider, model, systemPrompt, userContent, buildEditorialStructureSchema());

  const pageCount = pages.length;
  const articleHighlights = postProcessEditorialHighlights(
    (result.article_highlights ?? []).map((item) => ({
      pageNumber: item.page_number,
      pageEnd: item.page_end > item.page_number ? item.page_end : undefined,
      title: item.title.trim(),
      subtitle: item.subtitle?.trim() || undefined,
      section: normalizeEditorialSection(item.section),
      summary: item.summary.trim(),
      keywords: uniqueStrings(item.keywords ?? []),
      importance: item.importance,
      contentType: item.content_type,
      author: item.author?.trim() || undefined,
      confidence: item.confidence,
    })),
    pageCount
  );

  const sectionOrder = orderSectionLabels(
    [
      ...(result.section_order ?? []).map((s) => normalizeEditorialSection(s)),
      ...(result.sections ?? []).map((s) => normalizeEditorialSection(s)),
      ...articleHighlights.map((a) => a.section),
    ].filter(Boolean)
  );

  return {
    summary: result.summary.trim(),
    keywords: uniqueStrings(result.keywords),
    sections: sectionOrder,
    notableEntities: uniqueStrings(result.notable_entities),
    articleHighlights,
  };
}

export async function processEditionPdfBuffer(
  pdfBuffer: ArrayBuffer,
  options: ProcessEditionOptions
): Promise<ProcessEditionResult> {
  const pdfjs = await loadPdfModule();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(pdfBuffer),
    ...PDFJS_OPTIONS,
  });

  const pdfDocument = (await loadingTask.promise) as unknown as PdfDocumentHandle;
  const pageCount = pdfDocument.numPages || options.pageCountHint || 0;
  const rawPages: PdfPageText[] = [];

  let coverImage: string | undefined;
  if (pageCount > 0) {
    try {
      const firstPage = await pdfDocument.getPage(1);
      coverImage = await renderPdfPageToImage(firstPage, 2);
    } catch (err) {
      console.warn("[processEditionPdfBuffer] cover rendering failed", err);
    }
  }

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    const page = await pdfDocument.getPage(pageNumber);
    const textContent = await page.getTextContent();
    const normalized = normalizePdfPageText(textContent.items as PdfTextItem[]);
    rawPages.push(normalized);
  }

  const repeatedEdges = detectRepeatedEdges(rawPages);
  const ocrProviderName = await resolveOcrProvider();
  const analysisProviderName = pickBestProviderName(
    process.env.EDITION_ANALYSIS_PROVIDER,
    process.env.AI_ANALYSIS_PROVIDER ?? process.env.AI_PROVIDER
  );
  const ocrProvider =
    ocrProviderName === "xai"
      ? "xai"
      : ocrProviderName === "google-vision"
        ? "google-vision"
        : "openai";
  const analysisProvider =
    analysisProviderName === "xai" ? "xai" : "openai";

  const processedPages: EditionProcessPage[] = [];
  const keyPageImages: Array<{ pageNumber: number; imageDataUrl: string }> = [];

  try {
    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
      const page = await pdfDocument.getPage(pageNumber);
      const basePage = removeRepeatedEdges(rawPages[pageNumber - 1] ?? { text: "", paragraphs: [], lines: [] }, repeatedEdges);
      const pageTitle = detectTitle(basePage.paragraphs);
      const pageSection = detectSection(basePage.paragraphs);
      const sourceType: EditionProcessSource = shouldRunOcr(basePage) ? "ocr_image" : "pdf_text";
      let ocrImage: string | undefined;
      let mergedPage: EditionProcessPage = {
        pageNumber,
        text: basePage.text,
        paragraphs: basePage.paragraphs,
        sourceType,
        title: pageTitle,
        section: pageSection,
        keywords: [],
        entities: [],
        confidence: sourceType === "ocr_image" ? 0.35 : 0.7,
        searchText: buildSearchText({
          title: pageTitle,
          section: pageSection,
          text: basePage.text,
        }),
      };

      if (sourceType === "ocr_image") {
        ocrImage = await renderPdfPageToImage(page);
        if (pageNumber <= 4 && ocrImage) {
          keyPageImages.push({ pageNumber, imageDataUrl: ocrImage });
        }
        if (ocrProvider === "google-vision") {
          const ocrText = await ocrPageWithGoogleVision(ocrImage);
          const cleaned = cleanText(ocrText || basePage.text);
          const paragraphs = cleaned.split(/\n{2,}/).map((entry) => entry.trim()).filter(Boolean);
          mergedPage = {
            ...mergedPage,
            sourceType: "ocr_image",
            text: cleaned,
            paragraphs: paragraphs.length > 0 ? paragraphs : mergedPage.paragraphs,
            title: detectTitle(paragraphs.length > 0 ? paragraphs : mergedPage.paragraphs) || mergedPage.title,
            section: detectSection(paragraphs.length > 0 ? paragraphs : mergedPage.paragraphs) || mergedPage.section,
            confidence: 0.6,
          };
        }
      }

      if (!ocrImage && pageNumber <= 4) {
        try {
          const snapshot = await renderPdfPageToImage(page, pageNumber === 1 ? 2.2 : 1.6);
          keyPageImages.push({ pageNumber, imageDataUrl: snapshot });
        } catch {
          /* ignore snapshot errors */
        }
      }

      if (analysisProvider === "openai" || analysisProvider === "xai") {
        try {
          const aiUpdate = await analyzePage(
            analysisProvider,
            mergedPage,
            ocrImage && (ocrProvider === "openai" || ocrProvider === "xai") ? ocrImage : undefined
          );
          mergedPage = {
            ...mergedPage,
            ...aiUpdate,
            sourceType:
              mergedPage.sourceType === "ocr_image" || aiUpdate.sourceType === "ocr_image"
                ? "ocr_image"
                : mergedPage.sourceType,
          };
        } catch {
          // Fall back to the local structure if the LLM is unavailable.
        }
      }

      const finalParagraphs = mergedPage.paragraphs.length > 0
        ? mergedPage.paragraphs
        : mergedPage.text.split(/\n{2,}/).map((entry) => entry.trim()).filter(Boolean);

      mergedPage = {
        ...mergedPage,
        paragraphs: finalParagraphs,
        text: cleanText(mergedPage.text || finalParagraphs.join("\n\n")),
        title: mergedPage.title || detectTitle(finalParagraphs),
        section: mergedPage.section || detectSection(finalParagraphs),
        searchText: buildSearchText({
          title: mergedPage.title,
          section: mergedPage.section,
          keywords: mergedPage.keywords,
          entities: mergedPage.entities,
          text: mergedPage.text,
        }),
        blocks: mergedPage.blocks ?? [
          {
            kind: "paragraph",
            text: mergedPage.text.slice(0, 400),
          },
        ],
      };

      processedPages.push(mergedPage);
    }
  } finally {
    await pdfDocument.destroy().catch(() => { });
  }

  let editionSummary: EditionProcessSummary = {
    summary: "",
    keywords: [],
    sections: [],
    notableEntities: [],
    articleHighlights: [],
  };

  if (analysisProvider === "openai" || analysisProvider === "xai") {
    try {
      editionSummary = await analyzeEditorialStructure(
        analysisProvider,
        options,
        processedPages,
        keyPageImages
      );
    } catch (editorialError) {
      console.warn("[processEditionPdfBuffer] editorial structure failed", editorialError);
      const fallbackHighlights = postProcessEditorialHighlights(
        buildEditorialHighlightsFromPages(processedPages),
        pageCount
      );
      const fallbackKeywords = Array.from(
        new Set(processedPages.flatMap((page) => page.keywords ?? []).filter(Boolean))
      );
      editionSummary = {
        summary: processedPages
          .slice(0, 3)
          .map((page) => page.title || "")
          .filter(Boolean)
          .join(" · "),
        keywords: fallbackKeywords.slice(0, 12),
        sections: orderSectionLabels([
          ...fallbackHighlights.map((h) => h.section),
          ...processedPages.map((p) => p.section ?? ""),
        ]),
        notableEntities: [],
        articleHighlights: fallbackHighlights,
      };
    }
  } else {
    const localHighlights = postProcessEditorialHighlights(
      buildEditorialHighlightsFromPages(processedPages),
      pageCount
    );
    editionSummary = {
      summary: "",
      keywords: [],
      sections: orderSectionLabels(localHighlights.map((h) => h.section)),
      notableEntities: [],
      articleHighlights: localHighlights,
    };
  }

  for (const highlight of editionSummary.articleHighlights) {
    const start = highlight.pageNumber;
    const end = highlight.pageEnd ?? start;
    for (let p = start; p <= end; p += 1) {
      const page = processedPages.find((entry) => entry.pageNumber === p);
      if (!page) continue;
      page.articleTitle = highlight.title;
      page.articleSummary = highlight.summary;
      page.section = highlight.section;
    }
  }

  for (const page of processedPages) {
    if (!page.title) {
      page.title = detectTitle(page.paragraphs);
    }
    if (!page.section) {
      page.section = detectSection(page.paragraphs);
    }
    if (!page.searchText) {
      page.searchText = buildSearchText({
        title: page.title,
        section: page.section,
        keywords: page.keywords,
        entities: page.entities,
        text: page.text,
      });
    }
  }

  const fallbackSummary = editionSummary.summary.trim()
    ? editionSummary.summary.trim()
    : processedPages
      .slice(0, 4)
      .map((page) => page.title || page.paragraphs[0] || "")
      .filter(Boolean)
      .join(" · ");

  return {
    pageCount,
    readerPages: processedPages,
    summary: fallbackSummary,
    keywords: editionSummary.keywords,
    sections: editionSummary.sections,
    notableEntities: editionSummary.notableEntities,
    articleHighlights: editionSummary.articleHighlights,
    coverImage,
  };
}

export function buildEditionProcessingError(error: unknown) {
  const message =
    error instanceof Error ? error.message : "Erreur inconnue lors du traitement de l'édition.";
  return NextResponse.json({ error: message }, { status: 500 });
}
