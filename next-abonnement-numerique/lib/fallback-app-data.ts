import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createEmptyAppData, type AppDataState } from "@/lib/data";

type WithId = {
  id?: string | number | null;
};

type RawAppDataState = Omit<
  AppDataState,
  "editions" | "editionTypes" | "subscribers" | "offers" | "subscriptions" | "devices" | "notifications" | "notificationBatches" | "passwordResets" | "renewalIntents" | "paymentTransactions" | "activityLogs" | "invoices" | "supportTickets" | "campaigns" | "adminAccounts"
> & {
  editions?: Array<AppDataState["editions"][number] & WithId>;
  editionTypes?: Array<AppDataState["editionTypes"][number] & WithId>;
  subscribers?: Array<AppDataState["subscribers"][number] & WithId>;
  offers?: Array<AppDataState["offers"][number] & WithId>;
  subscriptions?: Array<
    AppDataState["subscriptions"][number] & {
      id?: string | number | null;
      subscriberId?: string | number | null;
      offerId?: string | number | null;
    }
  >;
  devices?: Array<
    AppDataState["devices"][number] & {
      id?: string | number | null;
      subscriberId?: string | number | null;
    }
  >;
  notifications?: Array<
    AppDataState["notifications"][number] & {
      id?: string | number | null;
      subscriberId?: string | number | null;
    }
  >;
  notificationBatches?: Array<AppDataState["notificationBatches"][number] & WithId>;
  passwordResets?: Array<
    AppDataState["passwordResets"][number] & {
      id?: string | number | null;
      subscriberId?: string | number | null;
    }
  >;
  renewalIntents?: Array<
    AppDataState["renewalIntents"][number] & {
      id?: string | number | null;
      subscriberId?: string | number | null;
      offerId?: string | number | null;
    }
  >;
  paymentTransactions?: Array<
    AppDataState["paymentTransactions"][number] & {
      id?: string | number | null;
      renewalIntentId?: string | number | null;
      subscriberId?: string | number | null;
      subscriptionId?: string | number | null;
      invoiceId?: string | number | null;
    }
  >;
  activityLogs?: Array<AppDataState["activityLogs"][number] & WithId>;
  invoices?: Array<
    AppDataState["invoices"][number] & {
      id?: string | number | null;
      subscriberId?: string | number | null;
      subscriptionId?: string | number | null;
    }
  >;
  supportTickets?: Array<
    AppDataState["supportTickets"][number] & {
      id?: string | number | null;
      subscriberId?: string | number | null;
    }
  >;
  campaigns?: Array<AppDataState["campaigns"][number] & WithId>;
  adminAccounts?: Array<AppDataState["adminAccounts"][number] & WithId>;
};

const LOCAL_SEED_ID_PREFIX = "local-seed";

export function createLocalSeedId(
  kind: string,
  value: string | number | null | undefined
) {
  if (value == null || value === "") {
    return "";
  }

  const normalizedValue = String(value);
  if (
    normalizedValue.startsWith("local-") ||
    normalizedValue.startsWith("fallback-")
  ) {
    return normalizedValue;
  }

  return `${LOCAL_SEED_ID_PREFIX}-${kind}-${normalizedValue}`;
}

export function isLocalFallbackId(id: string | null | undefined) {
  if (!id) {
    return false;
  }

  return id.startsWith("local-") || id.startsWith("fallback-");
}

function loadFallbackSeed(): RawAppDataState {
  const candidates = [
    join(/* turbopackIgnore: true */ process.cwd(), "backend", "data", "cameroon-tribune-seed.json"),
    join(/* turbopackIgnore: true */ process.cwd(), "backend", "data", "data.json"),
  ];

  for (const filePath of candidates) {
    try {
      const raw = readFileSync(filePath, "utf-8");
      const parsed = JSON.parse(raw) as RawAppDataState;
      return parsed;
    } catch {
      continue;
    }
  }

  return {} as RawAppDataState;
}

function hasSeedCollections(raw: RawAppDataState) {
  return (
    (raw.subscribers?.length ?? 0) > 0 ||
    (raw.adminAccounts?.length ?? 0) > 0 ||
    (raw.offers?.length ?? 0) > 0 ||
    (raw.subscriptions?.length ?? 0) > 0
  );
}

