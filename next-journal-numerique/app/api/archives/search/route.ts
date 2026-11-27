import { NextRequest, NextResponse } from "next/server";

const STRAPI       = process.env.STRAPI_URL       ?? "http://strapi-journal-numerique:1337";
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN  ?? "";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();

  if (!q || q.length < 2) {
    return NextResponse.json({ collections: [], items: [] });
  }

  const enc = encodeURIComponent(q);

  const [colRes, itemRes] = await Promise.all([
    fetch(
      `${STRAPI}/api/archive-collections` +
      `?filters[$or][0][title][$containsi]=${enc}` +
      `&filters[$or][1][description][$containsi]=${enc}` +
      `&filters[$or][2][period][$containsi]=${enc}` +
      `&filters[isPublished][$eq]=true` +
      `&pagination[limit]=6&populate=coverImage`,
      { headers: { Authorization: `Bearer ${STRAPI_TOKEN}` } }
    ),
    fetch(
      `${STRAPI}/api/archive-items` +
      `?filters[$or][0][title][$containsi]=${enc}` +
      `&filters[$or][1][description][$containsi]=${enc}` +
      `&filters[$or][2][date][$containsi]=${enc}` +
      `&filters[isPublished][$eq]=true` +
      `&pagination[limit]=8&populate=image`,
      { headers: { Authorization: `Bearer ${STRAPI_TOKEN}` } }
    ),
  ]);

  const [colData, itemData] = await Promise.all([
    colRes.json().catch(() => ({ data: [] })),
    itemRes.json().catch(() => ({ data: [] })),
  ]);

  return NextResponse.json({
    collections: colData?.data ?? [],
    items:       itemData?.data ?? [],
    query:       q,
  });
}
