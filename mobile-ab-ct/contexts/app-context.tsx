import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState, AppStateStatus } from "react-native";
import { changePasswordRequest, fetchPlatformState, fetchReaderContent, loginRequest, logoutRequest, persistEntityRequest, registerCurrentDevice, resetPasswordRequest, searchReader, verify2FARequest } from "@/lib/api";
import { buildStats, createEmptyAppData, deriveEffectiveSubscriptionStatus, getActiveReadableSubscription, getLatestSubscription, sortEditionTypes, syncSubscriberWithSubscription } from "@/lib/helpers";
import { clearPlatformCache, loadFavorites, loadNotifPrefs, loadPlatformCache, loadReadingProgress, loadSession, loadUiState, saveFavorites, saveNotifPrefs, savePlatformCache, saveReadingProgress, saveSession, saveUiState } from "@/lib/storage";
import type { AppDataState, Device, Edition, Notification, ReaderSearchResult, SessionState, Subscriber, Subscription, SubscriptionStatus, SupportTicket } from "@/lib/types";

type AppContextType = AppDataState & {
  dataReady: boolean;
  session: SessionState | null;
  isBooting: boolean;
  isOffline: boolean;
  lastRefreshAt: number;
  currentSubscriber: Subscriber | null;
  currentAdmin: AppDataState["adminAccounts"][number] | null;
  currentSubscription: Subscription | null;
  currentDevices: Device[];
  currentNotifications: Notification[];
  currentInvoices: AppDataState["invoices"];
  currentSupportTickets: SupportTicket[];
  stats: ReturnType<typeof buildStats>;
  login: (email: string, password: string) => Promise<any>;
  verify2FA: (email: string, code: string) => Promise<any>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; message: string }>;
  resetPassword: typeof resetPasswordRequest;
  changePassword: (payload: { currentPassword?: string; newPassword: string }) => Promise<{ ok: boolean; message?: string; error?: string }>;
  persistEntity: (kind: any, action: "create" | "update" | "delete", payload?: any, id?: string) => Promise<any>;
  searchContent: (params: Parameters<typeof searchReader>[0]) => Promise<ReaderSearchResult[]>;
  loadEditionReader: (editionId: string) => Promise<{ pageCount: number; readerPages: Edition["readerPages"] }>;
  saveProgress: (editionId: string, pageNumber: number) => Promise<void>;
  getLocalProgress: (editionId: string) => Promise<number | null>;
  uiState: { subscriberHomeTab: string };
  setSubscriberHomeTab: (tab: string) => void;
  favorites: string[];
  toggleFavorite: (editionId: string) => void;
  isFavorite: (editionId: string) => boolean;
  notifPrefs: Record<string, boolean>;
  updateNotifPrefs: (prefs: Record<string, boolean>) => void;
};

const AppContext = createContext<AppContextType | null>(null);

/* ── Resilience constants ── */
const REFRESH_COOLDOWN_MS = 60_000; // 1 minute min interval between refreshes
const REFRESH_THRESHOLD_MS = 300_000; // 5 minutes fresh data threshold
const FOREGROUND_REFRESH_MS = 300_000; // Refresh after 5 mins in background

