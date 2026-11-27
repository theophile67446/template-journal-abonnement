import { StrapiAuthError } from "./auth-catch";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337"; // Strapi internal port always 1337 (local or docker)

// ─── Auth ────────────────────────────────────────────────────────────────────

export async function strapiAdminLogin(email: string, password: string) {
  const url = `${STRAPI}/admin/login`;
  console.log("[strapi] admin login →", url);

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch (networkErr: unknown) {
    // Log details server-side but never expose internal URL or network details to the client
    const msg = networkErr instanceof Error ? networkErr.message : String(networkErr);
    console.error(`[strapi] Unreachable at ${STRAPI}: ${msg}`);
    throw new Error("SERVICE_UNAVAILABLE");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body?.error?.message ?? body?.message ?? `HTTP ${res.status}`;
    console.error("[strapi] admin login failed", res.status, msg);
    throw new Error(msg);
  }

  return res.json() as Promise<{
    data: { token: string; user: { id: number; email: string; firstname: string; lastname: string; roles: { name: string }[] } };
  }>;
}

// ─── Generic content-manager helpers ─────────────────────────────────────────

type CMParams = Record<string, any>;

function buildQuery(params?: CMParams): string {
  if (!params) return "";
  const q = new URLSearchParams();

  function flatten(obj: Record<string, any>, prefix = "") {
    for (const [k, v] of Object.entries(obj)) {
      const key = prefix ? `${prefix}[${k}]` : k;
      if (Array.isArray(v)) {
        v.forEach((item, i) => {
          if (item !== null && typeof item === "object") flatten(item as Record<string, any>, `${key}[${i}]`);
          else q.set(`${key}[${i}]`, String(item));
        });
      } else if (v !== null && typeof v === "object") {
        flatten(v as Record<string, any>, key);
      } else {
        q.set(key, String(v));
      }
    }
  }

  flatten(params);
  return "?" + q.toString();
}

async function cm(
  token: string,
  method: string,
  path: string,
  body?: unknown,
  params?: CMParams
): Promise<Response> {
  const url = `${STRAPI}/content-manager${path}${buildQuery(params)}`;

  // Strapi v5 Content Manager API attend le payload directement (pas de wrapper { data: ... })
  // Le wrapper { data: ... } est réservé à l'API REST (/api/...), pas au CM (/content-manager/...)
  return fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
}

// ─── REST API helpers ───────────────────────────────────────────────────────
// L'API REST Strapi supporte le paramètre publicationState (live/preview),
// contrairement à l'API Content-Manager. Toutefois l'API REST nécessite un API
// token avec les bonnes permissions — le JWT admin ne fonctionne pas pour /api/*.
// On tente d'abord avec STRAPI_API_TOKEN (si défini), puis avec le JWT admin.
// Si les deux échouent (401), on retourne 0 ou [] sans lever d'erreur de session.

function restApiToken(): string {
  return process.env.STRAPI_API_TOKEN ?? "";
}

export async function fetchRestCount(
  token: string,
  apiPath: string,
  params: Record<string, string> = {}
): Promise<number> {
  const q = new URLSearchParams({ pageSize: "1", page: "1", ...params });
  const tryTokens = [restApiToken(), token].filter(Boolean);
  for (const t of tryTokens) {
    try {
      const res = await fetch(`${STRAPI}/api/${apiPath}?${q}`, {
        headers: { Authorization: `Bearer ${t}` },
        cache: "no-store",
      });
      if (res.status === 401) continue; // essaie le token suivant
      if (!res.ok) return 0;
      const data = await res.json();
      return data?.meta?.pagination?.total ?? 0;
    } catch {
      // réseau ou autre → essaie le token suivant
    }
  }
  // Aucun token n'a fonctionné — retourne 0 sans casser la session
  return 0;
}

export async function listRestEntries(
  token: string,
  apiPath: string,
  params: Record<string, string> = {}
) {
  const q = new URLSearchParams({ pageSize: "25", page: "1", ...params });
  const tryTokens = [restApiToken(), token].filter(Boolean);
  for (const t of tryTokens) {
    try {
      const res = await fetch(`${STRAPI}/api/${apiPath}?${q}`, {
        headers: { Authorization: `Bearer ${t}` },
        cache: "no-store",
      });
      if (res.status === 401) continue;
      if (!res.ok) break; // autre erreur → on abandonne
      const data = await res.json();
      return {
        results: data?.data ?? [],
        pagination: data?.meta?.pagination ?? {},
      };
    } catch {
      // réseau → essaie le token suivant
    }
  }
  return { results: [], pagination: {} };
}

// ─── Collection helpers ───────────────────────────────────────────────────────

export async function listEntries(
  token: string,
  uid: string,
  params?: CMParams
) {
  const res = await cm(token, "GET", `/collection-types/${uid}`, undefined, {
    pageSize: 25,
    page: 1,
    ...params,
  });
  if (res.status === 401) throw new StrapiAuthError();
  if (!res.ok) throw new Error(`Erreur liste ${uid}`);
  return res.json();
}

export async function getEntry(token: string, uid: string, documentId: string, params?: CMParams) {
  const res = await cm(token, "GET", `/collection-types/${uid}/${documentId}`, undefined, params);
  if (res.status === 401) throw new StrapiAuthError();
  if (!res.ok) throw new Error(`Entrée introuvable`);
  return res.json();
}

