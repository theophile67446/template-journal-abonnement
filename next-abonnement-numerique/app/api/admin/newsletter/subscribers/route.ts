import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";
import { ctGet } from "@/lib/ct-strapi";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/newsletter/subscribers
 * Liste les abonnés newsletter depuis strapi-journal-numerique avec filtres et pagination.
 */
export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json({ error: "Authentification admin requise." }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const page     = parseInt(searchParams.get("page")   ?? "1");
  const pageSize = parseInt(searchParams.get("pageSize") ?? "25");
  const search   = searchParams.get("search")  ?? "";
  const status   = searchParams.get("status")  ?? ""; // "active" | "inactive" | "pending" | ""
  const topic    = searchParams.get("topic")   ?? "";

  const q = new URLSearchParams({
    "pagination[page]":     String(page),
    "pagination[pageSize]": String(pageSize),
    "sort":                 "createdAt:desc",
  });

  if (search) {
    q.set("filters[email][$containsi]", search);
  }
  if (status === "active") {
    q.set("filters[isActive][$eq]", "true");
    q.set("filters[isConfirmed][$eq]", "true");
  } else if (status === "inactive") {
    q.set("filters[isActive][$eq]", "false");
  } else if (status === "pending") {
    q.set("filters[isConfirmed][$eq]", "false");
  }
  if (topic) {
    q.set("filters[topics][$containsi]", topic);
  }

  try {
    const data = await ctGet(`/api/newsletter-subscribers?${q}`);
    return NextResponse.json({
      data:       data?.data ?? [],
      pagination: data?.meta?.pagination ?? { total: 0, page, pageSize, pageCount: 0 },
    });
  } catch (err: any) {
    console.error("[newsletter/subscribers GET]", err?.message);
    return NextResponse.json({ error: "Impossible de contacter strapi-journal-numerique." }, { status: 502 });
  }
}
