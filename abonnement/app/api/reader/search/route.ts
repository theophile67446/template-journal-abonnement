import { NextRequest, NextResponse } from "next/server";
import { detectSection, detectTitle, parseArticleHighlights } from "@/lib/edition-toc";
import { getAiSearchRuntimeStatus } from "@/lib/ai-runtime-status";
import { rerankSearchCandidates } from "@/lib/edition-search-ai";
import {
  buildPageSearchBlob,
  buildSearchExcerpt,
  scorePageMatch,
  scoreTextMatch,
} from "@/lib/edition-search-scoring";
import { normalizeReaderPages } from "@/lib/reader-pages";
import { buildStrapiHeaders, strapiBaseUrl } from "@/lib/reader-strapi";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";

function parseStrapiDataArray(payload: unknown): StrapiEdition[] {
  if (!payload || typeof payload !== "object") return [];
  const record = payload as { data?: unknown };
  return Array.isArray(record.data) ? (record.data as StrapiEdition[]) : [];
}

async function fetchEditionsForSearch(): Promise<{ editions: StrapiEdition[]; errorStatus?: number }> {
  const baseQuery = "pagination[pageSize]=1000&filters[publicationStatus][$eq]=published";
  const fields =
    "fields[0]=documentId&fields[1]=title&fields[2]=date&fields[3]=type&fields[4]=typeLabel&fields[5]=publicationStatus&fields[6]=summary&fields[7]=pageCount&fields[8]=pages&fields[9]=coverUrl&fields[10]=readerPages&fields[11]=articleHighlights&fields[12]=audioNarration&fields[13]=audioSegments&fields[14]=deletedAt";
  const primaryUrl = `${strapiBaseUrl}/api/editions?${baseQuery}&${fields}`;
  const fallbackUrl = `${strapiBaseUrl}/api/editions?${baseQuery}`;

  const primary = await fetch(primaryUrl, { headers: buildStrapiHeaders(), cache: "no-store" });
  if (primary.ok) {
    const json = await primary.json().catch(() => null);
    return { editions: parseStrapiDataArray(json) };
  }

  const fallback = await fetch(fallbackUrl, { headers: buildStrapiHeaders(), cache: "no-store" });
  if (fallback.ok) {
    const json = await fallback.json().catch(() => null);
    return { editions: parseStrapiDataArray(json) };
  }

  return { editions: [], errorStatus: fallback.status || primary.status || 502 };
}

interface StrapiEdition {
  documentId: string;
  title: string;
  date: string;
  type: string;
  typeLabel: string;
  publicationStatus: string;
  summary?: string;
  pageCount?: number;
  pages?: number;
  coverUrl?: string;
  cover?: { url?: string };
  readerPages?: unknown;
  articleHighlights?: unknown;
  audioNarration?: string;
  audioSegments?: Array<{ narration?: string; title?: string; section?: string }>;
  deletedAt?: string | null;
}

export interface SearchResult {
  editionId: string;
  editionTitle: string;
  editionDate: string;
  editionType: string;
  editionTypeLabel: string;
  editionCover: string;
  pageNumber: number;
  title: string;
  excerpt: string;
  section: string;
  score: number;
}

type ScoredResult = SearchResult & { resultKey: string };

function parseDateFilter(value: string): Date | null {
  const [day, month, year] = value.split("/").map(Number);
  if (!day || !month || !year) return null;
  return new Date(year, month - 1, day);
}

function parseFrDateToIso(value: string): Date {
  if (!value) return new Date(0);
  const [datePart] = value.split(" ");
  const [day, month, year] = datePart.split("/").map(Number);
  return new Date(year, month - 1, day);
}

async function isSearchEnabled(): Promise<boolean> {
  try {
    const res = await fetch(
      `${strapiBaseUrl}/api/platform-setting?fields[0]=enableAdvancedSearch`,
      { headers: buildStrapiHeaders(), cache: "no-store" }
    );
    if (!res.ok) return true;
    const json = await res.json();
    const record = json?.data;
    if (record && typeof record.enableAdvancedSearch === "boolean") {
      return record.enableAdvancedSearch;
    }
    return true;
  } catch {
    return true;
  }
}

