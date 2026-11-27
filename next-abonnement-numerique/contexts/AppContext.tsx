"use client";

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  addMonthsToDate,
  buildStats,
  createEmptyAppData,
  formatDateTime,
  formatFrDate,
  getActiveReadableSubscription,
  getEffectiveSubscriptionStatus as deriveEffectiveSubscriptionStatus,
  getLatestSubscription,
  getNextInvoiceId,
  getNextTicketId,
  getSubscriberStatusSubscription,
  parseFrDate,
  syncSubscriberWithSubscription,
  updateAssets,
  type AdminAccount,
  type AppDataState,
  type EditionType,
  type Subscriber,
  type Subscription,
  type ViewType,
} from "@/lib/data";
import {
  clearForcedPasswordChange,
  hasForcedPasswordChange,
  markForcedPasswordChange,
  resolveMustChangePassword,
} from "@/lib/forced-password-change";
import {
  fetchAppData,
  fetchSiteAssets,
  apiEditions,
  apiEditionTypes,
  apiOrganizations,
  apiSubscribers,
  apiOffers,
  apiSubscriptions,
  apiDevices,
  apiNotifications,
  apiNotificationBatches,
  apiPasswordResets,
  apiRenewalIntents,
  apiPaymentTransactions,
  apiActivityLogs,
  apiInvoices,
  apiSupportTickets,
  apiCampaigns,
  apiAdminAccounts,
  apiSettings,
} from "@/lib/api";
import { getDeviceFingerprint } from "@/lib/device-fingerprint";
import { toast } from "sonner";
import { sendWelcomeEmailRequest } from "@/lib/welcome-email";

interface AppContextType extends AppDataState {
  setData: Dispatch<SetStateAction<AppDataState>>;
  view: ViewType;
  setView: Dispatch<SetStateAction<ViewType>>;
  userSection: string;
  setUserSection: Dispatch<SetStateAction<string>>;
  adminSection: string;
  setAdminSection: Dispatch<SetStateAction<string>>;
  adminEditionTypeFilter: string;
  setAdminEditionTypeFilter: Dispatch<SetStateAction<string>>;
  readingEdition: string | null;
  setReadingEdition: Dispatch<SetStateAction<string | null>>;
  currentSubscriberId: string | null;
  setCurrentSubscriberId: Dispatch<SetStateAction<string | null>>;
  currentAdminId: string | null;
  setCurrentAdminId: Dispatch<SetStateAction<string | null>>;
  currentSubscriber: Subscriber | null;
  currentAdmin: AdminAccount | null;
  currentSubscription: Subscription | null;
  currentDevices: AppDataState["devices"];
  currentNotifications: AppDataState["notifications"];
  currentInvoices: AppDataState["invoices"];
  currentSupportTickets: AppDataState["supportTickets"];
  currentDeviceFingerprint: string | null;
  /**
   * True when the subscriber is authenticated but the current device is
   * not registered AND the per-account device quota is full. UI must block
   * content reading and direct the user to /espace-abonne/appareils.
   */
  deviceLimitBlocked: boolean;
  /** True when the current device has been explicitly blocked by an admin. */
  deviceAdminBlocked: boolean;
  /** ISO datetime of when the next user-initiated revocation is allowed. */
  deviceCooldownEndsAt: string | null;
  /** Refresh the device-quota status from the backend. */
  refreshDeviceStatus: () => Promise<void>;
  /** Revoke a device of the current subscriber (with 7-day cooldown). */
  revokeOwnDevice: (deviceId: string) => Promise<{ ok: boolean; cooldownEndsAt?: string; message?: string }>;
  stats: {
    totalSubscribers: number;
    activeSubscriptions: number;
    expiredSubscriptions: number;
    suspended: number;
    totalEditions: number;
    monthlyRevenue: string;
    renewalRate: number;
    avgDailyViews: number;
  };
  dataReady: boolean;
  sessionMustChangePassword: boolean;
  login: (email: string, password: string) => Promise<{
    success: boolean;
    message: string;
    view?: ViewType;
    errorField?: "email" | "password" | "general";
    requires2FA?: boolean;
    twoFAEmail?: string;
    mustChangePassword?: boolean;
    mustSetPassword?: boolean;
  }>;
  verify2FA: (email: string, code: string) => Promise<{
    success: boolean;
    message: string;
    view?: string;
    errorField?: string;
  }>;
  quickLoginAsSubscriber: (subscriberId?: string) => void;
  quickLoginAsAdmin: (adminId?: string) => void;
  registerSubscriber: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    category: string;
    offerId?: string;
  }) => Promise<{ success: boolean; message: string; subscriber?: Subscriber }>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  clearMustChangePasswordRequirement: () => void;
  persistEntity: (
    kind: string,
    action: "create" | "update" | "delete",
    payload?: any,
    id?: string,
    options?: { signal?: AbortSignal; silent?: boolean }
  ) => Promise<any>;
  refreshData: () => Promise<AppDataState | null>;
}