export async function createEntry(token: string, uid: string, data: unknown) {
  const res = await cm(token, "POST", `/collection-types/${uid}`, data);
  if (res.status === 401) throw new StrapiAuthError();
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const details = err?.error?.details?.errors;
    const msg = err?.error?.message ?? "Erreur création";
    if (details?.length) {
      const fields = details.map((e: { path?: string[]; message?: string }) =>
        `${e.path?.join(".") ?? "?"}: ${e.message ?? "?"}`
      ).join(", ");
      console.error(`[strapi createEntry] ${uid} — ${msg} | champs: ${fields}`);
      throw new Error(`${msg} (${fields})`);
    }
    console.error(`[strapi createEntry] ${uid} — ${msg}`);
    throw new Error(msg);
  }
  return res.json();
}

export async function updateEntry(
  token: string,
  uid: string,
  documentId: string,
  data: unknown
) {
  const res = await cm(token, "PUT", `/collection-types/${uid}/${documentId}`, data);
  if (res.status === 401) throw new StrapiAuthError();
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const details = err?.error?.details?.errors;
    const msg = err?.error?.message ?? "Erreur mise à jour";
    if (details?.length) {
      const fields = details.map((e: { path?: string[]; message?: string }) =>
        `${e.path?.join(".") ?? "?"}: ${e.message ?? "?"}`
      ).join(", ");
      console.error(`[strapi updateEntry] ${uid}/${documentId} — ${msg} | champs: ${fields}`);
      throw new Error(`${msg} (${fields})`);
    }
    console.error(`[strapi updateEntry] ${uid}/${documentId} — ${msg}`);
    throw new Error(msg);
  }
  return res.json();
}

export async function deleteEntry(
  token: string,
  uid: string,
  documentId: string
) {
  const res = await cm(token, "DELETE", `/collection-types/${uid}/${documentId}`);
  if (res.status === 401) throw new StrapiAuthError();
  if (!res.ok) throw new Error("Erreur suppression");
  return res.json();
}

export async function publishEntry(
  token: string,
  uid: string,
  documentId: string
) {
  const res = await cm(token, "POST", `/collection-types/${uid}/${documentId}/actions/publish`);
  if (!res.ok) throw new Error("Erreur publication");
  return res.json();
}

export async function unpublishEntry(
  token: string,
  uid: string,
  documentId: string
) {
  const res = await cm(token, "POST", `/collection-types/${uid}/${documentId}/actions/unpublish`);
  if (!res.ok) throw new Error("Erreur dépublication");
  return res.json();
}

// ─── Media upload ─────────────────────────────────────────────────────────────

export async function uploadMedia(token: string, formData: FormData) {
  const res = await fetch(`${STRAPI}/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!res.ok) throw new Error("Erreur upload fichier");
  return res.json() as Promise<{ id: number; url: string; name: string }[]>;
}

// ─── UIDs des content-types strapi-journal-numerique ──────────────────────────────────────────

export const UID = {
  article:              "api::article.article",
  author:               "api::author.author",
  category:             "api::category.category",
  rubric:               "api::rubric.rubric",
  breakingNews:         "api::breaking-news.breaking-news",
  factCheck:            "api::fact-check.fact-check",
  kiosqueEdition:       "api::kiosque-edition.kiosque-edition",
  multimediaItem:       "api::multimedia-item.multimedia-item",
  personality:          "api::personality.personality",
  job:                  "api::job.job",
  tender:               "api::tender.tender",
  legalNotice:          "api::legal-notice.legal-notice",
  legalNoticeType:      "api::legal-notice-type.legal-notice-type",
  comment:              "api::comment.comment",
  newsletterSubscriber: "api::newsletter-subscriber.newsletter-subscriber",
  governmentPersonality:"api::government-personality.government-personality",
  governmentFunction:   "api::government-function.government-function",
  governmentMandate:    "api::government-mandate.government-mandate",
  governmentEvent:      "api::government-event.government-event",
  subscriptionPlan:     "api::subscription-plan.subscription-plan",
  adPackage:            "api::ad-package.ad-package",
  advertiser:           "api::advertiser.advertiser",
  adBanner:             "api::ad-banner.ad-banner",
  adReservation:        "api::ad-reservation.ad-reservation",
  promoCode:            "api::promo-code.promo-code",
  institutionalPage:    "api::institutional-page.institutional-page",
  sponsoredCampaign:    "api::sponsored-campaign.sponsored-campaign",
  sponsoredReboost:     "api::sponsored-reboost.sponsored-reboost",
  sponsoredLifecycleLog:"api::sponsored-lifecycle-log.sponsored-lifecycle-log",
  // Contact & Aide
  contactService:      "api::contact-service.contact-service",
  faq:                 "api::faq.faq",
  contactMessage:      "api::contact-message.contact-message",
  // Archives
  archiveCollection:   "api::archive-collection.archive-collection",
  archiveItem:         "api::archive-item.archive-item",
  // Newsletter
  newsletterTopic:     "api::newsletter-topic.newsletter-topic",
  newsletterCampaign:  "api::newsletter-campaign.newsletter-campaign",
  newsletterTemplate:  "api::newsletter-template.newsletter-template",
} as const;