export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      {
        error: "Session expirée ou absente. Reconnectez-vous pour rechercher.",
        code: "session_required",
      },
      { status: 401 }
    );
  }
  if (session.accountType !== "subscriber") {
    return NextResponse.json(
      {
        error: "La recherche est réservée aux comptes abonnés. Déconnectez-vous et connectez-vous en tant qu'abonné.",
        code: "admin_session",
      },
      { status: 401 }
    );
  }

  const aiStatus = await getAiSearchRuntimeStatus();

  const enabled = await isSearchEnabled();
  if (!enabled) {
    return NextResponse.json({ error: "Fonctionnalite desactivee" }, { status: 403 });
  }

  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q")?.trim() ?? "";
  const editionType = searchParams.get("type") ?? "";
  const dateFrom = searchParams.get("dateFrom") ?? "";
  const dateTo = searchParams.get("dateTo") ?? "";
  const editionId = searchParams.get("editionId") ?? "";
  const pageParam = parseInt(searchParams.get("page") ?? "1", 10);
  const perPage = 20;

  if (!q || q.length < 2) {
    return NextResponse.json({
      results: [],
      total: 0,
      page: 1,
      perPage,
      aiEnhanced: false,
      ai: aiStatus,
    });
  }

  let editions: StrapiEdition[] = [];
  try {
    const result = await fetchEditionsForSearch();
    if (result.errorStatus) {
      return NextResponse.json({ error: "Erreur serveur" }, { status: 502 });
    }
    editions = result.editions;
  } catch {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }

  const dateFromDate = dateFrom ? parseDateFilter(dateFrom) : null;
  const dateToDate = dateTo ? parseDateFilter(dateTo) : null;

  const filteredEditions = editions.filter((e) => {
    if (e.deletedAt) return false;
    if (editionType && e.type !== editionType) return false;
    if (editionId && e.documentId !== editionId) return false;
    if (dateFromDate || dateToDate) {
      const edDate = parseFrDateToIso(e.date);
      if (dateFromDate && edDate < dateFromDate) return false;
      if (dateToDate) {
        const end = new Date(dateToDate);
        end.setHours(23, 59, 59, 999);
        if (edDate > end) return false;
      }
    }
    return true;
  });

  const allResults: ScoredResult[] = [];

  for (const edition of filteredEditions) {
    const readerPages = normalizeReaderPages(edition.readerPages);
    const highlights = parseArticleHighlights(edition.articleHighlights);
    const coverUrl = edition.cover?.url ?? edition.coverUrl ?? "";
    const audioSegmentsText = Array.isArray(edition.audioSegments)
      ? edition.audioSegments
          .map((segment) => [segment.title, segment.section, segment.narration].filter(Boolean).join(" "))
          .filter((value) => value.trim().length > 0)
          .join("\n")
      : "";
    const editionExtra = [edition.summary, edition.audioNarration, audioSegmentsText]
      .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      .join("\n");

    if (highlights.length > 0) {
      for (const highlight of highlights) {
        const blob = [
          highlight.title,
          highlight.section,
          highlight.summary,
          highlight.keywords?.join(" "),
          editionExtra,
        ]
          .filter(Boolean)
          .join("\n");
        const score = scoreTextMatch(blob, q);
        if (score <= 0) continue;

        allResults.push({
          resultKey: `${edition.documentId}:h:${highlight.pageNumber}:${highlight.title.slice(0, 24)}`,
          editionId: edition.documentId,
          editionTitle: edition.title,
          editionDate: edition.date,
          editionType: edition.type,
          editionTypeLabel: edition.typeLabel ?? edition.type,
          editionCover: coverUrl,
          pageNumber: highlight.pageNumber,
          title: highlight.title,
          excerpt: buildSearchExcerpt(highlight.summary || highlight.title, q),
          section: highlight.section || "",
          score: score + 15,
        });
      }
    }

    if (readerPages.length === 0) continue;

    for (const page of readerPages) {
      const score = scorePageMatch(page, q, editionExtra);
      if (score <= 0) continue;

      const paragraphs = page.paragraphs?.length ? page.paragraphs : [page.text];
      const structuredText = page.searchText || page.articleSummary || page.text;

      allResults.push({
        resultKey: `${edition.documentId}:p:${page.pageNumber}`,
        editionId: edition.documentId,
        editionTitle: edition.title,
        editionDate: edition.date,
        editionType: edition.type,
        editionTypeLabel: edition.typeLabel ?? edition.type,
        editionCover: coverUrl,
        pageNumber: page.pageNumber,
        title: page.articleTitle || page.title || detectTitle(paragraphs),
        excerpt: buildSearchExcerpt(structuredText || buildPageSearchBlob(page), q),
        section: page.section || detectSection(paragraphs),
        score,
      });
    }
  }

  const deduped = new Map<string, ScoredResult>();
  for (const result of allResults) {
    const existing = deduped.get(result.resultKey);
    if (!existing || result.score > existing.score) {
      deduped.set(result.resultKey, result);
    }
  }

  let ranked = Array.from(deduped.values());
  let aiWarning: string | undefined;

  if (aiStatus.searchActive && ranked.length > 1) {
    const rerankPool = ranked
      .sort((a, b) => b.score - a.score)
      .slice(0, 40);
    const { scores: aiScores, error: rerankError } = await rerankSearchCandidates(
      q,
      rerankPool.map((r) => ({
        key: r.resultKey,
        title: r.title,
        section: r.section,
        excerpt: r.excerpt,
      }))
    );
    if (rerankError) {
      aiWarning = rerankError;
    }
    if (aiScores.size > 0) {
      ranked = ranked.map((r) => {
        const ai = aiScores.get(r.resultKey);
        return ai != null ? { ...r, score: r.score * 0.4 + ai * 0.6 } : r;
      });
    }
  } else if (aiStatus.searchEnabled && !aiStatus.apiKeyConfigured && ranked.length > 0) {
    aiWarning = aiStatus.message;
  }

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const dateA = parseFrDateToIso(a.editionDate).getTime();
    const dateB = parseFrDateToIso(b.editionDate).getTime();
    if (dateB !== dateA) return dateB - dateA;
    return a.pageNumber - b.pageNumber;
  });

  const total = ranked.length;
  const start = (pageParam - 1) * perPage;
  const pageResults = ranked.slice(start, start + perPage).map(({ resultKey: _rk, score: _s, ...rest }) => rest);

  const aiApplied = aiStatus.searchActive && !aiWarning && ranked.length > 0;

  return NextResponse.json({
    results: pageResults,
    total,
    page: pageParam,
    perPage,
    aiEnhanced: aiApplied,
    ai: aiStatus,
    aiWarning,
  });
}
