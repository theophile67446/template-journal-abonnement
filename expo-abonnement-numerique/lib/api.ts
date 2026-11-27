import * as Application from "expo-application";
import * as Device from "expo-device";
import * as DocumentPicker from "expo-document-picker";
import { STRAPI_BASE_URL, STRAPI_API_TOKEN, ABONNEMENT_WEB_BASE_URL } from "@/lib/config";
import { ASSETS, createEmptyAppData, resolveAssetUrl } from "@/lib/helpers";
import { loadSession } from "@/lib/storage";
import type { AppDataState, Edition, EditionAudioResponse, EditionToc, Notification, PlatformSettings, ReaderSearchResult, SubscriptionOffer } from "@/lib/types";

/* ──────────────────────────── HTTP helpers ──────────────────────────── */

type RequestOptions = RequestInit & { timeoutMs?: number };
const API_TIMEOUT_MS = 20000;

function withTimeout(url: string, options?: RequestOptions) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? API_TIMEOUT_MS);
  return fetch(url, {
    ...options,
    signal: controller.signal,
    headers: {
      Accept: "application/json",
      ...(STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {}),
      ...(options?.headers ?? {}),
    },
  }).finally(() => clearTimeout(timeout));
}

async function strapiRequest<T>(path: string, options?: RequestOptions): Promise<T> {
  const MAX_RETRIES = 2;
  const BASE_DELAY_MS = 400;
  let lastError: Error | null = null;

  const session = await loadSession().catch(() => null);

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await withTimeout(`${STRAPI_BASE_URL}${path}`, {
        ...options,
        headers: {
          ...(options?.headers ?? {}),
          ...(session ? { "X-Account-Id": session.accountId, "X-Account-Type": session.accountType } : {}),
        },
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        // Handle account-related 403 errors specifically
        if (response.status === 403 && payload?.error?.startsWith("account_")) {
          throw new Error(payload.message || "Votre compte est inactif ou suspendu.");
        }

        // Don't retry 4xx client errors (except 408 Request Timeout and 429 Too Many Requests)
        if (response.status >= 400 && response.status < 500 && response.status !== 408 && response.status !== 429) {
          throw new Error(payload?.error?.message || payload?.error || payload?.message || `Request failed (${response.status})`);
        }
        throw new Error(payload?.error?.message || payload?.error || payload?.message || `Request failed (${response.status})`);
      }
      return payload as T;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      const isRetryable = lastError.name === "AbortError" || lastError.message.includes("network") || lastError.message.includes("Request failed (5");
      if (attempt < MAX_RETRIES && (isRetryable || lastError.message.includes("408") || lastError.message.includes("429"))) {
        const delay = BASE_DELAY_MS * Math.pow(2, attempt) + Math.random() * 50;
        console.log(`[API] Retry ${attempt + 1}/${MAX_RETRIES} for ${path} in ${Math.round(delay)}ms`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw lastError;
    }
  }
  throw lastError ?? new Error("Request failed");
}

/* ──────────────────────────── Hydration ──────────────────────────── */

function hydrateEdition(edition: Edition): Edition {
  return {
    ...edition,
    cover: resolveAssetUrl(edition.cover) || ASSETS.ctCover1,
    pdfUrl: edition.pdfUrl ? resolveAssetUrl(edition.pdfUrl) : undefined,
  };
}

function hydrateSettings(settings?: PlatformSettings): PlatformSettings {
  return settings ?? createEmptyAppData().settings;
}

function hydrateData(data: Partial<AppDataState> | undefined | null): AppDataState {
  const fallback = createEmptyAppData();
  const merged = { ...fallback, ...(data ?? {}) } as AppDataState;
  return {
    ...merged,
    editions: (merged.editions ?? []).map(hydrateEdition),
    editionTypes: merged.editionTypes ?? [],
    subscribers: merged.subscribers ?? [],
    offers: merged.offers ?? [],
    subscriptions: merged.subscriptions ?? [],
    devices: merged.devices ?? [],
    notifications: merged.notifications ?? [],
    notificationBatches: merged.notificationBatches ?? [],
    activityLogs: merged.activityLogs ?? [],
    invoices: merged.invoices ?? [],
    supportTickets: merged.supportTickets ?? [],
    campaigns: merged.campaigns ?? [],
    adminAccounts: merged.adminAccounts ?? [],
    settings: hydrateSettings(merged.settings),
  };
}

/* ──────────────────────────── Platform state ──────────────────────────── */

export async function fetchPlatformState() {
  console.log(`[BOOTSTRAP] Fetching from: ${STRAPI_BASE_URL}/api/platform-state/bootstrap`);
  const payload = await strapiRequest<{ data: AppDataState }>("/api/platform-state/bootstrap");
  console.log(`[BOOTSTRAP] editions: ${payload?.data?.editions?.length ?? 0}, editionTypes: ${payload?.data?.editionTypes?.length ?? 0}`);
  return hydrateData(payload?.data);
}

/** Catalogue public landing (offres + éditions) — accessible sans session. */
export async function fetchPublicLandingData(): Promise<{
  offers: SubscriptionOffer[];
  editions: Edition[];
}> {
  const data = await fetchPlatformState();
  const offers = (data.offers ?? [])
    .filter((offer) => offer.active !== false)
    .sort((a, b) => a.durationMonths - b.durationMonths);
  const editions = (data.editions ?? [])
    .filter((edition) => !edition.deletedAt && edition.status === "published")
    .sort((a, b) => parseFrDate(b.date).getTime() - parseFrDate(a.date).getTime())
    .slice(0, 6);
  return { offers, editions };
}

/* ──────────────────────────── Auth ──────────────────────────── */

/**
 * Auth requests return the JSON body even on 401/403 so the caller can
 * inspect `result.ok`, `result.error`, `result.requires2FA`, etc.
 */
async function authRequest<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const url = `${STRAPI_BASE_URL}${path}`;
  console.log(`[AUTH] POST ${url}`, JSON.stringify(body));
  let response: Response;
  try {
    response = await withTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
  } catch (networkError) {
    console.log(`[AUTH] Network error:`, networkError);
    throw networkError;
  }
  console.log(`[AUTH] Response status: ${response.status}`);
  const payload = await response.json().catch(() => null);
  console.log(`[AUTH] Response body:`, JSON.stringify(payload));
  if (!response.ok) {
    if (payload && typeof payload === "object") return payload as T;
    throw new Error(payload?.error?.message || payload?.message || `Request failed (${response.status})`);
  }
  return payload as T;
}

