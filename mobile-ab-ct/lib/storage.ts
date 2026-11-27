import * as FileSystem from "expo-file-system/legacy";
import * as SecureStore from "expo-secure-store";
import type { SessionState } from "@/lib/types";

/* ── File-based KV storage (replaces AsyncStorage which crashes in Expo Go with v3) ── */
const STORE_DIR = (FileSystem.documentDirectory ?? "") + "ct_store/";

async function ensureStoreDir() {
  const info = await FileSystem.getInfoAsync(STORE_DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(STORE_DIR, { intermediates: true });
}

function keyToFile(key: string) {
  return STORE_DIR + encodeURIComponent(key) + ".json";
}

async function kvGet(key: string): Promise<string | null> {
  try {
    const path = keyToFile(key);
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) return null;
    return await FileSystem.readAsStringAsync(path);
  } catch {
    return null;
  }
}

async function kvSet(key: string, value: string): Promise<void> {
  try {
    await ensureStoreDir();
    await FileSystem.writeAsStringAsync(keyToFile(key), value);
  } catch (err) {
    console.warn("Storage write error:", err);
  }
}

async function kvDelete(key: string): Promise<void> {
  try {
    const path = keyToFile(key);
    const info = await FileSystem.getInfoAsync(path);
    if (info.exists) await FileSystem.deleteAsync(path, { idempotent: true });
  } catch { /* ignore */ }
}

const SESSION_KEY = "ct.mobile.session";
const UI_STATE_KEY = "ct.mobile.ui";
const FAVORITES_KEY = "ct.mobile.favorites";
const NOTIF_PREFS_KEY = "ct.mobile.notif.prefs";
const ONBOARDING_KEY = "ct.mobile.onboarding.seen";

export async function loadSession() {
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  return raw ? (JSON.parse(raw) as SessionState) : null;
}

export async function saveSession(session: SessionState | null) {
  if (!session) {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
}

export async function loadUiState<T>(fallback: T): Promise<T> {
  try {
    const raw = await kvGet(UI_STATE_KEY);
    return raw ? ({ ...fallback, ...(JSON.parse(raw) as T) }) : fallback;
  } catch {
    return fallback;
  }
}

export async function saveUiState<T>(state: T) {
  await kvSet(UI_STATE_KEY, JSON.stringify(state));
}

export async function loadReadingProgress(subscriberId: string | null, editionId: string) {
  if (!subscriberId) return null;
  const raw = await kvGet(`ct.progress.${subscriberId}.${editionId}`);
  return raw ? Number(raw) : null;
}

export async function saveReadingProgress(subscriberId: string | null, editionId: string, pageNumber: number) {
  if (!subscriberId) return;
  await kvSet(`ct.progress.${subscriberId}.${editionId}`, String(pageNumber));
}

// ── Favorites ──
export async function loadFavorites(): Promise<string[]> {
  try {
    const raw = await kvGet(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveFavorites(ids: string[]) {
  await kvSet(FAVORITES_KEY, JSON.stringify(ids));
}

// ── Notification Preferences ──
export async function loadNotifPrefs(): Promise<Record<string, boolean>> {
  try {
    const raw = await kvGet(NOTIF_PREFS_KEY);
    return raw ? JSON.parse(raw) : { info: true, warning: true, success: true };
  } catch {
    return { info: true, warning: true, success: true };
  }
}

export async function saveNotifPrefs(prefs: Record<string, boolean>) {
  await kvSet(NOTIF_PREFS_KEY, JSON.stringify(prefs));
}

// ── Onboarding ──
export async function hasSeenOnboarding(): Promise<boolean> {
  const raw = await kvGet(ONBOARDING_KEY);
  return raw === "1";
}

export async function markOnboardingSeen() {
  await kvSet(ONBOARDING_KEY, "1");
}

// ── Platform State Cache (Resilience) ──
const PLATFORM_CACHE_KEY = "ct.mobile.platform-cache";
const PLATFORM_CACHE_TS_KEY = "ct.mobile.platform-cache.ts";

/** Save the entire platform state to local file storage for offline resilience. */
export async function savePlatformCache(data: unknown): Promise<void> {
  try {
    await kvSet(PLATFORM_CACHE_KEY, JSON.stringify(data));
    await kvSet(PLATFORM_CACHE_TS_KEY, String(Date.now()));
  } catch (e) {
    console.warn("[CACHE] Failed to save platform cache:", e);
  }
}

/** Load cached platform state. Returns null if no cache exists. */
export async function loadPlatformCache<T>(): Promise<T | null> {
  try {
    const raw = await kvGet(PLATFORM_CACHE_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** Get the age of the cache in milliseconds. Returns Infinity if no cache. */
export async function getCacheAge(): Promise<number> {
  try {
    const raw = await kvGet(PLATFORM_CACHE_TS_KEY);
    if (!raw) return Infinity;
    return Date.now() - Number(raw);
  } catch {
    return Infinity;
  }
}

/** Clear the platform state cache. */
export async function clearPlatformCache(): Promise<void> {
  await kvDelete(PLATFORM_CACHE_KEY);
  await kvDelete(PLATFORM_CACHE_TS_KEY);
}