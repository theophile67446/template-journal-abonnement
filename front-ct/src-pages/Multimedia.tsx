"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Grid3X3,
  Image as ImageIcon,
  Lock,
  Maximize2,
  Mic,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Star,
  Video,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { EmptyMultimedia } from "../components/EmptyState";
import { useMultimedia } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";

// ── Types ──────────────────────────────────────────────────────────────────────

type MediaType = "all" | "video" | "podcast" | "gallery" | "live";

interface GalleryImage {
  id: number;
  url: string;
  caption: string;
}

interface MediaItem {
  id: string;
  documentId: string;
  slug: string;
  title: string;
  type: Exclude<MediaType, "all">;
  category: string;
  description: string;
  duration: string;
  date: string;
  thumbnail: string;
  mediaUrl: string;
  views: number;
  isFeatured: boolean;
  isPremium: boolean;
  sourceLabel: string;
  tags: string[];
  galleryImages: GalleryImage[];
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const FALLBACK = "/images/ct.jpeg";

function toEmbedUrl(url: string): string | null {
  if (!url) return null;
  if (/youtube\.com\/embed|youtube-nocookie\.com\/embed|player\.vimeo\.com/.test(url)) return url;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com") && u.searchParams.get("v"))
      return `https://www.youtube.com/embed/${u.searchParams.get("v")}`;
    if (u.hostname === "youtu.be") {
      const v = u.pathname.slice(1);
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
    if (u.hostname.includes("vimeo.com")) {
      const v = u.pathname.split("/").filter(Boolean).pop();
      return v ? `https://player.vimeo.com/video/${v}` : null;
    }
  } catch { /* invalid URL */ }
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  return null;
}

function isVideoFile(url: string) { return /\.(mp4|webm|ogg|ogv)(\?|$)/i.test(url); }
function isAudioFile(url: string) { return /\.(mp3|aac|wav|ogg|oga|flac|m4a)(\?|$)/i.test(url); }
function isSoundCloud(url: string): boolean {
  try { return new URL(url).hostname.replace("www.", "") === "soundcloud.com"; } catch { return false; }
}
function soundcloudEmbedUrl(url: string): string {
  return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%230A8A43&auto_play=false&hide_related=false&show_comments=false&show_user=true&visual=true`;
}
function isSpotify(url: string): boolean {
  try { return new URL(url).hostname === "open.spotify.com"; } catch { return false; }
}
function spotifyEmbedUrl(url: string): string {
  return url.replace("https://open.spotify.com/", "https://open.spotify.com/embed/") + "?utm_source=generator";
}
function isImageFile(url: string) { return /\.(jpe?g|png|gif|webp|svg|avif)(\?|$)/i.test(url); }

function getThumb(item: MediaItem): string {
  if (item.thumbnail) return item.thumbnail;
  if (item.type === "gallery" && isImageFile(item.mediaUrl))
    return item.mediaUrl;
  try {
    const u = new URL(item.mediaUrl ?? "");
    const v = u.hostname.includes("youtube.com")
      ? u.searchParams.get("v")
      : u.hostname === "youtu.be" ? u.pathname.slice(1) : null;
    if (v) return `https://img.youtube.com/vi/${v}/hqdefault.jpg`;
  } catch { /* empty */ }
  return FALLBACK;
}

function formatViews(n: number) {
  if (!n) return "0 vue";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M vues`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k vues`;
  return `${n} vue${n > 1 ? "s" : ""}`;
}

// ── Badges & meta ──────────────────────────────────────────────────────────────

const TYPE_META: Record<Exclude<MediaType, "all">, { label: string; icon: React.ReactNode; bg: string; text: string }> = {
  video:       { label: "Vidéo",       icon: <Video    className="w-3 h-3" />, bg: "bg-red-600",    text: "text-white" },
  podcast:     { label: "Podcast",     icon: <Mic      className="w-3 h-3" />, bg: "bg-emerald-600", text: "text-white" },
  gallery:     { label: "Galerie",     icon: <ImageIcon className="w-3 h-3" />, bg: "bg-amber-500",  text: "text-white" },
  live:        { label: "Live",        icon: <Zap      className="w-3 h-3 fill-current" />, bg: "bg-red-500", text: "text-white" },
};

