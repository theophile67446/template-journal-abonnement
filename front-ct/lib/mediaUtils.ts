/**
 * Extrait l'ID d'une video YouTube depuis une URL (watch, embed, youtu.be).
 * Retourne l'ID ou null si l'URL n'est pas une video YouTube reconnue.
 */
export function extractYoutubeId(url: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtube-nocookie\.com\/embed\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

/**
 * Convertit une URL video standard (YouTube, Vimeo) en URL embed.
 * Retourne null si l'URL n'est pas reconnue.
 */
export function toEmbedUrl(url: string): string | null {
  if (!url) return null;

  if (/youtube\.com\/embed\//.test(url) || /youtube-nocookie\.com\/embed\//.test(url) || /player\.vimeo\.com\//.test(url)) {
    return url;
  }

  const ytWatch = url.match(/(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/);
  if (ytWatch) {
    return "https://www.youtube.com/embed/" + ytWatch[1];
  }

  const ytShort = url.match(/(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytShort) {
    return "https://www.youtube.com/embed/" + ytShort[1];
  }

  const vimeo = url.match(/(?:vimeo\.com\/)(\d+)/);
  if (vimeo) {
    return "https://player.vimeo.com/video/" + vimeo[1];
  }

  return null;
}

/**
 * Genere l'URL de la miniature YouTube a partir d'une URL video.
 * Retourne null si l'URL n'est pas une video YouTube reconnue.
 */
export function getYoutubeThumbnailUrl(url: string): string | null {
  const id = extractYoutubeId(url);
  return id ? "https://img.youtube.com/vi/" + id + "/hqdefault.jpg" : null;
}

/**
 * Verifie si une URL est jouable dans une iframe (YouTube/Vimeo embed).
 */
export function isEmbeddable(url: string): boolean {
  return toEmbedUrl(url) !== null;
}

/**
 * Verifie si une URL pointe vers un fichier video natif.
 */
export function isVideoFile(url: string): boolean {
  return /\.(mp4|webm|ogg|ogv)(\?|$)/i.test(url);
}

/**
 * Verifie si une URL pointe vers un fichier audio.
 */
export function isAudioFile(url: string): boolean {
  return /\.(mp3|aac|wav|ogg|oga|flac|m4a)(\?|$)/i.test(url);
}
