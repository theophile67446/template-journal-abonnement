import "server-only";

import { NextResponse } from "next/server";

const defaultStrapiUrl =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

const strapiBaseUrl = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");

const strapiApiToken = process.env.STRAPI_API_TOKEN;

function buildStrapiHeaders() {
  return {
    Accept: "application/json",
    ...(strapiApiToken ? { Authorization: `Bearer ${strapiApiToken}` } : {}),
  };
}

/** Fail closed: audio IA off unless explicitly enabled in platform settings. */
export async function isEditionAudioEnabled(): Promise<boolean> {
  try {
    const response = await fetch(
      `${strapiBaseUrl}/api/platform-setting?fields[0]=editionAudioEnabled`,
      { headers: buildStrapiHeaders(), cache: "no-store" }
    );
    if (!response.ok) {
      return false;
    }
    const json = (await response.json()) as { data?: { editionAudioEnabled?: boolean } };
    return Boolean(json?.data?.editionAudioEnabled);
  } catch {
    return false;
  }
}

export function editionAudioDisabledResponse(editionId: string) {
  return NextResponse.json(
    {
      editionId,
      enabled: false,
      audioStatus: "disabled",
      audioSegments: [],
      error: "La lecture audio IA est désactivée par l'administrateur.",
    },
    {
      status: 403,
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      },
    }
  );
}
