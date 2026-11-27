import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const STRAPI =
  process.env.STRAPI_URL ||
  process.env.NEXT_PUBLIC_STRAPI_URL ||
  "http://localhost:1337";

const TOKEN = process.env.STRAPI_API_TOKEN;

function strapiHeaders() {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (TOKEN) h.Authorization = `Bearer ${TOKEN}`;
  return h;
}

/**
 * POST /api/analytics
 * Incrémente le compteur de vues d'un article.
 * Body: { slug: string }
 * Silencieux en cas d'erreur — ne bloque jamais le lecteur.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const slug = typeof body?.slug === "string" ? body.slug.trim() : "";

    if (!slug) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    // 1. Trouver l'article par slug
    const findRes = await fetch(
      `${STRAPI}/api/articles?filters[slug][$eq]=${encodeURIComponent(slug)}&fields[0]=id&fields[1]=views&pagination[pageSize]=1`,
      { headers: strapiHeaders(), cache: "no-store" }
    );

    if (!findRes.ok) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    const findData = await findRes.json();
    const article = findData?.data?.[0];
    if (!article?.documentId) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    const currentViews = typeof article.views === "number" ? article.views : 0;

    // 2. Incrémenter les vues
    await fetch(
      `${STRAPI}/api/articles/${encodeURIComponent(article.documentId)}`,
      {
        method: "PUT",
        headers: strapiHeaders(),
        body: JSON.stringify({ data: { views: currentViews + 1 } }),
        cache: "no-store",
      }
    );

    return NextResponse.json({ ok: true, views: currentViews + 1 });
  } catch {
    // Ne jamais bloquer le lecteur
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
