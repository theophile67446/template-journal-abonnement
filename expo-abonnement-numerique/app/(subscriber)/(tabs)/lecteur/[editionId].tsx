import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  FlatList,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Speech from "expo-speech";
import * as FileSystem from "expo-file-system/legacy";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
  Extrapolation,
  runOnJS,
} from "react-native-reanimated";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import { useApp } from "@/contexts/app-context";
import { STRAPI_API_TOKEN } from "@/lib/config";
import {
  ensureEditionAudio,
  fetchEditionAudio,
  fetchEditionToc,
  fetchMobileReaderGrant,
  fetchMobileReaderMetadata,
  getMobilePageImageUrl,
  fetchServerProgress,
  syncProgressToServer,
} from "@/lib/api";
import { Audio } from "expo-av";
import { buildSearchExcerpt, scorePageMatch } from "@/lib/edition-search-scoring";
import type { EditionAudioResponse, EditionAudioSegment, EditionToc } from "@/lib/types";

/* ================================================================== */
/*  THEME SYSTEM                                                        */
/* ================================================================== */
const THEMES = {
  light: {
    headerBg: "rgba(255,255,255,0.96)",
    footerBg: "rgba(255,255,255,0.96)",
    viewerBg: "#f0f2f5",
    border: "#e2e8f0",
    borderLight: "rgba(226,232,240,0.6)",
    textPrimary: "#0f172a",
    textSecondary: "#475569",
    textMuted: "#94a3b8",
    accent: "#d8b15b",
    ctGreen: "#1b4332",
    emerald: "#10b981",
    danger: "#ef4444",
    surface: "#ffffff",
    surfaceMuted: "rgba(0,0,0,0.04)",
    surfaceHover: "rgba(0,0,0,0.06)",
    pageBg: "#ffffff",
    statusBar: "dark-content" as const,
  },
  sepia: {
    headerBg: "rgba(244,236,216,0.96)",
    footerBg: "rgba(244,236,216,0.96)",
    viewerBg: "#ede3ca",
    border: "#e2d6b5",
    borderLight: "rgba(226,214,181,0.6)",
    textPrimary: "#3d3122",
    textSecondary: "#5d4e37",
    textMuted: "#8a7a62",
    accent: "#b8963e",
    ctGreen: "#5d4e37",
    emerald: "#059669",
    danger: "#dc2626",
    surface: "#fffaf0",
    surfaceMuted: "rgba(93,78,55,0.06)",
    surfaceHover: "rgba(93,78,55,0.10)",
    pageBg: "#fdf6e3",
    statusBar: "dark-content" as const,
  },
  dark: {
    headerBg: "rgba(15,23,42,0.96)",
    footerBg: "rgba(15,23,42,0.96)",
    viewerBg: "#0a0f1a",
    border: "rgba(51,65,85,0.6)",
    borderLight: "rgba(51,65,85,0.4)",
    textPrimary: "#f1f5f9",
    textSecondary: "#cbd5e1",
    textMuted: "#64748b",
    accent: "#d8b15b",
    ctGreen: "#10b981",
    emerald: "#10b981",
    danger: "#ef4444",
    surface: "#0f172a",
    surfaceMuted: "rgba(255,255,255,0.06)",
    surfaceHover: "rgba(255,255,255,0.10)",
    pageBg: "#1e293b",
    statusBar: "light-content" as const,
  },
};
type ThemeColors = typeof THEMES.dark;

/* ================================================================== */
/*  TYPES                                                               */
/* ================================================================== */
type TtsState = "idle" | "loading" | "playing" | "paused";
type ReadingTheme = "light" | "sepia" | "dark";
type ReadingMode = "continuous" | "single" | "book";
type TtsStyle = "posee" | "naturelle" | "dynamique";
type SpeechVoice = { identifier: string; name: string; language: string };
type SearchResult = { pageNumber: number; snippet: string; score?: number };

const TTS_STYLES: Record<TtsStyle, { label: string; rate: number; pitch: number; pauseMs: number; desc: string }> = {
  posee: { label: "Posée", rate: 0.88, pitch: 0.95, pauseMs: 420, desc: "Calme et claire" },
  naturelle: { label: "Naturelle", rate: 1.0, pitch: 1.0, pauseMs: 280, desc: "Rythme courant" },
  dynamique: { label: "Dynamique", rate: 1.15, pitch: 1.05, pauseMs: 150, desc: "Lecture rapide" },
};

const MODE_OPTIONS: { key: ReadingMode; label: string; icon: string; desc: string }[] = [
  { key: "continuous", label: "Continu", icon: "reader-outline", desc: "Défilement" },
  { key: "single", label: "Page", icon: "document-outline", desc: "Une par une" },
  { key: "book", label: "Livre", icon: "book-outline", desc: "Double page" },
];

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const PRELOAD_AHEAD = 3;

/* ================================================================== */
/*  HELPERS                                                             */
/* ================================================================== */
function normalizeSearch(v: string) {
  return v.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
}

