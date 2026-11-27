import { NextRequest, NextResponse } from "next/server";

const defaultStrapiUrl =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

const strapiBaseUrl = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");

const strapiApiToken = process.env.STRAPI_API_TOKEN;

export const dynamic = "force-dynamic";

function strapiHeaders() {
  return {
    "Content-Type": "application/json",
    ...(strapiApiToken ? { Authorization: `Bearer ${strapiApiToken}` } : {}),
  };
}

async function findSubscriberDocumentId(subscriberId: string): Promise<string | null> {
  // Try direct documentId first, then fall back to filter
  const response = await fetch(`${strapiBaseUrl}/api/subscribers/${subscriberId}`, {
    headers: strapiHeaders(),
    cache: "no-store",
  });
  if (response.ok) {
    const payload = (await response.json()) as { data?: { documentId?: string } };
    return payload.data?.documentId ?? null;
  }

  const query = new URLSearchParams();
  query.set("filters[documentId][$eq]", subscriberId);
  const queryResponse = await fetch(`${strapiBaseUrl}/api/subscribers?${query.toString()}`, {
    headers: strapiHeaders(),
    cache: "no-store",
  });
  if (!queryResponse.ok) return null;
  const payload = (await queryResponse.json()) as { data?: Array<{ documentId?: string; readingProgress?: unknown }> };
  return payload.data?.[0]?.documentId ?? null;
}

async function getSubscriberProgress(subscriberId: string): Promise<Record<string, number> | null> {
  const response = await fetch(`${strapiBaseUrl}/api/subscribers/${subscriberId}`, {
    headers: strapiHeaders(),
    cache: "no-store",
  });
  if (!response.ok) {
    // Try by filter
    const query = new URLSearchParams();
    query.set("filters[documentId][$eq]", subscriberId);
    const qr = await fetch(`${strapiBaseUrl}/api/subscribers?${query.toString()}`, {
      headers: strapiHeaders(),
      cache: "no-store",
    });
    if (!qr.ok) return null;
    const payload = (await qr.json()) as { data?: Array<{ readingProgress?: unknown }> };
    const rp = payload.data?.[0]?.readingProgress;
    return isProgressMap(rp) ? rp : null;
  }
  const payload = (await response.json()) as { data?: { readingProgress?: unknown } };
  const rp = payload.data?.readingProgress;
  return isProgressMap(rp) ? rp : null;
}

function isProgressMap(value: unknown): value is Record<string, number> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** GET ?subscriberId=X&editionId=Y — returns { page: number | null } */
export async function GET(request: NextRequest) {
  const subscriberId = request.nextUrl.searchParams.get("subscriberId");
  const editionId = request.nextUrl.searchParams.get("editionId");

  if (!subscriberId || !editionId) {
    return NextResponse.json({ error: "subscriberId and editionId are required." }, { status: 400 });
  }

  try {
    const progress = await getSubscriberProgress(subscriberId);
    const page = progress?.[editionId] ?? null;
    return NextResponse.json({ page: typeof page === "number" && page >= 1 ? Math.floor(page) : null });
  } catch {
    return NextResponse.json({ page: null });
  }
}

/** PUT { subscriberId, editionId, page } — persists progress */
export async function PUT(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const { subscriberId, editionId, page } = body as {
    subscriberId?: unknown;
    editionId?: unknown;
    page?: unknown;
  };

  if (
    typeof subscriberId !== "string" ||
    !subscriberId ||
    typeof editionId !== "string" ||
    !editionId ||
    typeof page !== "number" ||
    !Number.isFinite(page) ||
    page < 1
  ) {
    return NextResponse.json({ error: "subscriberId (string), editionId (string), page (number ≥ 1) are required." }, { status: 400 });
  }

  const safePage = Math.floor(page);

  try {
    // Fetch current progress to merge (avoid overwriting other editions)
    const current = (await getSubscriberProgress(subscriberId)) ?? {};
    const updated = { ...current, [editionId]: safePage };

    const docId = await findSubscriberDocumentId(subscriberId);
    if (!docId) {
      return NextResponse.json({ error: "Subscriber not found." }, { status: 404 });
    }

    const patchResponse = await fetch(`${strapiBaseUrl}/api/subscribers/${docId}`, {
      method: "PUT",
      headers: strapiHeaders(),
      body: JSON.stringify({ data: { readingProgress: updated } }),
    });

    if (!patchResponse.ok) {
      const errText = await patchResponse.text().catch(() => "");
      console.error("[progress] Strapi PATCH failed:", patchResponse.status, errText);
      return NextResponse.json({ error: "Failed to persist progress." }, { status: 502 });
    }

    return NextResponse.json({ ok: true, page: safePage });
  } catch (error) {
    console.error("[progress] Unexpected error:", error);
    return NextResponse.json({ error: "Internal error." }, { status: 500 });
  }
}
