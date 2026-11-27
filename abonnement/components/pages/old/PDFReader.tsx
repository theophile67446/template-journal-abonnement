"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  DownloadCloud,
  GalleryThumbnails,
  Headphones,
  LoaderCircle,
  Maximize2,
  Minus,
  Pause,
  Plus,
  Layers,
  Search,
  ScrollText,
  Settings,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { ensureReaderGrant, readerFetch } from "@/lib/reader-fetch";

function pdfLoadErrorMessage(status: number): string | null {
  if (status === 401) return "SESSION_EXPIRED";
  if (status === 410) return "Cette édition a été retirée.";
  if (status === 404) return "Édition ou PDF introuvable.";
  if (status === 403) return "Cette édition n'est pas incluse dans votre abonnement.";
  return `Lecture impossible (${status}).`;
}
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { toast } from "sonner";
import EditionTocPanel from "@/components/EditionTocPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/AppContext";
import { useIsMobile } from "@/hooks/useMobile";
import { type EditionAudioSegment, type EditionReaderPage } from "@/lib/data";
import { buildPageSearchBlob, scorePageMatch } from "@/lib/edition-search-scoring";
import type { EditionToc } from "@/lib/edition-toc";
import { abortEditionPdfPrefetch, warmEditionPdfCache } from "@/lib/pdf-prefetch";
import { prefetchPdfHeadTail } from "@/lib/pdf-range-prefetch";
import {
  buildPdfDocumentOptions,
  getContinuousPageBuffer,
  getPdfInitialRenderPixelRatio,
  getPdfRenderPixelRatio,
  PDF_CACHE_NAME,
} from "@/lib/pdf-reader-config";
import {
  fetchServerProgress,
  loadReadingProgress,
  syncProgressToServer,
} from "@/lib/reading-progress";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type PdfTextItem = { str?: string; transform?: number[]; hasEOL?: boolean };
type PdfPageTextResult = { text: string; paragraphs: string[] };
type ReaderContentResponse = {
  pageCount: number;
  readerPages: EditionReaderPage[];
};
type EditionAudioResponse = {
  editionId: string;
  audioStatus: "missing" | "queued" | "generating" | "ready" | "failed";
  audioProvider?: "openai" | "browser";
  audioModel?: string;
  audioVoice?: string;
  audioUrl?: string;
  audioSegments: EditionAudioSegment[];
  audioNarration?: string;
  audioGeneratedAt?: string;
  audioError?: string;
};
type CachedReaderPagesPayload = {
  savedAt: number;
  readerPages: EditionReaderPage[];
};
type PdfDocumentHandle = {
  numPages: number;
  getPage: (n: number) => Promise<{
    getTextContent: () => Promise<{ items: PdfTextItem[] }>;
    getViewport: (o: { scale: number }) => { width: number; height: number };
  }>;
};

type ReadingMode = "thumbnails" | "continuous" | "book";
type ReadingTheme = "light" | "sepia" | "dark";

type SearchResult = {
  pageNumber: number;
  snippet: string;
  score: number;
};

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const READER_PAGES_CACHE_PREFIX = "ct.reader.pages.v1";

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function normalizeSearchValue(v: string) {
  return v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function getReaderPagesStorageKey(id: string) {
  return `${READER_PAGES_CACHE_PREFIX}:${id}`;
}

function loadCachedReaderPages(id: string): EditionReaderPage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getReaderPagesStorageKey(id));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CachedReaderPagesPayload;
    return Array.isArray(parsed.readerPages) ? parsed.readerPages : [];
  } catch {
    return [];
  }
}

function storeCachedReaderPages(id: string, pages: EditionReaderPage[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      getReaderPagesStorageKey(id),
      JSON.stringify({
        savedAt: Date.now(),
        readerPages: pages,
      } satisfies CachedReaderPagesPayload)
    );
  } catch {
    /* quota exceeded  ignore */
  }
}

function normalizePdfPageText(items: PdfTextItem[]): PdfPageTextResult {
  const lines: string[] = [];
  let cur = "";
  let curY: number | null = null;

  for (const item of items) {
    const v = item.str?.replace(/\s+/g, " ").trim();
    if (!v) continue;
    const ny =
      Array.isArray(item.transform) ? (item.transform[5] ?? null) : null;
    const lb =
      cur.length > 0 &&
      ((typeof ny === "number" &&
        typeof curY === "number" &&
        Math.abs(ny - curY) > 4) ||
        item.hasEOL === true);
    if (lb) {
      lines.push(cur.trim());
      cur = v;
    } else {
      cur = cur ? `${cur} ${v}` : v;
    }
    curY = typeof ny === "number" ? ny : curY;
    if (item.hasEOL && cur) {
      lines.push(cur.trim());
      cur = "";
      curY = null;
    }
  }
  if (cur) lines.push(cur.trim());

  const paragraphs: string[] = [];
  let p = "";
  for (const l of lines) {
    const t = l.trim();
    if (!t) continue;
    p = p ? `${p} ${t}` : t;
    if (/[.!?;:]$/.test(t) || p.length >= 420) {
      paragraphs.push(p);
      p = "";
    }
  }
  if (p) paragraphs.push(p);

  const safe = paragraphs.length > 0 ? paragraphs : lines.filter(Boolean);
  return { text: safe.join("\n\n"), paragraphs: safe };
}

