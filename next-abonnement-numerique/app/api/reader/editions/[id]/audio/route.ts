import { NextRequest, NextResponse } from "next/server";
import { generateEditionAudioManifest, buildAudioFailureManifest } from "@/lib/edition-audio";
import {
  editionAudioDisabledResponse,
  isEditionAudioEnabled,
} from "@/lib/edition-audio-settings";
import { resolveReaderAccess } from "@/lib/reader-access-guard";

const defaultStrapiUrl =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

const strapiBaseUrl = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");
const strapiApiToken = process.env.STRAPI_API_TOKEN;
const FETCH_TIMEOUT_MS = 20_000;

const AUDIO_GUARD_FIELDS = [
  "documentId",
  "deletedAt",
  "date",
  "title",
  "summary",
  "readerPages",
  "audioStatus",
  "audioProvider",
  "audioModel",
  "audioVoice",
  "audioUrl",
  "audioSegments",
  "audioNarration",
  "audioError",
  "audioGeneratedAt",
] as const;

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function fetchWithTimeout(input: string, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

function buildStrapiHeaders() {
  return {
    Accept: "application/json",
    ...(strapiApiToken ? { Authorization: `Bearer ${strapiApiToken}` } : {}),
  };
}

async function updateEditionRecord(documentId: string, data: Record<string, unknown>) {
  const response = await fetchWithTimeout(`${strapiBaseUrl}/api/editions/${documentId}`, {
    method: "PUT",
    headers: {
      ...buildStrapiHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ data }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    let message = "";
    if (text) {
      try {
        const parsed = JSON.parse(text) as {
          error?: { message?: string; details?: { errors?: Array<{ message?: string }> } };
        };
        message =
          parsed?.error?.details?.errors?.[0]?.message ??
          parsed?.error?.message ??
          "";
      } catch {
        message = "";
      }
    }

    throw new Error(message || `Échec de la mise à jour audio (${response.status}).`);
  }
}

function isUnsupportedAudioFieldError(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  return (
    message.includes("invalid key audiostatus") ||
    (message.includes("invalid key") && message.includes("audio"))
  );
}

function getAudioFields(edition: Record<string, unknown>) {
  const audioSegments = Array.isArray(edition.audioSegments) ? edition.audioSegments : [];
  return {
    audioStatus: typeof edition.audioStatus === "string" ? edition.audioStatus : "missing",
    audioProvider: typeof edition.audioProvider === "string" ? edition.audioProvider : undefined,
    audioModel: typeof edition.audioModel === "string" ? edition.audioModel : undefined,
    audioVoice: typeof edition.audioVoice === "string" ? edition.audioVoice : undefined,
    audioUrl: typeof edition.audioUrl === "string" ? edition.audioUrl : undefined,
    audioNarration: typeof edition.audioNarration === "string" ? edition.audioNarration : "",
    audioError: typeof edition.audioError === "string" ? edition.audioError : "",
    audioGeneratedAt: typeof edition.audioGeneratedAt === "string" ? edition.audioGeneratedAt : "",
    audioSegments,
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!(await isEditionAudioEnabled())) {
      return editionAudioDisabledResponse(id);
    }

    const access = await resolveReaderAccess(request, id, AUDIO_GUARD_FIELDS, "audio");
    if (!access.ok) {
      return access.response;
    }

    const { edition } = access;

    return NextResponse.json(
      {
        editionId: id,
        ...getAudioFields(edition),
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
          "X-Robots-Tag": "noindex, nofollow, noarchive",
        },
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur lors du chargement audio.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let editionIdForFailure = "";
  try {
    const { id } = await params;
    editionIdForFailure = id;

    if (!(await isEditionAudioEnabled())) {
      return editionAudioDisabledResponse(id);
    }

    const body = (await request.json().catch(() => null)) as { force?: boolean } | null;
    const force = Boolean(body?.force);

    const access = await resolveReaderAccess(request, id, AUDIO_GUARD_FIELDS, "audio");
    if (!access.ok) {
      return access.response;
    }

    const { edition } = access;

    const existingStatus =
      typeof edition.audioStatus === "string" ? edition.audioStatus : "missing";
    const existingSegments = Array.isArray(edition.audioSegments) ? edition.audioSegments : [];
    if (!force && existingStatus === "ready" && existingSegments.length > 0) {
      return NextResponse.json({
        ok: true,
        editionId: id,
        ...getAudioFields(edition),
      });
    }

    let persistenceError = "";
    try {
      await updateEditionRecord(id, {
        audioStatus: "generating",
        audioError: "",
      });
    } catch (error) {
      if (isUnsupportedAudioFieldError(error)) {
        persistenceError =
          "Le backend Strapi ne supporte pas encore les champs audio IA (migration schema requise). / Strapi backend does not yet support AI audio fields (schema migration required).";
      } else {
        throw error;
      }
    }

    const readerPages = Array.isArray(edition.readerPages) ? edition.readerPages : [];
    if (readerPages.length === 0) {
      throw new Error("Aucune page enrichie n'est disponible pour générer l'audio.");
    }

    const manifest = await generateEditionAudioManifest(
      {
        id,
        title: typeof edition.title === "string" ? edition.title : "Edition numérique",
        date: typeof edition.date === "string" ? edition.date : "",
        summary: typeof edition.summary === "string" ? edition.summary : "",
      },
      readerPages
    );

    let persisted = false;
    try {
      await updateEditionRecord(id, {
        audioStatus: manifest.audioStatus,
        audioProvider: manifest.audioProvider,
        audioModel: manifest.audioModel,
        audioVoice: manifest.audioVoice,
        audioUrl: manifest.audioUrl,
        audioSegments: manifest.audioSegments,
        audioNarration: manifest.audioNarration,
        audioGeneratedAt: manifest.audioGeneratedAt,
        audioError: manifest.audioError ?? "",
      });
      persisted = true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Persistance audio indisponible.";
      persistenceError = persistenceError ? `${persistenceError} ${message}` : message;
    }

    return NextResponse.json({
      ok: true,
      editionId: id,
      persisted,
      persistenceError,
      ...manifest,
    });
  } catch (error) {
    const failure = buildAudioFailureManifest(error);
    if (editionIdForFailure) {
      try {
        await updateEditionRecord(editionIdForFailure, {
          audioStatus: failure.audioStatus,
          audioProvider: failure.audioProvider,
          audioModel: failure.audioModel,
          audioVoice: failure.audioVoice,
          audioNarration: failure.audioNarration,
          audioGeneratedAt: failure.audioGeneratedAt,
          audioError: failure.audioError,
        });
      } catch {
        // Ignore secondary failure while reporting the original error.
      }
    }

    return NextResponse.json({ error: failure.audioError }, { status: 500 });
  }
}
