import "server-only";

import type { Edition, EditionAudioSegment, EditionReaderPage } from "@/lib/data";

type DraftSegment = {
  id: string;
  kind: "intro" | "article";
  title: string;
  section?: string;
  pageNumbers: number[];
  sourceText: string;
};

type AudioManifest = {
  audioStatus: "ready" | "failed" | "generating" | "queued";
  audioProvider: "openai";
  audioModel: string;
  audioVoice: string;
  audioUrl?: string;
  audioSegments: EditionAudioSegment[];
  audioNarration: string;
  audioGeneratedAt: string;
  audioError?: string;
};

type OpenAiTextResponse = {
  narration: string;
};

const DEFAULT_STRAPI_URL =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

const STRAPI_BASE_URL = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? DEFAULT_STRAPI_URL
).replace(/\/$/, "");
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN;

function getOpenAiApiKey() {
  return process.env.OPENAI_API_KEY ?? process.env.EDITION_OPENAI_API_KEY ?? null;
}

function getNarrationModel() {
  return process.env.EDITION_OPENAI_NARRATION_MODEL ?? "gpt-4o-mini";
}

function getTtsModel() {
  return process.env.EDITION_OPENAI_AUDIO_MODEL ?? "gpt-4o-mini-tts";
}

function getTtsVoice() {
  return process.env.EDITION_OPENAI_TTS_VOICE ?? "marin";
}