function buildSnippet(text: string, query: string, maxLen = 160): string {
  const norm = normalizeSearchValue(text);
  const nq = normalizeSearchValue(query);
  const idx = norm.indexOf(nq);
  if (idx === -1) return text.slice(0, maxLen);
  const start = Math.max(0, idx - 40);
  const end = Math.min(text.length, idx + nq.length + 80);
  let snippet = text.slice(start, end).trim();
  if (start > 0) snippet = `...${snippet}`;
  if (end < text.length) snippet = `${snippet}...`;
  return snippet;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function PDFReader(
  { forcedEditionId }: { forcedEditionId?: string } = {}
) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    editions,
    readingEdition,
    setReadingEdition,
    currentSubscriberId,
    currentSubscriber,
    settings,
    logout,
  } = useApp();
  const isMobile = useIsMobile();

  /* --- State -------------------------------------------------------- */
  const [zoom, setZoom] = useState(100);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [numPages, setNumPages] = useState(0);
  const [readingMode, setReadingMode] = useState<ReadingMode>("thumbnails");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [grantChecking, setGrantChecking] = useState(false);
  const [grantReady, setGrantReady] = useState(false);
  const [grantAttempt, setGrantAttempt] = useState(0);
  const [documentLoaded, setDocumentLoaded] = useState(false);
  const [pdfDisplayUrl, setPdfDisplayUrl] = useState("");
  const [cacheWarmProgress, setCacheWarmProgress] = useState<number | null>(
    null
  );
  const [basePageSize, setBasePageSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [viewerSize, setViewerSize] = useState({ width: 0, height: 0 });
  const [readerPages, setReaderPages] = useState<EditionReaderPage[]>([]);

  // Search
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchDone, setSearchDone] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [editionToc, setEditionToc] = useState<EditionToc | null>(null);
  const [tocLoading, setTocLoading] = useState(false);
  const [flipAnim, setFlipAnim] = useState<'next' | 'prev' | null>(null);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [prefsMenuOpen, setPrefsMenuOpen] = useState(false);
  const [readingTheme, setReadingTheme] = useState<ReadingTheme>("light");

  // Audio / TTS
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [audioManifest, setAudioManifest] = useState<EditionAudioResponse | null>(null);
  const [audioManifestLoading, setAudioManifestLoading] = useState(false);
  const [audioManifestError, setAudioManifestError] = useState<string | null>(null);
  const [audioGenerating, setAudioGenerating] = useState(false);
  const serverAudioRef = useRef<HTMLAudioElement | null>(null);
  const serverAudioStoppedRef = useRef(false);
  const serverAudioPromiseRef = useRef<Promise<EditionAudioResponse | null> | null>(null);

  // Availability / Cache
  const [isPinned, setIsPinned] = useState(false);

  // Pinch-to-zoom
  const pinchStartDist = useRef<number | null>(null);
  const pinchStartZoom = useRef<number>(100);
  const pinchActiveRef = useRef(false);
  const lastPinchZoomRef = useRef<number>(100);
  const pinchRafRef = useRef<number | null>(null);
  const scrollLockRef = useRef(false);
  const scrollLockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* --- Refs --------------------------------------------------------- */
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const searchTaskRef = useRef(0);
  const scrollDrivenRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pdfDocTaskRef = useRef<ReturnType<typeof pdfjs.getDocument> | null>(
    null
  );
  const pdfDocPromiseRef = useRef<Promise<PdfDocumentHandle> | null>(null);
  const pdfObjectUrlRef = useRef<string | null>(null);
  const pdfSourceKindRef = useRef<"none" | "blob" | "stream">("none");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);
  const pageTextCache = useRef(new Map<number, PdfPageTextResult>());
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const prefsMenuRef = useRef<HTMLDivElement | null>(null);
  const readerPagesLoadRef = useRef<Promise<EditionReaderPage[]> | null>(null);

  /* --- Derived ------------------------------------------------------ */
  const effectiveEditionId = forcedEditionId ?? readingEdition;
  const edition = editions.find((e) => e.id === effectiveEditionId);
  const currentEdition =
    edition ??
    (effectiveEditionId
      ? {
        id: effectiveEditionId,
        title: "Edition numerique",
        date: "",
        type: "",
        typeLabel: "",
        status: "published" as const,
        cover: "",
        views: 0,
        pdfUrl: "",
        pages: 1,
      }
      : null);
  const editionId = currentEdition?.id ?? "";
  const isEditionRetired = Boolean(
    editions.find((entry) => entry.id === editionId)?.deletedAt
  );
  const securePdfUrl = useMemo(
    () => (editionId ? `/api/reader/editions/${editionId}` : ""),
    [editionId]
  );

  const watermarkLabel = useMemo(() => {
    const name = currentSubscriber?.name?.trim();
    return name ? `Propriete de ${name}` : "Propriete de l'abonne";
  }, [currentSubscriber?.name]);

  const editionAudioEnabled = Boolean(settings.editionAudioEnabled);

  const setPdfBlobUrl = useCallback((url: string | null) => {
    if (pdfObjectUrlRef.current && pdfObjectUrlRef.current !== url)
      URL.revokeObjectURL(pdfObjectUrlRef.current);
    pdfObjectUrlRef.current = url;
  }, []);

  const pdfUrl = grantReady ? pdfDisplayUrl || securePdfUrl : "";
  const pdfDocumentOptions = useMemo(() => buildPdfDocumentOptions(), []);
  const effectiveNumPages = numPages || currentEdition?.pages || 1;
  const isBookMode = readingMode === "book";
  const isContinuous = readingMode === "continuous";
  const showThumbnails = readingMode === "thumbnails";
  const pageStep = isBookMode ? 2 : 1;
  const secondPageNumber =
    isBookMode && page + 1 <= effectiveNumPages ? page + 1 : null;

  const activeZoomScale = useMemo(() => {
    if (
      !basePageSize ||
      viewerSize.width <= 0 ||
      viewerSize.height <= 0
    )
      return zoom / 100;
    const sideW = showThumbnails ? 148 : 0;
    const aw = Math.max(280, viewerSize.width - sideW - 80);
    const ah = Math.max(360, viewerSize.height - 120);
    const factor = isBookMode ? 2 : 1;
    const fitW = aw / (basePageSize.width * factor);
    const fitP = Math.min(
      aw / basePageSize.width,
      ah / basePageSize.height
    );
    const auto = Math.max(
      0.45,
      Math.min(2.4, isBookMode ? Math.min(fitW, fitP) : fitW)
    );
    return zoom === 100 ? auto : zoom / 100;
  }, [basePageSize, isBookMode, showThumbnails, viewerSize, zoom]);

  const renderPixelRatio = useMemo(() => {
    if (!documentLoaded) {
      return getPdfInitialRenderPixelRatio(isMobile);
    }
    return getPdfRenderPixelRatio({
      isMobile,
      zoomScale: activeZoomScale,
      profile: zoom > 110 ? "sharp" : "balanced",
    });
  }, [activeZoomScale, documentLoaded, isMobile, zoom]);
  const watermarkRepeatCount = isMobile ? 10 : 18;
  const displayedZoom = Math.round(activeZoomScale * 100);

  const audioIaBadge = useMemo(() => {
    const provider = audioManifest?.audioProvider === "openai" ? "OpenAI" : "Serveur";
    const model = audioManifest?.audioModel ?? "modèle inconnu";
    const voice = audioManifest?.audioVoice ?? "voix par défaut";

    if (isPlaying) {
      return {
        label: "Lecture IA active / AI audio active",
        detail: `${provider} • ${model} • ${voice}`,
        tone: "ready" as const,
      };
    }

    if (audioGenerating || audioManifestLoading || isSynthesizing) {
      return {
        label: "Préparation IA / AI preparing",
        detail: `${provider} • ${model}`,
        tone: "loading" as const,
      };
    }

    if (audioManifest?.audioStatus === "failed") {
      return {
        label: "IA indisponible / AI unavailable",
        detail: audioManifestError || audioManifest.audioError || "Erreur de génération audio",
        tone: "error" as const,
      };
    }

    if (audioManifest?.audioStatus === "ready") {
      return {
        label: "Audio IA prêt / AI audio ready",
        detail: `${provider} • ${model} • ${voice}`,
        tone: "ready" as const,
      };
    }

    return {
      label: "Audio IA non prêt / AI not ready",
      detail: "Clique sur lecture pour générer",
      tone: "idle" as const,
    };
  }, [
    audioGenerating,
    audioManifest,
    audioManifestError,
    audioManifestLoading,
    isPlaying,
    isSynthesizing,
  ]);

  const continuousWindow = useMemo(() => {
    if (!documentLoaded) {
      return { start: page, end: page };
    }
    const buffer = getContinuousPageBuffer(isMobile);
    return {
      start: Math.max(1, page - buffer),
      end: Math.min(effectiveNumPages, page + buffer),
    };
  }, [documentLoaded, effectiveNumPages, isMobile, page]);
  const continuousPlaceholder = useMemo(
    () => ({
      width: Math.round((basePageSize?.width ?? 720) * activeZoomScale),
      height: Math.round(
        (basePageSize?.height ?? 980) * activeZoomScale
      ),
    }),
    [activeZoomScale, basePageSize]
  );

  const thumbnailPages = useMemo(() => {
    if (!numPages) return [] as number[];
    const r = 8;
    const s = Math.max(1, page - r);
    const e = Math.min(numPages, page + r);
    const set = new Set<number>([1, numPages]);
    for (let i = s; i <= e; i++) set.add(i);
    return Array.from(set).sort((a, b) => a - b);
  }, [numPages, page]);

  /* --- Callbacks ---------------------------------------------------- */
  const resetPdfDoc = useCallback(() => {
    pdfDocTaskRef.current?.destroy?.();
    pdfDocTaskRef.current = null;
    pdfDocPromiseRef.current = null;
  }, []);

  const getPdfDoc = useCallback(async () => {
    if (!pdfUrl) throw new Error("Aucun PDF disponible.");
    if (!pdfDocPromiseRef.current) {
      const task = pdfjs.getDocument({
        url: pdfUrl,
        ...pdfDocumentOptions,
      });
      pdfDocTaskRef.current = task;
      pdfDocPromiseRef.current = task.promise as Promise<PdfDocumentHandle>;
    }
    return pdfDocPromiseRef.current;
  }, [pdfDocumentOptions, pdfUrl]);

  const extractPageText = useCallback(
    async (n: number) => {
      const cached = pageTextCache.current.get(n);
      if (cached) return cached;
      const doc = await getPdfDoc();
      const pg = await doc.getPage(n);
      const tc = await pg.getTextContent();
      const norm = normalizePdfPageText(tc.items);
      pageTextCache.current.set(n, norm);
      return norm;
    },
    [getPdfDoc]
  );

  const restoreProgress = useCallback(
    (total: number) => {
      const local = loadReadingProgress(currentSubscriberId, editionId);
      setPage((prev) => {
        const max = total || 1;
        const p = local && local <= max ? local : prev;
        const c = Math.min(Math.max(1, p), max);
        return isBookMode && c % 2 === 0 ? Math.max(1, c - 1) : c;
      });
      fetchServerProgress(currentSubscriberId, editionId)
        .then((srv) => {
          if (srv && srv > (local ?? 1)) {
            setPage((prev) => {
              const max = total || 1;
              const p = srv <= max ? srv : prev;
              const c = Math.min(Math.max(1, p), max);
              return isBookMode && c % 2 === 0 ? Math.max(1, c - 1) : c;
            });
          }
        })
        .catch(() => { });
    },
    [currentSubscriberId, editionId, isBookMode]
  );

  /* --- Navigation helpers ------------------------------------------- */
  function goToPrev() {
    if (isBookMode) {
      if (flipAnim || page <= 1) return;
      setFlipAnim('prev');
      return;
    }
    setPage((v) => Math.max(1, v - pageStep));
  }
  function goToNext() {
    if (isBookMode) {
      if (flipAnim || page >= effectiveNumPages) return;
      setFlipAnim('next');
      return;
    }
    setPage((v) => {
      const n = Math.min(effectiveNumPages, v + pageStep);
      return n;
    });
  }
  function onBookFlipEnd() {
    if (flipAnim === 'next') {
      setPage((v) => {
        const n = Math.min(effectiveNumPages, v + 2);
        return n % 2 === 0 ? Math.max(1, n - 1) : n;
      });
    } else if (flipAnim === 'prev') {
      setPage((v) => Math.max(1, v - 2));
    }
    setFlipAnim(null);
  }
  function goToPage(n: number, options?: { preservePlayback?: boolean }) {
    if (!options?.preservePlayback) {
      stopSpeaking();
    }
    setFlipAnim(null);
    let p = Math.min(effectiveNumPages, Math.max(1, n));
    if (isBookMode && p % 2 === 0) p = Math.max(1, p - 1);
    setPage(p);
    setPageInput(String(p));
  }

  /* --- Effects ------------------------------------------------------ */

  // Reset on edition change
  useEffect(() => {
    if (!editionId) return;
    resetPdfDoc();
    setPdfBlobUrl(null);
    setPdfDisplayUrl("");
    pdfSourceKindRef.current = "none";
    pdfDocRef.current = null;
    setPage(1);
    setNumPages(0);
    setLoadError(null);
    setGrantChecking(false);
    setGrantReady(false);
    setGrantAttempt(0);
    setDocumentLoaded(false);
    setCacheWarmProgress(null);
    setBasePageSize(null);
    setPageInput("1");
    setReaderPages([]);
    setSearchResults([]);
    setSearchDone(false);
    setSearchQuery("");
    setFlipAnim(null);
    setAudioManifest(null);
    setAudioManifestError(null);
    setAudioManifestLoading(false);
    setAudioGenerating(false);
    stopServerAudio();
    serverAudioPromiseRef.current = null;
    pageTextCache.current.clear();
    searchTaskRef.current += 1;
    readerPagesLoadRef.current = null;
  }, [editionId, resetPdfDoc, setPdfBlobUrl]);

  const loadReaderPages = useCallback(async (): Promise<EditionReaderPage[]> => {
    if (
      !editionId ||
      isEditionRetired ||
      loadError === "Cette édition a été retirée."
    ) {
      return [];
    }

    if (readerPages.length > 0) {
      return readerPages;
    }

    const cached = loadCachedReaderPages(editionId);
    if (cached.length > 0) {
      setReaderPages(cached);
      return cached;
    }

    if (readerPagesLoadRef.current) {
      return readerPagesLoadRef.current;
    }

    const loadPromise = (async () => {
      try {
        const response = await readerFetch(
          `/api/reader/editions/${editionId}/content`
        );
        if (!response.ok) {
          return [];
        }
        const data = (await response.json()) as ReaderContentResponse;
        const pages = Array.isArray(data.readerPages) ? data.readerPages : [];
        setReaderPages(pages);
        if (pages.length > 0) {
          storeCachedReaderPages(editionId, pages);
        }
        return pages;
      } catch {
        return [];
      } finally {
        readerPagesLoadRef.current = null;
      }
    })();

    readerPagesLoadRef.current = loadPromise;
    return loadPromise;
  }, [editionId, isEditionRetired, loadError, readerPages]);

  // Grant cookie avant le flux PDF (évite des Range parallèles sans cookie)
  useEffect(() => {
    if (!editionId || isEditionRetired) {
      setGrantChecking(false);
      setGrantReady(false);
      return;
    }

    let cancelled = false;
    setGrantChecking(true);
    setGrantReady(false);

    (async () => {
      const result = await ensureReaderGrant(editionId);
      if (cancelled) return;

      setGrantChecking(false);
      if (result.ok) {
        setGrantReady(true);
        return;
      }

      setGrantReady(false);
      setLoadError(result.error ?? "Impossible de vérifier l'accès.");
    })();

    return () => {
      cancelled = true;
    };
  }, [editionId, isEditionRetired, grantAttempt]);

  // Cleanup
  useEffect(
    () => () => {
      resetPdfDoc();
      setPdfBlobUrl(null);
    },
    [resetPdfDoc, setPdfBlobUrl]
  );

  // Source PDF : flux dès grant OK ; upgrade blob si cache
  useEffect(() => {
    if (!grantReady || !securePdfUrl || isEditionRetired) return;
    pdfSourceKindRef.current = "stream";
    setPdfDisplayUrl(securePdfUrl);
    prefetchPdfHeadTail(securePdfUrl, { credentials: "include" });
  }, [grantReady, isEditionRetired, securePdfUrl]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !editionId ||
      !grantReady ||
      !securePdfUrl ||
      typeof caches === "undefined" ||
      isEditionRetired
    )
      return;
    let cancelled = false;

    (async () => {
      try {
        const req = new Request(securePdfUrl, { method: "GET" });
        const cache = await caches.open(PDF_CACHE_NAME);
        const hit = await cache.match(req);
        if (cancelled || !hit?.ok) return;

        const blobUrl = URL.createObjectURL(await hit.blob());
        setPdfBlobUrl(blobUrl);
        setPdfDisplayUrl(blobUrl);
        pdfSourceKindRef.current = "blob";
      } catch {
        // flux déjà actif
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [editionId, grantReady, isEditionRetired, securePdfUrl, setPdfBlobUrl]);

  // Mise en cache hors ligne différée (30 s après chargement en flux)
  useEffect(() => {
    if (!documentLoaded || pdfSourceKindRef.current !== "stream" || !editionId)
      return;
    let cancelled = false;

    const startWarm = () => {
      if (cancelled) return;
      warmEditionPdfCache(editionId, (pct) => {
        if (!cancelled) setCacheWarmProgress(pct < 100 ? pct : null);
      });
    };

    const timeoutId = setTimeout(startWarm, 30_000);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      abortEditionPdfPrefetch(editionId);
    };
  }, [documentLoaded, editionId]);

  // Responsive mode - set initial mode only, don't keep forcing
  useEffect(() => {
    if (typeof window === "undefined") return;
    const isMobileView = window.matchMedia("(max-width: 1023px)").matches;
    if (isMobileView) {
      setReadingMode("continuous");
      setZoom(100);
    }
    // Only run once on mount — don't re-force on resize
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Continuous scroll -> page sync
  useEffect(() => {
    if (!isContinuous || loadError) return;
    const vp = viewportRef.current;
    if (!vp) return;
    const els = Array.from(
      vp.querySelectorAll<HTMLElement>("[data-reader-page]")
    );
    if (!els.length) return;
    let raf: number | null = null;
    let userScrolling = false;
    let scrollTimer: ReturnType<typeof setTimeout> | null = null;

    // Detect active user scrolling to avoid fighting
    const onScroll = () => {
      userScrolling = true;
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => { userScrolling = false; }, 200);
    };
    vp.addEventListener("scroll", onScroll, { passive: true });

    const obs = new IntersectionObserver(
      (entries) => {
        // Skip page sync if pinch-to-zoom is active or scroll is locked
        if (scrollLockRef.current || pinchActiveRef.current) return;
        let best: { page: number; ratio: number } | null = null;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const pn = Number(
            (e.target as HTMLElement).dataset.readerPage ?? 0
          );
          if (pn && (!best || e.intersectionRatio > best.ratio))
            best = { page: pn, ratio: e.intersectionRatio };
        }
        if (!best) return;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          scrollDrivenRef.current = true;
          setPage((p) =>
            p === best?.page ? p : best?.page ?? p
          );
        });
      },
      { root: vp, threshold: [0.25, 0.5, 0.75] }
    );
    for (const el of els) obs.observe(el);
    return () => {
      obs.disconnect();
      vp.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
      if (scrollTimer) clearTimeout(scrollTimer);
    };
  }, [isContinuous, loadError, numPages]);

  // Page change -> scroll in continuous mode (only for programmatic page changes)
  useEffect(() => {
    if (!isContinuous || loadError) return;
    if (scrollDrivenRef.current) {
      scrollDrivenRef.current = false;
      return;
    }
    const vp = viewportRef.current;
    if (!vp) return;
    const target = vp.querySelector<HTMLElement>(
      `[data-reader-page="${page}"]`
    );
    if (target)
      vp.scrollTo({
        top: Math.max(0, target.offsetTop - 10),
        behavior: "smooth",
      });
  }, [isContinuous, loadError, page]);

  // Sync page input
  useEffect(() => {
    setPageInput(String(page));
  }, [page]);

  // Save progress
  useEffect(() => {
    if (editionId)
      syncProgressToServer(currentSubscriberId, editionId, page);
  }, [currentSubscriberId, editionId, page]);

  // Viewer size
  useEffect(() => {
    if (
      !viewportRef.current ||
      typeof ResizeObserver === "undefined"
    )
      return;
    const obs = new ResizeObserver((entries) => {
      const e = entries[0];
      if (e)
        setViewerSize({
          width: e.contentRect.width,
          height: e.contentRect.height,
        });
    });
    obs.observe(viewportRef.current);
    return () => obs.disconnect();
  }, []);

  // Keyboard
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (searchOpen) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goToNext();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToPrev();
      }
      if (e.key === "Escape" && document.fullscreenElement)
        document.exitFullscreen().catch(() => { });
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setZoom((v) => Math.min(250, v + 10));
      }
      if (e.key === "-") {
        e.preventDefault();
        setZoom((v) => Math.max(40, v - 10));
      }
      if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggleFullscreen();
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        ["c", "p", "s", "u", "x"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        toast.info(
          "Action desactivee en mode lecture securisee."
        );
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchOpen, effectiveNumPages, pageStep, isBookMode]);

  // Close mode dropdown on outside click
  useEffect(() => {
    if (!modeMenuOpen) return;
    const close = () => setModeMenuOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [modeMenuOpen]);

  // Close preferences menu on outside click or Escape
  useEffect(() => {
    if (!prefsMenuOpen) return;

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (prefsMenuRef.current?.contains(target)) return;
      setPrefsMenuOpen(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPrefsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [prefsMenuOpen]);

  // Loading timeout
  useEffect(() => {
    if (!editionId || documentLoaded || loadError) return;
    const t = setTimeout(
      () =>
        setLoadError(
          "Le chargement du PDF prend trop de temps. Reessayez dans quelques secondes."
        ),
      60000
    );
    return () => clearTimeout(t);
  }, [documentLoaded, editionId, loadError]);

  // Check if pinned
  useEffect(() => {
    if (typeof window === "undefined" || !editionId || typeof caches === "undefined") return;
    caches.open(PDF_CACHE_NAME).then(async (cache) => {
      const hit = await cache.match(new Request(securePdfUrl));
      setIsPinned(!!hit?.ok);
    });
  }, [editionId, securePdfUrl]);

  // Édition en corbeille : ne pas appeler content/toc/PDF
  useEffect(() => {
    if (!editionId) return;
    if (isEditionRetired) {
      setLoadError("Cette édition a été retirée.");
      setDocumentLoaded(false);
    }
  }, [editionId, isEditionRetired]);

  useEffect(() => {
    if (
      !searchOpen ||
      !editionId ||
      isEditionRetired ||
      loadError === "Cette édition a été retirée."
    )
      return;
    void loadReaderPages();
  }, [searchOpen, editionId, isEditionRetired, loadError, loadReaderPages]);

  useEffect(() => {
    if (
      !tocOpen ||
      !settings.enableStructuredView ||
      !editionId ||
      isEditionRetired ||
      loadError === "Cette édition a été retirée."
    )
      return;
    void loadReaderPages();
  }, [
    tocOpen,
    settings.enableStructuredView,
    editionId,
    isEditionRetired,
    loadError,
    loadReaderPages,
  ]);

  useEffect(() => {
    if (
      !editionId ||
      !settings.enableStructuredView ||
      !tocOpen ||
      isEditionRetired ||
      loadError === "Cette édition a été retirée."
    )
      return;
    let cancelled = false;
    setTocLoading(true);
    readerFetch(`/api/reader/editions/${editionId}/toc`)
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<{ toc?: EditionToc }>;
      })
      .then((data) => {
        if (!cancelled && data.toc) setEditionToc(data.toc);
      })
      .catch(() => {
        if (!cancelled) setEditionToc(null);
      })
      .finally(() => {
        if (!cancelled) setTocLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [editionId, isEditionRetired, loadError, settings.enableStructuredView, tocOpen]);

  useEffect(() => {
    const raw = searchParams.get("page");
    if (!raw) return;
    const n = parseInt(raw, 10);
    if (Number.isFinite(n) && n >= 1) {
      setPage(n);
      setPageInput(String(n));
    }
  }, [searchParams, editionId]);

  // Focus search input when dialog opens
  useEffect(() => {
    if (searchOpen)
      setTimeout(() => searchInputRef.current?.focus(), 100);
  }, [searchOpen]);

  /* --- Handlers ----------------------------------------------------- */

  function toggleFullscreen() {
    const t = containerRef.current;
    if (!t) return;
    if (!document.fullscreenElement)
      t
        .requestFullscreen()
        .catch(() =>
          toast.info("Plein ecran indisponible.")
        );
    else document.exitFullscreen().catch(() => { });
  }

  function handleTouchStart(e: React.TouchEvent) {
    if (e.touches.length === 2) {
      const dx = e.touches[1].clientX - e.touches[0].clientX;
      const dy = e.touches[1].clientY - e.touches[0].clientY;
      pinchStartDist.current = Math.hypot(dx, dy);
      pinchStartZoom.current = zoom;
      pinchActiveRef.current = true;
      lastPinchZoomRef.current = zoom;
      touchStartRef.current = null;
      // Lock scroll sync during pinch
      scrollLockRef.current = true;
      return;
    }
    pinchStartDist.current = null;
    pinchActiveRef.current = false;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  }
  function handleTouchMove(e: React.TouchEvent) {
    if (e.touches.length === 2 && pinchStartDist.current) {
      // Prevent default browser zoom/scroll during pinch
      e.preventDefault();
      const dx = e.touches[1].clientX - e.touches[0].clientX;
      const dy = e.touches[1].clientY - e.touches[0].clientY;
      const dist = Math.hypot(dx, dy);
      const scale = dist / pinchStartDist.current;
      const next = Math.round(Math.min(250, Math.max(40, pinchStartZoom.current * scale)));
      // Throttle via rAF to avoid render hammering
      if (Math.abs(next - lastPinchZoomRef.current) < 3) return;
      lastPinchZoomRef.current = next;
      if (pinchRafRef.current) cancelAnimationFrame(pinchRafRef.current);
      pinchRafRef.current = requestAnimationFrame(() => {
        setZoom(next);
        pinchRafRef.current = null;
      });
    }
  }
  function handleTouchEnd(e: React.TouchEvent) {
    if (pinchActiveRef.current) {
      pinchActiveRef.current = false;
      pinchStartDist.current = null;
      // Keep scroll locked briefly after pinch to prevent page jump
      if (scrollLockTimerRef.current) clearTimeout(scrollLockTimerRef.current);
      scrollLockTimerRef.current = setTimeout(() => {
        scrollLockRef.current = false;
      }, 400);
      return;
    }
    if (!touchStartRef.current) return;
    const dx =
      e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy =
      e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    // Require strong horizontal swipe: min 80px, mostly horizontal
    if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 2)
      return;
    if (dx < 0) goToNext();
    else goToPrev();
  }

  function handleExitReader() {
    setReadingEdition(null);
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/espace-abonne/kiosque");
  }

  function handlePageInputSubmit(e: React.FormEvent) {
    e.preventDefault();
    const n = parseInt(pageInput, 10);
    if (Number.isFinite(n)) goToPage(n);
    else setPageInput(String(page));
  }

  function switchMode(mode: ReadingMode) {
    setReadingMode(mode);
    if (mode === "book" && page % 2 === 0)
      setPage(Math.max(1, page - 1));
    setZoom(100);
  }

  /* --- TTS Core ----------------------------------------------------- */

  function stopServerAudio() {
    serverAudioStoppedRef.current = true;
    const audio = serverAudioRef.current;
    if (audio) {
      audio.pause();
      audio.src = "";
      audio.load();
    }
    serverAudioRef.current = null;
  }

  function stopSpeaking() {
    stopServerAudio();
    setIsPlaying(false);
    setIsSynthesizing(false);
    setAudioGenerating(false);
  }

  function getServerAudioStartIndex(manifest: EditionAudioResponse, targetPage: number) {
    const directMatch = manifest.audioSegments.findIndex((segment) =>
      Array.isArray(segment.pageNumbers) && segment.pageNumbers.includes(targetPage)
    );
    if (directMatch >= 0) {
      return directMatch;
    }

    const approximateMatch = manifest.audioSegments.findIndex((segment) =>
      Array.isArray(segment.pageNumbers) && segment.pageNumbers.some((value) => value <= targetPage)
    );

    return approximateMatch >= 0 ? approximateMatch : 0;
  }

  function playServerAudioSequence(manifest: EditionAudioResponse, startIndex: number) {
    if (serverAudioStoppedRef.current || startIndex >= manifest.audioSegments.length) {
      setIsPlaying(false);
      setIsSynthesizing(false);
      setAudioGenerating(false);
      return;
    }

    const segment = manifest.audioSegments[startIndex];
    const audioUrl = segment.audioUrl || manifest.audioUrl;

    if (!audioUrl) {
      playServerAudioSequence(manifest, startIndex + 1);
      return;
    }

    const audio = new Audio(audioUrl);
    audio.preload = "auto";
    serverAudioRef.current = audio;

    audio.onplay = () => {
      setIsPlaying(true);
      setIsSynthesizing(false);
      setAudioGenerating(false);
    };
    audio.onended = () => {
      if (serverAudioStoppedRef.current) return;
      playServerAudioSequence(manifest, startIndex + 1);
    };
    audio.onerror = () => {
      if (serverAudioStoppedRef.current) return;
      playServerAudioSequence(manifest, startIndex + 1);
    };

    audio.play().catch(() => {
      if (serverAudioStoppedRef.current) return;
      playServerAudioSequence(manifest, startIndex + 1);
    });
  }

  const loadAudioManifest = useCallback(async () => {
    if (!editionId || !editionAudioEnabled) return null;
    if (serverAudioPromiseRef.current) return serverAudioPromiseRef.current;

    setAudioManifestLoading(true);
    setAudioManifestError(null);
    const request = (async () => {
      try {
        const response = await readerFetch(`/api/reader/editions/${editionId}/audio`, {
          method: "GET",
        });
        const payload = (await response.json().catch(() => null)) as
          | (EditionAudioResponse & { error?: string })
          | null;

        if (!response.ok) {
          const message =
            payload && typeof payload.error === "string"
              ? payload.error
              : "Impossible de charger l'audio IA.";
          setAudioManifestError(message);
          setAudioManifest(null);
          return null;
        }

        const normalized: EditionAudioResponse = {
          editionId: payload?.editionId ?? editionId,
          audioStatus: payload?.audioStatus ?? "missing",
          audioProvider: payload?.audioProvider,
          audioModel: payload?.audioModel,
          audioVoice: payload?.audioVoice,
          audioUrl: payload?.audioUrl,
          audioSegments: Array.isArray(payload?.audioSegments) ? payload!.audioSegments : [],
          audioNarration: payload?.audioNarration,
          audioGeneratedAt: payload?.audioGeneratedAt,
          audioError: payload?.audioError,
        };
        setAudioManifest(normalized);
        return normalized;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Impossible de charger l'audio IA.";
        setAudioManifestError(message);
        setAudioManifest(null);
        return null;
      } finally {
        setAudioManifestLoading(false);
        serverAudioPromiseRef.current = null;
      }
    })();

    serverAudioPromiseRef.current = request;
    return request;
  }, [editionId, editionAudioEnabled]);

  const ensureAudioManifest = useCallback(
    async (force = false) => {
      if (!editionId || !editionAudioEnabled) return null;
      setAudioGenerating(true);
      setAudioManifestError(null);

      try {
        const response = await readerFetch(`/api/reader/editions/${editionId}/audio`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ force }),
        });
        const payload = (await response.json().catch(() => null)) as
          | (EditionAudioResponse & { error?: string })
          | null;
        if (!response.ok) {
          throw new Error((payload && payload.error) || "La génération audio a échoué.");
        }

        const normalized: EditionAudioResponse = {
          editionId: payload?.editionId ?? editionId,
          audioStatus: payload?.audioStatus ?? "missing",
          audioProvider: payload?.audioProvider,
          audioModel: payload?.audioModel,
          audioVoice: payload?.audioVoice,
          audioUrl: payload?.audioUrl,
          audioSegments: Array.isArray(payload?.audioSegments) ? payload!.audioSegments : [],
          audioNarration: payload?.audioNarration,
          audioGeneratedAt: payload?.audioGeneratedAt,
          audioError: payload?.audioError,
        };

        setAudioManifest(normalized);
        return normalized;
      } catch (error) {
        const message = error instanceof Error ? error.message : "La génération audio a échoué.";
        setAudioManifestError(message);
        return null;
      } finally {
        setAudioGenerating(false);
      }
    },
    [editionId, editionAudioEnabled]
  );

  useEffect(() => {
    if (editionAudioEnabled) return;
    stopServerAudio();
    setIsPlaying(false);
    setIsSynthesizing(false);
    setAudioManifest(null);
    setAudioManifestError(null);
    setAudioGenerating(false);
    setAudioManifestLoading(false);
  }, [editionAudioEnabled]);

  async function speakCurrentPage(
    targetPage?: number
  ) {
    if (!editionAudioEnabled) {
      return;
    }

    if (typeof window === "undefined") {
      toast.error("La lecture audio n'est pas disponible dans cet environnement.");
      return;
    }

    if (isPlaying) {
      stopSpeaking();
      return;
    }

    serverAudioStoppedRef.current = false;
    setIsSynthesizing(true);

    try {
      const pg = targetPage ?? page;
      const manifest = audioManifest ?? (await loadAudioManifest());

      if (manifest?.audioStatus === "ready" && Array.isArray(manifest.audioSegments) && manifest.audioSegments.length > 0) {
        stopSpeaking();
        serverAudioStoppedRef.current = false;
        setAudioGenerating(false);
        setIsSynthesizing(false);
        setIsPlaying(true);
        const startIndex = getServerAudioStartIndex(manifest, pg);
        playServerAudioSequence(manifest, startIndex);
        return;
      }

      const generated = await ensureAudioManifest();
      if (generated?.audioStatus === "ready" && generated.audioSegments.length > 0) {
        stopSpeaking();
        serverAudioStoppedRef.current = false;
        setAudioGenerating(false);
        setIsSynthesizing(false);
        const startIndex = getServerAudioStartIndex(generated, pg);
        playServerAudioSequence(generated, startIndex);
        return;
      }

      setIsSynthesizing(false);
      const reason = audioManifestError || audioManifest?.audioError;
      toast.error(
        reason
          ? `Lecture IA indisponible: ${reason}`
          : "Lecture IA indisponible pour cette édition. Générez d'abord l'audio IA."
      );
      return;
    } catch {
      setIsSynthesizing(false);
      toast.error("Impossible de lancer la lecture audio IA.");
    }
  }

  // Stop TTS on page change (unless auto-advancing)
  useEffect(() => {
    return () => {
      stopServerAudio();
    };
  }, []);

  /* --- Availability ------------------------------------------------ */

  async function handlePinOffline() {
    if (typeof window === "undefined" || typeof caches === "undefined" || !securePdfUrl) return;

    if (isPinned) {
      toast.info("Cette édition est déjà optimisée pour la lecture hors-ligne.");
      return;
    }

    const t = toast.loading("Optimisation de la disponibilité...");
    try {
      const fresh = await readerFetch(securePdfUrl);
      if (!fresh.ok) throw new Error();

      const cache = await caches.open(PDF_CACHE_NAME);
      await cache.put(new Request(securePdfUrl), fresh);

      setIsPinned(true);
      toast.success("Édition disponible hors-ligne.", { id: t });
    } catch {
      toast.error("Échec de l'optimisation. Vérifiez votre connexion.", { id: t });
    }
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const nq = normalizeSearchValue(searchQuery);
    if (!nq) {
      setSearchResults([]);
      setSearchDone(true);
      return;
    }
    const taskId = ++searchTaskRef.current;
    setSearching(true);
    setSearchDone(false);
    try {
      const results: SearchResult[] = [];
      let pages = readerPages;
      if (pages.length === 0) {
        pages = await loadReaderPages();
      }

      if (pages.length > 0) {
        for (const entry of pages) {
          if (searchTaskRef.current !== taskId) return;
          const score = scorePageMatch(entry, searchQuery);
          if (score > 0) {
            results.push({
              pageNumber: entry.pageNumber,
              snippet: buildSnippet(
                entry.searchText || buildPageSearchBlob(entry) || entry.text || "",
                searchQuery
              ),
              score,
            });
          }
        }
        results.sort((a, b) => b.score - a.score);
      } else {
        const doc = await getPdfDoc();
        for (let i = 1; i <= doc.numPages; i++) {
          if (searchTaskRef.current !== taskId) return;
          const pt = await extractPageText(i);
          const score = scorePageMatch(
            { pageNumber: i, text: pt.text, paragraphs: pt.paragraphs },
            searchQuery
          );
          if (score > 0) {
            results.push({
              pageNumber: i,
              snippet: buildSnippet(pt.text, searchQuery),
              score,
            });
          }
        }
        results.sort((a, b) => b.score - a.score);
      }

      if (searchTaskRef.current !== taskId) return;
      setSearchResults(results);
      setSearchDone(true);
      if (results.length === 0)
        toast.info("Aucun resultat pour cette recherche.");
    } catch {
      setSearchResults([]);
      setSearchDone(true);
      toast.error("Erreur lors de la recherche.");
    } finally {
      if (searchTaskRef.current === taskId) setSearching(false);
    }
  }

  function goToSearchResult(r: SearchResult) {
    goToPage(r.pageNumber);
    setSearchOpen(false);
  }

  function highlightSnippet(snippet: string, query: string) {
    const nq = normalizeSearchValue(query);
    if (!nq) return snippet;
    const parts: { text: string; highlight: boolean }[] = [];
    const normSnippet = normalizeSearchValue(snippet);
    let cursor = 0;
    let searchFrom = 0;
    while (searchFrom < normSnippet.length) {
      const idx = normSnippet.indexOf(nq, searchFrom);
      if (idx === -1) break;
      if (idx > cursor)
        parts.push({
          text: snippet.slice(cursor, idx),
          highlight: false,
        });
      parts.push({
        text: snippet.slice(idx, idx + nq.length),
        highlight: true,
      });
      cursor = idx + nq.length;
      searchFrom = cursor;
    }
    if (cursor < snippet.length)
      parts.push({
        text: snippet.slice(cursor),
        highlight: false,
      });
    if (parts.length === 0) return snippet;
    return parts.map((p, i) =>
      p.highlight ? (
        <mark
          key={i}
          className="rounded bg-ct-gold/40 px-0.5 text-foreground"
        >
          {p.text}
        </mark>
      ) : (
        p.text
      )
    );
  }

  /* --- Guard -------------------------------------------------------- */
  if (!currentEdition) return null;

  /* --- Mode labels -------------------------------------------------- */
  const modes: {
    key: ReadingMode;
    label: string;
    icon: React.ReactNode;
    mobileLabel: string;
  }[] = [
      {
        key: "thumbnails",
        label: "Miniatures",
        icon: <GalleryThumbnails className="h-4 w-4" />,
        mobileLabel: "Mini",
      },
      {
        key: "continuous",
        label: "Continu",
        icon: <ScrollText className="h-4 w-4" />,
        mobileLabel: "Continu",
      },
      {
        key: "book",
        label: "Livre",
        icon: <BookOpen className="h-4 w-4" />,
        mobileLabel: "Livre",
      },
    ];

  /* ================================================================== */
  /*  RENDER                                                             */
  /* ================================================================== */

  return (
    <div
      ref={containerRef}
      className={`pdf-reader-root flex h-screen flex-col select-none transition-colors duration-500 ${readingTheme === "dark" ? "bg-[#060a11]" :
        readingTheme === "sepia" ? "bg-[#f4ecd8]" : "bg-[#f8f9fa]"
        }`}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* 3D Book flip animations + Mobile stability */}
      <style>{`
        @keyframes flipNextPage {
          0%   { transform: rotateY(0deg); }
          50%  { transform: rotateY(-90deg); box-shadow: -12px 0 25px rgba(0,0,0,0.25); }
          100% { transform: rotateY(-180deg); }
        }
        @keyframes flipPrevPage {
          0%   { transform: rotateY(0deg); }
          50%  { transform: rotateY(90deg); box-shadow: 12px 0 25px rgba(0,0,0,0.25); }
          100% { transform: rotateY(180deg); }
        }
        /* Prevent mobile browser pull-to-refresh and overscroll bounce */
        .pdf-reader-root {
          overscroll-behavior: none;
          -webkit-overflow-scrolling: touch;
          overflow: hidden;
        }
        /* Prevent mobile safari zoom on double-tap */
        .pdf-reader-root * {
          touch-action: manipulation;
        }
        /* Stabilize PDF pages during zoom transitions */
        .react-pdf__Page {
          will-change: auto;
          contain: layout style;
        }
        .react-pdf__Page__canvas {
          image-rendering: auto;
        }
      `}</style>

      {/* ============================================================ */}
      {/*  HEADER                                                       */}
      {/* ============================================================ */}
      <header className={`z-30 shrink-0 border-b px-2 py-2 backdrop-blur-md sm:px-4 transition-colors duration-500 ${readingTheme === 'dark' ? 'border-slate-700/60 bg-slate-900/90' :
        readingTheme === 'sepia' ? 'border-[#e2d6b5]/60 bg-[#f4ecd8]/90' : 'border-slate-200/60 bg-white/90'
        }`}>
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* Back */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleExitReader}
            className={`h-9 shrink-0 gap-1 rounded-full border px-2 sm:px-3 ${readingTheme === 'dark' ? 'border-slate-700/70 text-slate-200 hover:bg-slate-800' :
              'border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Retour</span>
          </Button>

          <div className="mr-auto min-w-0 px-1">
            <div className={`truncate text-xs font-bold sm:text-sm ${readingTheme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              {currentEdition.title.replace(/^Cameroon\s+Tribune/i, "CT")}
            </div>
            <div className={`flex items-center gap-1.5 truncate text-[9px] sm:text-[11px] ${readingTheme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              <span className="font-mono">{currentEdition.date}</span>
              <span className="text-emerald-500/70">&bull;</span>
              <span className="truncate font-medium uppercase tracking-wider">{watermarkLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {editionAudioEnabled && (
            <div
              className={`mr-2 hidden max-w-[320px] rounded-full border px-3 py-1.5 text-[10px] leading-tight sm:block ${audioIaBadge.tone === "ready"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700"
                : audioIaBadge.tone === "loading"
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-700"
                  : audioIaBadge.tone === "error"
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-700"
                    : readingTheme === 'dark'
                      ? "border-slate-700/70 bg-slate-800/70 text-slate-300"
                      : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              title={audioIaBadge.detail}
            >
              <div className="truncate font-semibold uppercase tracking-wider">{audioIaBadge.label}</div>
              <div className="truncate opacity-85">{audioIaBadge.detail}</div>
            </div>
            )}
            {/* Desktop Only: Search & Zoom */}
            <div className="hidden lg:flex items-center gap-1 mr-2">
              {settings.enableStructuredView && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setTocOpen((v) => !v)}
                  disabled={tocLoading}
                  title="Sommaire"
                  className={`h-9 w-9 p-0 rounded-full border ${tocOpen
                    ? "border-ct-green bg-ct-green/10 text-ct-green"
                    : readingTheme === "dark"
                      ? "border-slate-700/70 text-slate-300"
                      : "border-slate-200 text-slate-600"
                    }`}
                >
                  {tocLoading ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Layers className="h-4 w-4" />
                  )}
                </Button>
              )}
              {settings.enableAdvancedSearch && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSearchOpen(true)}
                  className={`h-9 w-9 p-0 rounded-full border ${readingTheme === 'dark' ? 'border-slate-700/70 text-slate-300' : 'border-slate-200 text-slate-600'}`}
                >
                  <Search className="h-4 w-4" />
                </Button>
              )}
              <div className="flex items-center gap-0.5 rounded-lg border border-slate-700/30 bg-black/5 p-0.5">
                <Button variant="ghost" size="sm" onClick={() => setZoom(v => Math.max(40, v - 10))} className="h-7 w-7 p-0"><Minus className="h-3 w-3" /></Button>
                <span className="w-10 text-center text-[10px] tabular-nums font-bold">{displayedZoom}%</span>
                <Button variant="ghost" size="sm" onClick={() => setZoom(v => Math.min(250, v + 10))} className="h-7 w-7 p-0"><Plus className="h-3 w-3" /></Button>
              </div>
            </div>

            {editionAudioEnabled && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => speakCurrentPage()}
              disabled={isSynthesizing}
              className={`h-9 w-9 p-0 shrink-0 rounded-full border transition-all ${isPlaying
                ? "border-ct-gold bg-ct-gold/10 text-ct-gold"
                : readingTheme === 'dark' ? "border-slate-700/70 text-slate-300" : "border-slate-200 text-slate-600"
                }`}
            >
              {isSynthesizing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : isPlaying ? <Pause className="h-4 w-4" /> : <Headphones className="h-4 w-4" />}
            </Button>
            )}

            {/* Preferences / Settings - Mobile menu */}
            <div ref={prefsMenuRef} className="relative">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPrefsMenuOpen(!prefsMenuOpen)}
                className={`h-9 w-9 p-0 rounded-full border ${prefsMenuOpen
                  ? "bg-ct-green text-white border-ct-green"
                  : readingTheme === 'dark' ? "border-slate-700/70 text-slate-300" : "border-slate-200 text-slate-600"
                  }`}
              >
                <Settings className="h-4 w-4" />
              </Button>

              {prefsMenuOpen && (
                <div className={`absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border shadow-2xl animate-in fade-in zoom-in-95 duration-200 ${readingTheme === 'dark' ? "bg-slate-900 border-slate-700" : "bg-white border-slate-200"
                  }`}>
                  <div className="p-4 space-y-4">
                    {/* Mode Selection */}
                    <div>
                      <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Mode de lecture</div>
                      <div className="grid grid-cols-3 gap-1 px-0.5">
                        {modes.map((m) => (
                          <button
                            key={m.key}
                            onClick={() => { switchMode(m.key); setPrefsMenuOpen(false); }}
                            className={`flex flex-col items-center gap-1 rounded-lg py-2 transition-all ${readingMode === m.key
                              ? "bg-ct-green text-white"
                              : readingTheme === 'dark' ? "hover:bg-slate-800 text-slate-400" : "hover:bg-slate-100 text-slate-600"
                              }`}
                          >
                            {m.icon}
                            <span className="text-[10px] font-medium">{m.mobileLabel}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Theme Selection */}
                    <div>
                      <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Thème visuel</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {([
                          { key: "light" as ReadingTheme, label: "Clair", bg: "bg-white", border: "border-slate-200", text: "text-slate-700", preview: "bg-white", previewLine: "bg-slate-300" },
                          { key: "sepia" as ReadingTheme, label: "Sépia", bg: "bg-[#f4ecd8]", border: "border-[#d4c4a0]", text: "text-[#5d4e37]", preview: "bg-[#f4ecd8]", previewLine: "bg-[#c4b48a]" },
                          { key: "dark" as ReadingTheme, label: "Sombre", bg: "bg-[#1a1f2e]", border: "border-slate-600", text: "text-slate-300", preview: "bg-[#1a1f2e]", previewLine: "bg-slate-500" },
                        ]).map((t) => (
                          <button
                            key={t.key}
                            onClick={() => setReadingTheme(t.key)}
                            className={`relative flex flex-col items-center gap-1.5 rounded-xl p-2 transition-all ${readingTheme === t.key
                              ? "ring-2 ring-ct-green ring-offset-1 ring-offset-background shadow-md"
                              : "hover:opacity-80"
                              }`}
                          >
                            {/* Mini page preview */}
                            <div className={`w-full aspect-[3/4] rounded-lg ${t.bg} ${t.border} border shadow-sm flex flex-col items-center justify-center gap-1 p-1.5`}>
                              <div className={`h-1 w-[80%] rounded-full ${t.previewLine}`} />
                              <div className={`h-1 w-[60%] rounded-full ${t.previewLine} opacity-60`} />
                              <div className={`h-1 w-[70%] rounded-full ${t.previewLine} opacity-40`} />
                            </div>
                            <span className={`text-[10px] font-semibold ${readingTheme === t.key ? "text-ct-green" : "text-muted-foreground"}`}>{t.label}</span>
                            {readingTheme === t.key && (
                              <div className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-ct-green flex items-center justify-center">
                                <CheckCircle2 className="h-3 w-3 text-white" />
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Availability */}
                    <div className="pt-2 border-t border-border/50 space-y-3">
                      {editionAudioEnabled && (
                      <div>
                        <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Lecture audio</div>
                        <div className="space-y-2.5">
                          <div className={`rounded-lg border px-2 py-1.5 text-[10px] ${readingTheme === 'dark' ? 'border-slate-700 bg-slate-900/60 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                            <div className="font-semibold uppercase tracking-wider">Mode audio</div>
                            <div className="mt-1 text-[9px] opacity-90">
                              Lecture IA serveur uniquement (fallback navigateur désactivé)
                            </div>
                          </div>
                          <div className={`rounded-lg border px-2 py-1.5 text-[10px] ${readingTheme === 'dark' ? 'border-slate-700 bg-slate-900/60 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold uppercase tracking-wider">Audio IA</span>
                              <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest ${audioManifest?.audioStatus === 'ready'
                                ? 'bg-emerald-500/15 text-emerald-600'
                                : audioGenerating
                                  ? 'bg-amber-500/15 text-amber-600'
                                  : 'bg-slate-500/10 text-slate-500'
                                }`}>
                                {audioManifest?.audioStatus === 'ready'
                                  ? `Prêt${audioManifest.audioSegments.length ? ` • ${audioManifest.audioSegments.length} segments` : ""}`
                                  : audioGenerating
                                    ? "Génération"
                                    : audioManifestLoading
                                      ? "Chargement"
                                      : "Non prêt"}
                              </span>
                            </div>
                            {audioManifestError ? (
                              <div className="mt-1 text-[9px] text-rose-500">{audioManifestError}</div>
                            ) : audioManifest?.audioProvider ? (
                              <div className="mt-1 text-[9px] opacity-80">
                                {audioManifest.audioProvider === "openai"
                                  ? "Voix IA OpenAI activée"
                                  : "Audio IA serveur"}
                                {audioManifest.audioModel ? ` • ${audioManifest.audioModel}` : ""}
                                {audioManifest.audioVoice ? ` • ${audioManifest.audioVoice}` : ""}
                              </div>
                            ) : null}
                          </div>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => { void ensureAudioManifest(true); }}
                            disabled={audioGenerating || audioManifestLoading}
                            className="w-full h-9 rounded-xl gap-2"
                          >
                            {audioGenerating || audioManifestLoading ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <Headphones className="h-4 w-4" />
                            )}
                            <span className="text-xs font-semibold">Générer ou rafraîchir l'audio IA</span>
                          </Button>
                        </div>
                      </div>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handlePinOffline}
                        className={`w-full justify-between h-10 rounded-xl ${isPinned ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-600" : ""
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          {isPinned ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <DownloadCloud className="h-4 w-4" />}
                          <span className="text-xs font-semibold">{isPinned ? "Disponible Hors-ligne" : "Optimiser lecture Offline"}</span>
                        </div>
                        {!isPinned && <ArrowRight className="h-3 w-3 opacity-50" />}
                      </Button>
                    </div>

                    {/* Search & Fullscreen (Mobile versions) */}
                    <div className="grid grid-cols-2 gap-2">
                      {settings.enableStructuredView && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setTocOpen(true);
                            setPrefsMenuOpen(false);
                          }}
                          className="h-10 rounded-xl gap-2"
                        >
                          <Layers className="h-4 w-4" />
                          <span className="text-xs font-semibold">Sommaire</span>
                        </Button>
                      )}
                      {settings.enableAdvancedSearch && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => { setSearchOpen(true); setPrefsMenuOpen(false); }}
                          className="h-10 rounded-xl gap-2"
                        >
                          <Search className="h-4 w-4" />
                          <span className="text-xs font-semibold">Rechercher</span>
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => { toggleFullscreen(); setPrefsMenuOpen(false); }}
                        className="h-10 rounded-xl gap-2"
                      >
                        <Maximize2 className="h-4 w-4" />
                        <span className="text-xs font-semibold">Plein écran</span>
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/*  BODY                                                         */}
      {/* ============================================================ */}
      <div className="flex flex-1 overflow-hidden">
        {settings.enableStructuredView && tocOpen && currentEdition && (
          <EditionTocPanel
            open={tocOpen}
            onOpenChange={setTocOpen}
            edition={currentEdition}
            toc={editionToc}
            readerPages={readerPages}
            variant={isMobile ? "sheet" : "panel"}
            onGoToPage={(_id, pageNumber) => {
              goToPage(pageNumber);
              setTocOpen(false);
            }}
          />
        )}

        {/* Sidebar thumbnails - only in thumbnails mode */}
        {showThumbnails &&
          !loadError &&
          pdfDocRef.current &&
          thumbnailPages.length > 0 ? (
          <aside className="hidden w-36 shrink-0 overflow-y-auto border-r border-slate-800/70 bg-slate-950/60 p-2 md:block">
            <div className="mb-2 px-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Pages
            </div>
            <div className="space-y-2">
              {thumbnailPages.map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => goToPage(tp)}
                  className={`w-full rounded-md border p-1 text-left transition ${tp === page
                    ? "border-emerald-500 bg-emerald-950/30"
                    : "border-slate-700/60 hover:border-slate-500 hover:bg-slate-800/50"
                    }`}
                >
                  <Page
                    pdf={pdfDocRef.current}
                    pageNumber={tp}
                    width={92}
                    renderAnnotationLayer={false}
                    renderTextLayer={false}
                    loading={
                      <div className="h-32 w-full animate-pulse rounded bg-gray-800" />
                    }
                  />
                  <div className="mt-1 text-center text-[10px] text-slate-400">
                    {tp}
                  </div>
                </button>
              ))}
            </div>
          </aside>
        ) : null}

        {/* Main viewer */}
        <div
          ref={viewportRef}
          className="flex flex-1 items-start justify-center overflow-auto p-2 sm:p-4"
          style={{ overscrollBehavior: 'contain', touchAction: 'pan-x pan-y', WebkitOverflowScrolling: 'touch' }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className={`w-full max-w-6xl overflow-auto rounded-xl border shadow-2xl sm:rounded-2xl transition-all duration-500 ${readingTheme === 'dark' ? "border-slate-800/80 bg-slate-900" :
            readingTheme === 'sepia' ? "border-[#e2d6b5] bg-[#fffaf0]" : "border-slate-200 bg-white"
            }`}>
            {loadError === "SESSION_EXPIRED" ? (
              <div className="flex flex-col items-center gap-4 p-8 text-center">
                <div className="max-w-lg text-sm text-gray-300">
                  Votre session a expire. Veuillez vous reconnecter pour
                  acceder au PDF.
                </div>
                <Button
                  variant="secondary"
                  onClick={() => {
                    logout();
                    router.push("/connexion");
                  }}
                >
                  Se reconnecter
                </Button>
              </div>
            ) : loadError ? (
              <div className="flex flex-col items-center gap-4 p-8 text-center">
                <div className="max-w-lg text-sm text-gray-300">
                  {loadError}
                  {loadError !== "Cette édition a été retirée." ? (
                    <>
                      . Verifiez la connectivite puis cliquez sur Reessayer.
                    </>
                  ) : (
                    <>
                      {" "}
                      Elle n&apos;est plus disponible à la lecture.
                    </>
                  )}
                </div>
                {loadError === "Cette édition a été retirée." ? (
                  <Button variant="secondary" onClick={handleExitReader}>
                    Retour au kiosque
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      resetPdfDoc();
                      pdfDocRef.current = null;
                      setDocumentLoaded(false);
                      setLoadError(null);
                      setGrantReady(false);
                      setGrantAttempt((attempt) => attempt + 1);
                    }}
                  >
                    Reessayer
                  </Button>
                )}
              </div>
            ) : grantChecking ? (
              <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-sm text-gray-400">
                <LoaderCircle className="h-5 w-5 animate-spin" />
                <span>Vérification de l&apos;accès...</span>
              </div>
            ) : !pdfUrl ? (
              <div className="flex min-h-[50vh] items-center justify-center p-8 text-sm text-gray-400">
                Aucun PDF disponible pour cette edition.
              </div>
            ) : (
              <div className={`relative p-1 sm:p-2 lg:p-3 transition-colors duration-500 ${readingTheme === 'dark' ? "bg-[#0b0f14]" :
                readingTheme === 'sepia' ? "bg-[#fffaf0]" : "bg-white"
                }`}>
                {/* Apply Theme Filters to Canvas */}
                <style>{`
                  .react-pdf__Page__canvas,
                  .react-pdf__Page__svg {
                    transition: filter 0.5s ease;
                    image-rendering: high-quality;
                    filter: ${readingTheme === 'dark' ? 'invert(1) hue-rotate(180deg) contrast(0.95)' :
                    readingTheme === 'sepia' ? 'sepia(0.4) saturate(0.9) contrast(0.95)' : 'none'};
                  }
                `}</style>
                {cacheWarmProgress !== null ? (
                  <div className="pointer-events-none absolute right-3 top-3 z-20 rounded-md bg-slate-900/80 px-2 py-1 text-[10px] tabular-nums text-slate-400">
                    Cache {cacheWarmProgress}%
                  </div>
                ) : null}
                <Document
                  file={pdfUrl}
                  options={pdfDocumentOptions}
                  loading={
                    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-sm text-gray-400">
                      <LoaderCircle className="h-5 w-5 animate-spin" />
                      <span>Ouverture du PDF...</span>
                    </div>
                  }
                  onLoadSuccess={(pdf) => {
                    pdfDocRef.current = pdf;
                    const total = pdf.numPages;
                    setDocumentLoaded(true);
                    setNumPages(total);
                    pdf
                      .getPage(1)
                      .then((p) => {
                        const vp = p.getViewport({
                          scale: 1,
                        });
                        setBasePageSize({
                          width: vp.width,
                          height: vp.height,
                        });
                      })
                      .catch(() =>
                        setBasePageSize(null)
                      );
                    restoreProgress(total);
                    setLoadError(null);
                  }}
                  onLoadError={(err) => {
                    setDocumentLoaded(false);
                    const msg = err.message ?? "";
                    setLoadError(
                      /401|unauthorized/i.test(msg) ? "SESSION_EXPIRED" : msg
                    );
                  }}
                  error={
                    <div className="min-h-[50vh] p-8 text-sm text-red-300">
                      Impossible d&apos;ouvrir le PDF.
                    </div>
                  }
                  noData={
                    <div className="min-h-[50vh] p-8 text-sm text-gray-400">
                      Aucun PDF disponible.
                    </div>
                  }
                >
                  {/* --- CONTINUOUS MODE --- */}
                  {isContinuous ? (
                    <div className="mx-auto w-full max-w-[1100px] py-1">
                      {Array.from(
                        { length: effectiveNumPages },
                        (_, i) => i + 1
                      ).map((pn) => {
                        const inWindow =
                          pn >= continuousWindow.start &&
                          pn <= continuousWindow.end;
                        return (
                          <div
                            key={pn}
                            data-reader-page={pn}
                            className="mb-3 last:mb-0"
                          >
                            {inWindow ? (
                              <div className="relative mx-auto w-fit">
                                <Page
                                  pageNumber={pn}
                                  scale={activeZoomScale}
                                  devicePixelRatio={renderPixelRatio}
                                  renderAnnotationLayer={!isMobile}
                                  renderTextLayer={false}
                                  loading={
                                    <div className="flex min-h-[60vh] items-center gap-2 text-sm text-gray-400">
                                      <LoaderCircle className="h-4 w-4 animate-spin" />
                                      Page {pn}...
                                    </div>
                                  }
                                />
                                {settings.watermarkPdf && (
                                  <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                                    <div className="absolute inset-[-50%] flex flex-wrap items-center justify-center gap-x-16 gap-y-20" style={{ transform: 'rotate(-30deg)' }}>
                                      {Array.from({ length: watermarkRepeatCount }, (_, i) => (
                                        <span key={i} className="whitespace-nowrap text-xl font-bold text-black/[0.06] select-none" style={{ fontSize: `${Math.max(14, 18 * activeZoomScale)}px` }}>
                                          {watermarkLabel}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div
                                className="mx-auto rounded border border-slate-800/60 bg-slate-950/30"
                                style={{
                                  width: continuousPlaceholder.width,
                                  height:
                                    continuousPlaceholder.height,
                                }}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : isBookMode ? (
                    /* --- BOOK MODE (3D flip) --- */
                    <div style={{ perspective: '2200px' }} className="py-2">
                      <div className="relative mx-auto w-fit" style={{ transformStyle: 'preserve-3d' }}>
                        {/* Left arrow */}
                        <button
                          type="button"
                          onClick={goToPrev}
                          disabled={page <= 1 || !!flipAnim}
                          className="absolute left-2 top-1/2 z-40 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700/70 bg-slate-900/80 text-slate-200 transition hover:scale-105 hover:bg-slate-800 disabled:opacity-30 md:flex"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        {/* Click zones */}
                        <button type="button" aria-label="Page precedente" onClick={goToPrev} className="absolute inset-y-0 left-0 z-10 hidden w-1/4 cursor-w-resize bg-transparent md:block" />
                        <button type="button" aria-label="Page suivante" onClick={goToNext} className="absolute inset-y-0 right-0 z-10 hidden w-1/4 cursor-e-resize bg-transparent md:block" />

                        {/* Book spread */}
                        <div className="relative flex">
                          {/* Left page */}
                          <div className="relative">
                            <Page
                              pageNumber={page}
                              scale={activeZoomScale}
                                  devicePixelRatio={renderPixelRatio}
                              renderAnnotationLayer={!isMobile}
                              renderTextLayer={false}
                              loading={<div className="flex min-h-[60vh] items-center gap-2 text-sm text-gray-400"><LoaderCircle className="h-4 w-4 animate-spin" /></div>}
                            />
                            {settings.watermarkPdf && (
                              <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                                <div className="absolute inset-[-50%] flex flex-wrap items-center justify-center gap-x-16 gap-y-20" style={{ transform: 'rotate(-30deg)' }}>
                                  {Array.from({ length: watermarkRepeatCount }, (_, i) => (
                                    <span key={i} className="whitespace-nowrap text-xl font-bold text-black/[0.06] select-none" style={{ fontSize: `${Math.max(14, 18 * activeZoomScale)}px` }}>
                                      {watermarkLabel}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                          {/* Right page */}
                          {secondPageNumber ? (
                            <div className="relative">
                              <Page
                                pageNumber={secondPageNumber}
                                scale={activeZoomScale}
                                  devicePixelRatio={renderPixelRatio}
                                renderAnnotationLayer={!isMobile}
                                renderTextLayer={false}
                              />
                              {settings.watermarkPdf && (
                                <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                                  <div className="absolute inset-[-50%] flex flex-wrap items-center justify-center gap-x-16 gap-y-20" style={{ transform: 'rotate(-30deg)' }}>
                                    {Array.from({ length: watermarkRepeatCount }, (_, i) => (
                                      <span key={i} className="whitespace-nowrap text-xl font-bold text-black/[0.06] select-none" style={{ fontSize: `${Math.max(14, 18 * activeZoomScale)}px` }}>
                                        {watermarkLabel}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : null}
                          {/* Spine shadow */}
                          {secondPageNumber ? (
                            <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-6 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/[0.08] to-transparent" />
                          ) : null}

                          {/* 3D flip overlay — next */}
                          {flipAnim === 'next' && (
                            <div
                              className="absolute inset-y-0 z-30"
                              style={{
                                left: secondPageNumber ? '50%' : '0',
                                width: secondPageNumber ? '50%' : '100%',
                                transformOrigin: 'left center',
                                transformStyle: 'preserve-3d',
                                animation: 'flipNextPage 0.55s ease-in-out forwards',
                              }}
                              onAnimationEnd={onBookFlipEnd}
                            >
                              <div className="absolute inset-0 rounded-r-sm bg-gradient-to-l from-gray-50 via-gray-100 to-gray-200" style={{ backfaceVisibility: 'hidden', boxShadow: '-4px 0 16px rgba(0,0,0,0.18)' }} />
                              <div className="absolute inset-0 rounded-l-sm bg-gradient-to-r from-gray-200 via-gray-100 to-gray-50" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', boxShadow: '4px 0 16px rgba(0,0,0,0.18)' }} />
                            </div>
                          )}
                          {/* 3D flip overlay — prev */}
                          {flipAnim === 'prev' && (
                            <div
                              className="absolute inset-y-0 left-0 z-30"
                              style={{
                                width: secondPageNumber ? '50%' : '100%',
                                transformOrigin: 'right center',
                                transformStyle: 'preserve-3d',
                                animation: 'flipPrevPage 0.55s ease-in-out forwards',
                              }}
                              onAnimationEnd={onBookFlipEnd}
                            >
                              <div className="absolute inset-0 rounded-l-sm bg-gradient-to-r from-gray-50 via-gray-100 to-gray-200" style={{ backfaceVisibility: 'hidden', boxShadow: '4px 0 16px rgba(0,0,0,0.18)' }} />
                              <div className="absolute inset-0 rounded-r-sm bg-gradient-to-l from-gray-200 via-gray-100 to-gray-50" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', boxShadow: '-4px 0 16px rgba(0,0,0,0.18)' }} />
                            </div>
                          )}
                        </div>

                        {/* Right arrow */}
                        <button
                          type="button"
                          onClick={goToNext}
                          disabled={page >= effectiveNumPages || !!flipAnim}
                          className="absolute right-2 top-1/2 z-40 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700/70 bg-slate-900/80 text-slate-200 transition hover:scale-105 hover:bg-slate-800 disabled:opacity-30 md:flex"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* --- THUMBNAILS / SINGLE PAGE MODE --- */
                    <div>
                      <div className="relative mx-auto w-fit">
                        <button
                          type="button"
                          onClick={goToPrev}
                          disabled={page <= 1}
                          className="absolute left-2 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700/70 bg-slate-900/80 text-slate-200 transition hover:scale-105 hover:bg-slate-800 disabled:opacity-30 md:flex"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <Page
                          pageNumber={page}
                          scale={activeZoomScale}
                                  devicePixelRatio={renderPixelRatio}
                          renderAnnotationLayer={!isMobile}
                          renderTextLayer={false}
                          loading={
                            <div className="flex min-h-[60vh] items-center gap-2 text-sm text-gray-400">
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            </div>
                          }
                        />
                        {settings.watermarkPdf && (
                          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                            <div className="absolute inset-[-50%] flex flex-wrap items-center justify-center gap-x-16 gap-y-20" style={{ transform: 'rotate(-30deg)' }}>
                              {Array.from({ length: watermarkRepeatCount }, (_, i) => (
                                <span key={i} className="whitespace-nowrap text-xl font-bold text-black/[0.06] select-none" style={{ fontSize: `${Math.max(14, 18 * activeZoomScale)}px` }}>
                                  {watermarkLabel}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={goToNext}
                          disabled={
                            page >= effectiveNumPages
                          }
                          className="absolute right-2 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700/70 bg-slate-900/80 text-slate-200 transition hover:scale-105 hover:bg-slate-800 disabled:opacity-30 md:flex"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  )}
                </Document>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/*  FOOTER - Page navigation                                     */}
      {/* ============================================================ */}
      <footer className={`z-30 flex shrink-0 items-center justify-center gap-2 border-t px-2 py-2 backdrop-blur-md sm:gap-4 sm:px-4 transition-colors duration-500 ${readingTheme === 'dark' ? 'border-slate-700/60 bg-slate-900/90 text-slate-300' :
        readingTheme === 'sepia' ? 'border-[#e2d6b5]/60 bg-[#f4ecd8]/90 text-slate-800' : 'border-slate-200/60 bg-white/90 text-slate-800'
        }`}>
        <Button
          variant="ghost"
          size="sm"
          onClick={goToPrev}
          disabled={page <= 1}
          className={`h-10 w-10 p-0 rounded-full border ${readingTheme === 'dark' ? 'border-slate-700/50 hover:bg-slate-800' : 'border-slate-200 hover:bg-black/5'
            }`}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>

        <form
          onSubmit={handlePageInputSubmit}
          className="flex items-center gap-1.5 text-sm font-bold"
        >
          <Input
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value.replace(/[^0-9]/g, ""))}
            className={`h-9 w-12 text-center rounded-lg font-mono text-base ${readingTheme === 'dark' ? 'bg-slate-800 border-slate-700 text-white' : 'bg-black/5 border-slate-300 text-slate-900'
              }`}
            inputMode="numeric"
          />
          <span className="opacity-50 font-medium">/</span>
          <span className="opacity-50 tabular-nums">{effectiveNumPages}</span>
        </form>

        <Button
          variant="ghost"
          size="sm"
          onClick={goToNext}
          disabled={page >= effectiveNumPages}
          className={`h-10 w-10 p-0 rounded-full border ${readingTheme === 'dark' ? 'border-slate-700/50 hover:bg-slate-800' : 'border-slate-200 hover:bg-black/5'
            }`}
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </footer>

      {/* ============================================================ */}
      {/*  SEARCH POPUP                                                  */}
      {/* ============================================================ */}
      {searchOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-[10vh] backdrop-blur-sm"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="mx-4 w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search header */}
            <div className="flex items-center gap-3 border-b border-slate-700/50 px-4 py-3">
              <Search className="h-5 w-5 shrink-0 text-slate-400" />
              <form
                onSubmit={handleSearch}
                className="flex min-w-0 flex-1 items-center gap-2"
              >
                <Input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(e) =>
                    setSearchQuery(e.target.value)
                  }
                  placeholder="Rechercher dans cette edition..."
                  className="h-9 flex-1 border-0 bg-transparent text-white placeholder:text-slate-500 focus-visible:ring-0"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={searching}
                  className="h-8 shrink-0 rounded-full bg-ct-green px-4 text-xs font-semibold text-white hover:bg-ct-green-light"
                >
                  {searching ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    "Rechercher"
                  )}
                </Button>
              </form>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="shrink-0 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-[50vh] overflow-y-auto">
              {searching ? (
                <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-400">
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Recherche en cours...
                </div>
              ) : searchDone &&
                searchResults.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Aucun resultat trouve.
                </div>
              ) : searchResults.length > 0 ? (
                <div className="divide-y divide-slate-800/60">
                  <div className="px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-slate-500">
                    {searchResults.length} resultat
                    {searchResults.length > 1 ? "s" : ""}
                  </div>
                  {searchResults.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        goToSearchResult(r)
                      }
                      className="w-full px-4 py-3 text-left transition hover:bg-slate-800/60"
                    >
                      <div className="mb-1 flex items-center gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ct-green/15 text-[10px] font-bold text-ct-green">
                          {r.pageNumber}
                        </span>
                        <span className="text-xs font-semibold text-slate-300">
                          Page {r.pageNumber}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
                        {highlightSnippet(
                          r.snippet,
                          searchQuery
                        )}
                      </p>
                    </button>
                  ))}
                </div>
              ) : !searchDone ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Saisissez un mot-cle pour lancer la
                  recherche.
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
