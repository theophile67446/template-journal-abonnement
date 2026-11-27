import "server-only";

// Connexion à strapi-journal-numerique (Strapi éditorial) depuis l'admin abonnement.
// Env vars à définir sur le VPS dans le container nextjs (abonnement) :
//   STRAPI_JOURNAL_NUMERIQUE_URL=http://strapi-journal-numerique:1337
//   STRAPI_JOURNAL_NUMERIQUE_API_TOKEN=<token api strapi-journal-numerique>

const CT_URL   = process.env.STRAPI_JOURNAL_NUMERIQUE_URL   ?? "http://strapi-journal-numerique:1337";
const CT_TOKEN = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN ?? process.env.STRAPI_API_TOKEN ?? "";

function ctHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (CT_TOKEN) h.Authorization = `Bearer ${CT_TOKEN}`;
  return h;
}

export async function ctGet(path: string): Promise<any> {
  const res = await fetch(`${CT_URL}${path}`, {
    headers: ctHeaders(),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`CT Strapi GET ${path} → ${res.status}`);
  return res.json();
}

export async function ctPut(path: string, data: unknown): Promise<any> {
  const res = await fetch(`${CT_URL}${path}`, {
    method: "PUT",
    headers: ctHeaders(),
    body: JSON.stringify({ data }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`CT Strapi PUT ${path} → ${res.status}`);
  return res.json();
}

export async function ctDelete(path: string): Promise<void> {
  const res = await fetch(`${CT_URL}${path}`, {
    method: "DELETE",
    headers: ctHeaders(),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`CT Strapi DELETE ${path} → ${res.status}`);
}

export interface NewsletterSubscriber {
  id: number;
  documentId: string;
  email: string;
  topics: string[];
  isActive: boolean;
  isConfirmed: boolean;
  confirmedAt: string | null;
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewsletterTopic {
  id: number;
  documentId: string;
  topicId: string;
  label: string;
  description: string | null;
  color: string | null;
  isActive: boolean;
  sortOrder: number;
}
