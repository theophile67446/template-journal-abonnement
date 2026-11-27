"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Calendar,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  Lock,
  Mic,
  Pause,
  Play,
  Share2,
  SkipBack,
  SkipForward,
  Star,
  Video,
} from "lucide-react";
import { motion } from "framer-motion";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useMultimediaItem, useMultimedia } from "@/lib/hooks";

const FALLBACK_IMAGE = "/images/ct.jpeg";

function isVideoFile(url: string) {
  return /\.(mp4|webm|ogg|ogv)(\?|$)/i.test(url);
}

function isAudioFile(url: string) {
  return /\.(mp3|aac|wav|ogg|oga|flac|m4a)(\?|$)/i.test(url);
}

function ensureEmbedUrl(url: string): string | null {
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
  const ytWatch = url.match(/(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/);
  if (ytWatch) return `https://www.youtube.com/embed/${ytWatch[1]}`;
  const ytShort = url.match(/(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytShort) return `https://www.youtube.com/embed/${ytShort[1]}`;
  return null;
}

function isSoundCloud(url: string): boolean {
  try { return new URL(url).hostname.replace("www.", "") === "soundcloud.com"; } catch { return false; }
}

function soundcloudEmbedUrl(url: string): string {
  return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%230A8A43&auto_play=false&hide_related=false&show_comments=false&show_user=true&show_reposts=false&visual=true`;
}

type MediaType = "video" | "podcast" | "gallery" | "infographic" | "live";

interface MediaItem {
  id: string;
  slug: string;
  title: string;
  type: MediaType;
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
}

function TypeIcon({ type }: { type: MediaType }) {
  if (type === "podcast") return <Mic className="w-4 h-4" />;
  if (type === "live") return <Activity className="w-4 h-4" />;
  return <Video className="w-4 h-4" />;
}

function TypeLabel({ type }: { type: MediaType }) {
  const labels: Record<MediaType, string> = {
    video: "Vidéo",
    podcast: "Podcast",
    gallery: "Galerie",
    infographic: "Infographie",
    live: "Live / Replay",
  };
  return <span>{labels[type] ?? type}</span>;
}

// ─── Media Player ─────────────────────────────────────────────────────────────
function MediaPlayer({ item }: { item: MediaItem }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState("0:00");
  const [duration, setDuration] = useState("—");

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, [isPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => {
      const d = audio.duration || 0;
      setProgress(d ? (audio.currentTime / d) * 100 : 0);
      setCurrentTime(formatTime(audio.currentTime));
    };
    const onLoad = () => setDuration(formatTime(audio.duration));
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onLoad);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onLoad);
    };
  }, []);

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    audio.currentTime = pct * audio.duration;
  };

  const skip = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, audio.currentTime + seconds);
  };

  // Podcast audio player
  if (item.type === "podcast") {
    const url = item.mediaUrl;
    if (!url) {
      return (
        <div className="rounded-2xl bg-white/5 border border-white/10 p-8 flex flex-col items-center gap-4 text-gray-500">
          <Mic className="w-12 h-12" />
          <p className="text-sm">URL audio non disponible</p>
        </div>
      );
    }

    // YouTube / Vimeo → lecteur vidéo intégré
    const podcastEmbed = ensureEmbedUrl(url);
    if (podcastEmbed) {
      return (
        <div className="rounded-2xl overflow-hidden bg-black">
          <div className="aspect-video">
            <iframe
              src={podcastEmbed}
              title={item.title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <div className="bg-[#0A8A43]/10 border-t border-[#0A8A43]/20 px-5 py-3 flex items-center gap-3">
            <Mic className="w-4 h-4 text-[#0A8A43] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0A8A43] uppercase tracking-wider">{item.category || "Podcast"}</p>
              <p className="text-xs text-gray-400">{item.sourceLabel}</p>
            </div>
          </div>
        </div>
      );
    }

    // SoundCloud → widget officiel
    if (isSoundCloud(url)) {
      return (
        <div className="rounded-2xl overflow-hidden bg-black">
          <iframe
            src={soundcloudEmbedUrl(url)}
            title={item.title}
            className="w-full"
            style={{ height: 166 }}
            scrolling="no"
            frameBorder="no"
            allow="autoplay"
          />
          <div className="bg-[#0A8A43]/10 border-t border-[#0A8A43]/20 px-5 py-3 flex items-center gap-3">
            <Mic className="w-4 h-4 text-[#0A8A43] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0A8A43] uppercase tracking-wider">{item.category || "Podcast"}</p>
              <p className="text-xs text-gray-400">{item.sourceLabel || "SoundCloud"}</p>
            </div>
          </div>
        </div>
      );
    }

    // Fichier audio natif (mp3, aac, wav…) → lecteur personnalisé
    if (isAudioFile(url)) {
      return (
        <div className="rounded-2xl bg-[#0A8A43]/10 border border-[#0A8A43]/20 p-6">
          <audio ref={audioRef} src={url} onEnded={() => setIsPlaying(false)} />
          <div className="flex items-center gap-5 mb-4">
            <img
              src={item.thumbnail || FALLBACK_IMAGE}
              alt=""
              className="w-20 h-20 rounded-xl object-cover flex-shrink-0"
            />
            <div className="min-w-0">
              <p className="font-black text-white text-lg line-clamp-2">{item.title}</p>
              <p className="text-sm text-[#0A8A43] font-medium mt-1">{item.category || "Podcast CT"}</p>
            </div>
          </div>
          <div
            className="h-2 bg-white/10 rounded-full overflow-hidden cursor-pointer mb-2"
            onClick={seek}
          >
            <div
              className="h-full bg-gradient-to-r from-[#0A8A43] to-[#E8C21A] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mb-5">
            <span>{currentTime}</span>
            <span>{duration}</span>
          </div>
          <div className="flex items-center justify-center gap-6">
            <button type="button" onClick={() => skip(-15)} className="text-gray-400 hover:text-white transition-colors">
              <SkipBack className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              className="w-16 h-16 bg-[#0A8A43] hover:bg-[#066833] rounded-full flex items-center justify-center text-white shadow-xl transition-colors"
            >
              {isPlaying ? <Pause className="w-7 h-7 fill-current" /> : <Play className="w-7 h-7 fill-current ml-1" />}
            </button>
            <button type="button" onClick={() => skip(30)} className="text-gray-400 hover:text-white transition-colors">
              <SkipForward className="w-6 h-6" />
            </button>
          </div>
        </div>
      );
    }

    // Lien audio externe non reconnu (Spotify, Deezer, etc.) → bouton d'ouverture
    return (
      <div className="rounded-2xl bg-[#0A8A43]/10 border border-[#0A8A43]/20 p-8 flex flex-col items-center gap-4">
        <div className="w-20 h-20 rounded-full bg-[#0A8A43]/20 border border-[#0A8A43]/30 flex items-center justify-center">
          <Mic className="w-9 h-9 text-[#0A8A43]" />
        </div>
        <p className="text-white font-bold text-center">{item.title}</p>
        <p className="text-xs text-gray-500 text-center">Ce podcast est hébergé sur une plateforme externe.</p>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A8A43] text-white font-bold rounded-xl hover:bg-[#066833] transition-colors"
        >
          Écouter <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    );
  }

  // Video embed (YouTube / Vimeo)
  const embedUrl = item.mediaUrl ? ensureEmbedUrl(item.mediaUrl) : null;
  if (embedUrl) {
    return (
      <div className="aspect-video rounded-2xl overflow-hidden bg-black">
        <iframe
          src={embedUrl}
          title={item.title}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  // Native video file
  if (item.mediaUrl && isVideoFile(item.mediaUrl)) {
    return (
      <div className="aspect-video rounded-2xl overflow-hidden bg-black">
        <video
          src={item.mediaUrl}
          controls
          className="w-full h-full"
          poster={item.thumbnail || FALLBACK_IMAGE}
        />
      </div>
    );
  }

  // Gallery / Infographic — image pleine page
  if (item.type === "gallery" || item.type === "infographic") {
    const imgSrc = item.mediaUrl || item.thumbnail || FALLBACK_IMAGE;
    const isImg = /\.(jpe?g|png|gif|webp|svg|avif)(\?|$)/i.test(imgSrc);
    if (isImg) {
      return (
        <div className="rounded-2xl overflow-hidden bg-black">
          <img src={imgSrc} alt={item.title} className="w-full object-contain max-h-[70vh]" />
        </div>
      );
    }
    // PDF ou lien externe
    return (
      <div className="rounded-2xl bg-white/5 border border-white/10 p-8 flex flex-col items-center gap-4">
        <ImageIcon className="w-12 h-12 text-gray-500" />
        <p className="text-white font-bold">Ce contenu s'ouvre dans une source externe.</p>
        {item.mediaUrl && (
          <a
            href={item.mediaUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A8A43] text-white font-bold rounded-xl hover:bg-[#066833] transition-colors"
          >
            Ouvrir <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>
    );
  }

  // Live : iframe YouTube live ou lien externe
  if (item.type === "live") {
    const liveEmbed = item.mediaUrl ? ensureEmbedUrl(item.mediaUrl) : null;
    if (liveEmbed) {
      return (
        <div className="aspect-video rounded-2xl overflow-hidden bg-black">
          <iframe
            src={liveEmbed}
            title={item.title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }
    return (
      <div className="rounded-2xl bg-white/5 border border-white/10 p-8 flex flex-col items-center gap-4">
        <Activity className="w-12 h-12 text-red-400" />
        <p className="text-white font-bold">
          {item.mediaUrl ? "Le live s'ouvre dans une source externe." : "Ce live n'est pas encore disponible."}
        </p>
        {item.mediaUrl && (
          <a
            href={item.mediaUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors"
          >
            Rejoindre le live <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>
    );
  }

  // Fallback général
  return (
    <div className="rounded-2xl bg-white/5 border border-white/10 p-8 flex flex-col items-center gap-4">
      <ImageIcon className="w-12 h-12 text-gray-500" />
      <p className="text-white font-bold">Lecteur non disponible pour ce contenu.</p>
      {item.mediaUrl && (
        <a
          href={item.mediaUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A8A43] text-white font-bold rounded-xl hover:bg-[#066833] transition-colors"
        >
          Ouvrir <ExternalLink className="w-4 h-4" />
        </a>
      )}
    </div>
  );
}

// ─── Related Cards ─────────────────────────────────────────────────────────────
function RelatedCard({ item }: { item: MediaItem }) {
  return (
    <Link
      href={`/multimedia/${item.id}`}
      className="group flex gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors"
    >
      <div className="relative w-28 flex-shrink-0 aspect-video rounded-lg overflow-hidden bg-white/5">
        <img
          src={item.thumbnail || FALLBACK_IMAGE}
          alt={item.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="w-8 h-8 bg-[#0A8A43] rounded-full flex items-center justify-center">
            <Play className="w-4 h-4 fill-current text-white ml-0.5" />
          </span>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-[#0A8A43] font-bold uppercase mb-1">
          <TypeLabel type={item.type} />
        </p>
        <p className="text-sm font-bold text-white line-clamp-2 group-hover:text-[#0A8A43] transition-colors">
          {item.title}
        </p>
        <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
          <Clock className="w-3 h-3" /> {item.duration || item.date || "—"}
        </p>
      </div>
    </Link>
  );
}

// ─── Page principale ────────────────────────────────────────────────────────────
export default function MultimediaDetail({ documentId }: { documentId: string }) {
  const { data: item, loading, error } = useMultimediaItem(documentId);
  const { data: allMedia } = useMultimedia();

  const related = allMedia
    ?.filter((m: MediaItem) => m.id !== documentId && (item ? m.type === item.type : true))
    .slice(0, 6) as MediaItem[] | undefined;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0C10] text-gray-100">
        <Header />
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-24">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-white/10 rounded w-1/3" />
            <div className="aspect-video bg-white/10 rounded-2xl" />
            <div className="h-6 bg-white/10 rounded w-2/3" />
            <div className="h-4 bg-white/10 rounded" />
            <div className="h-4 bg-white/10 rounded w-4/5" />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="min-h-screen bg-[#0A0C10] text-gray-100">
        <Header />
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-32 text-center">
          <p className="text-5xl mb-6">🎬</p>
          <h1 className="text-2xl font-black text-white mb-4">Contenu introuvable</h1>
          <p className="text-gray-500 mb-8">Ce média n'existe pas ou a été supprimé.</p>
          <Link
            href="/multimedia"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A8A43] text-white font-bold rounded-xl hover:bg-[#066833] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour aux médias
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const isLocked = item.isPremium;

  return (
    <div className="min-h-screen bg-[#0A0C10] text-gray-100">
      <Header />

      <main className="max-w-[1280px] mx-auto px-4 lg:px-8 py-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-gray-500 mb-8">
          <Link href="/" className="hover:text-[#0A8A43] transition-colors">Accueil</Link>
          <ChevronRight className="w-3 h-3" />
          <Link href="/multimedia" className="hover:text-[#0A8A43] transition-colors">Multimédia</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-gray-300 line-clamp-1">{item.title}</span>
        </nav>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-10">
          {/* Main content */}
          <div>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              {/* Type + badges */}
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F21F26]/20 text-[#F21F26] text-xs font-black rounded-lg uppercase tracking-wider">
                  <TypeIcon type={item.type} />
                  <TypeLabel type={item.type} />
                </span>
                {item.isFeatured && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#E8C21A] text-[#1D2939] text-xs font-black rounded-lg uppercase tracking-wider">
                    <Star className="w-3 h-3 fill-current" /> À la une
                  </span>
                )}
                {item.isPremium && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-white/10 text-gray-300 text-xs font-black rounded-lg uppercase tracking-wider">
                    <Lock className="w-3 h-3" /> Premium
                  </span>
                )}
                {item.sourceLabel && (
                  <span className="px-3 py-1 bg-white/5 text-gray-400 text-xs font-bold rounded-lg">
                    {item.sourceLabel}
                  </span>
                )}
              </div>

              <h1 className="text-3xl lg:text-4xl font-black text-white mb-3 leading-tight">
                {item.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-6">
                {item.date && (
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" /> {item.date}
                  </span>
                )}
                {item.duration && (
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" /> {item.duration}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Eye className="w-4 h-4" /> {item.views > 0 ? `${item.views.toLocaleString("fr-FR")} vues` : "—"}
                </span>
              </div>

              {/* Player or locked */}
              {isLocked ? (
                <div className="aspect-video rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center justify-center gap-4">
                  <div className="w-20 h-20 rounded-full bg-[#E8C21A]/10 border border-[#E8C21A]/20 flex items-center justify-center">
                    <Lock className="w-8 h-8 text-[#E8C21A]" />
                  </div>
                  <p className="text-white font-black text-lg">Contenu Premium</p>
                  <p className="text-gray-500 text-sm text-center max-w-sm">
                    Abonnez-vous pour accéder à ce contenu exclusif.
                  </p>
                  <a
                    href="https://offresopecam.online"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#E8C21A] text-[#1D2939] font-black rounded-xl hover:brightness-105 transition-all"
                  >
                    Voir les offres d'abonnement
                  </a>
                </div>
              ) : (
                <MediaPlayer item={item} />
              )}

              {/* Description */}
              {item.description && (
                <div className="mt-8 p-6 bg-white/[0.03] rounded-2xl border border-white/5">
                  <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-3">
                    À propos
                  </h2>
                  <p className="text-gray-300 leading-relaxed">{item.description}</p>
                </div>
              )}

              {/* Tags */}
              {item.tags?.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-6">
                  {item.tags.map((tag: string) => (
                    <Link
                      key={tag}
                      href={`/multimedia?type=${item.type}`}
                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-gray-400 hover:text-white transition-colors uppercase"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              )}

              {/* Share */}
              <div className="flex items-center gap-3 mt-8 pt-6 border-t border-white/10">
                <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">Partager</span>
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({ title: item.title, url: window.location.href });
                    } else {
                      navigator.clipboard.writeText(window.location.href);
                    }
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-gray-300 transition-colors"
                >
                  <Share2 className="w-4 h-4" /> Copier le lien
                </button>
              </div>
            </motion.div>
          </div>

          {/* Sidebar : related */}
          <div>
            <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest">
                  Contenus similaires
                </h2>
                <Link
                  href={`/multimedia?type=${item.type}`}
                  className="text-xs text-[#0A8A43] font-bold hover:underline"
                >
                  Voir tout
                </Link>
              </div>

              {!related || related.length === 0 ? (
                <p className="text-sm text-gray-600 p-4">Aucun contenu similaire disponible.</p>
              ) : (
                <div className="space-y-1 border border-white/5 rounded-2xl p-2 bg-white/[0.02]">
                  {related.map((r) => (
                    <RelatedCard key={r.id} item={r} />
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