export async function loginRequest(email: string, password: string) {
  // Try subscriber first, then admin (mirrors web Next.js dual-strategy)
  const subscriberResult = await authRequest<any>("/api/auth/login", { email, password, accountType: "subscriber" });
  if (subscriberResult.ok) return subscriberResult;

  // If subscriber not found, try as admin
  if (subscriberResult.errorField === "email") {
    console.log(`[AUTH] Subscriber not found, retrying as admin`);
    const adminResult = await authRequest<any>("/api/auth/login", { email, password, accountType: "admin" });
    return adminResult;
  }

  return subscriberResult;
}

export async function verify2FARequest(email: string, code: string) {
  return authRequest<any>("/api/auth/2fa/verify", { email, code });
}

export async function logoutRequest() {
  // No server-side session to clear — local session is managed by SecureStore
}

export async function sendPasswordResetRequest(email: string) {
  return strapiRequest<any>("/api/email/password-reset", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

export async function resetPasswordRequest(payload: { email: string; token: string; newPassword: string }) {
  return strapiRequest<any>("/api/password-resets/complete-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function changePasswordRequest(payload: { currentPassword?: string; newPassword: string }) {
  return strapiRequest<any>("/api/password-resets/change-forced-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

/* ──────────────────────────── Renewal Intents ──────────────────────────── */

export const apiRenewalIntents = {
  start: async (d: { subscriberId: string; offerId: string; sourceChannel?: string }) =>
    strapiRequest<any>("/api/renewal-intents/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: d }),
    }),
  initiatePayment: async (
    intentId: string,
    d: { method: string; provider?: string; phoneNumber?: string; idempotencyKey?: string; rawProviderPayload?: Record<string, unknown> }
  ) =>
    strapiRequest<any>(`/api/renewal-intents/${encodeURIComponent(intentId)}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: d }),
    }),
};

/* ──────────────────────────── File upload ──────────────────────────── */

/**
 * Pick a file using the system document picker and upload it to Strapi.
 * Returns { url, name } on success, throws on error.
 */
export async function pickAndUploadFile(): Promise<{ url: string; name: string }> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ["image/*", "application/pdf"],
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets?.[0]) throw new Error("Aucun fichier sélectionné.");
  const asset = result.assets[0];
  const formData = new FormData();
  formData.append("files", { uri: asset.uri, name: asset.name, type: asset.mimeType ?? "application/octet-stream" } as any);
  const url = `${STRAPI_BASE_URL}/api/upload`;
  const response = await withTimeout(url, { method: "POST", body: formData, timeoutMs: 30000 });
  if (!response.ok) throw new Error(`Upload échoué (${response.status})`);
  const uploaded = await response.json();
  const file = Array.isArray(uploaded) ? uploaded[0] : uploaded;
  const fileUrl = file?.url ?? file?.data?.attributes?.url;
  if (!fileUrl) throw new Error("URL du fichier non reçue après upload.");
  return { url: fileUrl, name: asset.name };
}

/* ──────────────────────────── Reader content ──────────────────────────── */

type ReaderPageRecord = { pageNumber?: number; text?: string; paragraphs?: string[] };

function normalizeReaderPages(value: unknown): Array<{ pageNumber: number; text: string; paragraphs: string[] }> {
  if (!Array.isArray(value)) return [];
  return value.map((entry, index) => {
    const record = (entry ?? {}) as ReaderPageRecord;
    const paragraphs = Array.isArray(record.paragraphs)
      ? record.paragraphs.filter((p): p is string => typeof p === "string" && p.trim().length > 0)
      : [];
    const text = typeof record.text === "string" ? record.text : paragraphs.join("\n\n");
    const pageNumber = Number.isFinite(record.pageNumber) ? Number(record.pageNumber) : index + 1;
    return { pageNumber, text, paragraphs };
  });
}

export async function fetchReaderContent(editionId: string) {
  const payload = await strapiRequest<{ data: Record<string, unknown> }>(`/api/editions/${editionId}`);
  const edition = payload?.data;
  if (!edition) throw new Error("Edition introuvable.");
  const readerPages = normalizeReaderPages(edition.readerPages);
  return { pageCount: readerPages.length, readerPages };
}

/* ──────────────────────────── PDF URL Resolution ──────────────────────────── */

const PDF_DIRECT_URL_FIELDS = ["pdfUrl", "webPdfUrl", "sourcePdfUrl", "documentUrl", "fileUrl"];
const PDF_MEDIA_FIELDS = ["pdf", "pdfFile", "webPdf", "sourcePdf", "document", "file"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function resolveMediaUrl(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value;
  if (!isRecord(value)) return null;
  if (typeof value.url === "string" && value.url.trim()) return value.url;
  if (Array.isArray(value.data) && value.data.length > 0) return resolveMediaUrl(value.data[0]);
  if (isRecord(value.data)) return resolveMediaUrl(value.data);
  return null;
}

function absolutizeStrapiUrl(url: string): string {
  if (!url.trim()) return url;
  if (/^(https?:\/\/|data:|blob:)/i.test(url)) return url;
  return `${STRAPI_BASE_URL.replace(/\/$/, "")}${url.startsWith("/") ? url : `/${url}`}`;
}

function resolveEditionPdfUrl(record: Record<string, unknown>): string | null {
  for (const field of PDF_DIRECT_URL_FIELDS) {
    const value = record[field];
    if (typeof value === "string" && value.trim()) {
      return absolutizeStrapiUrl(value);
    }
  }
  for (const field of PDF_MEDIA_FIELDS) {
    const value = resolveMediaUrl(record[field]);
    if (value) return absolutizeStrapiUrl(value);
  }
  return null;
}

/**
 * Increment the view counter of an edition via the dedicated public endpoint
 * (`POST /api/editions/:id/view`). Falls back to a silent no-op on error so the
 * UI is never blocked by the analytics call.
 */
export async function incrementEditionView(editionId: string): Promise<void> {
  try {
    await strapiRequest<{ ok: boolean }>(`/api/editions/${editionId}/view`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
  } catch (err: any) {
    console.warn(`[VIEW] incrementEditionView(${editionId}) failed:`, err?.message ?? err);
  }
}

/**
 * Fetch the full Strapi edition record and resolve the true PDF download URL.
 * Tries populate[pdfFile]=* to ensure media relations are included.
 */
export async function fetchEditionPdfUrl(editionId: string): Promise<string | null> {
  console.log(`[PDF-RESOLVE] Fetching edition ${editionId} from Strapi...`);

  // Try with populate to get media fields
  let payload: { data?: Record<string, unknown> } | null = null;
  try {
    payload = await strapiRequest<{ data: Record<string, unknown> }>(
      `/api/editions/${editionId}?populate[pdfFile]=*`
    );
  } catch (e: any) {
    console.warn(`[PDF-RESOLVE] populate query failed, retrying without populate:`, e.message);
    try {
      payload = await strapiRequest<{ data: Record<string, unknown> }>(`/api/editions/${editionId}`);
    } catch (e2: any) {
      console.error(`[PDF-RESOLVE] Edition fetch failed:`, e2.message);
      return null;
    }
  }

  const record = payload?.data;
  if (!record) {
    console.error(`[PDF-RESOLVE] No edition data returned for ${editionId}`);
    return null;
  }

  console.log(`[PDF-RESOLVE] Edition record fields:`, Object.keys(record).join(", "));
  for (const f of [...PDF_DIRECT_URL_FIELDS, ...PDF_MEDIA_FIELDS]) {
    if (record[f] !== undefined && record[f] !== null && record[f] !== "") {
      console.log(`[PDF-RESOLVE] Field "${f}":`, typeof record[f] === "string" ? record[f] : JSON.stringify(record[f]).slice(0, 200));
    }
  }

  const url = resolveEditionPdfUrl(record);
  console.log(`[PDF-RESOLVE] Resolved PDF URL: ${url ?? "(null)"}`);
  return url;
}

/* ──────────────────────────── Edition Audio (IA) ──────────────────────────── */

/**
 * Fetch the audio manifest for an edition.
 * Returns null on error so callers can gracefully degrade to device TTS.
 */
export async function fetchEditionAudio(editionId: string): Promise<EditionAudioResponse | null> {
  try {
    const response = await withTimeout(`${STRAPI_BASE_URL}/api/editions/${editionId}/audio`, { timeoutMs: 10000 });
    const payload = await response.json().catch(() => null);
    if (response.status === 403) {
      return { editionId, audioStatus: "missing" as const, audioSegments: [], error: payload?.error ?? "Audio IA désactivé par l'administrateur." };
    }
    if (!response.ok) return null;
    return (payload?.data ?? payload) as EditionAudioResponse | null;
  } catch (err: any) {
    console.warn(`[AUDIO] fetchEditionAudio(${editionId}) failed:`, err?.message ?? err);
    return null;
  }
}

/**
 * Request server-side audio generation for an edition.
 * Pass force=true to regenerate even if already exists.
 */
export async function ensureEditionAudio(editionId: string, force = false): Promise<EditionAudioResponse | null> {
  try {
    const response = await withTimeout(`${STRAPI_BASE_URL}/api/editions/${editionId}/audio`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ force }),
      timeoutMs: 15000,
    });
    const payload = await response.json().catch(() => null);
    if (response.status === 403) {
      return { editionId, audioStatus: "missing" as const, audioSegments: [], error: payload?.error ?? "Audio IA désactivé par l'administrateur." };
    }
    if (!response.ok) return null;
    return (payload?.data ?? payload) as EditionAudioResponse | null;
  } catch (err: any) {
    console.warn(`[AUDIO] ensureEditionAudio(${editionId}) failed:`, err?.message ?? err);
    return null;
  }
}

/* ──────────────────────────── Edition TOC ──────────────────────────── */

/**
 * Fetch the table of contents for an edition.
 * Returns null when no TOC is available or if the feature is disabled.
 */
export async function fetchEditionToc(editionId: string): Promise<EditionToc | null> {
  try {
    const payload = await strapiRequest<{ data: EditionToc }>(
      `/api/editions/${editionId}/toc`,
      { timeoutMs: 10000 }
    );
    return payload?.data ?? null;
  } catch (err: any) {
    console.warn(`[TOC] fetchEditionToc(${editionId}) failed:`, err?.message ?? err);
    return null;
  }
}

/* ──────────────────────────── Mobile Image Reader ──────────────────────────── */

/**
 * Obtient un reader grant depuis le serveur web abonnement.
 * Ce token permet au lecteur image natif de charger les pages (images JPEG depuis R2).
 */
export async function fetchMobileReaderGrant(
  editionId: string
): Promise<{ token: string; expiresIn: number } | null> {
  try {
    const session = await loadSession().catch(() => null);
    if (!session) return null;

    const response = await withTimeout(
      `${ABONNEMENT_WEB_BASE_URL}/api/reader/mobile/editions/${editionId}/grant`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Account-Id": session.accountId,
          "X-Account-Type": session.accountType,
          ...(STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {}),
        },
        timeoutMs: 15000,
      }
    );
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.token) return null;
    return { token: payload.token, expiresIn: payload.expiresIn ?? 7200 };
  } catch (err: any) {
    console.warn(`[READER-GRANT] fetchMobileReaderGrant(${editionId}) failed:`, err?.message ?? err);
    return null;
  }
}

/** Métadonnées d'une édition via le reader mobile (totalPages, titre, etc.) */
export async function fetchMobileReaderMetadata(
  editionId: string,
  grantToken: string
): Promise<{ id: string; title: string; subtitle: string; date: string; type: string; totalPages: number } | null> {
  try {
    const response = await withTimeout(
      `${ABONNEMENT_WEB_BASE_URL}/api/reader/mobile/editions/${editionId}/metadata?grant=${encodeURIComponent(grantToken)}`,
      { timeoutMs: 15000 }
    );
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.id) return null;
    return payload;
  } catch (err: any) {
    console.warn(`[READER-META] fetchMobileReaderMetadata(${editionId}) failed:`, err?.message ?? err);
    return null;
  }
}

/** URL d'une page d'édition sous forme d'image JPEG (via R2, proxié par Next.js). */
export function getMobilePageImageUrl(
  editionId: string,
  pageNumber: number,
  grantToken: string
): string {
  return `${ABONNEMENT_WEB_BASE_URL}/api/reader/mobile/editions/${editionId}/pages/${pageNumber}/image?grant=${encodeURIComponent(grantToken)}`;
}

/* ──────────────────────────── Search (client-side) ──────────────────────────── */

function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

const NOISE_RE = /^(directeur|publisher|publi|imprim|web\s*:|www\.|http|tel\.?|fax|b\.?p\.?|cameroon tribune|prix|price|fcfa|cfa|\d{2,4}\s*fcfa|n[°o]\s*\d|\d+\s*e\s*ann)/i;
const PHONE_RE = /\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}/;
const FRAGMENTS_RE = /^[\d\s\-–—.,:;!?()[\]{}#@&/*+=|\\<>]+$/;

function isNoiseLine(text: string): boolean {
  const t = text.trim();
  if (t.length < 5) return true;
  if (FRAGMENTS_RE.test(t)) return true;
  if (PHONE_RE.test(t)) return true;
  if (NOISE_RE.test(normalizeText(t))) return true;
  const digits = (t.match(/\d/g) || []).length;
  if (digits > t.length * 0.4 && t.length < 80) return true;
  return false;
}

function cleanOcrText(text: string): string {
  return text.replace(/\s*-\s+/g, "").replace(/\s{2,}/g, " ").replace(/\n{2,}/g, "\n").trim();
}

const SECTION_KEYWORDS = [
  "politique", "economie", "sport", "culture", "societe", "international",
  "education", "sante", "environnement", "justice", "opinion", "editorial",
  "actualite", "faits divers", "technologie", "diplomatie", "tribune", "focus", "actu",
];

function detectTitle(paragraphs: string[]): string {
  for (const p of paragraphs) {
    const cleaned = cleanOcrText(p);
    if (isNoiseLine(cleaned)) continue;
    if (cleaned.length >= 15 && cleaned.length <= 200 && /^[A-ZÀ-ÖØ-öø-ÿ«"']/.test(cleaned) && cleaned.split(/\s+/).length >= 2) {
      const sentence = cleaned.match(/^[^.!?]{15,180}[.!?]?/);
      return sentence ? sentence[0].trim() : cleaned;
    }
  }
  for (const p of paragraphs) {
    const trimmed = p.trim();
    if (trimmed.length >= 10 && trimmed.length <= 200 && !isNoiseLine(trimmed)) return trimmed;
  }
  return "";
}

function detectSection(paragraphs: string[]): string {
  for (const p of paragraphs.slice(0, 6)) {
    const norm = normalizeText(p.trim());
    if (norm.length > 50) continue;
    for (const keyword of SECTION_KEYWORDS) {
      if (norm === keyword || norm.startsWith(keyword + " ") || norm.endsWith(" " + keyword)) {
        return keyword.charAt(0).toUpperCase() + keyword.slice(1);
      }
    }
  }
  for (const p of paragraphs.slice(0, 5)) {
    const norm = normalizeText(p.trim());
    for (const keyword of SECTION_KEYWORDS) {
      if (new RegExp(`\\b${keyword}\\b`).test(norm) && norm.length <= 80) {
        return keyword.charAt(0).toUpperCase() + keyword.slice(1);
      }
    }
  }
  return "";
}

function buildExcerpt(text: string, query: string, contextLength = 120): string {
  const cleaned = cleanOcrText(text);
  const normalizedCleaned = normalizeText(cleaned);
  const normalizedQuery = normalizeText(query);
  const idx = normalizedCleaned.indexOf(normalizedQuery);
  if (idx === -1) {
    const sentences = cleaned.split(/[.!?]\s+/).filter((s) => s.trim().length > 20 && !isNoiseLine(s));
    const fallback = sentences.slice(0, 2).join(". ").trim();
    return fallback.length > contextLength * 2 ? fallback.slice(0, contextLength * 2).replace(/\s+\S*$/, "") + "…" : fallback || cleaned.slice(0, contextLength * 2) + "…";
  }
  const start = Math.max(0, idx - contextLength);
  const end = Math.min(cleaned.length, idx + query.length + contextLength);
  let excerpt = cleaned.slice(start, end).trim();
  if (start > 0) excerpt = "…" + excerpt;
  if (end < cleaned.length) excerpt = excerpt + "…";
  return excerpt;
}

function parseFrDate(value: string): Date {
  if (!value) return new Date(0);
  const [datePart] = value.split(" ");
  const [day, month, year] = datePart.split("/").map(Number);
  return new Date(year || 1970, (month || 1) - 1, day || 1);
}

interface StrapiEdition {
  documentId: string;
  title: string;
  date: string;
  type: string;
  typeLabel: string;
  publicationStatus: string;
  coverUrl?: string;
  readerPages?: ReaderPageRecord[];
  deletedAt?: string | null;
}

export async function searchReader(params: { q: string; type?: string; dateFrom?: string; dateTo?: string; editionId?: string }) {
  const q = params.q?.trim() ?? "";
  if (!q || q.length < 2) return { results: [] as ReaderSearchResult[] };

  const fetchUrl = "/api/editions?pagination[pageSize]=1000&filters[publicationStatus][$eq]=published&fields[0]=documentId&fields[1]=title&fields[2]=date&fields[3]=type&fields[4]=typeLabel&fields[5]=publicationStatus&fields[6]=coverUrl&fields[7]=readerPages&fields[8]=deletedAt";
  const json = await strapiRequest<{ data: StrapiEdition[] }>(fetchUrl);
  const editions = json.data ?? [];

  const dateFromDate = params.dateFrom ? parseFrDate(params.dateFrom) : null;
  const dateToDate = params.dateTo ? parseFrDate(params.dateTo) : null;

  const filtered = editions.filter((e) => {
    if (e.deletedAt) return false;
    if (params.type && e.type !== params.type) return false;
    if (params.editionId && e.documentId !== params.editionId) return false;
    if (dateFromDate || dateToDate) {
      const edDate = parseFrDate(e.date);
      if (dateFromDate && edDate < dateFromDate) return false;
      if (dateToDate) {
        const endOfDay = new Date(dateToDate);
        endOfDay.setHours(23, 59, 59, 999);
        if (edDate > endOfDay) return false;
      }
    }
    return true;
  });

  const normalizedQuery = normalizeText(q);
  const allResults: ReaderSearchResult[] = [];

  for (const edition of filtered) {
    const pages = edition.readerPages;
    if (!Array.isArray(pages) || pages.length === 0) continue;
    for (const page of pages) {
      if (!page.text) continue;
      if (!normalizeText(page.text).includes(normalizedQuery)) continue;
      const paragraphs = page.paragraphs?.length ? page.paragraphs : [page.text];
      allResults.push({
        editionId: edition.documentId,
        editionTitle: edition.title,
        editionDate: edition.date,
        editionType: edition.type,
        editionTypeLabel: edition.typeLabel ?? edition.type,
        editionCover: edition.coverUrl ?? "",
        pageNumber: page.pageNumber ?? 0,
        title: detectTitle(paragraphs),
        excerpt: buildExcerpt(page.text, q),
        section: detectSection(paragraphs),
      });
    }
  }

  allResults.sort((a, b) => {
    const diff = parseFrDate(b.editionDate).getTime() - parseFrDate(a.editionDate).getTime();
    return diff !== 0 ? diff : a.pageNumber - b.pageNumber;
  });

  return { results: allResults.slice(0, 20) };
}

/* ──────────────────────────── Device ──────────────────────────── */

export async function registerCurrentDevice(subscriberId: string) {
  const fingerprint = [
    Application.applicationId ?? "expo-abonnement-numerique",
    Device.brand ?? "device",
    Device.modelName ?? "model",
    Device.osName ?? "os",
    Device.osVersion ?? "version",
  ].join(":");

  return strapiRequest<any>("/api/devices/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subscriberId, fingerprint }),
  });
}

/* ──────────────────────────── Entity CRUD ──────────────────────────── */

type EntityKind = keyof Omit<AppDataState, "settings"> | "settings";

const resourceMap: Record<EntityKind, string> = {
  editions: "editions",
  editionTypes: "edition-types",
  subscribers: "subscribers",
  offers: "subscription-offers",
  subscriptions: "subscriptions",
  devices: "devices",
  notifications: "notifications",
  notificationBatches: "notification-batches",
  renewalIntents: "renewal-intents",
  paymentTransactions: "payment-transactions",
  activityLogs: "activity-logs",
  invoices: "invoices",
  supportTickets: "support-tickets",
  campaigns: "campaigns",
  adminAccounts: "admin-accounts",
  settings: "platform-setting",
};

function toStrapiPayload(kind: EntityKind, payload: Record<string, unknown>) {
  const out: Record<string, unknown> = { ...payload };
  if (kind === "editions") {
    if ("status" in out) {
      out.publicationStatus = out.status;
      delete out.status;
    }
    if ("cover" in out) {
      out.coverUrl = out.cover;
      delete out.cover;
    }
    if ("pages" in out) {
      out.pageCount = out.pages;
      delete out.pages;
    }
  }
  if (kind === "subscribers") {
    if ("status" in out) {
      out.accountStatus = out.status;
      delete out.status;
    }
    if ("createdAt" in out) {
      out.registeredAt = out.createdAt;
      delete out.createdAt;
    }
  }
  if (kind === "subscriptions" && "status" in out) {
    out.subscriptionStatus = out.status;
    delete out.status;
  }
  if (kind === "notifications" && "type" in out) {
    out.notificationType = out.type;
    delete out.type;
  }
  if (kind === "devices" && "type" in out) {
    out.deviceType = out.type;
    delete out.type;
  }
  if (kind === "invoices" && "status" in out) {
    out.paymentStatus = out.status;
    delete out.status;
  }
  if (kind === "supportTickets") {
    // Whitelist: only send fields that exist in the Strapi support-tickets content type.
    // priority & category are NOT in Strapi and cause "Invalid key" errors.
    const allowed: Record<string, unknown> = {};
    const VALID_KEYS = ["reference", "subscriberId", "subject", "message", "response", "date"];
    for (const key of VALID_KEYS) {
      if (key in out) allowed[key] = out[key];
    }
    if ("status" in out) allowed.ticketStatus = out.status;
    if ("updatedAt" in out) allowed.lastUpdatedAt = out.updatedAt;
    return allowed;
  }
  if (kind === "campaigns" && "status" in out) {
    out.campaignStatus = out.status;
    delete out.status;
  }
  if (kind === "settings") {
    const settingsPayload = payload as unknown as PlatformSettings;
    return {
      platformName: settingsPayload.platformName,
      subscriberEmailTemplates: settingsPayload.emailTemplates,
      contactEmail: settingsPayload.contactEmail,
      phone: settingsPayload.phone,
      address: settingsPayload.address,
      archiveBeforeDate: settingsPayload.archiveBeforeDate,
      deviceLimit: settingsPayload.deviceLimit,
      autoBlock: settingsPayload.autoBlock,
      twoFactorForAdmins: settingsPayload.twoFactorForAdmins,
      watermarkPdf: settingsPayload.watermarkPdf,
      enableStructuredView: settingsPayload.enableStructuredView,
      enableAdvancedSearch: settingsPayload.enableAdvancedSearch,
      notifReminder30: settingsPayload.notifications.reminder30,
      notifReminder7: settingsPayload.notifications.reminder7,
      notifNewEdition: settingsPayload.notifications.newEdition,
      notifPaymentConfirmation: settingsPayload.notifications.paymentConfirmation,
      notifDeviceOverflow: settingsPayload.notifications.deviceOverflow,
    };
  }
  delete out.id;
  return out;
}

export async function persistEntityRequest(kind: EntityKind, action: "create" | "update" | "delete", payload?: Record<string, unknown>, id?: string) {
  const resource = resourceMap[kind];
  if (kind === "settings") {
    return strapiRequest<any>("/api/platform-state/bootstrap", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: toStrapiPayload(kind, payload ?? {}) }),
    });
  }

  if (action === "delete") {
    return strapiRequest<any>(`/api/${resource}/${id}`, { method: "DELETE" });
  }

  return strapiRequest<any>(`/api/${resource}${action === "update" ? `/${id}` : ""}`, {
    method: action === "create" ? "POST" : "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: toStrapiPayload(kind, payload ?? {}) }),
  });
}

/* ──────────────────────────── Reading Progress (Server Sync) ──────────────────────────── */

/** Fetch server-side reading progress for a subscriber + edition. Returns page number or null. */
export async function fetchServerProgress(subscriberId: string, editionId: string): Promise<number | null> {
  if (!subscriberId || !editionId) return null;
  try {
    const res = await strapiRequest<{ data?: { readingProgress?: Record<string, number> } }>(
      `/api/subscribers/${subscriberId}`
    );
    const rp = res.data?.readingProgress;
    if (rp && typeof rp === "object" && typeof rp[editionId] === "number" && rp[editionId] >= 1) {
      return Math.floor(rp[editionId]);
    }
    return null;
  } catch {
    return null;
  }
}

/** Sync reading progress to Strapi server (fire-and-forget, never blocks reading). */
export async function syncProgressToServer(subscriberId: string, editionId: string, page: number): Promise<void> {
  if (!subscriberId || !editionId || page < 1) return;
  try {
    // Fetch current progress map to merge
    const res = await strapiRequest<{ data?: { readingProgress?: Record<string, number> } }>(
      `/api/subscribers/${subscriberId}`
    );
    const current = (typeof res.data?.readingProgress === "object" && res.data.readingProgress) ? res.data.readingProgress : {};
    const updated = { ...current, [editionId]: Math.floor(page) };
    await strapiRequest<unknown>(`/api/subscribers/${subscriberId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: { readingProgress: updated } }),
    });
  } catch {
    // Silent failure — never block reading experience
  }
}

/* ──────────────────────────── Notifications ──────────────────────────── */

export async function sendSubscriberNotification(payload: { subscriberId: string; title: string; message: string; type: Notification["type"] }) {
  return strapiRequest<any>("/api/email/subscriber-notification", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}