function chunkTextForTTS(text: string, maxLen = 200): string[] {
  const cleaned = text.replace(/\n{2,}/g, "\n").replace(/[ \t]+/g, " ").trim();
  const rawSentences = cleaned.split(/(?<=[.!?…])\s+|(?<=[:;])\s+|\n/);
  const chunks: string[] = [];
  let current = "";
  for (const raw of rawSentences) {
    const s = raw.trim();
    if (!s) continue;
    if (current.length + s.length + 1 > maxLen && current) {
      chunks.push(current.trim());
      current = s;
    } else {
      current = current ? `${current} ${s}` : s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.filter(Boolean);
}

/* ================================================================== */
/*  READER PAGE IMAGE COMPONENT                                         */
/* ================================================================== */
interface PageImageProps {
  uri: string;
  width: number;
  height: number;
  theme: ReadingTheme;
  watermark: string;
}

function PageImage({ uri, width, height, theme, watermark }: PageImageProps) {
  const tint = theme === "dark" ? "#1e293b" : theme === "sepia" ? "#fdf6e3" : undefined;
  return (
    <View style={[styles.pageImageWrapper, { width, height: height || width * 1.414, backgroundColor: tint ?? "#fff" }]}>
      <Image
        source={{ uri }}
        style={{ width, height: height || width * 1.414 }}
        contentFit="contain"
        priority="normal"
        transition={150}
        cachePolicy="disk"
      />
      {watermark ? (
        <View style={styles.wmGrid} pointerEvents="none">
          {Array.from({ length: 16 }).map((_, i) => (
            <Text key={i} style={styles.wmText}>{watermark}</Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/* ================================================================== */
/*  BOOK FLIP ANIMATION                                                 */
/* ================================================================== */
interface BookPageFlipProps {
  leftUri: string | null;
  rightUri: string | null;
  pageWidth: number;
  pageHeight: number;
  theme: ReadingTheme;
  watermark: string;
  flipProgress: Reanimated.SharedValue<number>;
  flipDirection: Reanimated.SharedValue<1 | -1>;
}

function BookPageFlip({ leftUri, rightUri, pageWidth, pageHeight, theme, watermark, flipProgress, flipDirection }: BookPageFlipProps) {
  const bgColor = theme === "dark" ? "#1e293b" : theme === "sepia" ? "#fdf6e3" : "#ffffff";

  const frontStyle = useAnimatedStyle(() => {
    const rotate = interpolate(flipProgress.value, [0, 1], [0, -180], Extrapolation.CLAMP);
    return {
      transform: [{ perspective: 1200 }, { rotateY: `${rotate}deg` }],
      zIndex: flipProgress.value < 0.5 ? 2 : 0,
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const rotate = interpolate(flipProgress.value, [0, 1], [180, 0], Extrapolation.CLAMP);
    return {
      transform: [{ perspective: 1200 }, { rotateY: `${rotate}deg` }],
      zIndex: flipProgress.value >= 0.5 ? 2 : 0,
    };
  });

  const shadowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(flipProgress.value, [0, 0.5, 1], [0, 0.3, 0], Extrapolation.CLAMP),
  }));

  return (
    <View style={{ flexDirection: "row", width: pageWidth * 2 + 4, height: pageHeight }}>
      {/* Left page slot */}
      <View style={[styles.bookPageSlot, { width: pageWidth, height: pageHeight, backgroundColor: bgColor }]}>
        {leftUri ? (
          <Image source={{ uri: leftUri }} style={{ width: pageWidth, height: pageHeight }} contentFit="cover" cachePolicy="disk" />
        ) : null}
        <Reanimated.View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.12)" }, shadowStyle]} />
      </View>
      <View style={{ width: 4, backgroundColor: "#999" }} />
      {/* Right page slot (with flip animation overlay) */}
      <View style={[styles.bookPageSlot, { width: pageWidth, height: pageHeight, backgroundColor: bgColor }]}>
        {rightUri ? (
          <Image source={{ uri: rightUri }} style={{ width: pageWidth, height: pageHeight }} contentFit="cover" cachePolicy="disk" />
        ) : null}
        {/* Front face (turning page) */}
        <Reanimated.View style={[StyleSheet.absoluteFill, frontStyle, { backfaceVisibility: "hidden" }]}>
          {rightUri ? (
            <Image source={{ uri: rightUri }} style={{ width: pageWidth, height: pageHeight }} contentFit="cover" cachePolicy="disk" />
          ) : null}
        </Reanimated.View>
        {/* Back face */}
        <Reanimated.View style={[StyleSheet.absoluteFill, backStyle, { backfaceVisibility: "hidden" }]}>
          {leftUri ? (
            <Image source={{ uri: leftUri }} style={{ width: pageWidth, height: pageHeight }} contentFit="cover" cachePolicy="disk" />
          ) : null}
        </Reanimated.View>
        <Reanimated.View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.2)" }, shadowStyle]} />
      </View>
    </View>
  );
}

/* ================================================================== */
/*  MAIN SCREEN                                                         */
/* ================================================================== */
export default function ReaderScreen() {
  const { editionId } = useLocalSearchParams<{ editionId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    editions,
    loadEditionReader,
    saveProgress,
    getLocalProgress,
    currentSubscriber,
    currentDevices,
    settings,
  } = useApp();

  const edition = editions.find((e) => e.id === editionId);

  /* ── Reader state ── */
  const [grantToken, setGrantToken] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(edition?.pages ?? 0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [conversionPending, setConversionPending] = useState(false);

  /* ── UI state ── */
  const [readingMode, setReadingMode] = useState<ReadingMode>("continuous");
  const [readingTheme, setReadingTheme] = useState<ReadingTheme>("light");
  const [zoom, setZoom] = useState(1.0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [thumbnailsOpen, setThumbnailsOpen] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [pageInput, setPageInput] = useState("1");
  const [pageInputActive, setPageInputActive] = useState(false);

  /* ── Search ── */
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchDone, setSearchDone] = useState(false);

  /* ── TTS ── */
  const [ttsState, setTtsState] = useState<TtsState>("idle");
  const [ttsStyle, setTtsStyle] = useState<TtsStyle>("posee");
  const [ttsAutoAdvance, setTtsAutoAdvance] = useState(true);
  const [ttsVoiceId, setTtsVoiceId] = useState<string>("auto");
  const [ttsVoices, setTtsVoices] = useState<SpeechVoice[]>([]);

  /* ── Audio IA ── */
  const [audioManifest, setAudioManifest] = useState<EditionAudioResponse | null>(null);
  const [audioManifestLoading, setAudioManifestLoading] = useState(false);
  const [audioGenerating, setAudioGenerating] = useState(false);
  const [isAiPlaying, setIsAiPlaying] = useState(false);

  /* ── TOC ── */
  const [editionToc, setEditionToc] = useState<EditionToc | null>(null);
  const [tocSectionCollapsed, setTocSectionCollapsed] = useState<Record<string, boolean>>({ Annonces: true, "Publicité": true });

  /* ── Reader pages (for TTS/search) ── */
  const [readerPages, setReaderPages] = useState<{ pageNumber: number; text: string; paragraphs: string[] }[]>([]);

  /* ── Offline pin ── */
  const [isPinned, setIsPinned] = useState(false);

  /* ── Flip animation (book mode) ── */
  const flipProgress = useSharedValue(0);
  const flipDirection = useSharedValue<1 | -1>(1);
  const [isFlipping, setIsFlipping] = useState(false);
  const [bookLeftPage, setBookLeftPage] = useState(1);

  /* ── Refs ── */
  const flatListRef = useRef<FlatList>(null);
  const controlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedStartPage = useRef(1);
  const ttsStoppedRef = useRef(false);
  const ttsPausedChunkRef = useRef<{ chunks: string[]; idx: number; page: number } | null>(null);
  const progressSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioSoundRef = useRef<Audio.Sound | null>(null);
  const audioSegmentQueueRef = useRef<EditionAudioSegment[]>([]);
  const grantTokenRef = useRef<string | null>(null);
  const grantExpiresAt = useRef<number>(0);

  const T = THEMES[readingTheme];
  const effectiveNumPages = totalPages || edition?.pages || 1;
  const displayTitle = (edition?.title ?? "").replace(/^Cameroon\s+Tribune/i, "CT");
  const displaySubtitle = edition?.date ?? "";
  const watermarkLabel = currentSubscriber?.name ? `${currentSubscriber.name}` : "Abonné";

  /* ── Page dimensions ── */
  const pageW = Math.floor(SCREEN_W * zoom);
  const pageH = Math.floor(pageW * 1.414);
  const bookPageW = Math.floor((SCREEN_W - 8) / 2);
  const bookPageH = Math.floor(bookPageW * 1.414);

  /* ── Device limit guard ── */
  useEffect(() => {
    if (settings.autoBlock && settings.deviceLimit > 0 && currentDevices.length > settings.deviceLimit) {
      Alert.alert(
        "Appareil non autorisé",
        `Vous avez atteint la limite de ${settings.deviceLimit} appareil(s).`,
        [
          { text: "Gérer mes appareils", onPress: () => router.replace("/(subscriber)/(tabs)/profil" as any) },
          { text: "Fermer", style: "cancel", onPress: () => router.back() },
        ]
      );
    }
  }, [settings.autoBlock, settings.deviceLimit, currentDevices.length, router]);

  /* ── Auto-hide controls ── */
  const resetControlsTimer = useCallback(() => {
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    setControlsVisible(true);
    controlsTimer.current = setTimeout(() => setControlsVisible(false), 6000);
  }, []);

  useEffect(() => {
    resetControlsTimer();
    return () => { if (controlsTimer.current) clearTimeout(controlsTimer.current); };
  }, [resetControlsTimer]);

  /* ── Sync page input ── */
  useEffect(() => {
    if (!pageInputActive) setPageInput(String(page));
  }, [page, pageInputActive]);

  /* ── Obtain reader grant ── */
  useEffect(() => {
    if (!editionId) return;
    let mounted = true;

    setLoading(true);
    setLoadError(null);
    setGrantToken(null);
    setTotalPages(edition?.pages ?? 0);
    setPage(1);
    savedStartPage.current = 1;

    (async () => {
      try {
        const grant = await fetchMobileReaderGrant(editionId);
        if (!mounted) return;

        if (!grant) {
          setLoadError("Impossible d'obtenir l'accès au lecteur. Vérifiez votre abonnement.");
          setLoading(false);
          return;
        }

        const token = grant.token;
        grantTokenRef.current = token;
        grantExpiresAt.current = Date.now() + grant.expiresIn * 1000;
        setGrantToken(token);

        // Fetch metadata (totalPages)
        const meta = await fetchMobileReaderMetadata(editionId, token);
        if (!mounted) return;

        if (meta) {
          setTotalPages(meta.totalPages);
          if (meta.totalPages === 0) {
            setConversionPending(true);
            // Poll for conversion completion (up to 90s)
            let attempts = 0;
            const pollInterval = setInterval(async () => {
              attempts++;
              const m2 = await fetchMobileReaderMetadata(editionId, token).catch(() => null);
              if (!mounted) { clearInterval(pollInterval); return; }
              if (m2 && m2.totalPages > 0) {
                clearInterval(pollInterval);
                setTotalPages(m2.totalPages);
                setConversionPending(false);
                setLoading(false);
              } else if (attempts > 18) {
                clearInterval(pollInterval);
                setConversionPending(false);
                setLoadError("La conversion du PDF prend trop de temps. Réessayez plus tard.");
                setLoading(false);
              }
            }, 5000);
            return;
          }
        }

        setLoading(false);
      } catch (e: any) {
        if (mounted) {
          setLoadError(e?.message ?? "Impossible de charger le lecteur.");
          setLoading(false);
        }
      }
    })();

    return () => { mounted = false; };
  }, [editionId, edition?.pages]);

  /* ── Load reader pages + progress ── */
  useEffect(() => {
    if (!editionId) return;
    let mounted = true;

    (async () => {
      try {
        const [content, localProgress] = await Promise.all([
          loadEditionReader(editionId),
          getLocalProgress(editionId),
        ]);
        if (!mounted) return;
        setReaderPages(content.readerPages ?? []);
        if (localProgress && localProgress > 0) {
          savedStartPage.current = localProgress;
          setPage(localProgress);
        }
      } catch { /* PDF-only mode */ }
    })();

    return () => {
      mounted = false;
      Speech.stop();
    };
  }, [editionId, getLocalProgress, loadEditionReader]);

  /* ── Restore server progress ── */
  useEffect(() => {
    if (!editionId || !currentSubscriber?.id) return;
    let mounted = true;
    fetchServerProgress(currentSubscriber.id, editionId).then((serverPage) => {
      if (!mounted || !serverPage || serverPage <= 1) return;
      setPage((local) => serverPage > local ? serverPage : local);
    }).catch(() => {});
    return () => { mounted = false; };
  }, [editionId, currentSubscriber?.id]);

  /* ── Persist progress ── */
  useEffect(() => {
    if (!editionId || page <= 0) return;
    saveProgress(editionId, page);
    if (progressSyncTimer.current) clearTimeout(progressSyncTimer.current);
    if (currentSubscriber?.id) {
      progressSyncTimer.current = setTimeout(() => {
        syncProgressToServer(currentSubscriber.id, editionId, page).catch(() => {});
      }, 3000);
    }
    return () => { if (progressSyncTimer.current) clearTimeout(progressSyncTimer.current); };
  }, [editionId, page, saveProgress, currentSubscriber?.id]);

  /* ── Scroll to page after grant loaded ── */
  useEffect(() => {
    if (!loading && savedStartPage.current > 1 && flatListRef.current) {
      setTimeout(() => {
        flatListRef.current?.scrollToIndex({
          index: savedStartPage.current - 1,
          animated: false,
        });
      }, 300);
    }
  }, [loading]);

  /* ── Audio IA ── */
  useEffect(() => {
    if (!settings.editionAudioEnabled || !editionId) return;
    let mounted = true;
    (async () => {
      setAudioManifestLoading(true);
      const manifest = await fetchEditionAudio(editionId);
      if (mounted) { setAudioManifest(manifest); setAudioManifestLoading(false); }
    })();
    return () => { mounted = false; };
  }, [editionId, settings.editionAudioEnabled]);

  /* ── TOC ── */
  useEffect(() => {
    if (!settings.enableStructuredView || !editionId) return;
    let mounted = true;
    (async () => {
      const toc = await fetchEditionToc(editionId);
      if (mounted) setEditionToc(toc);
    })();
    return () => { mounted = false; };
  }, [editionId, settings.enableStructuredView]);

  /* ── TTS voices ── */
  useEffect(() => {
    Speech.getAvailableVoicesAsync().then((voices) => {
      setTtsVoices(voices.filter((v) => /^fr[-_]/i.test(v.language)));
    }).catch(() => {});
  }, []);

  /* ── Offline pin check ── */
  useEffect(() => {
    if (!editionId) return;
    const path = (FileSystem.documentDirectory ?? "") + `secure_${editionId}.ctb`;
    FileSystem.getInfoAsync(path).then((info) => setIsPinned(info.exists)).catch(() => {});
  }, [editionId]);

  /* ── Audio cleanup ── */
  useEffect(() => {
    return () => {
      audioSegmentQueueRef.current = [];
      if (audioSoundRef.current) {
        audioSoundRef.current.unloadAsync().catch(() => null);
        audioSoundRef.current = null;
      }
    };
  }, []);

  /* ================================================================ */
  /*  PAGE IMAGE URL                                                    */
  /* ================================================================ */
  function getPageUrl(pageNumber: number): string | null {
    const token = grantTokenRef.current;
    if (!token || !editionId) return null;
    return getMobilePageImageUrl(editionId, pageNumber, token);
  }

  /* ================================================================ */
  /*  NAVIGATION                                                        */
  /* ================================================================ */
  const goToPage = useCallback((n: number) => {
    const p = Math.max(1, Math.min(effectiveNumPages, n));
    setPage(p);
    resetControlsTimer();
    if (readingMode === "continuous" && flatListRef.current) {
      flatListRef.current.scrollToIndex({ index: p - 1, animated: true });
    }
    if (readingMode === "book") {
      setBookLeftPage(p % 2 === 0 ? p - 1 : p);
    }
  }, [effectiveNumPages, readingMode, resetControlsTimer]);

  const goToNext = useCallback(() => {
    if (readingMode === "book") {
      const next = bookLeftPage + 2;
      if (next <= effectiveNumPages) {
        triggerFlip(1, next);
      }
    } else {
      goToPage(page + 1);
    }
  }, [page, effectiveNumPages, readingMode, bookLeftPage, goToPage]);

  const goToPrev = useCallback(() => {
    if (readingMode === "book") {
      const prev = bookLeftPage - 2;
      if (prev >= 1) {
        triggerFlip(-1, prev);
      }
    } else {
      goToPage(page - 1);
    }
  }, [page, readingMode, bookLeftPage, goToPage]);

  /* ── Flip animation ── */
  function triggerFlip(direction: 1 | -1, newLeftPage: number) {
    if (isFlipping) return;
    setIsFlipping(true);
    flipDirection.value = direction;
    flipProgress.value = 0;
    flipProgress.value = withTiming(1, { duration: 600 }, (finished) => {
      if (finished) {
        runOnJS(setBookLeftPage)(newLeftPage);
        runOnJS(setPage)(newLeftPage);
        runOnJS(setIsFlipping)(false);
        flipProgress.value = 0;
      }
    });
  }

  function handlePageInputSubmit() {
    const n = parseInt(pageInput, 10);
    if (Number.isFinite(n) && n >= 1 && n <= effectiveNumPages) goToPage(n);
    else setPageInput(String(page));
    setPageInputActive(false);
    Keyboard.dismiss();
  }

  /* ================================================================ */
  /*  GESTURES                                                          */
  /* ================================================================ */
  const tap = Gesture.Tap().onEnd((e) => {
    "worklet";
    const x = e.x;
    const w = SCREEN_W;
    if (x < w * 0.35) {
      runOnJS(goToPrev)();
    } else if (x > w * 0.65) {
      runOnJS(goToNext)();
    } else {
      runOnJS(resetControlsTimer)();
    }
  });

  const swipe = Gesture.Pan()
    .activeOffsetX([-40, 40])
    .failOffsetY([-20, 20])
    .onEnd((e) => {
      "worklet";
      if (e.translationX < -50) runOnJS(goToNext)();
      else if (e.translationX > 50) runOnJS(goToPrev)();
    });

  const singlePageGesture = Gesture.Race(swipe, tap);

  /* ================================================================ */
  /*  TTS ENGINE                                                        */
  /* ================================================================ */
  function stopTTS() {
    ttsStoppedRef.current = true;
    ttsPausedChunkRef.current = null;
    Speech.stop();
    setTtsState("idle");
  }

  function pauseTTS() {
    ttsStoppedRef.current = true;
    Speech.stop();
    setTtsState("paused");
  }

  function resumeTTS() {
    if (!ttsPausedChunkRef.current) return;
    const { chunks, idx, page: pg } = ttsPausedChunkRef.current;
    ttsStoppedRef.current = false;
    setTtsState("loading");
    speakChain(chunks, idx, ttsStyle, pg);
  }

  function pickVoiceOptions(): { voice?: string } {
    if (ttsVoiceId !== "auto") {
      if (ttsVoices.some((v) => v.identifier === ttsVoiceId)) return { voice: ttsVoiceId };
    }
    if (ttsVoices.length > 0) {
      const scored = ttsVoices.map((v) => {
        let s = 0;
        const n = v.name.toLowerCase();
        if (/premium|enhanced|neural|natural|wavenet|studio/i.test(n)) s += 40;
        if (/google/i.test(n)) s += 20;
        if (v.language === "fr-FR") s += 10;
        return { voice: v, score: s };
      });
      scored.sort((a, b) => b.score - a.score);
      return { voice: scored[0].voice.identifier };
    }
    return {};
  }

  const stopServerAudio = useCallback(async () => {
    audioSegmentQueueRef.current = [];
    if (audioSoundRef.current) {
      try { await audioSoundRef.current.stopAsync(); await audioSoundRef.current.unloadAsync(); } catch {}
      audioSoundRef.current = null;
    }
    setIsAiPlaying(false);
  }, []);

  const playServerAudioSequence = useCallback(async (segments: EditionAudioSegment[], startIdx = 0) => {
    audioSegmentQueueRef.current = segments;
    try { await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: true }); } catch {}
    for (let i = startIdx; i < segments.length; i++) {
      if (audioSegmentQueueRef.current.length === 0) break;
      const seg = segments[i];
      try {
        if (audioSoundRef.current) { await audioSoundRef.current.unloadAsync().catch(() => null); audioSoundRef.current = null; }
        const { sound } = await Audio.Sound.createAsync({ uri: seg.audioUrl }, { shouldPlay: true });
        audioSoundRef.current = sound;
        setIsAiPlaying(true);
        await new Promise<void>((resolve) => {
          sound.setOnPlaybackStatusUpdate((status: any) => {
            if (!status.isLoaded || status.didJustFinish) resolve();
          });
        });
        if (seg.pageNumbers?.[0]) setPage(seg.pageNumbers[0]);
      } catch (err: any) { console.warn(`[AUDIO-IA] Segment error:`, err?.message); }
    }
    setIsAiPlaying(false);
    audioSoundRef.current = null;
  }, []);

  const requestAndPlayAudio = useCallback(async () => {
    if (!editionId) return;
    setAudioGenerating(true);
    const manifest = await ensureEditionAudio(editionId, false);
    setAudioGenerating(false);
    if (manifest) {
      setAudioManifest(manifest);
      if (manifest.audioStatus === "ready" && manifest.audioSegments?.length > 0) {
        await playServerAudioSequence(manifest.audioSegments);
      }
    }
  }, [editionId, playServerAudioSequence]);

  function speakChain(chunks: string[], startIdx: number, style: TtsStyle, targetPage: number) {
    try {
      if (ttsStoppedRef.current || startIdx >= chunks.length) {
        if (!ttsStoppedRef.current) {
          ttsPausedChunkRef.current = null;
          setTtsState("idle");
          if (ttsAutoAdvance && targetPage < effectiveNumPages) {
            const next = targetPage + 1;
            goToPage(next);
            setTimeout(() => { if (!ttsStoppedRef.current) speakPage(next); }, 900);
          }
        }
        return;
      }
      ttsPausedChunkRef.current = { chunks, idx: startIdx, page: targetPage };
      const cfg = TTS_STYLES[style];
      const endsWithTerminal = /[.!?…]\s*$/.test(chunks[startIdx]);
      const pauseMs = endsWithTerminal ? cfg.pauseMs : Math.round(cfg.pauseMs * 0.4);
      Speech.speak(chunks[startIdx], {
        language: "fr-FR",
        rate: cfg.rate,
        pitch: cfg.pitch,
        ...pickVoiceOptions(),
        onStart: () => setTtsState("playing"),
        onDone: () => {
          if (ttsStoppedRef.current) return;
          if (pauseMs > 0 && startIdx + 1 < chunks.length) {
            setTimeout(() => speakChain(chunks, startIdx + 1, style, targetPage), pauseMs);
          } else {
            speakChain(chunks, startIdx + 1, style, targetPage);
          }
        },
        onError: () => { if (!ttsStoppedRef.current) speakChain(chunks, startIdx + 1, style, targetPage); },
      });
    } catch (e) {
      console.error("[READER] speakChain error:", e);
      setTtsState("idle");
    }
  }

  async function speakPage(targetPage?: number) {
    try {
      const pg = targetPage ?? page;
      if (isAiPlaying) { await stopServerAudio(); return; }
      if (settings.editionAudioEnabled && audioManifest?.audioStatus === "ready" && audioManifest.audioSegments?.length > 0) {
        const startSeg = audioManifest.audioSegments.find((s) => s.pageNumbers.includes(pg)) ?? audioManifest.audioSegments[0];
        await playServerAudioSequence(audioManifest.audioSegments, audioManifest.audioSegments.indexOf(startSeg));
        return;
      }
      if (ttsState === "playing") { pauseTTS(); return; }
      if (ttsState === "paused") { resumeTTS(); return; }
      ttsStoppedRef.current = false;
      ttsPausedChunkRef.current = null;
      setTtsState("loading");
      const rp = readerPages.find((p) => p.pageNumber === pg);
      const textToRead = rp?.text?.trim() || rp?.paragraphs?.join(" ")?.trim();
      if (!textToRead) { setTtsState("idle"); return; }
      const chunks = chunkTextForTTS(textToRead);
      if (chunks.length === 0) { setTtsState("idle"); return; }
      speakChain(chunks, 0, ttsStyle, pg);
    } catch (e) {
      console.error("[READER] speakPage error:", e);
      setTtsState("idle");
    }
  }

  /* ================================================================ */
  /*  SEARCH                                                            */
  /* ================================================================ */
  function handleSearch() {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchDone(false);
    setSearchResults([]);
    if (readerPages.length > 0) {
      const scored: SearchResult[] = [];
      for (const rp of readerPages) {
        const score = scorePageMatch(rp, searchQuery);
        if (score > 0) scored.push({ pageNumber: rp.pageNumber, snippet: buildSearchExcerpt(rp.text ?? "", searchQuery), score });
      }
      scored.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
      setSearchResults(scored);
      setSearchDone(true);
      setSearching(false);
    } else {
      setSearchDone(true);
      setSearching(false);
    }
  }

  /* ================================================================ */
  /*  RENDER HELPERS                                                    */
  /* ================================================================ */
  function renderHighlightedSnippet(snippet: string, query: string) {
    const nq = normalizeSearch(query);
    if (!nq) return <Text style={[styles.searchResultSnippet, { color: T.textMuted }]} numberOfLines={2}>{snippet}</Text>;
    const normSnippet = normalizeSearch(snippet);
    const parts: { text: string; hl: boolean }[] = [];
    let cursor = 0, searchFrom = 0;
    while (searchFrom < normSnippet.length) {
      const idx = normSnippet.indexOf(nq, searchFrom);
      if (idx === -1) break;
      if (idx > cursor) parts.push({ text: snippet.slice(cursor, idx), hl: false });
      parts.push({ text: snippet.slice(idx, idx + nq.length), hl: true });
      cursor = idx + nq.length;
      searchFrom = cursor;
    }
    if (cursor < snippet.length) parts.push({ text: snippet.slice(cursor), hl: false });
    if (parts.length === 0) return <Text style={[styles.searchResultSnippet, { color: T.textMuted }]} numberOfLines={2}>{snippet}</Text>;
    return (
      <Text style={[styles.searchResultSnippet, { color: T.textMuted }]} numberOfLines={2}>
        {parts.map((p, i) => p.hl
          ? <Text key={i} style={styles.searchHighlight}>{p.text}</Text>
          : <Text key={i}>{p.text}</Text>
        )}
      </Text>
    );
  }

  /* ================================================================ */
  /*  VIEWER COMPONENTS                                                 */
  /* ================================================================ */

  /* ── Continuous mode: FlatList ── */
  function renderContinuousPage({ item }: { item: number }) {
    const url = getPageUrl(item);
    if (!url) return <View style={{ width: pageW, height: pageH, backgroundColor: T.pageBg }} />;
    return (
      <View style={{ paddingVertical: 4, alignItems: "center" }}>
        <PageImage uri={url} width={pageW} height={pageH} theme={readingTheme} watermark={watermarkLabel} />
      </View>
    );
  }

  /* ── Single page mode ── */
  function renderSinglePage() {
    const url = getPageUrl(page);
    if (!url) return null;
    return (
      <GestureHandlerRootView style={StyleSheet.absoluteFill}>
        <GestureDetector gesture={singlePageGesture}>
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <PageImage uri={url} width={pageW} height={pageH} theme={readingTheme} watermark={watermarkLabel} />
          </View>
        </GestureDetector>
      </GestureHandlerRootView>
    );
  }

  /* ── Book mode ── */
  function renderBookMode() {
    const leftUrl = bookLeftPage <= effectiveNumPages ? getPageUrl(bookLeftPage) : null;
    const rightUrl = bookLeftPage + 1 <= effectiveNumPages ? getPageUrl(bookLeftPage + 1) : null;
    const newLeftUrl = getPageUrl(bookLeftPage + 2) ?? null;
    const newRightUrl = getPageUrl(bookLeftPage + 3) ?? null;

    return (
      <GestureHandlerRootView style={StyleSheet.absoluteFill}>
        <GestureDetector gesture={singlePageGesture}>
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <BookPageFlip
              leftUri={leftUrl}
              rightUri={rightUrl}
              pageWidth={bookPageW}
              pageHeight={bookPageH}
              theme={readingTheme}
              watermark={watermarkLabel}
              flipProgress={flipProgress}
              flipDirection={flipDirection}
            />
          </View>
        </GestureDetector>
      </GestureHandlerRootView>
    );
  }

  /* ── Thumbnail grid ── */
  function renderThumbnailItem({ item }: { item: number }) {
    const url = getPageUrl(item);
    const isActive = item === page;
    return (
      <Pressable
        onPress={() => { goToPage(item); setThumbnailsOpen(false); }}
        style={[styles.thumbCell, isActive && { borderColor: T.ctGreen, borderWidth: 2 }]}
      >
        {url ? (
          <Image source={{ uri: url }} style={styles.thumbImage} contentFit="cover" cachePolicy="disk" />
        ) : (
          <View style={[styles.thumbImage, { backgroundColor: T.surfaceMuted }]} />
        )}
        <Text style={[styles.thumbLabel, { color: isActive ? T.ctGreen : T.textMuted }]}>{item}</Text>
      </Pressable>
    );
  }

  const progressPct = effectiveNumPages > 0 ? Math.round((page / effectiveNumPages) * 100) : 0;
  const pageNumbers = Array.from({ length: effectiveNumPages }, (_, i) => i + 1);

  /* ================================================================ */
  /*  GUARD SCREENS                                                     */
  /* ================================================================ */
  if (!edition) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, backgroundColor: T.viewerBg }]}>
        <StatusBar barStyle={T.statusBar} />
        <View style={[styles.header, { backgroundColor: T.headerBg, borderBottomColor: T.border }]}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={T.textSecondary} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Édition introuvable</Text>
        </View>
      </View>
    );
  }

  /* ================================================================ */
  /*  RENDER                                                            */
  /* ================================================================ */
  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: T.viewerBg }]}>
      <StatusBar barStyle={T.statusBar} backgroundColor="transparent" translucent />

      {/* ── HEADER ── */}
      {controlsVisible && (
        <View style={[styles.header, { backgroundColor: T.headerBg, borderBottomColor: T.border }]}>
          <View style={styles.headerLeft}>
            <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color={T.textSecondary} />
            </Pressable>
            <View style={styles.headerTitleBlock}>
              <Text style={[styles.headerTitle, { color: T.textPrimary }]} numberOfLines={1}>{displayTitle}</Text>
              <Text style={[styles.headerSubtitle, { color: T.textMuted }]} numberOfLines={1}>{displaySubtitle}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            {/* Audio IA */}
            {settings.editionAudioEnabled && (
              <Pressable
                onPress={() => {
                  if (isAiPlaying) stopServerAudio();
                  else if (audioManifest?.audioStatus === "ready") speakPage();
                  else if (!audioGenerating && !audioManifestLoading) requestAndPlayAudio();
                }}
                hitSlop={8}
                style={[styles.headerIconBtn, { borderColor: T.borderLight },
                  isAiPlaying && { backgroundColor: T.accent + "33", borderColor: T.accent },
                  audioManifest?.audioStatus === "ready" && !isAiPlaying && { borderColor: T.emerald },
                ]}>
                {(audioManifestLoading || audioGenerating)
                  ? <ActivityIndicator size={16} color={T.accent} />
                  : <Ionicons
                      name={isAiPlaying ? "pause" : audioManifest?.audioStatus === "ready" ? "musical-notes" : "musical-notes-outline"}
                      size={18}
                      color={isAiPlaying ? T.accent : audioManifest?.audioStatus === "ready" ? T.emerald : T.textMuted}
                    />
                }
              </Pressable>
            )}

            {/* TTS */}
            <Pressable onPress={() => speakPage()} hitSlop={8}
              style={[styles.headerIconBtn, { borderColor: T.borderLight },
                (ttsState === "playing" || ttsState === "paused") && { backgroundColor: T.ctGreen + "1A", borderColor: T.ctGreen }
              ]}>
              {ttsState === "loading"
                ? <ActivityIndicator size={16} color={T.ctGreen} />
                : <Ionicons
                    name={ttsState === "playing" ? "pause" : ttsState === "paused" ? "play" : "headset-outline"}
                    size={18}
                    color={(ttsState === "playing" || ttsState === "paused") ? T.ctGreen : T.textMuted}
                  />
              }
            </Pressable>
            {(ttsState === "playing" || ttsState === "paused") && (
              <Pressable onPress={stopTTS} hitSlop={8} style={[styles.headerIconBtn, { borderColor: T.borderLight }]}>
                <Ionicons name="stop-circle-outline" size={18} color={T.danger} />
              </Pressable>
            )}

            {/* TOC */}
            {editionToc && editionToc.entries.length > 0 && (
              <Pressable onPress={() => setTocOpen(true)} hitSlop={8}
                style={[styles.headerIconBtn, { borderColor: T.borderLight }]}>
                <Ionicons name="list-outline" size={18} color={T.textMuted} />
              </Pressable>
            )}

            {/* Thumbnails */}
            {grantToken && (
              <Pressable onPress={() => setThumbnailsOpen(true)} hitSlop={8}
                style={[styles.headerIconBtn, { borderColor: T.borderLight }]}>
                <Ionicons name="grid-outline" size={18} color={T.textMuted} />
              </Pressable>
            )}

            {/* Search */}
            <Pressable onPress={() => setSearchOpen(true)} hitSlop={8}
              style={[styles.headerIconBtn, { borderColor: T.borderLight }]}>
              <Ionicons name="search-outline" size={18} color={T.textMuted} />
            </Pressable>

            {/* Settings */}
            <Pressable onPress={() => setSettingsOpen(true)} hitSlop={8}
              style={[styles.headerIconBtn, { borderColor: T.borderLight },
                settingsOpen && { backgroundColor: T.ctGreen, borderColor: T.ctGreen }
              ]}>
              <Ionicons name="options-outline" size={18} color={settingsOpen ? "#fff" : T.textMuted} />
            </Pressable>
          </View>
        </View>
      )}

      {/* ── PROGRESS LINE ── */}
      <View style={[styles.progressLine, { backgroundColor: T.borderLight }]}>
        <View style={[styles.progressLineFill, { width: `${progressPct}%` as any, backgroundColor: T.emerald }]} />
      </View>

      {/* ── VIEWER ── */}
      <View style={[styles.viewer, { backgroundColor: T.viewerBg }]}>
        {/* Loading overlay */}
        {(loading || conversionPending) && (
          <View style={[styles.loadingOverlay, { backgroundColor: T.viewerBg }]}>
            <ActivityIndicator size="large" color={T.accent} />
            <Text style={[styles.loadingText, { color: T.textMuted }]}>
              {conversionPending ? "Préparation de l'édition en cours..." : "Chargement..."}
            </Text>
            {conversionPending && (
              <Text style={[styles.loadingSubText, { color: T.textMuted }]}>
                Cette opération peut prendre quelques secondes
              </Text>
            )}
          </View>
        )}

        {/* Error */}
        {!loading && !conversionPending && loadError && (
          <View style={[styles.loadingOverlay, { backgroundColor: T.viewerBg }]}>
            <Ionicons name="alert-circle-outline" size={48} color={T.danger} />
            <Text style={[styles.loadingText, { color: T.danger, marginTop: 12 }]}>{loadError}</Text>
            <Pressable onPress={() => {
              setLoadError(null);
              setLoading(true);
              setGrantToken(null);
            }} style={[styles.retryBtn, { backgroundColor: T.accent, marginTop: 20 }]}>
              <Text style={styles.retryText}>Réessayer</Text>
            </Pressable>
          </View>
        )}

        {/* Reader content */}
        {!loading && !conversionPending && !loadError && grantToken && (
          <>
            {readingMode === "continuous" && (
              <FlatList
                ref={flatListRef}
                data={pageNumbers}
                keyExtractor={(n) => String(n)}
                renderItem={renderContinuousPage}
                initialNumToRender={3}
                maxToRenderPerBatch={3}
                windowSize={7}
                removeClippedSubviews
                showsVerticalScrollIndicator={false}
                onScrollBeginDrag={resetControlsTimer}
                onViewableItemsChanged={({ viewableItems }) => {
                  if (viewableItems.length > 0) {
                    const mid = viewableItems[Math.floor(viewableItems.length / 2)];
                    if (mid?.item && mid.item !== page) setPage(mid.item);
                  }
                }}
                viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
                onScrollToIndexFailed={() => {}}
                contentContainerStyle={{ paddingBottom: 80 }}
              />
            )}
            {readingMode === "single" && renderSinglePage()}
            {readingMode === "book" && renderBookMode()}
          </>
        )}
      </View>

      {/* ── FOOTER ── */}
      {controlsVisible && !loading && !conversionPending && !loadError && (
        <View style={[styles.footer, { backgroundColor: T.footerBg, borderTopColor: T.border, paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable onPress={goToPrev} disabled={page <= 1} hitSlop={12}
            style={[styles.footerNavBtn, page <= 1 && styles.footerNavBtnDisabled]}>
            <Ionicons name="chevron-back" size={22} color={page <= 1 ? T.borderLight : T.textSecondary} />
          </Pressable>
          <View style={styles.footerCenter}>
            <View style={[styles.pageInputRow, { backgroundColor: T.surfaceMuted, borderColor: T.border }]}>
              <TextInput
                style={[styles.pageInputField, { color: T.textPrimary }]}
                value={pageInput}
                onChangeText={(t) => { setPageInput(t.replace(/[^0-9]/g, "")); setPageInputActive(true); }}
                onSubmitEditing={handlePageInputSubmit}
                onBlur={() => { setPageInputActive(false); setPageInput(String(page)); }}
                keyboardType="number-pad"
                returnKeyType="go"
                selectTextOnFocus
                maxLength={4}
              />
              <Text style={[styles.pageSep, { color: T.textMuted }]}>/</Text>
              <Text style={[styles.pageTotal, { color: T.textMuted }]}>{effectiveNumPages}</Text>
            </View>
            <Text style={[styles.pagePercent, { color: T.textMuted }]}>{progressPct}%</Text>
          </View>
          <Pressable onPress={goToNext} disabled={page >= effectiveNumPages} hitSlop={12}
            style={[styles.footerNavBtn, page >= effectiveNumPages && styles.footerNavBtnDisabled]}>
            <Ionicons name="chevron-forward" size={22} color={page >= effectiveNumPages ? T.borderLight : T.textSecondary} />
          </Pressable>
        </View>
      )}

      {/* ── SETTINGS MODAL ── */}
      <Modal visible={settingsOpen} transparent animationType="slide" onRequestClose={() => setSettingsOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setSettingsOpen(false)}>
          <Pressable style={[styles.settingsSheet, { backgroundColor: T.surface }]} onPress={() => {}}>
            <View style={[styles.sheetHandle, { backgroundColor: T.border }]} />
            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>

              {/* Zoom */}
              <Text style={[styles.sectionTitle, { color: T.textMuted }]}>Zoom</Text>
              <View style={styles.zoomRow}>
                <Pressable onPress={() => setZoom((z) => Math.max(0.5, parseFloat((z - 0.1).toFixed(1))))}
                  style={[styles.zoomBtn, { backgroundColor: T.surfaceMuted }]}>
                  <Ionicons name="remove" size={20} color={T.textSecondary} />
                </Pressable>
                <Pressable onPress={() => setZoom(1.0)} hitSlop={8}>
                  <Text style={[styles.zoomLabel, { color: T.textPrimary }]}>{Math.round(zoom * 100)}%</Text>
                </Pressable>
                <Pressable onPress={() => setZoom((z) => Math.min(2.5, parseFloat((z + 0.1).toFixed(1))))}
                  style={[styles.zoomBtn, { backgroundColor: T.surfaceMuted }]}>
                  <Ionicons name="add" size={20} color={T.textSecondary} />
                </Pressable>
              </View>

              {/* Mode de lecture */}
              <Text style={[styles.sectionTitle, { color: T.textMuted }]}>Mode de lecture</Text>
              <View style={styles.modeRow}>
                {MODE_OPTIONS.map((m) => (
                  <Pressable key={m.key} onPress={() => {
                    setReadingMode(m.key);
                    if (m.key === "book") setBookLeftPage(page % 2 === 0 ? page - 1 : page);
                  }}
                    style={[styles.modeCard, { backgroundColor: T.surfaceMuted, borderColor: readingMode === m.key ? T.ctGreen : "transparent" }]}>
                    <Ionicons name={m.icon as any} size={20} color={readingMode === m.key ? T.ctGreen : T.textMuted} />
                    <Text style={[styles.modeCardLabel, { color: readingMode === m.key ? T.ctGreen : T.textSecondary }]}>{m.label}</Text>
                    <Text style={[styles.modeCardDesc, { color: T.textMuted }]}>{m.desc}</Text>
                  </Pressable>
                ))}
              </View>

              {/* Thème visuel */}
              <Text style={[styles.sectionTitle, { color: T.textMuted }]}>Thème visuel</Text>
              <View style={styles.themeRow}>
                {([
                  { key: "light" as ReadingTheme, label: "Clair", bg: "#ffffff", line: "#d1d5db" },
                  { key: "sepia" as ReadingTheme, label: "Sépia", bg: "#f4ecd8", line: "#c4b48a" },
                  { key: "dark" as ReadingTheme, label: "Sombre", bg: "#1a1f2e", line: "#64748b" },
                ] as const).map((t) => (
                  <Pressable key={t.key} onPress={() => setReadingTheme(t.key)}
                    style={[styles.themeCard, { borderColor: readingTheme === t.key ? T.ctGreen : "transparent" }]}>
                    <View style={[styles.themePreview, { backgroundColor: t.bg, borderColor: T.border }]}>
                      <View style={[styles.themeLine, { backgroundColor: t.line, width: "80%" }]} />
                      <View style={[styles.themeLine, { backgroundColor: t.line, width: "60%", opacity: 0.6 }]} />
                      <View style={[styles.themeLine, { backgroundColor: t.line, width: "70%", opacity: 0.4 }]} />
                    </View>
                    <Text style={[styles.themeLabel, { color: readingTheme === t.key ? T.ctGreen : T.textMuted }]}>{t.label}</Text>
                    {readingTheme === t.key && (
                      <View style={styles.themeCheck}>
                        <Ionicons name="checkmark-circle" size={16} color={T.ctGreen} />
                      </View>
                    )}
                  </Pressable>
                ))}
              </View>

              {/* Audio IA */}
              {settings.editionAudioEnabled && (
                <>
                  <Text style={[styles.sectionTitle, { color: T.textMuted }]}>Audio IA</Text>
                  <View style={[styles.toggleRow, { marginBottom: 12 }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.toggleLabel, { color: T.textSecondary }]}>Audio généré par IA</Text>
                      <Text style={{ color: T.textMuted, fontSize: 11 }}>
                        {audioManifest?.audioStatus === "ready" ? `Prêt • ${audioManifest.audioProvider ?? "IA"}` :
                          audioManifest?.audioStatus === "generating" ? "Génération en cours..." :
                          "Non disponible"}
                      </Text>
                    </View>
                    {audioManifest?.audioStatus === "ready" ? (
                      <Pressable onPress={() => isAiPlaying ? stopServerAudio() : speakPage()}
                        style={[styles.ttsCard, { backgroundColor: isAiPlaying ? T.danger : T.ctGreen, minWidth: 72 }]}>
                        <Text style={[styles.ttsCardLabel, { color: "#fff" }]}>{isAiPlaying ? "Arrêter" : "Lire IA"}</Text>
                      </Pressable>
                    ) : audioManifest?.audioStatus !== "generating" ? (
                      <Pressable onPress={requestAndPlayAudio} disabled={audioGenerating}
                        style={[styles.ttsCard, { backgroundColor: audioGenerating ? T.surfaceMuted : T.accent, minWidth: 72 }]}>
                        {audioGenerating ? <ActivityIndicator size={14} color={T.textMuted} /> :
                          <Text style={[styles.ttsCardLabel, { color: "#fff" }]}>Générer</Text>}
                      </Pressable>
                    ) : null}
                  </View>
                </>
              )}

              {/* TTS */}
              <Text style={[styles.sectionTitle, { color: T.textMuted }]}>Lecture audio (voix appareil)</Text>
              <Text style={[styles.settingsSubLabel, { color: T.textMuted }]}>Style vocal</Text>
              <View style={styles.ttsStyleRow}>
                {(Object.entries(TTS_STYLES) as [TtsStyle, typeof TTS_STYLES[TtsStyle]][]).map(([key, cfg]) => (
                  <Pressable key={key} onPress={() => setTtsStyle(key)}
                    style={[styles.ttsCard, { backgroundColor: ttsStyle === key ? T.ctGreen : T.surfaceMuted }]}>
                    <Text style={[styles.ttsCardLabel, { color: ttsStyle === key ? "#fff" : T.textSecondary }]}>{cfg.label}</Text>
                    <Text style={[styles.ttsCardDesc, { color: ttsStyle === key ? "rgba(255,255,255,0.7)" : T.textMuted }]}>{cfg.desc}</Text>
                  </Pressable>
                ))}
              </View>

              {ttsVoices.length > 0 && (
                <>
                  <Text style={[styles.settingsSubLabel, { color: T.textMuted }]}>Voix</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <Pressable onPress={() => setTtsVoiceId("auto")}
                      style={[styles.voiceChip, { backgroundColor: ttsVoiceId === "auto" ? T.ctGreen : T.surfaceMuted, borderColor: ttsVoiceId === "auto" ? T.ctGreen : T.border }]}>
                      <Text style={[styles.voiceChipText, { color: ttsVoiceId === "auto" ? "#fff" : T.textSecondary }]}>Auto (meilleure)</Text>
                    </Pressable>
                    {ttsVoices.map((v) => (
                      <Pressable key={v.identifier} onPress={() => setTtsVoiceId(v.identifier)}
                        style={[styles.voiceChip, { backgroundColor: ttsVoiceId === v.identifier ? T.ctGreen : T.surfaceMuted, borderColor: ttsVoiceId === v.identifier ? T.ctGreen : T.border }]}>
                        <Text style={[styles.voiceChipText, { color: ttsVoiceId === v.identifier ? "#fff" : T.textSecondary }]} numberOfLines={1}>
                          {v.name.replace(/^com\.\w+\./, "").replace(/_/g, " ")}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              )}

              <View style={styles.toggleRow}>
                <Text style={[styles.toggleLabel, { color: T.textSecondary }]}>Page suivante auto (TTS)</Text>
                <Pressable onPress={() => setTtsAutoAdvance(!ttsAutoAdvance)}
                  style={[styles.toggle, { backgroundColor: ttsAutoAdvance ? T.ctGreen : T.border }]}>
                  <Animated.View style={[styles.toggleThumb, ttsAutoAdvance && styles.toggleThumbOn]} />
                </Pressable>
              </View>

              <View style={{ height: 32 }} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── THUMBNAILS MODAL ── */}
      <Modal visible={thumbnailsOpen} transparent animationType="slide" onRequestClose={() => setThumbnailsOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setThumbnailsOpen(false)}>
          <Pressable style={[styles.settingsSheet, { backgroundColor: T.surface, maxHeight: "80%" }]} onPress={() => {}}>
            <View style={[styles.sheetHandle, { backgroundColor: T.border }]} />
            <View style={[styles.searchHeader, { borderBottomColor: T.border }]}>
              <Ionicons name="grid" size={18} color={T.ctGreen} />
              <Text style={[styles.sectionTitle, { color: T.textPrimary, flex: 1, marginLeft: 8, marginBottom: 0 }]}>
                Miniatures ({effectiveNumPages} pages)
              </Text>
              <Pressable onPress={() => setThumbnailsOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={T.textMuted} />
              </Pressable>
            </View>
            <FlatList
              data={pageNumbers}
              keyExtractor={(n) => `thumb-${n}`}
              renderItem={renderThumbnailItem}
              numColumns={3}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 8, paddingBottom: 32 }}
              initialScrollIndex={Math.max(0, page - 2)}
              getItemLayout={(_, index) => ({ length: 120, offset: 120 * Math.floor(index / 3), index })}
              onScrollToIndexFailed={() => {}}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── SEARCH MODAL ── */}
      <Modal visible={searchOpen} transparent animationType="fade" onRequestClose={() => setSearchOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setSearchOpen(false)}>
          <Pressable style={[styles.searchSheet, { backgroundColor: T.surface }]} onPress={() => {}}>
            <View style={[styles.searchHeader, { borderBottomColor: T.border }]}>
              <Ionicons name="search" size={20} color={T.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: T.textPrimary }]}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Rechercher dans cette édition..."
                placeholderTextColor={T.textMuted}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
                autoFocus
              />
              <Pressable onPress={handleSearch} disabled={searching}
                style={[styles.searchBtn, { backgroundColor: T.ctGreen }, searching && { opacity: 0.5 }]}>
                {searching ? <ActivityIndicator size={14} color="#fff" /> :
                  <Text style={styles.searchBtnText}>Chercher</Text>}
              </Pressable>
              <Pressable onPress={() => setSearchOpen(false)} hitSlop={8} style={styles.searchClose}>
                <Ionicons name="close" size={20} color={T.textMuted} />
              </Pressable>
            </View>
            <View style={styles.searchBody}>
              {searching ? (
                <View style={styles.searchEmpty}>
                  <ActivityIndicator size="small" color={T.textMuted} />
                  <Text style={[styles.searchEmptyText, { color: T.textMuted }]}>Recherche...</Text>
                </View>
              ) : searchDone && searchResults.length === 0 ? (
                <View style={styles.searchEmpty}>
                  <Text style={[styles.searchEmptyText, { color: T.textMuted }]}>Aucun résultat.</Text>
                </View>
              ) : searchResults.length > 0 ? (
                <FlatList
                  data={searchResults}
                  keyExtractor={(_, i) => String(i)}
                  style={{ maxHeight: 400 }}
                  ListHeaderComponent={
                    <Text style={[styles.searchCount, { color: T.textMuted }]}>
                      {searchResults.length} résultat{searchResults.length > 1 ? "s" : ""}
                    </Text>
                  }
                  renderItem={({ item }) => (
                    <Pressable onPress={() => { goToPage(item.pageNumber); setSearchOpen(false); }}
                      style={[styles.searchResultItem, { borderBottomColor: T.borderLight }]}>
                      <View style={[styles.searchResultBadge, { backgroundColor: T.ctGreen + "26" }]}>
                        <Text style={[styles.searchResultBadgeText, { color: T.ctGreen }]}>{item.pageNumber}</Text>
                      </View>
                      <View style={styles.searchResultBody}>
                        <Text style={[styles.searchResultPage, { color: T.textSecondary }]}>Page {item.pageNumber}</Text>
                        {renderHighlightedSnippet(item.snippet, searchQuery)}
                      </View>
                    </Pressable>
                  )}
                />
              ) : (
                <View style={styles.searchEmpty}>
                  <Text style={[styles.searchEmptyText, { color: T.textMuted }]}>Saisissez un mot-clé.</Text>
                </View>
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── TOC MODAL ── */}
      <Modal visible={tocOpen} transparent animationType="slide" onRequestClose={() => setTocOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setTocOpen(false)}>
          <Pressable style={[styles.settingsSheet, { backgroundColor: T.surface }]} onPress={() => {}}>
            <View style={[styles.sheetHandle, { backgroundColor: T.border }]} />
            <View style={[styles.searchHeader, { borderBottomColor: T.border }]}>
              <Ionicons name="list" size={18} color={T.ctGreen} />
              <Text style={[styles.sectionTitle, { color: T.textPrimary, flex: 1, marginLeft: 8, marginBottom: 0 }]}>Table des matières</Text>
              <Pressable onPress={() => setTocOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={T.textMuted} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 480 }}>
              {editionToc?.coverEntry && (
                <View style={{ margin: 12, marginBottom: 4, borderRadius: 10, borderWidth: 1, borderColor: T.ctGreen + "40", overflow: "hidden" }}>
                  <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: T.ctGreen + "25", backgroundColor: T.ctGreen + "10", flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Ionicons name="star" size={12} color={T.ctGreen} />
                    <Text style={{ fontSize: 10, fontWeight: "800", color: T.ctGreen, letterSpacing: 1, textTransform: "uppercase" }}>À la une</Text>
                  </View>
                  <Pressable onPress={() => { goToPage(editionToc.coverEntry!.pageNumber); setTocOpen(false); }}
                    style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12 }}>
                    <View style={[styles.searchResultBadge, { backgroundColor: T.ctGreen + "26" }]}>
                      <Text style={[styles.searchResultBadgeText, { color: T.ctGreen }]}>{editionToc.coverEntry.pageNumber}</Text>
                    </View>
                    <Text style={{ flex: 1, fontSize: 14, fontWeight: "700", color: T.textPrimary }} numberOfLines={2}>{editionToc.coverEntry.title}</Text>
                  </Pressable>
                </View>
              )}
              {(() => {
                const entries = editionToc?.entries ?? [];
                const sectionOrder = editionToc?.sectionOrder ?? [];
                const groups = new Map<string, typeof entries>();
                for (const e of entries) {
                  const sec = e.section || "Général";
                  if (!groups.has(sec)) groups.set(sec, []);
                  groups.get(sec)!.push(e);
                }
                const ordered = [...(sectionOrder.length ? sectionOrder : []), ...Array.from(groups.keys()).filter(k => !sectionOrder.includes(k))];
                return ordered.filter(k => groups.has(k)).map((section) => {
                  const secEntries = groups.get(section)!;
                  const collapsed = tocSectionCollapsed[section] ?? false;
                  return (
                    <View key={section} style={{ marginHorizontal: 12, marginBottom: 8 }}>
                      <Pressable onPress={() => setTocSectionCollapsed(prev => ({ ...prev, [section]: !prev[section] }))}
                        style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 }}>
                        <View style={{ flex: 1, height: 1, backgroundColor: T.border }} />
                        <Text style={{ fontSize: 10, fontWeight: "800", color: T.ctGreen, letterSpacing: 1, textTransform: "uppercase" }}>{section}</Text>
                        <Ionicons name={collapsed ? "chevron-down" : "chevron-up"} size={12} color={T.ctGreen} />
                        <View style={{ flex: 1, height: 1, backgroundColor: T.border }} />
                      </Pressable>
                      {!collapsed && secEntries.map((entry) => (
                        <Pressable key={entry.id} onPress={() => { goToPage(entry.pageNumber); setTocOpen(false); }}
                          style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: T.borderLight }}>
                          <View style={[styles.searchResultBadge, { backgroundColor: T.surfaceMuted }]}>
                            <Text style={[styles.searchResultBadgeText, { color: T.textMuted }]}>{entry.pageNumber}</Text>
                          </View>
                          <Text style={{ flex: 1, fontSize: 13, fontWeight: entry.level === 1 ? "700" : "400", color: entry.level === 1 ? T.textPrimary : T.textSecondary }} numberOfLines={2}>{entry.title}</Text>
                          <Text style={{ fontSize: 10, color: T.textMuted, marginTop: 2 }}>p. {entry.pageNumber}</Text>
                        </Pressable>
                      ))}
                    </View>
                  );
                });
              })()}
              <View style={{ height: 24 }} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/* ================================================================== */