interface PersistedState {
  view: ViewType;
  userSection: string;
  adminSection: string;
  adminEditionTypeFilter: string;
  readingEdition: string | null;
  currentSubscriberId: string | null;
  currentAdminId: string | null;
}

const STORAGE_KEY = "cameroon-tribune-app-ui-state";
const AppContext = createContext<AppContextType | null>(null);

const entityApis: Record<string, any> = {
  editions: apiEditions,
  editionTypes: apiEditionTypes,
  organizations: apiOrganizations,
  subscribers: apiSubscribers,
  offers: apiOffers,
  subscriptions: apiSubscriptions,
  devices: apiDevices,
  notifications: apiNotifications,
  notificationBatches: apiNotificationBatches,
  passwordResets: apiPasswordResets,
  renewalIntents: apiRenewalIntents,
  paymentTransactions: apiPaymentTransactions,
  activityLogs: apiActivityLogs,
  invoices: apiInvoices,
  supportTickets: apiSupportTickets,
  campaigns: apiCampaigns,
  adminAccounts: apiAdminAccounts,
  settings: apiSettings,
};

const ARRAY_ENTITY_KEYS: Array<keyof AppDataState> = [
  "editions",
  "editionTypes",
  "organizations",
  "subscribers",
  "offers",
  "subscriptions",
  "devices",
  "notifications",
  "notificationBatches",
  "passwordResets",
  "renewalIntents",
  "paymentTransactions",
  "activityLogs",
  "invoices",
  "supportTickets",
  "campaigns",
  "adminAccounts",
];

function isRecoverablePersistenceError(error: unknown) {
  if (!(error instanceof Error)) return false;
  const match = error.message.match(/\((\d{3})\)/);
  const status = match ? Number(match[1]) : NaN;
  return status === 400 || status === 404 || status === 429 || status >= 500;
}

function isLocalFallbackId(id?: string) {
  if (!id) return false;
  return /^\d+$/.test(id) || id.startsWith("fallback-") || id.startsWith("local-");
}

function loadPersistedState(): PersistedState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PersistedState) : null;
  } catch {
    return null;
  }
}

