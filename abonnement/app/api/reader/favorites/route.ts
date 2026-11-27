import { NextRequest, NextResponse } from "next/server";

import { parseStrapiJson, strapiReaderFetch } from "@/lib/reader-strapi";
import { resolveReaderSubscriberSession } from "@/lib/reader-session";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  const session = await resolveReaderSubscriberSession(request);
  if (!session || session.accountType !== "subscriber") {
    return NextResponse.json(
      { ok: false, authenticated: false },
      { status: 401, headers: NO_STORE }
    );
  }

  const res = await strapiReaderFetch(session, "/api/subscriber-favorites/me");
  const data = await parseStrapiJson<{ ok?: boolean; items?: unknown[] }>(res);

  if (!res.ok) {
    return NextResponse.json(
      data ?? { ok: false, error: "strapi_error" },
      { status: res.status, headers: NO_STORE }
    );
  }

  return NextResponse.json(
    { ok: true, items: data?.items ?? [] },
    { headers: NO_STORE }
  );
}

export async function POST(request: NextRequest) {
  const session = await resolveReaderSubscriberSession(request);
  if (!session || session.accountType !== "subscriber") {
    return NextResponse.json(
      { ok: false, authenticated: false },
      { status: 401, headers: NO_STORE }
    );
  }

  const body = await request.json().catch(() => null);
  const isSync = body?.sync === true;
  const path = isSync
    ? "/api/subscriber-favorites/me/sync"
    : "/api/subscriber-favorites/me";

  const res = await strapiReaderFetch(session, path, {
    method: "POST",
    body: JSON.stringify(isSync ? { items: body?.items ?? [] } : body ?? {}),
  });
  const data = await parseStrapiJson<Record<string, unknown>>(res);

  if (!res.ok) {
    return NextResponse.json(
      data ?? { ok: false, error: "strapi_error" },
      { status: res.status, headers: NO_STORE }
    );
  }

  return NextResponse.json(data ?? { ok: true }, { headers: NO_STORE });
}

export async function DELETE(request: NextRequest) {
  const session = await resolveReaderSubscriberSession(request);
  if (!session || session.accountType !== "subscriber") {
    return NextResponse.json(
      { ok: false, authenticated: false },
      { status: 401, headers: NO_STORE }
    );
  }

  const articleSlug = request.nextUrl.searchParams.get("articleSlug");
  if (!articleSlug?.trim()) {
    return NextResponse.json(
      { ok: false, error: "article_slug_required" },
      { status: 400, headers: NO_STORE }
    );
  }

  const res = await strapiReaderFetch(
    session,
    `/api/subscriber-favorites/me/${encodeURIComponent(articleSlug.trim())}`,
    { method: "DELETE" }
  );
  const data = await parseStrapiJson<Record<string, unknown>>(res);

  if (!res.ok) {
    return NextResponse.json(
      data ?? { ok: false, error: "strapi_error" },
      { status: res.status, headers: NO_STORE }
    );
  }

  return NextResponse.json(data ?? { ok: true }, { headers: NO_STORE });
}
