import { NextRequest, NextResponse } from "next/server";
import { resolveProviderKey } from "@/lib/ai-keys";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Provider = "openai" | "google-vision" | "xai";

export interface AiProviderTestResult {
  ok: boolean;
  provider: Provider;
  latencyMs: number;
  model?: string;
  error?: string;
  detail?: string;
  testedAt: string;
}

async function testOpenAi(apiKey: string): Promise<AiProviderTestResult> {
  const start = Date.now();
  try {
    const res = await fetch("https://api.openai.com/v1/models", {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10_000),
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: { message?: string } };
      return {
        ok: false,
        provider: "openai",
        latencyMs,
        error: body?.error?.message ?? `HTTP ${res.status}`,
        testedAt: new Date().toISOString(),
      };
    }
    const data = await res.json() as { data?: Array<{ id: string }> };
    const firstModel = data?.data?.[0]?.id ?? undefined;
    return {
      ok: true,
      provider: "openai",
      latencyMs,
      model: firstModel,
      testedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      provider: "openai",
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : "Connection failed",
      testedAt: new Date().toISOString(),
    };
  }
}

async function testGoogleVision(apiKey: string): Promise<AiProviderTestResult> {
  const start = Date.now();
  // Minimal 1×1 white PNG base64
  const TINY_PNG =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  try {
    const res = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requests: [
            {
              image: { content: TINY_PNG },
              features: [{ type: "LABEL_DETECTION", maxResults: 1 }],
            },
          ],
        }),
        signal: AbortSignal.timeout(12_000),
      }
    );
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: { message?: string } };
      return {
        ok: false,
        provider: "google-vision",
        latencyMs,
        error: body?.error?.message ?? `HTTP ${res.status}`,
        testedAt: new Date().toISOString(),
      };
    }
    return {
      ok: true,
      provider: "google-vision",
      latencyMs,
      model: "google-vision-v1",
      testedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      provider: "google-vision",
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : "Connection failed",
      testedAt: new Date().toISOString(),
    };
  }
}

async function testXai(apiKey: string): Promise<AiProviderTestResult> {
  const start = Date.now();
  try {
    const res = await fetch("https://api.x.ai/v1/models", {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10_000),
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: { message?: string } | string };
      const message =
        typeof body?.error === "string"
          ? body.error
          : (body?.error as { message?: string } | undefined)?.message ?? `HTTP ${res.status}`;
      return {
        ok: false,
        provider: "xai",
        latencyMs,
        error: message,
        testedAt: new Date().toISOString(),
      };
    }
    const data = await res.json() as { data?: Array<{ id: string }> };
    const firstModel = data?.data?.[0]?.id ?? undefined;
    return {
      ok: true,
      provider: "xai",
      latencyMs,
      model: firstModel,
      testedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      provider: "xai",
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : "Connection failed",
      testedAt: new Date().toISOString(),
    };
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json({ error: "Authentification administrateur requise." }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as {
    provider?: Provider;
    apiKey?: string;
  } | null;
  const provider = body?.provider;

  if (!provider || !["openai", "google-vision", "xai"].includes(provider)) {
    return NextResponse.json({ error: "Fournisseur invalide. Valeurs acceptées: openai, google-vision, xai." }, { status: 400 });
  }

  const key = await resolveProviderKey(provider, body?.apiKey);

  let result: AiProviderTestResult;

  if (!key) {
    result = {
      ok: false,
      provider,
      latencyMs: 0,
      error:
        provider === "openai"
          ? "Clé API OpenAI introuvable. Enregistrez-la ci-dessous puis cliquez sur Tester."
          : provider === "google-vision"
            ? "Clé API Google Vision introuvable. Enregistrez-la ci-dessous puis cliquez sur Tester."
            : "Clé API xAI introuvable. Enregistrez-la ci-dessous puis cliquez sur Tester.",
      testedAt: new Date().toISOString(),
    };
  } else if (provider === "openai") {
    result = await testOpenAi(key);
  } else if (provider === "google-vision") {
    result = await testGoogleVision(key);
  } else {
    result = await testXai(key);
  }

  return NextResponse.json(result);
}
