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

  const res = await strapiReaderFetch(session, "/api/subscriber-reading-histories/me");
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
  const isClear = body?.clear === true;

  if (isClear) {
    const res = await strapiReaderFetch(session, "/api/subscriber-reading-histories/me", {
      method: "DELETE",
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

  const path = isSync
    ? "/api/subscriber-reading-histories/me/sync"
    : "/api/subscriber-reading-histories/me";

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