function getEmbeddedFallbackData(emptyState: AppDataState): RawAppDataState {
  return {
    settings: emptyState.settings,
    organizations: [],
    subscribers: [
      {
        id: "fallback-subscriber-1",
        name: "Jean-Pierre Kamga",
        email: "jp.kamga@gmail.com",
        category: "personnel",
        status: "actif",
        subscription: "12 mois",
        expiry: "15/09/2026",
        phone: "+237 699 123 456",
        createdAt: "15/09/2024",
        lastAccess: "",
        password: "User123!",
        company: "",
        isActive: true,
      },
    ],
    offers: [
      {
        id: "fallback-offer-12m",
        name: "Abonnement 12 mois",
        duration: "12 mois",
        durationMonths: 12,
        price: "52 500 FCFA",
        priceNum: 52500,
        active: true,
        description: "Offre annuelle",
      },
    ],
    subscriptions: [
      {
        id: "fallback-subscription-1",
        subscriberId: "fallback-subscriber-1",
        subscriberName: "Jean-Pierre Kamga",
        offerId: "fallback-offer-12m",
        offer: "12 mois",
        startDate: "15/09/2025",
        endDate: "15/09/2026",
        status: "actif",
        amount: "52 500 FCFA",
        paymentMethod: "Virement",
      },
    ],
    adminAccounts: [
      {
        id: "fallback-admin-1",
        name: "Admin Local",
        email: "admin.local@cameroontribune.cm",
        role: "Super Admin",
        password: "Admin1234!",
      },
    ],
  };
}

export function getFallbackAppData(): AppDataState {
  const emptyState = createEmptyAppData();
  const loaded = loadFallbackSeed();
  const raw = hasSeedCollections(loaded) ? loaded : getEmbeddedFallbackData(emptyState);

  return {
    ...emptyState,
    ...raw,
    editions: (raw.editions ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("edition", entry.id),
    })),
    editionTypes: (raw.editionTypes ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("edition-type", entry.id),
    })),
    organizations: (raw.organizations ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("organization", entry.id),
    })),
    subscribers: (raw.subscribers ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("subscriber", entry.id),
    })),
    offers: (raw.offers ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("offer", entry.id),
    })),
    subscriptions: (raw.subscriptions ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("subscription", entry.id),
      subscriberId: createLocalSeedId("subscriber", entry.subscriberId),
      offerId: createLocalSeedId("offer", entry.offerId),
    })),
    devices: (raw.devices ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("device", entry.id),
      subscriberId: createLocalSeedId("subscriber", entry.subscriberId),
    })),
    notifications: (raw.notifications ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("notification", entry.id),
      subscriberId: createLocalSeedId("subscriber", entry.subscriberId),
    })),
    notificationBatches: (raw.notificationBatches ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("notification-batch", entry.id),
    })),
    passwordResets: (raw.passwordResets ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("password-reset", entry.id),
      subscriberId: createLocalSeedId("subscriber", entry.subscriberId),
    })),
    renewalIntents: (raw.renewalIntents ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("renewal-intent", entry.id),
      subscriberId: createLocalSeedId("subscriber", entry.subscriberId),
      offerId: createLocalSeedId("offer", entry.offerId),
    })),
    paymentTransactions: (raw.paymentTransactions ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("payment-transaction", entry.id),
      renewalIntentId: createLocalSeedId("renewal-intent", entry.renewalIntentId),
      subscriberId: createLocalSeedId("subscriber", entry.subscriberId),
      subscriptionId: entry.subscriptionId ? createLocalSeedId("subscription", entry.subscriptionId) : undefined,
      invoiceId: entry.invoiceId ? createLocalSeedId("invoice", entry.invoiceId) : undefined,
    })),
    activityLogs: (raw.activityLogs ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("activity-log", entry.id),
    })),
    invoices: (raw.invoices ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("invoice", entry.id),
      subscriberId: createLocalSeedId("subscriber", entry.subscriberId),
      subscriptionId: createLocalSeedId("subscription", entry.subscriptionId),
    })),
    supportTickets: (raw.supportTickets ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("support-ticket", entry.id),
      subscriberId: createLocalSeedId("subscriber", entry.subscriberId),
    })),
    campaigns: (raw.campaigns ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("campaign", entry.id),
    })),
    adminAccounts: (raw.adminAccounts ?? []).map((entry) => ({
      ...entry,
      id: createLocalSeedId("admin", entry.id),
    })),
  };
}
