import "server-only";

import { buildStrapiHeaders, strapiBaseUrl } from "@/lib/reader-strapi";

export type AiProviderId = "openai" | "xai" | "google-vision";

type PlatformSettingRecord = Record<string, unknown>;

const cache: { record: PlatformSettingRecord | null; expiresAt: number } = {
  record: null,
  expiresAt: 0,
};

const CACHE_TTL_MS = 60_000;

function isPlaceholderKey(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length < 8) return true;
  if (/[•\u2022*]{3,}/.test(trimmed)) return true;
  if (/^x+$/i.test(trimmed)) return true;
  return false;
}

export async function fetchPlatformSettingRecord(
  options?: { force?: boolean }
): Promise<PlatformSettingRecord | null> {
  if (!options?.force && cache.record && cache.expiresAt > Date.now()) {
    return cache.record;
  }

  try {
    const res = await fetch(`${strapiBaseUrl}/api/platform-setting`, {
      headers: buildStrapiHeaders(),
      cache: "no-store",
    });
    if (!res.ok) {
      return null;
    }
    const json = (await res.json()) as { data?: PlatformSettingRecord };
    const record = json.data ?? null;
    cache.record = record;
    cache.expiresAt = Date.now() + CACHE_TTL_MS;
    return record;
  } catch {
    return null;
  }
}

export function invalidatePlatformSettingCache() {
  cache.record = null;
  cache.expiresAt = 0;
}

function readStoredKey(record: PlatformSettingRecord | null, field: string): string | null {
  const raw = record?.[field];
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (isPlaceholderKey(trimmed)) return null;
  return trimmed;
}

function readEnvKey(...keys: string[]): string | null {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value && !isPlaceholderKey(value)) return value;
  }
  return null;
}

export async function resolveOpenAiKey(record?: PlatformSettingRecord | null): Promise<string | null> {
  const env = readEnvKey("OPENAI_API_KEY", "EDITION_OPENAI_API_KEY");
  if (env) return env;
  const r = record ?? (await fetchPlatformSettingRecord());
  return readStoredKey(r, "openaiApiKey");
}

export async function resolveXaiKey(record?: PlatformSettingRecord | null): Promise<string | null> {
  const env = readEnvKey("XAI_API_KEY", "EDITION_XAI_API_KEY");
  if (env) return env;
  const r = record ?? (await fetchPlatformSettingRecord());
  return readStoredKey(r, "xaiApiKey");
}

export async function resolveGoogleVisionKey(record?: PlatformSettingRecord | null): Promise<string | null> {
  const env = readEnvKey("GOOGLE_VISION_API_KEY", "EDITION_GOOGLE_VISION_API_KEY");
  if (env) return env;
  const r = record ?? (await fetchPlatformSettingRecord());
  return readStoredKey(r, "googleVisionApiKey");
}

export async function resolveProviderKey(
  provider: AiProviderId,
  overrideKey?: string | null
): Promise<string | null> {
  const trimmedOverride = overrideKey?.trim();
  if (trimmedOverride && !isPlaceholderKey(trimmedOverride)) {
    return trimmedOverride;
  }

  const record = await fetchPlatformSettingRecord();
  if (provider === "openai") return await resolveOpenAiKey(record);
  if (provider === "xai") return await resolveXaiKey(record);
  return await resolveGoogleVisionKey(record);
}

export function keyLast4Hint(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length < 4) return "••••";
  return `••••${trimmed.slice(-4)}`;
}

export function isProviderEnabled(
  record: PlatformSettingRecord | null,
  provider: AiProviderId
): boolean {
  if (!record) return false;
  if (provider === "openai") return record.openaiEnabled === true;
  if (provider === "xai") return record.xaiEnabled === true;
  return record.googleVisionEnabled === true;
}

export function isProviderKeyConfigured(
  record: PlatformSettingRecord | null,
  provider: AiProviderId
): boolean {
  if (provider === "openai") {
    return (
      Boolean(readStoredKey(record, "openaiApiKey")) ||
      Boolean(readEnvKey("OPENAI_API_KEY", "EDITION_OPENAI_API_KEY"))
    );
  }
  if (provider === "xai") {
    return (
      Boolean(readStoredKey(record, "xaiApiKey")) ||
      Boolean(readEnvKey("XAI_API_KEY", "EDITION_XAI_API_KEY"))
    );
  }
  return (
    Boolean(readStoredKey(record, "googleVisionApiKey")) ||
    Boolean(readEnvKey("GOOGLE_VISION_API_KEY", "EDITION_GOOGLE_VISION_API_KEY"))
  );
}

export async function getAiProvidersRuntimeSummary(options?: { force?: boolean }) {
  const record = await fetchPlatformSettingRecord(options);
  const openaiKey = await resolveOpenAiKey(record);
  const xaiKey = await resolveXaiKey(record);
  const googleKey = await resolveGoogleVisionKey(record);

  return {
    settings: record,
    providers: {
      openai: {
        enabled: isProviderEnabled(record, "openai"),
        keyConfigured: isProviderKeyConfigured(record, "openai"),
        keySource: openaiKey
          ? readEnvKey("OPENAI_API_KEY", "EDITION_OPENAI_API_KEY")
            ? "environment"
            : "strapi"
          : null,
        keyHint: openaiKey ? keyLast4Hint(openaiKey) : null,
      },
      xai: {
        enabled: isProviderEnabled(record, "xai"),
        keyConfigured: isProviderKeyConfigured(record, "xai"),
        keySource: xaiKey
          ? readEnvKey("XAI_API_KEY", "EDITION_XAI_API_KEY")
            ? "environment"
            : "strapi"
          : null,
        keyHint: xaiKey ? keyLast4Hint(xaiKey) : null,
      },
      googleVision: {
        enabled: isProviderEnabled(record, "google-vision"),
        keyConfigured: isProviderKeyConfigured(record, "google-vision"),
        keySource: googleKey
          ? readEnvKey("GOOGLE_VISION_API_KEY", "EDITION_GOOGLE_VISION_API_KEY")
            ? "environment"
            : "strapi"
          : null,
        keyHint: googleKey ? keyLast4Hint(googleKey) : null,
      },
    },
    editionOcrProvider: String(record?.editionOcrProvider ?? "none"),
    editionAnalysisProvider: String(record?.editionAnalysisProvider ?? "none"),
    editionAiSearchEnabled: record?.editionAiSearchEnabled === true,
    editionAudioEnabled: record?.editionAudioEnabled === true,
  };
}