function getEffectiveSubscriptionStatus(
  subscription: Subscription
): Subscription["status"] {
  if (
    subscription.status === "suspendu" ||
    subscription.status === "en_attente"
  )
    return subscription.status;

  const endDate = parseFrDate(subscription.endDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return endDate < today ? "expiré" : "actif";
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [data, setData] = useState<AppDataState>(() => createEmptyAppData());
  const [view, setView] = useState<ViewType>("login");
  const [userSection, setUserSection] = useState("dashboard");
  const [adminSection, setAdminSection] = useState("dashboard");
  const [adminEditionTypeFilter, setAdminEditionTypeFilter] = useState("all");
  const [readingEdition, setReadingEdition] = useState<string | null>(null);
  const [currentSubscriberId, setCurrentSubscriberId] = useState<string | null>(
    null
  );
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);

  // Device-limit gating (set when current device is over quota)
  const [currentDeviceFingerprint, setCurrentDeviceFingerprint] = useState<string | null>(null);
  const [deviceLimitBlocked, setDeviceLimitBlocked] = useState(false);
  const [deviceAdminBlocked, setDeviceAdminBlocked] = useState(false);
  const [deviceCooldownEndsAt, setDeviceCooldownEndsAt] = useState<string | null>(null);
  const [sessionMustChangePassword, setSessionMustChangePassword] = useState(false);

  const bootstrapCalled = useRef(false);

  // ── Bootstrap ─────────────────────────────────
  useEffect(() => {
    if (bootstrapCalled.current) return;
    bootstrapCalled.current = true;
    let cancelled = false;

    async function bootstrap() {
      const persisted = loadPersistedState();
      if (persisted && !cancelled) {
        setView(persisted.view);
        setUserSection(persisted.userSection);
        setAdminSection(persisted.adminSection);
        setAdminEditionTypeFilter(persisted.adminEditionTypeFilter);
        setReadingEdition(persisted.readingEdition);
        setCurrentSubscriberId(persisted.currentSubscriberId);
        setCurrentAdminId(persisted.currentAdminId);
      }

      const MAX_RETRIES = 3;
      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
          const [appData, siteAssets, sessionRes] = await Promise.all([
            fetchAppData(),
            fetchSiteAssets(),
            fetch("/api/auth/session", { cache: "no-store" }).catch(() => null),
          ]);
          if (!cancelled) {
            setData(appData);
            updateAssets(siteAssets);
            setDataReady(true);
            if (sessionRes?.ok) {
              const sessionBody = await sessionRes.json().catch(() => null);
              if (sessionBody?.authenticated) {
                if (sessionBody.mustChangePassword) {
                  setSessionMustChangePassword(true);
                  if (sessionBody.userId) {
                    markForcedPasswordChange(sessionBody.userId);
                  }
                } else {
                  setSessionMustChangePassword(false);
                  if (sessionBody.userId) {
                    clearForcedPasswordChange(sessionBody.userId);
                  }
                }
              }
            }
          }
          break;
        } catch (error) {
          console.error(`[AppContext] bootstrap attempt ${attempt}/${MAX_RETRIES} failed`, error);
          if (attempt < MAX_RETRIES && !cancelled) {
            await new Promise((r) => setTimeout(r, 1500 * attempt));
          }
        }
      }
      if (!cancelled) setMounted(true);
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Derived state ─────────────────────────────
  const dataArrays = {
    editions: Array.isArray(data.editions) ? data.editions : [],
    editionTypes: Array.isArray(data.editionTypes) ? data.editionTypes : [],
    organizations: Array.isArray(data.organizations) ? data.organizations : [],
    subscribers: Array.isArray(data.subscribers) ? data.subscribers : [],
    offers: Array.isArray(data.offers) ? data.offers : [],
    subscriptions: Array.isArray(data.subscriptions) ? data.subscriptions : [],
    devices: Array.isArray(data.devices) ? data.devices : [],
    notifications: Array.isArray(data.notifications) ? data.notifications : [],
    notificationBatches: Array.isArray(data.notificationBatches) ? data.notificationBatches : [],
    passwordResets: Array.isArray(data.passwordResets) ? data.passwordResets : [],
    renewalIntents: Array.isArray(data.renewalIntents) ? data.renewalIntents : [],
    paymentTransactions: Array.isArray(data.paymentTransactions) ? data.paymentTransactions : [],
    activityLogs: Array.isArray(data.activityLogs) ? data.activityLogs : [],
    invoices: Array.isArray(data.invoices) ? data.invoices : [],
    supportTickets: Array.isArray(data.supportTickets) ? data.supportTickets : [],
    campaigns: Array.isArray(data.campaigns) ? data.campaigns : [],
    adminAccounts: Array.isArray(data.adminAccounts) ? data.adminAccounts : [],
  };

  const subscriptions = dataArrays.subscriptions.map((subscription) => ({
    ...subscription,
    status: deriveEffectiveSubscriptionStatus(subscription, dataArrays.invoices),
  }));
  const editionTypes = Array.from(
    dataArrays.editionTypes.reduce((uniqueTypes, editionType) => {
      const key = (editionType.name || editionType.code || editionType.id)
        .trim()
        .toLowerCase();
      const existing = uniqueTypes.get(key);

      if (!existing) {
        uniqueTypes.set(key, editionType);
        return uniqueTypes;
      }

      if (!existing.active && editionType.active) {
        uniqueTypes.set(key, editionType);
        return uniqueTypes;
      }

      if ((editionType.displayOrder ?? 0) < (existing.displayOrder ?? 0)) {
        uniqueTypes.set(key, editionType);
      }

      return uniqueTypes;
    }, new Map<string, EditionType>())
  )
    .map(([, editionType]) => editionType)
    .sort((left, right) => {
      const orderDiff = (left.displayOrder ?? 0) - (right.displayOrder ?? 0);
      if (orderDiff !== 0) {
        return orderDiff;
      }

      return left.name.localeCompare(right.name, "fr", { sensitivity: "base" });
    });
  const subscribers = dataArrays.subscribers.map((subscriber) => {
    const synced = syncSubscriberWithSubscription(
      subscriber,
      getSubscriberStatusSubscription(subscriptions, subscriber.id)
    );
    const mustChangePassword = resolveMustChangePassword(
      synced.id,
      synced.mustChangePassword === true,
      sessionMustChangePassword === true && synced.id === currentSubscriberId
    );
    return mustChangePassword === synced.mustChangePassword
      ? synced
      : { ...synced, mustChangePassword };
  });

  const currentSubscriber =
    subscribers.find((s) => s.id === currentSubscriberId) ?? null;
  const currentAdmin = currentAdminId
    ? dataArrays.adminAccounts.find((a) => a.id === currentAdminId) ?? null
    : null;
  const currentSubscription = currentSubscriber
    ? getActiveReadableSubscription(subscriptions, currentSubscriber.id)
    : null;
  const currentDevices = currentSubscriber
    ? dataArrays.devices.filter((d) => d.subscriberId === currentSubscriber.id)
    : [];
  const currentNotifications = currentSubscriber
    ? dataArrays.notifications
      .filter((n) => n.subscriberId === currentSubscriber.id)
      .sort(
        (a, b) =>
          parseFrDate(b.date).getTime() - parseFrDate(a.date).getTime()
      )
    : [];
  const currentInvoices = currentSubscriber
    ? dataArrays.invoices
      .filter((i) => i.subscriberId === currentSubscriber.id)
      .sort(
        (a, b) =>
          parseFrDate(b.date).getTime() - parseFrDate(a.date).getTime()
      )
    : [];
  const currentSupportTickets = currentSubscriber
    ? dataArrays.supportTickets
      .filter((t) => t.subscriberId === currentSubscriber.id)
      .sort(
        (a, b) =>
          parseFrDate(b.updatedAt).getTime() -
          parseFrDate(a.updatedAt).getTime()
      )
    : [];
  const stats = buildStats({ ...data, ...dataArrays, subscribers, subscriptions });

  // ── Persist UI state ──────────────────────────
  useEffect(() => {
    if (typeof window === "undefined" || !mounted) return;
    const persistedState: PersistedState = {
      view,
      userSection,
      adminSection,
      adminEditionTypeFilter,
      readingEdition,
      currentSubscriberId,
      currentAdminId,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persistedState));
  }, [
    adminEditionTypeFilter,
    adminSection,
    currentAdminId,
    currentSubscriberId,
    readingEdition,
    userSection,
    view,
    mounted,
  ]);

  // ── Server persistence helpers ────────────────

  const persistEntity = useCallback(
    async (
      kind: string,
      action: "create" | "update" | "delete",
      payload?: any,
      id?: string,
      options?: { signal?: AbortSignal; silent?: boolean }
    ) => {
      const api = entityApis[kind];
      if (!api) throw new Error(`Unknown entity kind: ${kind}`);

      const key = kind as keyof AppDataState;
      const canFallbackArrayKey = ARRAY_ENTITY_KEYS.includes(key);

      const applyLocalCreate = () => {
        if (!canFallbackArrayKey || !payload) return undefined;
        const localId = `fallback-${kind}-${Date.now()}`;
        const created = { ...payload, id: localId };
        setData((prev) => {
          const current = prev[key];
          if (!Array.isArray(current)) return prev;
          return { ...prev, [key]: [...current, created] } as AppDataState;
        });
        return created;
      };

      const applyLocalUpdate = () => {
        if (!id || !payload) return undefined;
        if (key === "settings") {
          setData((prev) => ({ ...prev, settings: { ...prev.settings, ...payload } }));
          return payload;
        }
        if (!canFallbackArrayKey) return undefined;
        setData((prev) => {
          const current = prev[key];
          if (!Array.isArray(current)) return prev;
          return {
            ...prev,
            [key]: current.map((entry: any) =>
              entry.id === id ? { ...entry, ...payload } : entry
            ),
          } as AppDataState;
        });
        return payload;
      };

      const applyLocalDelete = () => {
        if (!id || !canFallbackArrayKey) return undefined;
        setData((prev) => {
          const current = prev[key];
          if (!Array.isArray(current)) return prev;
          return {
            ...prev,
            [key]: current.filter((entry: any) => entry.id !== id),
          } as AppDataState;
        });
        return undefined;
      };

      let result: any;
      try {
        if (action === "create") {
          result = await api.create(payload, options);
        } else if (action === "update") {
          result = id ? await api.update(id, payload, options) : await api.update(payload, options);
        } else if (action === "delete" && id) {
          await api.delete(id, options);
        }
      } catch (error) {
        if (error instanceof Error && (error.message.includes("failed (403)") || error.message.includes("failed (401)"))) {
          if (options?.silent) {
            // Non-critical operation: just swallow the auth error without disturbing the user session.
            return undefined;
          }
          logout();
          toast.error("Votre session a expiré ou votre compte a été désactivé. Veuillez vous reconnecter.");
          throw error;
        }

        const allowFallback =
          isRecoverablePersistenceError(error) &&
          (action === "create" || isLocalFallbackId(id));

        if (!allowFallback) {
          throw error;
        }

        if (action === "create") {
          return applyLocalCreate();
        }
        if (action === "update") {
          return applyLocalUpdate();
        }
        if (action === "delete") {
          return applyLocalDelete();
        }
      }

      if (kind === "organizations" && result?.id && (action === "create" || action === "update")) {
        setData((prev) => {
          const current = prev.organizations;
          const without = current.filter((entry) => entry.id !== result.id);
          return {
            ...prev,
            organizations: [...without, result as (typeof current)[number]],
          };
        });
      }

      return result;
    },
    []
  );

  const refreshData = useCallback(async () => {
    try {
      const appData = await fetchAppData();
      if (sessionMustChangePassword && currentSubscriberId) {
        appData.subscribers = appData.subscribers.map((entry) =>
          entry.id === currentSubscriberId
            ? { ...entry, mustChangePassword: true }
            : entry
        );
      }
      setData(appData);
      setDataReady(true);
      return appData;
    } catch (error) {
      if (error instanceof Error && (error.message.includes("failed (403)") || error.message.includes("failed (401)"))) {
        logout();
        toast.error("Votre session a expiré ou votre compte a été désactivé. Veuillez vous reconnecter.");
      }
      console.error("[AppContext] refresh error", error);
      return null;
    }
  }, [currentSubscriberId, sessionMustChangePassword]);

  // ── Auth ──────────────────────────────────────

  async function login(email: string, password: string) {
    if (!dataReady) {
      return {
        success: false,
        message: "Chargement des donnees en cours, veuillez patienter...",
        errorField: "general" as const,
      };
    }
    const normalizedEmail = email.trim().toLowerCase();

    const runLocalLogin = async () => {
      const localAdmin = data.adminAccounts.find(
        (entry) => entry.email.toLowerCase() === normalizedEmail
      );

      if (localAdmin) {
        if (localAdmin.password !== password) {
          return {
            success: false,
            message: "Le mot de passe saisi est incorrect. Verifiez votre saisie et reessayez.",
            errorField: "password" as const,
          };
        }

        setCurrentAdminId(localAdmin.id);
        setView("admin");
        setAdminSection("dashboard");
        setAdminEditionTypeFilter("all");
        return {
          success: true,
          message: `Bienvenue ${localAdmin.name}.`,
          view: "admin" as const,
        };
      }

      const localSubscriber = subscribers.find(
        (entry) => entry.email.toLowerCase() === normalizedEmail
      );

      if (!localSubscriber) {
        return {
          success: false,
          message: "Aucun compte n'est associe a cette adresse e-mail. Verifiez l'adresse ou contactez votre administrateur.",
          errorField: "email" as const,
        };
      }

      const storedPassword = localSubscriber.password?.trim() || "";
      const storedDefault = localSubscriber.defaultPassword?.trim() || "";
      const hasSecret = storedPassword.length > 0 || storedDefault.length > 0;

      if (!hasSecret) {
        return {
          success: false,
          message: "Vous devez creer votre mot de passe. Consultez l'e-mail de bienvenue pour obtenir le lien.",
          errorField: "password" as const,
          mustSetPassword: true,
        };
      }

      const passwordMatches =
        (storedPassword.length > 0 && storedPassword === password) ||
        (storedDefault.length > 0 && storedDefault === password);

      if (!passwordMatches) {
        return {
          success: false,
          message: "Le mot de passe saisi est incorrect. Verifiez votre saisie ou utilisez \"Identifiant oublie\" pour le reinitialiser.",
          errorField: "password" as const,
        };
      }

      if (localSubscriber.status === "suspendu") {
        return {
          success: false,
          message: "Votre compte a ete suspendu. Veuillez contacter le support pour plus d'informations.",
          errorField: "general" as const,
        };
      }

      if (localSubscriber.deletedAt || localSubscriber.isActive === false) {
        return {
          success: false,
          message: "Votre compte est inactif. Veuillez contacter l'administration.",
          errorField: "general" as const,
        };
      }

      if (localSubscriber.status === "expiré") {
        return {
          success: false,
          message: "Votre abonnement a expire. Veuillez renouveler votre abonnement pour acceder a la plateforme.",
          errorField: "general" as const,
        };
      }

      const now = formatDateTime(new Date());

      try {
        await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            email: normalizedEmail,
            password,
            accountType: "subscriber",
          }),
        });
      } catch {
        /* mode local hors ligne */
      }

      setCurrentSubscriberId(localSubscriber.id);
      setView("user");
      setUserSection("dashboard");
      setData((prev) => ({
        ...prev,
        subscribers: prev.subscribers.map((entry) =>
          entry.id === localSubscriber.id ? { ...entry, lastAccess: now } : entry
        ),
      }));

      // Register device in background (local fallback)
      getDeviceFingerprint()
        .then((fingerprint) => {
          setCurrentDeviceFingerprint(fingerprint);
          return fetch("/api/devices/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ subscriberId: localSubscriber.id, fingerprint }),
          });
        })
        .then(async (res) => {
          if (res && res.status === 403) {
            const body = await res.json().catch(() => null);
            if (body?.error === "device_blocked") {
              setDeviceAdminBlocked(true);
              setDeviceLimitBlocked(true);
            } else if (
              body?.error === "device_limit_reached" ||
              body?.error === "device_limit_reached_org"
            ) {
              setDeviceAdminBlocked(false);
              setDeviceLimitBlocked(true);
            }
          } else {
            setDeviceLimitBlocked(false);
            setDeviceAdminBlocked(false);
          }
          await refreshData();
        })
        .catch((err) => console.error("[login/local] device registration failed:", err));

      return {
        success: true,
        message: `Bienvenue ${localSubscriber.name}.`,
        view: "user" as const,
      };
    };

    try {
      // Check admin first (locally for routing, verify on server)
      const admin = data.adminAccounts.find(
        (e) => e.email.toLowerCase() === normalizedEmail
      );

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: normalizedEmail,
          password,
          accountType: admin ? "admin" : "subscriber",
        }),
      });

      const result = await response.json().catch(() => null);

      if (response.status === 404 || response.status === 405) {
        return await runLocalLogin();
      }

      if (!response.ok || !result?.ok) {
        const errorField = result?.errorField || "general";
        const errorMsg =
          result?.error ||
          (errorField === "email"
            ? "Aucun compte n'est associe a cette adresse e-mail."
            : errorField === "password"
              ? "Le mot de passe saisi est incorrect."
              : "Erreur de connexion.");

        // Subscriber has no password yet — needs to use the setup link from email
        if (result?.mustSetPassword) {
          return {
            success: false,
            message: errorMsg,
            errorField: "password" as "email" | "password" | "general",
            mustSetPassword: true,
          };
        }

        return {
          success: false,
          message: errorMsg,
          errorField: errorField as "email" | "password" | "general",
        };
      }

      // 2FA required — return partial success so the UI can ask for the code
      if (result.requires2FA) {
        return {
          success: false,
          message: "Veuillez saisir votre code d'authentification à deux facteurs.",
          errorField: "2fa" as "email" | "password" | "general",
          requires2FA: true,
          twoFAEmail: normalizedEmail,
        };
      }

      if (result.accountType === "admin") {
        const adminId = admin?.id || result.account?.id;
        setCurrentAdminId(adminId);
        setView("admin");
        setAdminSection("dashboard");
        setAdminEditionTypeFilter("all");
        return {
          success: true,
          message: `Bienvenue ${result.account?.name || admin?.name || ""}.`,
          view: "admin" as const,
        };
      }

      // Subscriber login. The server response is authoritative for account
      // activation; the local list can be stale after an admin update.
      const localSubscriber = subscribers.find(
        (e) => e.email.toLowerCase() === normalizedEmail
      );
      let subscriber = localSubscriber;
      if (!subscriber) {
        // Data not yet loaded locally — refresh from server and retry
        const freshData = await refreshData();
        subscriber = freshData?.subscribers.find(
          (e: any) => e.email.toLowerCase() === normalizedEmail
        );
      }
      if (result.account) {
        subscriber = {
          ...(subscriber ?? {}),
          ...result.account,
          id: result.account.id,
          status: result.account.accountStatus ?? subscriber?.status ?? "actif",
          isActive: result.account.isActive !== false,
          deletedAt: result.account.deletedAt ?? subscriber?.deletedAt ?? null,
        } as any;
      }
      if (!subscriber) {
        return {
          success: false,
          message: "Erreur lors de la connexion. Veuillez réessayer.",
          errorField: "general" as const,
        };
      }

      if (subscriber.deletedAt || subscriber.isActive === false) {
        return {
          success: false,
          message: "Votre compte est inactif. Veuillez contacter l'administration.",
          errorField: "general" as const,
        };
      }

      if (subscriber.status === "expiré") {
        return {
          success: false,
          message: "Votre abonnement a expire. Veuillez renouveler votre abonnement pour acceder a la plateforme.",
          errorField: "general" as const,
        };
      }

      const mustChangePassword = result.mustChangePassword === true;
      if (mustChangePassword) {
        setSessionMustChangePassword(true);
        markForcedPasswordChange(subscriber.id);
      } else {
        setSessionMustChangePassword(false);
        clearForcedPasswordChange(subscriber.id);
      }

      const now = formatDateTime(new Date());
      setCurrentSubscriberId(subscriber.id);
      setView("user");
      setUserSection("dashboard");
      setData((prev) => {
        const exists = prev.subscribers.some((e) => e.id === subscriber.id);
        const nextSubscriber = {
          ...subscriber,
          lastAccess: now,
          mustChangePassword,
        };
        return {
          ...prev,
          subscribers: exists
            ? prev.subscribers.map((e) =>
              e.id === subscriber.id ? { ...e, ...nextSubscriber } : e
            )
            : [...prev.subscribers, nextSubscriber],
        };
      });

      // Register device in background (non-blocking)
      getDeviceFingerprint()
        .then((fingerprint) => {
          setCurrentDeviceFingerprint(fingerprint);
          return fetch("/api/devices/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ subscriberId: subscriber.id, fingerprint }),
          });
        })
        .then(async (res) => {
          if (res && res.status === 403) {
            const body = await res.json().catch(() => null);
            if (body?.error === "device_blocked") {
              setDeviceAdminBlocked(true);
              setDeviceLimitBlocked(true);
              toast.error("Cet appareil a été bloqué par un administrateur. Contactez le support pour en savoir plus.");
            } else if (
              body?.error === "device_limit_reached" ||
              body?.error === "device_limit_reached_org"
            ) {
              setDeviceAdminBlocked(false);
              setDeviceLimitBlocked(true);
              toast.error(
                body?.error === "device_limit_reached_org"
                  ? "Quota d'appareils de votre organisation atteint. Contactez votre administrateur ou retirez un appareil existant."
                  : `Limite d'appareils atteinte (${body.existingCount}). Allez dans Appareils pour gerer vos connexions.`
              );
            }
          } else {
            setDeviceLimitBlocked(false);
            setDeviceAdminBlocked(false);
          }
          if (!mustChangePassword) {
            await refreshData();
          }
        })
        .catch((err) => console.error("[login] device registration failed:", err));

      // If the subscriber must change password, redirect them to profile
      if (mustChangePassword) {
        return {
          success: true,
          message: `Bienvenue ${subscriber.name}. Choisissez votre nouveau mot de passe pour continuer.`,
          view: "user" as const,
          mustChangePassword: true,
        };
      }

      return {
        success: true,
        message: `Bienvenue ${subscriber.name}.`,
        view: "user" as const,
      };
    } catch (error) {
      console.error("[login] Server auth failed, falling back:", error);
      return await runLocalLogin();
    }
  }

  async function verify2FA(email: string, code: string) {
    try {
      const response = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.ok) {
        return {
          success: false,
          message: result?.error || "Code 2FA invalide.",
          errorField: "2fa" as const,
        };
      }

      // Admin verified — finalize login
      const admin = data.adminAccounts.find(
        (e) => e.email.toLowerCase() === email.toLowerCase()
      );
      const adminId = admin?.id || result.account?.id;
      setCurrentAdminId(adminId);
      setView("admin");
      setAdminSection("dashboard");
      setAdminEditionTypeFilter("all");
      return {
        success: true,
        message: `Bienvenue ${result.account?.name || admin?.name || ""}.`,
        view: "admin" as const,
      };
    } catch {
      return {
        success: false,
        message: "Erreur de vérification 2FA.",
        errorField: "general" as const,
      };
    }
  }

  function quickLoginAsSubscriber(subscriberId?: string) {
    const id = subscriberId ?? subscribers[0]?.id;
    if (id) {
      setCurrentSubscriberId(id);
      setView("user");
      setUserSection("dashboard");
    }
  }

  function quickLoginAsAdmin(adminId?: string) {
    const id = adminId ?? data.adminAccounts[0]?.id;
    if (id) {
      setCurrentAdminId(id);
      setView("admin");
      setAdminSection("dashboard");
      setAdminEditionTypeFilter("all");
    }
  }

  async function registerSubscriber(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    category: string;
    offerId?: string;
  }) {
    const normalizedEmail = payload.email.trim().toLowerCase();
    if (
      data.subscribers.some(
        (e) => e.email.toLowerCase() === normalizedEmail
      )
    )
      return {
        success: false,
        message: "Un compte existe deja avec cette adresse e-mail.",
      };

    const offer =
      data.offers.find(
        (e) => e.id === (payload.offerId ?? data.offers[0]?.id)
      ) ?? data.offers[0];
    if (!offer) return { success: false, message: "Aucune offre disponible." };

    const startDate = formatFrDate(new Date());
    const endDate = addMonthsToDate(startDate, offer.durationMonths);

    try {
      const newSubscriber = await apiSubscribers.create({
        name: payload.name.trim(),
        email: normalizedEmail,
        phone: payload.phone.trim(),
        category: payload.category,
        status: "actif",
        subscription: offer.duration,
        expiry: endDate,
        createdAt: startDate,
        lastAccess: formatDateTime(new Date()),
        password: payload.password,
      } as any);

      const newSubscription = await apiSubscriptions.create({
        subscriberId: newSubscriber.id,
        subscriberName: newSubscriber.name,
        offerId: offer.id,
        offer: offer.duration,
        startDate,
        endDate,
        status: "actif",
        amount: offer.price,
        paymentMethod: "Paiement d'essai",
      } as any);

      await Promise.all([
        apiInvoices.create({
          reference: getNextInvoiceId(data.invoices),
          subscriberId: newSubscriber.id,
          subscriptionId: newSubscription.id,
          date: startDate,
          period: `${startDate} - ${endDate}`,
          amount: offer.price,
          status: "Payée",
        } as any),
        apiNotifications.create({
          subscriberId: newSubscriber.id,
          title: "Bienvenue sur Cameroon Tribune",
          message:
            "Votre compte a ete cree et votre acces est actif. Bienvenue sur Cameroon Tribune.",
          type: "success",
          date: formatDateTime(new Date()),
          read: false,
        } as any),
        apiActivityLogs.create({
          actor: "Système",
          action: "Inscription abonné",
          target: newSubscriber.name,
          date: formatDateTime(new Date()),
          ip: "-",
        } as any),
      ]);

      await refreshData();

      try {
        await sendWelcomeEmailRequest({
          to: normalizedEmail,
          subscriberName: payload.name.trim(),
        });
      } catch (error) {
        console.error("[welcome-email]", error);
      }

      setCurrentSubscriberId(newSubscriber.id);
      setView("user");
      setUserSection("dashboard");

      return {
        success: true,
        message: "Votre compte a ete cree avec succes.",
        subscriber: newSubscriber,
      };
    } catch (error) {
      console.error("[registerSubscriber]", error);
      return {
        success: false,
        message: "Erreur lors de la creation du compte.",
      };
    }
  }

  async function requestPasswordReset(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      return { success: false, message: "Veuillez saisir une adresse e-mail." };
    }
    try {
      const { sendPasswordResetRequest } = await import("@/lib/welcome-email");
      await sendPasswordResetRequest(normalizedEmail);
      return {
        success: true,
        message: "Si un compte est associe a cette adresse, un lien de reinitialisation vous a ete envoye par email.",
      };
    } catch {
      return {
        success: false,
        message: "Impossible d'envoyer l'email de reinitialisation. Verifiez votre connexion et reessayez.",
      };
    }
  }

  function logout() {
    if (currentSubscriberId) {
      clearForcedPasswordChange(currentSubscriberId);
    }
    setSessionMustChangePassword(false);
    setView("login");
    setReadingEdition(null);
    setCurrentAdminId(null);
    setCurrentSubscriberId(null);
    setDeviceLimitBlocked(false);
    setDeviceAdminBlocked(false);
    setDeviceCooldownEndsAt(null);
    setCurrentDeviceFingerprint(null);
    // Invalidate server session
    fetch("/api/auth/logout", { method: "POST" }).catch(() => { });
  }

  function clearMustChangePasswordRequirement() {
    if (currentSubscriberId) {
      clearForcedPasswordChange(currentSubscriberId);
    }
    setSessionMustChangePassword(false);
    setData((prev) => ({
      ...prev,
      subscribers: prev.subscribers.map((entry) =>
        entry.id === currentSubscriberId ? { ...entry, mustChangePassword: false } : entry
      ),
    }));
  }

  async function refreshDeviceStatus() {
    if (!currentSubscriberId) return;
    try {
      const fp = currentDeviceFingerprint || (await getDeviceFingerprint().catch(() => null));
      if (fp && fp !== currentDeviceFingerprint) setCurrentDeviceFingerprint(fp);
      const res = await fetch(
        `/api/devices/status?subscriberId=${encodeURIComponent(
          currentSubscriberId
        )}&fingerprint=${encodeURIComponent(fp || "")}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => null);
      if (data?.ok) {
        setDeviceAdminBlocked(!!data.deviceBlocked);
        setDeviceLimitBlocked(!!data.limitReached || !!data.deviceBlocked);
        setDeviceCooldownEndsAt(data.cooldownEndsAt ?? null);

        // Appareil supprimé par un admin : authentifié mais fingerprint absent de la DB
        // registered=false sans limite ni blocage = l'appareil n'existe plus
        if (fp && !data.registered && !data.limitReached && !data.deviceBlocked) {
          logout();
          window.location.replace("/connexion");
          return;
        }
      }
    } catch (err) {
      console.error("[refreshDeviceStatus]", err);
    }
  }

  async function revokeOwnDevice(deviceId: string) {
    if (!currentSubscriberId) {
      return { ok: false, message: "Session abonne invalide." };
    }
    try {
      const res = await fetch("/api/devices/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriberId: currentSubscriberId, deviceId }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.ok) {
        if (body?.cooldownEndsAt) setDeviceCooldownEndsAt(body.cooldownEndsAt);
        return {
          ok: false,
          cooldownEndsAt: body?.cooldownEndsAt,
          message: body?.message || "Suppression refusee.",
        };
      }
      setDeviceCooldownEndsAt(body.cooldownEndsAt ?? null);
      await refreshData();
      return { ok: true, cooldownEndsAt: body.cooldownEndsAt };
    } catch (error) {
      console.error("[revokeOwnDevice]", error);
      return { ok: false, message: "Erreur reseau." };
    }
  }

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-ct-green-600" />
      </div>
    );
  }

  return (
    <AppContext.Provider
      value={{
        ...data,
        ...dataArrays,
        editionTypes,
        subscribers,
        subscriptions,
        setData,
        dataReady,
        view,
        setView,
        userSection,
        setUserSection,
        adminSection,
        setAdminSection,
        adminEditionTypeFilter,
        setAdminEditionTypeFilter,
        readingEdition,
        setReadingEdition,
        currentSubscriberId,
        setCurrentSubscriberId,
        currentAdminId,
        setCurrentAdminId,
        currentSubscriber,
        currentAdmin,
        currentSubscription,
        currentDevices,
        currentNotifications,
        currentInvoices,
        currentSupportTickets,
        currentDeviceFingerprint,
        deviceLimitBlocked,
        deviceAdminBlocked,
        deviceCooldownEndsAt,
        refreshDeviceStatus,
        revokeOwnDevice,
        stats,
        sessionMustChangePassword,
        login,
        verify2FA,
        quickLoginAsSubscriber,
        quickLoginAsAdmin,
        registerSubscriber,
        requestPasswordReset,
        logout,
        clearMustChangePasswordRequirement,
        persistEntity,
        refreshData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
