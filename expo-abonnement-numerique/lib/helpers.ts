import type { AppDataState, EditionType, SessionState, StatsSummary, Subscriber, Subscription, SubscriptionStatus } from "@/lib/types";
import { STRAPI_BASE_URL } from "@/lib/config";

export const ASSETS = {
  logo: "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/pasted_file_KZ855k_image_c47b9b98.png",
  loginHero:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/login-hero-HDhULCiEAEHELAnTMbSvJC.webp",
  ctCover1:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/ct-cover-1-hBFrS6SwdxoB4iT9rjmrbf.webp",
  dashboardBanner:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/dashboard-banner-isqBB8uQ9W2oSXW4UErGzy.webp",
};

export function resolveAssetUrl(value?: string | null) {
  if (!value) return "";
  if (/^(https?:\/\/|data:|blob:)/i.test(value)) return value;
  if (value.startsWith("/uploads")) return `${STRAPI_BASE_URL}${value}`;
  if (value.startsWith("/")) return `${STRAPI_BASE_URL}/uploads${value}`;
  return `${STRAPI_BASE_URL}/uploads/${value.replace(/^\/+/, "")}`;
}

export function createEmptyAppData(): AppDataState {
  return {
    editions: [],
    editionTypes: [],
    subscribers: [],
    offers: [],
    subscriptions: [],
    devices: [],
    notifications: [],
    notificationBatches: [],
    renewalIntents: [],
    paymentTransactions: [],
    activityLogs: [],
    invoices: [],
    supportTickets: [],
    campaigns: [],
    adminAccounts: [],
    settings: {
      platformName: "Cameroon Tribune",
      emailTemplates: [],
      contactEmail: "",
      phone: "",
      address: "",
      archiveBeforeDate: "",
      deviceLimit: 3,
      autoBlock: true,
      twoFactorForAdmins: false,
      watermarkPdf: false,
      enableStructuredView: true,
      enableAdvancedSearch: true,
      editionAudioEnabled: false,
      subscriberSubscriptionEnabled: true,
      renewalV2Enabled: false,
      paymentTransactionsEnabled: false,
      notifications: {
        reminder30: false,
        reminder7: false,
        newEdition: false,
        paymentConfirmation: false,
        deviceOverflow: false,
      },
    },
  };
}

export function parseFrDate(value?: string | null) {
  if (!value) return new Date(0);
  const [datePart] = value.split(" ");
  const [day, month, year] = datePart.split("/").map(Number);
  return new Date(year || 1970, (month || 1) - 1, day || 1);
}

export function formatFrDate(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function addMonthsToDate(startDate: string, months: number) {
  const date = parseFrDate(startDate);
  date.setMonth(date.getMonth() + months);
  return formatFrDate(date);
}

export function getLatestSubscription(subscriptions: Subscription[], subscriberId: string) {
  return subscriptions
    .filter((entry) => entry.subscriberId === subscriberId)
    .sort((left, right) => parseFrDate(right.endDate).getTime() - parseFrDate(left.endDate).getTime())[0] ?? null;
}

function normalizeDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSubscriptionReadableOnDate(subscription: Subscription, today: Date): boolean {
  if (["suspendu", "expiré", "en_attente", "annulé"].includes(subscription.status)) return false;
  if (!subscription.startDate?.trim() || !subscription.endDate?.trim()) return false;
  const t = normalizeDay(today);
  return normalizeDay(parseFrDate(subscription.startDate)) <= t && normalizeDay(parseFrDate(subscription.endDate)) >= t;
}

export function getActiveReadableSubscription(subscriptions: Subscription[], subscriberId: string, today = new Date()): Subscription | null {
  return (
    subscriptions
      .filter((entry) => entry.subscriberId === subscriberId)
      .filter((entry) => isSubscriptionReadableOnDate(entry, today))
      .sort((left, right) => parseFrDate(right.endDate).getTime() - parseFrDate(left.endDate).getTime())[0] ?? null
  );
}

export function deriveEffectiveSubscriptionStatus(subscription: Subscription): SubscriptionStatus {
  if (subscription.status === "suspendu" || subscription.status === "en_attente" || subscription.status === "annulé") {
    return subscription.status;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (!subscription.startDate?.trim() || !subscription.endDate?.trim()) {
    return "en_attente";
  }
  const startDate = parseFrDate(subscription.startDate);
  const endDate = parseFrDate(subscription.endDate);
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(0, 0, 0, 0);
  if (startDate > today) return "en_attente";
  return endDate < today ? "expiré" : "actif";
}

export function syncSubscriberWithSubscription(subscriber: Subscriber, subscription: Subscription | null): Subscriber {
  if (!subscription) return subscriber;
  const effectiveStatus = deriveEffectiveSubscriptionStatus(subscription);
  return {
    ...subscriber,
    subscription: subscription.offer || subscriber.subscription,
    expiry: subscription.endDate || subscriber.expiry,
    status:
      subscriber.status === "suspendu"
        ? "suspendu"
        : effectiveStatus === "en_attente"
          ? subscriber.status
          : effectiveStatus === "annulé"
            ? "expiré"
            : (effectiveStatus as Subscriber["status"]),
  };
}

export function sortEditionTypes(types: EditionType[]) {
  return [...types]
    .filter((type) => type.active)
    .sort((left, right) => (left.displayOrder ?? 0) - (right.displayOrder ?? 0));
}

export function buildStats(data: AppDataState): StatsSummary {
  const activeSubscriptions = data.subscriptions.filter((entry) => deriveEffectiveSubscriptionStatus(entry) === "actif");
  const expiredSubscriptions = data.subscriptions.filter((entry) => deriveEffectiveSubscriptionStatus(entry) === "expiré");
  const suspended = data.subscribers.filter((entry) => entry.status === "suspendu").length;
  const revenue = data.invoices
    .filter((invoice) => invoice.status === "Payée")
    .reduce((sum, invoice) => sum + Number(String(invoice.amount).replace(/[^0-9]/g, "") || 0), 0);

  return {
    totalSubscribers: data.subscribers.length,
    activeSubscriptions: activeSubscriptions.length,
    expiredSubscriptions: expiredSubscriptions.length,
    suspended,
    totalEditions: data.editions.filter((entry) => !entry.deletedAt).length,
    monthlyRevenue: `${revenue.toLocaleString("fr-FR")} FCFA`,
    renewalRate: data.subscriptions.length ? Math.round((activeSubscriptions.length / data.subscriptions.length) * 100) : 0,
    avgDailyViews: data.editions.length
      ? Math.round(data.editions.reduce((sum, entry) => sum + (entry.views ?? 0), 0) / data.editions.length)
      : 0,
  };
}

export function getSessionHome(session: SessionState | null) {
  if (!session) return "/connexion";
  return session.accountType === "admin" ? "/(admin)" : "/(subscriber)/(tabs)";
}

export function badgeTone(status?: string) {
  switch (status) {
    case "actif":
    case "published":
    case "Payée":
    case "success":
      return "success";
    case "expiré":
    case "warning":
    case "En attente":
      return "warning";
    case "suspendu":
    case "draft":
      return "danger";
    default:
      return "neutral";
  }
}

export function normalizeSearch(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function isDateWithinSubscriptionPeriod(editionDateValue: string, startDateValue: string, endDateValue: string) {
  if (!editionDateValue || !startDateValue || !endDateValue) return false;
  const editionDate = parseFrDate(editionDateValue);
  const startDate = parseFrDate(startDateValue);
  const endDate = parseFrDate(endDateValue);
  editionDate.setHours(0, 0, 0, 0);
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);
  return editionDate >= startDate && editionDate <= endDate;
}