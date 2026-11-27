import { NextRequest, NextResponse } from "next/server";

const STRAPI      = process.env.STRAPI_URL      ?? "http://strapi-journal-numerique:1337";
const STRAPI_TOKEN= process.env.STRAPI_API_TOKEN ?? "";
const CT_URL      = process.env.CT_URL           ?? "https://srv1603650.hstgr.cloud:444";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.redirect(`${CT_URL}/newsletter?error=token`);

  const searchRes = await fetch(
    `${STRAPI}/api/newsletter-subscribers?filters[unsubscribeToken][$eq]=${encodeURIComponent(token)}&pagination[limit]=1`,
    { headers: { Authorization: `Bearer ${STRAPI_TOKEN}` } }
  );
  const searchData = await searchRes.json().catch(() => ({}));
  const subscriber = searchData?.data?.[0];

  if (!subscriber) {
    return NextResponse.redirect(`${CT_URL}/newsletter?error=notfound`);
  }

  await fetch(`${STRAPI}/api/newsletter-subscribers/${subscriber.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${STRAPI_TOKEN}` },
    body: JSON.stringify({
      data: {
        isActive:    true,
        isConfirmed: true,
        confirmedAt: new Date().toISOString(),
      },
    }),
  });

  return NextResponse.redirect(`${CT_URL}/newsletter?confirmed=1`);
}