function TypeBadge({ type }: { type: Exclude<MediaType, "all"> }) {
  const m = TYPE_META[type];
  if (!m) return null;
  return (
    <span className={`inline-flex items-center gap-1 ${m.bg} ${m.text} text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-md`}>
      {m.icon} {m.label}
    </span>
  );
}

// ── Modale vidéo / live / podcast YouTube ──────────────────────────────────────

function VideoModal({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  const { t } = useI18n();
  const embedUrl = toEmbedUrl(item.mediaUrl);
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <TypeBadge type={item.type} />
            {item.sourceLabel && (
              <span className="text-xs text-gray-500 font-medium">{item.sourceLabel}</span>
            )}
          </div>
          <button type="button" onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-gray-600" />
          </button>
        </div>

        {/* Lecteur */}
        <div className={isSoundCloud(item.mediaUrl) ? "bg-white" : "aspect-video bg-black"}>
          {embedUrl ? (
            <iframe src={embedUrl} title={item.title} className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen />
          ) : isSoundCloud(item.mediaUrl) ? (
            <iframe
              src={soundcloudEmbedUrl(item.mediaUrl)}
              title={item.title}
              className="w-full"
              style={{ height: 166 }}
              scrolling="no"
              frameBorder="no"
              allow="autoplay"
            />
          ) : isVideoFile(item.mediaUrl) ? (
            <video src={item.mediaUrl} controls className="w-full h-full" poster={getThumb(item)} />
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400 text-sm">
              {t("multimedia.playerUnavailable")}
            </div>
          )}
        </div>

        {/* Infos */}
        <div className="px-6 py-5">
          <h3 className="text-xl font-black text-gray-900 mb-1">{item.title}</h3>
          <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
            {item.date && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{item.date}</span>}
            {item.views > 0 && <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{formatViews(item.views)}</span>}
          </div>
          {item.description && <p className="text-sm text-gray-600 leading-relaxed">{item.description}</p>}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Lightbox galerie ───────────────────────────────────────────────────────────

function GalleryModal({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  // Construire la liste d'images : galleryImages Strapi en priorité, sinon mediaUrl
  const images: GalleryImage[] = item.galleryImages?.length
    ? item.galleryImages
    : item.mediaUrl
      ? [{ id: 0, url: item.mediaUrl, caption: item.description || "" }]
      : [];

  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0);
  const [view, setView] = useState<"single" | "grid">("single");
  const thumbsRef = useRef<HTMLDivElement>(null);

  function navigate(dir: number) {
    const next = current + dir;
    if (next < 0 || next >= images.length) return;
    setDirection(dir);
    setCurrent(next);
  }

  function goTo(idx: number) {
    setDirection(idx > current ? 1 : -1);
    setCurrent(idx);
    setView("single");
    // Centrer le thumbnail actif
    setTimeout(() => {
      const el = thumbsRef.current?.children[idx] as HTMLElement | undefined;
      el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }, 50);
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft")  navigate(-1);
      if (e.key === "ArrowRight") navigate(1);
      if (e.key === "Escape")     onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, images.length]);

  // Centrer le thumbnail quand current change
  useEffect(() => {
    const el = thumbsRef.current?.children[current] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [current]);

  const img = images[current];
  const hasMultiple = images.length > 1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] bg-black flex flex-col"
      onClick={onClose}
    >
      {/* ── En-tête ── */}
      <div
        className="flex-shrink-0 flex items-center justify-between px-5 py-3 bg-gradient-to-b from-black/90 to-transparent absolute top-0 left-0 right-0 z-20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 min-w-0">
          <TypeBadge type={item.type} />
          <div className="min-w-0">
            <h3 className="font-black text-white text-sm sm:text-base line-clamp-1 leading-tight">{item.title}</h3>
            <div className="flex items-center gap-2 text-white/50 text-xs mt-0.5">
              {item.sourceLabel && <span>{item.sourceLabel}</span>}
              {item.date && <><span>·</span><span>{item.date}</span></>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0 ml-4">
          {hasMultiple && (
            <span className="text-white/60 text-sm font-bold tabular-nums">
              {current + 1} / {images.length}
            </span>
          )}
          {hasMultiple && (
            <button
              type="button"
              onClick={() => setView(v => v === "grid" ? "single" : "grid")}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${view === "grid" ? "bg-white/20" : "hover:bg-white/10"}`}
              title={view === "grid" ? "Vue image" : "Vue grille"}
            >
              {view === "grid" ? <Maximize2 className="w-4 h-4 text-white" /> : <Grid3X3 className="w-4 h-4 text-white" />}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {/* ── Vue grille ── */}
      {view === "grid" ? (
        <div
          className="flex-1 overflow-y-auto pt-16 pb-4 px-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-w-5xl mx-auto">
            {images.map((img, i) => (
              <button
                key={img.id || i}
                type="button"
                onClick={() => goTo(i)}
                className={`relative aspect-square overflow-hidden rounded-xl group transition-all ${
                  i === current ? "ring-2 ring-white ring-offset-2 ring-offset-black" : "opacity-70 hover:opacity-100"
                }`}
              >
                <img src={img.url} alt={img.caption || ""} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                <span className="absolute bottom-1.5 right-1.5 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                  {i + 1}
                </span>
                {img.caption && (
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <p className="text-white text-[10px] line-clamp-2">{img.caption}</p>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* ── Vue image ── */
        <>
          {/* Image principale */}
          <div
            className="flex-1 flex items-center justify-center relative pt-14 pb-2"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Prev */}
            {hasMultiple && (
              <button
                type="button"
                onClick={() => navigate(-1)}
                disabled={current === 0}
                className="absolute left-3 sm:left-6 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 disabled:opacity-20 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-6 h-6 text-white" />
              </button>
            )}

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={img?.url}
                initial={{ opacity: 0, x: direction * 60 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -60 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="flex items-center justify-center w-full h-full px-14 sm:px-20"
              >
                {img ? (
                  <img
                    src={img.url}
                    alt={img.caption || item.title}
                    className="max-h-[58vh] max-w-full object-contain rounded-xl shadow-2xl select-none"
                    draggable={false}
                    onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK; }}
                  />
                ) : (
                  <div className="text-center text-white/30">
                    <ImageIcon className="w-16 h-16 mx-auto mb-3" />
                    <p className="text-sm">Aucune image</p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Next */}
            {hasMultiple && (
              <button
                type="button"
                onClick={() => navigate(1)}
                disabled={current === images.length - 1}
                className="absolute right-3 sm:right-6 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 disabled:opacity-20 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-6 h-6 text-white" />
              </button>
            )}
          </div>

          {/* Caption + actions */}
          <div className="flex-shrink-0 flex items-center justify-between gap-4 px-5 py-2" onClick={(e) => e.stopPropagation()}>
            <p className="text-white/60 text-sm italic line-clamp-1 flex-1">
              {img?.caption || item.description || ""}
            </p>
            {img?.url && (
              <a
                href={img.url}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                title="Télécharger"
              >
                <Download className="w-4 h-4 text-white/70" />
              </a>
            )}
          </div>

          {/* Bande de miniatures */}
          {hasMultiple && (
            <div
              ref={thumbsRef}
              className="flex-shrink-0 flex gap-2 px-4 pb-4 overflow-x-auto scrollbar-hide"
              style={{ scrollbarWidth: "none" }}
              onClick={(e) => e.stopPropagation()}
            >
              {images.map((thumb, i) => (
                <button
                  key={thumb.id || i}
                  type="button"
                  onClick={() => goTo(i)}
                  className={`flex-shrink-0 w-14 h-10 sm:w-16 sm:h-12 rounded-lg overflow-hidden transition-all duration-200 ${
                    i === current
                      ? "ring-2 ring-white opacity-100 scale-105"
                      : "opacity-40 hover:opacity-70"
                  }`}
                >
                  <img
                    src={thumb.url}
                    alt=""
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK; }}
                  />
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}

// ── Lecteur podcast audio ──────────────────────────────────────────────────────

function PodcastModal({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState("0:00");
  const [totalTime, setTotalTime] = useState("—");

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) a.play().catch(() => setPlaying(false));
    else a.pause();
  }, [playing]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => {
      const d = a.duration || 0;
      setProgress(d ? (a.currentTime / d) * 100 : 0);
      setCurrentTime(fmt(a.currentTime));
    };
    const onMeta = () => setTotalTime(fmt(a.duration));
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onMeta);
    return () => { a.removeEventListener("timeupdate", onTime); a.removeEventListener("loadedmetadata", onMeta); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Spotify : iframe embed officiel
  if (isSpotify(item.mediaUrl)) {
    return (
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
          className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <TypeBadge type="podcast" />
              <span className="text-xs text-gray-500 font-medium">{item.sourceLabel || "Spotify"}</span>
            </div>
            <button type="button" onClick={onClose}
              className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-gray-600" />
            </button>
          </div>
          <div className="p-5">
            <h3 className="font-black text-gray-900 text-base mb-3 line-clamp-2">{item.title}</h3>
            <iframe
              src={spotifyEmbedUrl(item.mediaUrl)}
              title={item.title}
              className="w-full rounded-xl"
              style={{ height: 152 }}
              frameBorder="no"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          </div>
        </motion.div>
      </motion.div>
    );
  }

  // Source inconnue (Deezer, lien web, etc.) : lien externe
  if (!isAudioFile(item.mediaUrl) && !isSoundCloud(item.mediaUrl)) {
    return (
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
          className="w-full max-w-sm rounded-2xl bg-white shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
            <TypeBadge type="podcast" />
            <button type="button" onClick={onClose}
              className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-gray-600" />
            </button>
          </div>
          <div className="p-6 text-center">
            <div className="w-20 h-20 mx-auto rounded-2xl overflow-hidden shadow mb-4 border border-gray-100">
              <img src={getThumb(item)} alt={item.title} className="w-full h-full object-cover" />
            </div>
            <h3 className="font-black text-gray-900 text-base mb-1 line-clamp-2">{item.title}</h3>
            {item.sourceLabel && <p className="text-xs text-gray-400 mb-4">{item.sourceLabel}</p>}
            <a
              href={item.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-colors"
            >
              <Mic className="w-4 h-4" /> Écouter
            </a>
          </div>
        </motion.div>
      </motion.div>
    );
  }

  // SoundCloud : widget officiel, pas besoin du lecteur audio natif
  if (isSoundCloud(item.mediaUrl)) {
    return (
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
          className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <TypeBadge type="podcast" />
              <span className="text-xs text-gray-500 font-medium">{item.sourceLabel || "SoundCloud"}</span>
            </div>
            <button type="button" onClick={onClose}
              className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-gray-600" />
            </button>
          </div>
          <div className="p-5">
            <h3 className="font-black text-gray-900 text-base mb-3 line-clamp-2">{item.title}</h3>
            <iframe
              src={soundcloudEmbedUrl(item.mediaUrl)}
              title={item.title}
              className="w-full rounded-xl"
              style={{ height: 166 }}
              scrolling="no"
              frameBorder="no"
              allow="autoplay"
            />
          </div>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
        className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end px-4 pt-4">
          <button type="button" onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="px-8 pb-8">
          {/* Artwork */}
          <div className="w-44 h-44 mx-auto rounded-2xl overflow-hidden shadow-lg mb-6 border border-gray-100">
            <img src={getThumb(item)} alt={item.title} className="w-full h-full object-cover" />
          </div>

          {/* Infos */}
          <div className="text-center mb-6">
            <span className="text-xs font-black text-emerald-600 uppercase tracking-widest">{item.category || "Podcast"}</span>
            <h3 className="text-base font-black text-gray-900 mt-1 leading-tight line-clamp-2">{item.title}</h3>
            <p className="text-xs text-gray-400 mt-1">{item.sourceLabel}</p>
          </div>

          {/* Barre de progression */}
          <div
            className="h-1 bg-gray-200 rounded-full overflow-hidden cursor-pointer mb-1"
            onClick={(e) => {
              const a = audioRef.current;
              if (!a || !a.duration) return;
              const r = e.currentTarget.getBoundingClientRect();
              a.currentTime = ((e.clientX - r.left) / r.width) * a.duration;
            }}
          >
            <div className="h-full bg-emerald-500 transition-all rounded-full" style={{ width: `${progress}%` }} />
          </div>
          <div className="flex justify-between text-[10px] text-gray-400 mb-6">
            <span>{currentTime}</span><span>{totalTime}</span>
          </div>

          {/* Contrôles */}
          <div className="flex items-center justify-center gap-8">
            <button type="button" className="text-gray-400 hover:text-gray-700 transition-colors"
              onClick={() => { if (audioRef.current) audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 15); }}
            >
              <SkipBack className="w-6 h-6" />
            </button>
            <button type="button" onClick={() => setPlaying((v) => !v)}
              className="w-14 h-14 bg-emerald-600 hover:bg-emerald-700 rounded-full flex items-center justify-center text-white shadow-lg transition-colors"
            >
              {playing ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>
            <button type="button" className="text-gray-400 hover:text-gray-700 transition-colors"
              onClick={() => { if (audioRef.current) audioRef.current.currentTime += 30; }}
            >
              <SkipForward className="w-6 h-6" />
            </button>
          </div>
        </div>

        <audio ref={audioRef} src={item.mediaUrl} onEnded={() => setPlaying(false)} />
      </motion.div>
    </motion.div>
  );
}

// ── Sentinel scroll infini ─────────────────────────────────────────────────────

function ScrollSentinel({ onVisible }: { onVisible: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) onVisible(); },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onVisible]);
  return <div ref={ref} className="h-1" aria-hidden />;
}

// ── Carte média ────────────────────────────────────────────────────────────────

function MediaCard({ item, onClick }: { item: MediaItem; onClick: () => void }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
    >
      <button type="button" onClick={onClick} className="relative w-full text-left overflow-hidden block">
        <div className="overflow-hidden bg-gray-100 aspect-video">
          <img
            src={getThumb(item)}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>

        {/* Overlay dégradé */}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent" />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <TypeBadge type={item.type} />
          {item.isFeatured && (
            <span className="flex items-center gap-1 bg-amber-400 text-amber-900 text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-wider">
              <Star className="w-2.5 h-2.5 fill-current" /> À la une
            </span>
          )}
        </div>

        {/* Durée */}
        {item.duration && (
          <div className="absolute bottom-3 right-3 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded">
            {item.duration}
          </div>
        )}

        {/* Overlay play */}
        {!item.isPremium && (item.type === "video" || item.type === "live" || item.type === "podcast") && (
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
              <Play className="w-5 h-5 fill-current text-gray-900 ml-0.5" />
            </span>
          </div>
        )}

        {/* Premium lock */}
        {item.isPremium && (
          <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Lock className="w-8 h-8 text-amber-400" />
            <span className="text-[10px] font-black text-white uppercase tracking-widest">Abonnement requis</span>
          </div>
        )}
      </button>

      {/* Contenu texte */}
      <div className="p-4">
        <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-2">
          {item.category && (
            <span className="font-bold text-[#0A8A43] uppercase tracking-wider">{item.category}</span>
          )}
          {item.category && (item.date || item.views > 0) && <span>·</span>}
          {item.date && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{item.date}</span>}
          {item.views > 0 && <span className="flex items-center gap-1 ml-auto"><Eye className="w-3 h-3" />{formatViews(item.views)}</span>}
        </div>

        <h3 className="font-black text-[15px] text-gray-900 group-hover:text-[#0A8A43] transition-colors line-clamp-2 leading-snug">
          {item.title}
        </h3>

        {item.description && (
          <p className="text-xs text-gray-500 mt-1.5 line-clamp-2 leading-relaxed">{item.description}</p>
        )}

        {item.sourceLabel && (
          <p className="text-[11px] text-gray-400 mt-2 font-medium">{item.sourceLabel}</p>
        )}
      </div>
    </motion.article>
  );
}

// ── Filtres ────────────────────────────────────────────────────────────────────

const FILTERS: { id: MediaType; label: string }[] = [
  { id: "all",         label: "Tout" },
  { id: "video",       label: "Vidéos" },
  { id: "podcast",     label: "Podcasts" },
  { id: "gallery",     label: "Galeries" },
  { id: "live",        label: "Lives" },
];

// ── Page principale ────────────────────────────────────────────────────────────

export default function Multimedia() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [activeType, setActiveType] = useState<MediaType>(() => {
    const t = searchParams?.get("type") as MediaType | null;
    return t && FILTERS.map((f) => f.id).includes(t) ? t : "all";
  });
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(10);

  const [modal, setModal] = useState<{ kind: "video" | "gallery" | "podcast"; item: MediaItem } | null>(null);

  const { data, loading, error } = useMultimedia();
  const media = (data || []) as MediaItem[];

  // Réinitialise le lazy-loading à chaque changement de filtre ou de recherche
  useEffect(() => { setVisibleCount(10); }, [activeType, query]);

  useEffect(() => {
    const id = searchParams?.get("id");
    if (!id || media.length === 0) return;
    const item = media.find((m) => m.id === id || m.slug === id);
    if (item) openItem(item);
    router.replace("/multimedia", { scroll: false });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media]);

  function openItem(item: MediaItem) {
    if (item.isPremium) return;
    if (item.type === "gallery")
      setModal({ kind: "gallery", item });
    else if (item.type === "podcast")
      setModal({ kind: "podcast", item });
    else
      setModal({ kind: "video", item });
  }

  const featured = useMemo(() => media.find((i) => i.isFeatured) || media[0], [media]);

  const filteredMedia = useMemo(() => {
    let items = activeType === "all" ? media : media.filter((i) => i.type === activeType);
    const q = query.trim().toLowerCase();
    if (q) {
      items = items.filter((i) =>
        i.title.toLowerCase().includes(q) ||
        (i.description ?? "").toLowerCase().includes(q) ||
        (i.sourceLabel ?? "").toLowerCase().includes(q) ||
        (i.category ?? "").toLowerCase().includes(q) ||
        (i.tags ?? []).some((tag) => tag.toLowerCase().includes(q))
      );
    }
    return items;
  }, [activeType, media, query]);

  const visibleMedia = filteredMedia.slice(0, visibleCount);
  const hasMore = visibleCount < filteredMedia.length;

  const counts = useMemo(() => ({
    video:       media.filter((i) => i.type === "video").length,
    podcast:     media.filter((i) => i.type === "podcast").length,
    gallery:     media.filter((i) => i.type === "gallery").length,
    live:        media.filter((i) => i.type === "live").length,
  }), [media]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          <div className="grid lg:grid-cols-[380px_1fr] gap-10 items-center">

            {/* Gauche — texte + stats */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <div className="flex items-center gap-2 mb-5">
                <Activity className="w-3.5 h-3.5 text-[#0A8A43]" />
                <span className="text-[11px] font-black text-[#0A8A43] uppercase tracking-widest">Multimédia CT</span>
              </div>

              <h1 className="text-4xl lg:text-5xl font-black text-gray-900 leading-[1.1] mb-4">
                L'actualité<br />
                <span className="text-[#0A8A43]">en images</span><br />
                et en sons
              </h1>

              <p className="text-gray-400 text-sm leading-relaxed mb-8 max-w-xs">
                Vidéos, reportages, galeries et podcasts de la rédaction Cameroon Tribune.
              </p>

              {/* Stats — simples, monochrome */}
              {!loading && media.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {(Object.entries(counts) as [Exclude<MediaType,"all">, number][])
                    .filter(([, n]) => n > 0)
                    .map(([type, count]) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setActiveType(type)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          activeType === type
                            ? "bg-gray-900 text-white border-gray-900"
                            : "bg-white text-gray-600 border-gray-200 hover:border-gray-400 hover:text-gray-900"
                        }`}
                      >
                        {count} {TYPE_META[type].label}{count > 1 ? "s" : ""}
                      </button>
                    ))}
                </div>
              )}
            </motion.div>

            {/* Droite — carte featured */}
            {featured && !loading && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative w-full"
              >
                {/* conteneur avec ratio explicite */}
                <div className="relative w-full rounded-2xl overflow-hidden shadow-lg border border-gray-100" style={{ paddingBottom: "56.25%" }}>
                  <img
                    src={getThumb(featured)}
                    alt={featured.title}
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

                  {/* Badges */}
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    <TypeBadge type={featured.type} />
                    {featured.sourceLabel && (
                      <span className="text-[10px] font-semibold bg-black/40 text-white backdrop-blur-sm px-2 py-1 rounded">
                        {featured.sourceLabel}
                      </span>
                    )}
                  </div>

                  {/* Bouton play centré */}
                  <button
                    type="button"
                    onClick={() => openItem(featured)}
                    className="absolute inset-0 flex items-center justify-center group"
                    aria-label={`Lire : ${featured.title}`}
                  >
                    <span className="w-16 h-16 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-xl transition-transform group-hover:scale-110">
                      <Play className="w-7 h-7 fill-current text-gray-900 ml-1" />
                    </span>
                  </button>

                  {/* Infos bas */}
                  <div className="absolute bottom-0 left-0 right-0 p-5 pointer-events-none">
                    <span className="text-[#E8C21A] text-[10px] font-black uppercase tracking-widest">À la une</span>
                    <h2 className="text-xl font-black text-white mt-1 line-clamp-2 leading-tight">
                      {featured.title}
                    </h2>
                    {featured.date && (
                      <p className="text-white/50 text-xs mt-2 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {featured.date}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* ── Grille contenus ────────────────────────────────────────────── */}
      <main className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">

        {/* Filtres + Recherche */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-gray-900">{t("sections.seeAll")}</h2>
              <p className="text-sm text-gray-400 mt-0.5">
                {loading
                  ? t("common.loading")
                  : query
                    ? `${filteredMedia.length} résultat${filteredMedia.length !== 1 ? "s" : ""} pour « ${query} »`
                    : `${visibleMedia.length} / ${filteredMedia.length} ${t("multimedia.contents")}`}
              </p>
            </div>

            {/* Barre de recherche */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher un titre, une source…"
                className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-[#0A8A43] transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveType(f.id)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                  activeType === f.id
                    ? "bg-[#0A8A43] text-white shadow-sm"
                    : "bg-white text-gray-500 border border-gray-200 hover:border-[#0A8A43] hover:text-[#0A8A43]"
                }`}
              >
                {t(`multimedia.filters.${f.id}`)}
              </button>
            ))}
          </div>
        </div>

        {/* Grille */}
        {error ? (
          <EmptyMultimedia className="w-full" />
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl bg-white border border-gray-100 overflow-hidden animate-pulse">
                <div className="aspect-video bg-gray-200" />
                <div className="p-4 space-y-3">
                  <div className="h-3 bg-gray-200 rounded w-1/3" />
                  <div className="h-4 bg-gray-200 rounded" />
                  <div className="h-3 bg-gray-200 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredMedia.length === 0 ? (
          <div className="py-20 text-center">
            <ImageIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            {query ? (
              <>
                <p className="text-gray-500 font-bold mb-1">Aucun résultat pour « {query} »</p>
                <p className="text-gray-400 text-sm">Essayez un autre mot-clé ou changez de filtre.</p>
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="mt-4 inline-flex items-center gap-1 text-sm text-[#0A8A43] font-bold hover:underline"
                >
                  <X className="w-4 h-4" /> Effacer la recherche
                </button>
              </>
            ) : (
              <>
                <p className="text-gray-400 font-medium">{t("multimedia.noContent")}</p>
                <button
                  type="button"
                  onClick={() => setActiveType("all")}
                  className="mt-4 inline-flex items-center gap-1 text-sm text-[#0A8A43] font-bold hover:underline"
                >
                  {t("multimedia.viewAll")} <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleMedia.map((item) => (
                <MediaCard
                  key={item.id}
                  item={item}
                  onClick={() => openItem(item)}
                />
              ))}
            </div>

            {/* Sentinel invisible : déclenche le chargement suivant dès qu'il entre dans le viewport */}
            {hasMore && <ScrollSentinel onVisible={() => setVisibleCount((c) => c + 10)} />}
          </>
        )}
      </main>

      {/* ── Modales ────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {modal?.kind === "video"   && <VideoModal   key="v" item={modal.item} onClose={() => setModal(null)} />}
        {modal?.kind === "gallery" && <GalleryModal key="g" item={modal.item} onClose={() => setModal(null)} />}
        {modal?.kind === "podcast" && <PodcastModal key="p" item={modal.item} onClose={() => setModal(null)} />}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
