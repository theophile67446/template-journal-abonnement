import { NextResponse } from "next/server";

const STRAPI_URL =
  process.env.STRAPI_URL ||
  process.env.NEXT_PUBLIC_STRAPI_URL ||
  "http://strapi-journal-numerique:1337";
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN ?? "";

export async function GET() {
  try {
    const url = `${STRAPI_URL}/api/contact-services?filters[isActive][$eq]=true&sort=sortOrder:asc&pagination[limit]=20`;
    const res = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...(STRAPI_TOKEN ? { Authorization: `Bearer ${STRAPI_TOKEN}` } : {}),
      },
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text();
      console.error("[api/contact-services] Strapi responded", res.status, text.slice(0, 300));
      return NextResponse.json({ data: [] });
    }
    const json = await res.json();
    return NextResponse.json({ data: json.data ?? [] });
  } catch (e) {
    console.error("[api/contact-services] Error:", e);
    return NextResponse.json({ data: [] });
  }
}