function isAccountAccessError(message: string) {
  const normalized = message.toLowerCase();
  return (
    /in+nactif/.test(normalized) ||
    normalized.includes("suspendu") ||
    normalized.includes("expiré") ||
    normalized.includes("banni")
  );
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppDataState>(createEmptyAppData());
  const [session, setSession] = useState<SessionState | null>(null);
  const [isBooting, setIsBooting] = useState(true);
  const [dataReady, setDataReady] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [lastRefreshAt, setLastRefreshAt] = useState(0);
  const [uiState, setUiState] = useState({ subscriberHomeTab: "index" });
  const [favorites, setFavorites] = useState<string[]>([]);
  const [notifPrefs, setNotifPrefs] = useState<Record<string, boolean>>({ info: true, warning: true, success: true });

  const refreshInProgressRef = useRef(false);
  const lastBackgroundRef = useRef(0);

  /**
   * Resilient data refresh:
   * 1. Fetch from server
   * 2. On success: update state + save to local cache
   * 3. On failure: silently keep current data (already loaded from cache or previous fetch)
   */
  const refreshData = useCallback(async () => {
    // Prevent concurrent refreshes
    if (refreshInProgressRef.current) return;

    // Cooldown to prevent rapid-fire refreshes
    const now = Date.now();
    if (now - lastRefreshAt < REFRESH_COOLDOWN_MS) return;

    refreshInProgressRef.current = true;
    try {
      const next = await fetchPlatformState();
      const timestampedData = { ...next, _timestamp: Date.now() };
      setData(timestampedData);
      setDataReady(true);
      setIsOffline(false);
      setLastRefreshAt(Date.now());

      // Persist to local cache in background (non-blocking)
      savePlatformCache(timestampedData).catch(() => null);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (isAccountAccessError(msg)) {
        console.warn("[REFRESH] Account issue detected, logging out:", msg);
        logout();
        Alert.alert("Accès refusé", msg);
        return;
      }
      console.warn("[REFRESH] Server fetch failed (keeping cached data):", msg);
      setIsOffline(true);
      // Data stays as-is — either from cache or previous successful fetch
    } finally {
      refreshInProgressRef.current = false;
    }
  }, [lastRefreshAt]);

  /**
   * Bootstrap sequence (runs once on mount):
   * 1. Load session, UI state, favorites, notif prefs from local storage
   * 2. Load cached platform data from local storage (instant, no network)
   * 3. Show cached data immediately → user sees content right away
   * 4. Fetch fresh data from server in background
   * 5. On success: update state + update cache
   * 6. On failure: keep cached data, set isOffline = true
   */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Step 1: Load all local data in parallel
        const [savedSession, savedUi, cachedData, savedFavorites, savedNotifPrefs] = await Promise.all([
          loadSession(),
          loadUiState({ subscriberHomeTab: "index" }),
          loadPlatformCache<AppDataState>(),
          loadFavorites(),
          loadNotifPrefs(),
        ]);
        if (cancelled) return;

        setSession(savedSession);
        setUiState(savedUi);
        setFavorites(savedFavorites);
        setNotifPrefs(savedNotifPrefs);

        // Step 2: If we have cached data, show it immediately
        if (cachedData && typeof cachedData === "object" && Array.isArray(cachedData.editions)) {
          console.log("[BOOT] Loaded cached data:", cachedData.editions?.length, "editions");
          setData(cachedData);
          setDataReady(true);
        }

        // Step 3: Fetch fresh data from server IF CACHE IS STALE
        const now = Date.now();
        const stale = !cachedData || (now - (cachedData as any)._timestamp || 0) > REFRESH_THRESHOLD_MS;
        
        if (!stale && cachedData) {
          console.log("[BOOT] Cached data is fresh (< 5m), skipping background fetch.");
          setIsOffline(false);
          setLastRefreshAt(now);
          setDataReady(true);
          return;
        }

        try {
          const bootstrap = await fetchPlatformState();
          if (cancelled) return;
          
          // Add timestamp for cache tracking
          const timestampedData = { ...bootstrap, _timestamp: Date.now() };
          
          setData(timestampedData);
          setDataReady(true);
          setIsOffline(false);
          setLastRefreshAt(Date.now());

          // Save fresh data to cache (non-blocking)
          savePlatformCache(timestampedData).catch(() => null);
          console.log("[BOOT] Server data loaded successfully");
        } catch (serverError) {
          if (cancelled) return;
          const msg = serverError instanceof Error ? serverError.message : String(serverError);
          if (isAccountAccessError(msg)) {
            console.warn("[BOOT] Account issue detected, logging out:", msg);
            logout();
            Alert.alert("Accès refusé", msg);
            setDataReady(true);
            return;
          }
          console.warn("[BOOT] Server fetch failed:", msg);
          setIsOffline(true);

          // If we don't have cached data either, show empty state (not an error alert)
          if (!cachedData) {
            console.warn("[BOOT] No cached data available — starting with empty state");
            setDataReady(true);
          }
        }
      } catch (error) {
        if (!cancelled) {
          console.error("[BOOT] Critical bootstrap error:", error);
          // Only show alert if we truly can't load anything
          Alert.alert("Erreur", error instanceof Error ? error.message : "Impossible de charger les données.");
          setDataReady(true);
        }
      } finally {
        if (!cancelled) setIsBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * Auto-refresh when app returns to foreground after being in background.
   * This ensures the user always sees fresh data when they come back to the app.
   */
  useEffect(() => {
    function handleAppStateChange(nextState: AppStateStatus) {
      if (nextState === "active") {
        const elapsed = Date.now() - lastBackgroundRef.current;
        if (lastBackgroundRef.current > 0 && elapsed > FOREGROUND_REFRESH_MS) {
          console.log(`[APP-STATE] App foregrounded after ${Math.round(elapsed / 1000)}s — refreshing data`);
          refreshData().catch(() => null);
        }
      } else if (nextState === "background" || nextState === "inactive") {
        lastBackgroundRef.current = Date.now();
      }
    }

    const subscription = AppState.addEventListener("change", handleAppStateChange);
    return () => subscription.remove();
  }, [refreshData]);

  useEffect(() => {
    saveUiState(uiState).catch(() => null);
  }, [uiState]);

  const subscriptions = useMemo(
    () => (Array.isArray(data.subscriptions) ? data.subscriptions : []).map((entry) => ({ ...entry, status: deriveEffectiveSubscriptionStatus(entry) as SubscriptionStatus })),
    [data.subscriptions]
  );
  const editionTypes = useMemo(() => sortEditionTypes(Array.isArray(data.editionTypes) ? data.editionTypes : []), [data.editionTypes]);
  const subscribers = useMemo(
    () => (Array.isArray(data.subscribers) ? data.subscribers : []).map((entry) => syncSubscriberWithSubscription(entry, getLatestSubscription(subscriptions, entry.id))),
    [data.subscribers, subscriptions]
  );
  const currentSubscriber = useMemo(() => session?.accountType === "subscriber" ? subscribers.find((entry) => entry.id === session.accountId) ?? null : null, [session, subscribers]);
  const currentAdmin = useMemo(() => session?.accountType === "admin" ? (Array.isArray(data.adminAccounts) ? data.adminAccounts : []).find((entry) => entry.id === session.accountId) ?? null : null, [session, data.adminAccounts]);
  const currentSubscription = useMemo(() => currentSubscriber ? getActiveReadableSubscription(subscriptions, currentSubscriber.id) : null, [currentSubscriber, subscriptions]);
  const currentDevices = useMemo(() => currentSubscriber ? (Array.isArray(data.devices) ? data.devices : []).filter((entry) => entry.subscriberId === currentSubscriber.id) : [], [data.devices, currentSubscriber]);
  const currentNotifications = useMemo(
    () => currentSubscriber ? (Array.isArray(data.notifications) ? data.notifications : []).filter((entry) => entry.subscriberId === currentSubscriber.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) : [],
    [data.notifications, currentSubscriber]
  );
  const currentInvoices = useMemo(() => currentSubscriber ? (Array.isArray(data.invoices) ? data.invoices : []).filter((entry) => entry.subscriberId === currentSubscriber.id) : [], [data.invoices, currentSubscriber]);
  const currentSupportTickets = useMemo(() => currentSubscriber ? (Array.isArray(data.supportTickets) ? data.supportTickets : []).filter((entry) => entry.subscriberId === currentSubscriber.id) : [], [data.supportTickets, currentSubscriber]);
  const stats = useMemo(() => buildStats({ ...data, subscribers, subscriptions }), [data, subscribers, subscriptions]);

  const persistEntity = useCallback<AppContextType["persistEntity"]>(async (kind, action, payload, id) => {
    try {
      const result = await persistEntityRequest(kind, action, payload, id);
      await refreshData().catch(() => null);
      return result;
    } catch (err) {
      console.error(`[PERSIST] Error ${action} ${kind}:`, err);
      Alert.alert("Erreur", "L'opération a échoué. Vérifiez votre connexion et réessayez.");
      throw err; // Re-throw so callers that do catch can handle it
    }
  }, [refreshData]);

  const login = useCallback<AppContextType["login"]>(async (email, password) => {
    try {
      console.log(`[LOGIN] Attempting login for: ${email.trim().toLowerCase()}`);
      const result = await loginRequest(email.trim().toLowerCase(), password.trim());
      console.log(`[LOGIN] Result:`, JSON.stringify(result));
      if (result.requires2FA) {
        console.log(`[LOGIN] 2FA required`);
        return { success: false, requires2FA: true, message: "Saisissez votre code 2FA.", twoFAEmail: email.trim().toLowerCase() };
      }
      if (!result.ok) {
        console.log(`[LOGIN] Failed: ${result.error}`);
        return { success: false, message: result.error || "Connexion impossible." };
      }
      // Refresh data but don't let it block login success
      try { await refreshData(); } catch (e) { console.warn("[LOGIN] refreshData failed (non-blocking):", e); }
      const nextSession: SessionState = {
        accountType: result.accountType,
        accountId: result.account.id,
        email: result.account.email,
        role: result.account.role,
        mustChangePassword: result.mustChangePassword ?? false,
      };
      setSession(nextSession);
      try { await saveSession(nextSession); } catch (e) { console.warn("[LOGIN] saveSession failed:", e); }
      if (result.accountType === "subscriber") {
        registerCurrentDevice(result.account.id).catch(() => null);
        // Fire-and-forget push registration. Imports the helper lazily so
        // that builds without expo-notifications still work.
        (async () => {
          try {
            const mod = await import("@/lib/push");
            await mod.registerForPushNotifications({ subscriberId: result.account.id });
          } catch {
            /* ignore */
          }
        })();
      }
      return {
        success: true,
        accountType: result.accountType,
        mustChangePassword: result.mustChangePassword,
        message: `Bienvenue ${result.account.name}.`,
      };
    } catch (err) {
      console.error("[LOGIN] Unexpected error in login:", err);
      return { success: false, message: "Erreur de connexion. Veuillez réessayer." };
    }
  }, [refreshData]);

  const verify2FA = useCallback<AppContextType["verify2FA"]>(async (email, code) => {
    try {
      const result = await verify2FARequest(email.trim().toLowerCase(), code);
      if (!result.ok) {
        return { success: false, message: result.error || "Code invalide." };
      }
      try { await refreshData(); } catch (e) { console.warn("[2FA] refreshData failed (non-blocking):", e); }
      const nextSession: SessionState = {
        accountType: "admin",
        accountId: result.account.id,
        email: result.account.email,
        role: result.account.role,
      };
      setSession(nextSession);
      try { await saveSession(nextSession); } catch (e) { console.warn("[2FA] saveSession failed:", e); }
      return { success: true, message: `Bienvenue ${result.account.name}.` };
    } catch (err) {
      console.error("[2FA] Unexpected error:", err);
      return { success: false, message: "Erreur de vérification. Veuillez réessayer." };
    }
  }, [refreshData]);

  const logout = useCallback(async () => {
    try {
      setSession(null);
      await saveSession(null).catch(() => null);
      await clearPlatformCache().catch(() => null);
      await logoutRequest().catch(() => null);
    } catch (err) {
      console.error("[LOGOUT] Unexpected error:", err);
    }
  }, []);

  const requestPasswordReset = useCallback(async (_email: string) => {
    return {
      success: true,
      message: "La réinitialisation est gérée par l'administration. Contactez le support ou votre commercial Cameroon Tribune pour déclencher la réinitialisation.",
    };
  }, []);

  const changePassword = useCallback(async (payload: { currentPassword?: string; newPassword: string }) => {
    try {
      const result = await changePasswordRequest(payload);
      if (result?.ok) {
        setSession((prev) => prev ? { ...prev, mustChangePassword: false } : prev);
        await saveSession({ ...(session ?? { accountType: "subscriber" as const, accountId: "", email: "" }), mustChangePassword: false });
      }
      return result;
    } catch (err) {
      throw err;
    }
  }, [session]);

  const searchContent = useCallback(async (params: Parameters<typeof searchReader>[0]) => {
    const result = await searchReader(params);
    return result.results ?? [];
  }, []);

  const loadEditionReader = useCallback(async (editionId: string) => fetchReaderContent(editionId), []);
  const saveProgress = useCallback(async (editionId: string, pageNumber: number) => {
    await saveReadingProgress(currentSubscriber?.id ?? null, editionId, pageNumber);
  }, [currentSubscriber?.id]);
  const getLocalProgress = useCallback(async (editionId: string) => loadReadingProgress(currentSubscriber?.id ?? null, editionId), [currentSubscriber?.id]);
  const setSubscriberHomeTab = useCallback((tab: string) => setUiState((prev) => ({ ...prev, subscriberHomeTab: tab })), []);

  const toggleFavorite = useCallback((editionId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(editionId) ? prev.filter((id) => id !== editionId) : [...prev, editionId];
      saveFavorites(next).catch(() => null);
      return next;
    });
  }, []);

  const isFavorite = useCallback((editionId: string) => favorites.includes(editionId), [favorites]);

  const updateNotifPrefs = useCallback((prefs: Record<string, boolean>) => {
    setNotifPrefs(prefs);
    saveNotifPrefs(prefs).catch(() => null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        ...data,
        editionTypes,
        subscribers,
        subscriptions,
        dataReady,
        session,
        isBooting,
        isOffline,
        lastRefreshAt,
        currentSubscriber,
        currentAdmin,
        currentSubscription,
        currentDevices,
        currentNotifications,
        currentInvoices,
        currentSupportTickets,
        stats,
        login,
        verify2FA,
        logout,
        refreshData,
        requestPasswordReset,
        resetPassword: resetPasswordRequest,
        changePassword,
        persistEntity,
        searchContent,
        loadEditionReader,
        saveProgress,
        getLocalProgress,
        uiState,
        setSubscriberHomeTab,
        favorites,
        toggleFavorite,
        isFavorite,
        notifPrefs,
        updateNotifPrefs,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return context;
}