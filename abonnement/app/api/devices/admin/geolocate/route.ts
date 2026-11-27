import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { ip } = await request.json().catch(() => ({}));
    if (!ip || ip === "unknown" || ip === "—") {
      return NextResponse.json({ ok: false, error: "no_ip" });
    }

    // Replace masked last octet (xxx) with 0 for geolocation approximation
    const queryIp = ip.replace(/\.xxx$/, ".0").replace(/:xxx$/, ":0");

    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(queryIp)}?fields=status,message,country,countryCode,region,regionName,city,lat,lon,timezone,isp,org,as`,
      { cache: "no-store", signal: AbortSignal.timeout(5000) }
    );

    if (!res.ok) {
      return NextResponse.json({ ok: false, error: "geolocate_failed" }, { status: 502 });
    }

    const data = await res.json().catch(() => null);
    if (!data || data.status !== "success") {
      return NextResponse.json({ ok: false, error: data?.message ?? "geolocate_failed" });
    }

    return NextResponse.json({
      ok: true,
      country: data.country,
      countryCode: data.countryCode,
      region: data.regionName,
      city: data.city,
      lat: data.lat,
      lon: data.lon,
      timezone: data.timezone,
      isp: data.isp,
      org: data.org,
      as: data.as,
    });
  } catch (error) {
    console.error("[api/devices/admin/geolocate]", error);
    return NextResponse.json({ ok: false, error: "internal" }, { status: 500 });
  }
}