/*  STYLES                                                              */
/* ================================================================== */
const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    height: 56, borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", flex: 1, gap: 8 },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  headerTitleBlock: { flex: 1 },
  headerTitle: { fontSize: 14, fontWeight: "700" },
  headerSubtitle: { fontSize: 11, marginTop: 1 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  headerIconBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderRadius: 18, borderWidth: 1 },

  progressLine: { height: 2, width: "100%" },
  progressLineFill: { height: "100%" },

  viewer: { flex: 1 },

  loadingOverlay: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", paddingBottom: 60 },
  loadingText: { marginTop: 16, fontSize: 13, fontWeight: "600", textAlign: "center", paddingHorizontal: 24 },
  loadingSubText: { marginTop: 8, fontSize: 11, textAlign: "center" },
  retryBtn: { paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8 },
  retryText: { fontSize: 14, fontWeight: "700", color: "#1f2937" },

  footer: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingTop: 8,
  },
  footerNavBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: 20 },
  footerNavBtnDisabled: { opacity: 0.3 },
  footerCenter: { flexDirection: "row", alignItems: "center", gap: 10 },
  pageInputRow: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  pageInputField: { width: 38, height: 28, fontSize: 14, fontWeight: "700", textAlign: "center", paddingVertical: 0 },
  pageSep: { fontSize: 13, opacity: 0.5 },
  pageTotal: { fontSize: 13, opacity: 0.5, fontVariant: ["tabular-nums"] },
  pagePercent: { fontSize: 11, fontWeight: "600" },

  pageImageWrapper: { position: "relative", overflow: "hidden" },
  wmGrid: { position: "absolute", inset: 0, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", transform: [{ rotate: "-30deg" }] },
  wmText: { fontSize: 10, color: "rgba(0,0,0,0.05)", fontWeight: "bold", letterSpacing: 1, margin: 8 },

  bookPageSlot: { overflow: "hidden", position: "relative" },

  thumbCell: { flex: 1, margin: 4, borderRadius: 6, overflow: "hidden", borderWidth: 1, borderColor: "transparent", alignItems: "center" },
  thumbImage: { width: "100%", aspectRatio: 0.707, borderRadius: 4 },
  thumbLabel: { fontSize: 10, fontWeight: "600", marginTop: 4, marginBottom: 4 },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  settingsSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, maxHeight: "80%" },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 16 },

  sectionTitle: { fontSize: 10, fontWeight: "800", letterSpacing: 1.5, textTransform: "uppercase", marginTop: 20, marginBottom: 10 },
  settingsSubLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginTop: 12, marginBottom: 6, opacity: 0.7 },

  zoomRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 20 },
  zoomBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  zoomLabel: { fontSize: 18, fontWeight: "700", width: 60, textAlign: "center" },

  modeRow: { flexDirection: "row", gap: 8 },
  modeCard: { flex: 1, alignItems: "center", padding: 10, borderRadius: 12, borderWidth: 1.5, gap: 4 },
  modeCardLabel: { fontSize: 11, fontWeight: "700" },
  modeCardDesc: { fontSize: 9 },

  themeRow: { flexDirection: "row", gap: 10, justifyContent: "space-between" },
  themeCard: { flex: 1, alignItems: "center", padding: 8, borderRadius: 12, borderWidth: 1.5 },
  themePreview: { width: "100%", aspectRatio: 3 / 4, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center", gap: 4, padding: 8 },
  themeLine: { height: 3, borderRadius: 1.5 },
  themeLabel: { marginTop: 6, fontSize: 11, fontWeight: "600" },
  themeCheck: { position: "absolute", top: 4, right: 4 },

  ttsStyleRow: { flexDirection: "row", gap: 8 },
  ttsCard: { flex: 1, alignItems: "center", padding: 10, borderRadius: 10 },
  ttsCardLabel: { fontSize: 12, fontWeight: "700" },
  ttsCardDesc: { fontSize: 9, marginTop: 2 },

  toggleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 16, paddingVertical: 8 },
  toggleLabel: { fontSize: 13 },
  toggle: { width: 44, height: 24, borderRadius: 12, justifyContent: "center", padding: 2 },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },
  toggleThumbOn: { transform: [{ translateX: 20 }] },

  voiceChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginRight: 6, borderWidth: 1 },
  voiceChipText: { fontSize: 11 },

  searchSheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: "80%", overflow: "hidden" },
  searchHeader: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  searchInput: { flex: 1, height: 36, fontSize: 14 },
  searchBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16 },
  searchBtnText: { fontSize: 12, fontWeight: "700", color: "#fff" },
  searchClose: { width: 32, height: 32, alignItems: "center", justifyContent: "center", borderRadius: 16 },
  searchBody: { paddingBottom: 32 },
  searchEmpty: { alignItems: "center", justifyContent: "center", padding: 32, gap: 8 },
  searchEmptyText: { fontSize: 13 },
  searchCount: { fontSize: 10, fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase", paddingHorizontal: 16, paddingVertical: 8 },
  searchResultItem: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  searchResultBadge: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  searchResultBadgeText: { fontSize: 10, fontWeight: "700" },
  searchResultBody: { flex: 1 },
  searchResultPage: { fontSize: 12, fontWeight: "600" },
  searchResultSnippet: { fontSize: 11, lineHeight: 16, marginTop: 2 },
  searchHighlight: { backgroundColor: "rgba(216,177,91,0.4)", borderRadius: 2 },
});