function normalizeValue(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function cleanText(value: string) {
  return value
    .replace(/\s{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function compactText(value: string) {
  return cleanText(value)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");
}

function fallbackNarrationText(segment: DraftSegment, edition: Pick<Edition, "title" | "date" | "summary">) {
  if (segment.kind === "intro") {
    const introParts = [
      `Edition ${edition.title || "numérique"}.`,
      edition.date ? `Date de parution: ${edition.date}.` : "",
      edition.summary ? edition.summary : "",
    ].filter(Boolean);
    return cleanText(introParts.join(" "));
  }

  const body = compactText(segment.sourceText);
  const title = segment.title ? `${segment.title}. ` : "";
  const section = segment.section ? `${segment.section}. ` : "";
  return cleanText(`${section}${title}${body}`);
}

function buildEditionIntroDraft(
  edition: Pick<Edition, "title" | "date" | "summary">,
  segments: DraftSegment[]
): DraftSegment | null {
  const highlights = segments
    .filter((segment) => segment.kind === "article")
    .slice(0, 8)
    .map((segment) => segment.title)
    .filter(Boolean);

  const introSource = [
    `Titre: ${edition.title || "Edition numérique"}`,
    edition.date ? `Date: ${edition.date}` : "",
    edition.summary ? `Résumé: ${edition.summary}` : "",
    highlights.length > 0 ? `Articles principaux: ${highlights.join(" ; ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  if (!introSource.trim()) {
    return null;
  }

  return {
    id: "intro",
    kind: "intro",
    title: "Présentation de l'édition",
    sourceText: introSource,
    pageNumbers: [],
  };
}

function buildArticleDrafts(readerPages: EditionReaderPage[]) {
  const sortedPages = [...readerPages].sort((a, b) => (a.pageNumber ?? 0) - (b.pageNumber ?? 0));
  const drafts: DraftSegment[] = [];
  let current: DraftSegment | null = null;
  let currentKey = "";

  const normalizePageKey = (page: EditionReaderPage, pageIndex: number) => {
    const title = page.articleTitle || page.title || "";
    const articleId = page.articleId || "";
    const fallback = `page-${pageIndex}`;
    return normalizeValue([articleId, title].filter(Boolean).join("|")) || fallback;
  };

  for (const page of sortedPages) {
    const pageNumber = Number.isFinite(page.pageNumber) ? Number(page.pageNumber) : drafts.length + 1;
    const pageKey = normalizePageKey(page, pageNumber);
    const pageTitle = page.articleTitle || page.title || `Page ${pageNumber}`;
    const pageSection = page.section || "";
    const pageText = cleanText(page.articleSummary || page.searchText || page.text || "");

    const shouldStartNew =
      !current ||
      currentKey !== pageKey ||
      (current.pageNumbers.length > 0 &&
        page.pageNumber > 0 &&
        current.pageNumbers[current.pageNumbers.length - 1] + 1 !== pageNumber);

    if (shouldStartNew) {
      current = {
        id: page.articleId || `page-${pageNumber}`,
        kind: "article",
        title: pageTitle,
        section: pageSection || undefined,
        pageNumbers: [pageNumber],
        sourceText: pageText,
      };
      currentKey = pageKey;
      drafts.push(current);
      continue;
    }

    const segment = current!;
    segment.pageNumbers.push(pageNumber);
    segment.sourceText = cleanText([segment.sourceText, pageText].filter(Boolean).join("\n\n"));
    if (!segment.title && pageTitle) segment.title = pageTitle;
    if (!segment.section && pageSection) segment.section = pageSection;
  }

  return drafts.map((draft) => ({
    ...draft,
    title: draft.title || "Article",
    sourceText: draft.sourceText.trim(),
  }));
}

export function buildEditionAudioDrafts(
  edition: Pick<Edition, "title" | "date" | "summary">,
  readerPages: EditionReaderPage[]
) {
  const articleDrafts = buildArticleDrafts(readerPages);
  const introDraft = buildEditionIntroDraft(edition, articleDrafts);

  return introDraft ? [introDraft, ...articleDrafts] : articleDrafts;
}

async function responsesApiJson<T>(
  model: string,
  systemPrompt: string,
  userInput: string,
  schema: object
): Promise<T> {
  const apiKey = getOpenAiApiKey();
  if (!apiKey) {
    throw new Error("Clé OpenAI manquante.");
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      input: [
        { role: "system", content: [{ type: "input_text", text: systemPrompt }] },
        { role: "user", content: [{ type: "input_text", text: userInput }] },
      ],
      text: {
        format: {
          type: "json_schema",
          strict: true,
          name: "edition_audio_narration",
          schema,
        },
      },
      temperature: 0.25,
      max_output_tokens: 1800,
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (payload as { error?: { message?: string } } | null)?.error?.message ??
      `Échec de la génération de narration (${response.status}).`;
    throw new Error(message);
  }

  const text =
    (payload as { output_text?: string } | null)?.output_text ??
    extractResponseText(payload);
  if (!text) {
    throw new Error("Réponse texte vide de l'IA de narration.");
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
  if (!Array.isArray(output)) return "";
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

function buildNarrationSchema() {
  return {
    type: "object",
    additionalProperties: false,
    properties: {
      narration: { type: "string" },
    },
    required: ["narration"],
  };
}

async function generateNarrationText(
  segment: DraftSegment,
  edition: Pick<Edition, "title" | "date" | "summary">
) {
  const model = getNarrationModel();
  const apiKey = getOpenAiApiKey();
  const sourceText = compactText(segment.sourceText);

  if (!apiKey) {
    return fallbackNarrationText(segment, edition);
  }

  const systemPrompt =
    "Tu transformes le contenu d'un journal francophone en texte oral naturel pour une voix de synthèse. Tu dois conserver les faits, améliorer la fluidité à l'oral, supprimer les répétitions, éviter les puces et tout style télégraphique. Le texte final doit être en français clair, journalistique et agréable à écouter.";

  const userPrompt =
    JSON.stringify(
      {
        editionTitle: edition.title,
        editionDate: edition.date,
        editionSummary: edition.summary,
        segmentKind: segment.kind,
        segmentTitle: segment.title,
        segmentSection: segment.section ?? "",
        pageNumbers: segment.pageNumbers,
        sourceText,
      },
      null,
      2
    );

  try {
    const result = await responsesApiJson<OpenAiTextResponse>(
      model,
      systemPrompt,
      userPrompt,
      buildNarrationSchema()
    );
    const narration = cleanText(result.narration || "");
    if (!narration) {
      return fallbackNarrationText(segment, edition);
    }
    return narration.length > 3900 ? trimToSentenceBoundary(narration, 3900) : narration;
  } catch {
    return fallbackNarrationText(segment, edition);
  }
}

function trimToSentenceBoundary(text: string, maxChars: number) {
  if (text.length <= maxChars) {
    return text;
  }
  const clipped = text.slice(0, maxChars);
  const lastBoundary = Math.max(
    clipped.lastIndexOf(". "),
    clipped.lastIndexOf("! "),
    clipped.lastIndexOf("? "),
    clipped.lastIndexOf("… "),
    clipped.lastIndexOf("\n")
  );
  if (lastBoundary > 0) {
    return clipped.slice(0, lastBoundary + 1).trim();
  }
  return clipped.trim();
}

async function synthesizeSpeech(narration: string) {
  const apiKey = getOpenAiApiKey();
  if (!apiKey) {
    throw new Error("Clé OpenAI manquante pour la synthèse vocale.");
  }

  const response = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: getTtsModel(),
      voice: getTtsVoice(),
      input: narration,
      instructions:
        "Lis le texte en français avec une voix de lecture journalistique naturelle, posée, claire et intelligente. Marque de courtes pauses entre les phrases et les changements d'article. Ne joue pas un ton théâtral.",
      response_format: "mp3",
    }),
  });

  const payload = await response.arrayBuffer();
  if (!response.ok) {
    const text = new TextDecoder().decode(payload);
    throw new Error(text || `Échec de la synthèse vocale (${response.status}).`);
  }
  return payload;
}

async function uploadAudioToStrapi(
  audioBuffer: ArrayBuffer,
  filename: string
) {
  const form = new FormData();
  form.append("files", new Blob([audioBuffer], { type: "audio/mpeg" }), filename);

  const response = await fetch(`${STRAPI_BASE_URL}/api/upload`, {
    method: "POST",
    headers: {
      ...(STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {}),
    },
    body: form,
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      !Array.isArray(payload) &&
      payload &&
      typeof payload === "object" &&
      typeof (payload as { error?: { message?: string } }).error?.message === "string"
        ? (payload as { error?: { message?: string } }).error?.message ?? null
        : null;
    throw new Error(message || `Échec de l'upload audio (${response.status}).`);
  }

  const uploaded = Array.isArray(payload) ? payload[0] : null;
  const url = typeof uploaded?.url === "string" ? uploaded.url : "";
  if (!url) {
    throw new Error("Upload audio invalide.");
  }
  return url.startsWith("http") ? url : `${STRAPI_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export async function generateEditionAudioManifest(
  edition: Pick<Edition, "id" | "title" | "date" | "summary">,
  readerPages: EditionReaderPage[]
): Promise<AudioManifest> {
  const drafts = buildEditionAudioDrafts(edition, readerPages);
  const generatedAt = new Date().toISOString();
  const audioSegments: EditionAudioSegment[] = [];
  const narrationParts: string[] = [];

  for (const draft of drafts) {
    const narration = await generateNarrationText(draft, edition);
    const audioBuffer = await synthesizeSpeech(narration);
    const filename = `edition-${edition.id}-${draft.id || "segment"}-${draft.kind}.mp3`;
    const audioUrl = await uploadAudioToStrapi(audioBuffer, filename);

    audioSegments.push({
      id: draft.id,
      kind: draft.kind,
      title: draft.title,
      section: draft.section,
      pageNumbers: draft.pageNumbers,
      narration,
      audioUrl,
      model: getTtsModel(),
      voice: getTtsVoice(),
      generatedAt,
    });
    narrationParts.push(narration);
  }

  return {
    audioStatus: "ready",
    audioProvider: "openai",
    audioModel: getTtsModel(),
    audioVoice: getTtsVoice(),
    audioUrl: audioSegments[0]?.audioUrl,
    audioSegments,
    audioNarration: narrationParts.join("\n\n"),
    audioGeneratedAt: generatedAt,
  };
}

export function buildAudioFailureManifest(error: unknown): AudioManifest {
  return {
    audioStatus: "failed",
    audioProvider: "openai",
    audioModel: getNarrationModel(),
    audioVoice: getTtsVoice(),
    audioSegments: [],
    audioNarration: "",
    audioGeneratedAt: new Date().toISOString(),
    audioError: error instanceof Error ? error.message : "Erreur inconnue lors de la génération audio.",
  };
}
