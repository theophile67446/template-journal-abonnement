import "server-only";

import { resolveOpenAiKey, resolveXaiKey } from "@/lib/ai-keys";
import { mapAiHttpError } from "@/lib/ai-runtime-status";

export type SearchCandidate = {
  key: string;
  title: string;
  section: string;
  excerpt: string;
};

export type RankedSearchKey = {
  key: string;
  relevance: number;
};

async function callRerankApi(
  provider: "openai" | "xai",
  query: string,
  candidates: SearchCandidate[]
): Promise<RankedSearchKey[]> {
  const apiKey =
    provider === "xai" ? await resolveXaiKey() : await resolveOpenAiKey();

  if (!apiKey) {
    throw new Error("Clé API IA manquante pour le reclassement. Enregistrez-la dans Administration → Paramètres → API.");
  }

  const model =
    provider === "xai"
      ? process.env.EDITION_XAI_ANALYSIS_MODEL ?? "grok-4.20-reasoning"
      : process.env.EDITION_OPENAI_SEARCH_MODEL ?? process.env.EDITION_OPENAI_ANALYSIS_MODEL ?? "gpt-4o-mini";

  const url =
    provider === "xai" ? "https://api.x.ai/v1/responses" : "https://api.openai.com/v1/responses";

  const payload = {
    model,
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text:
              "Tu reclasse des extraits de journal par pertinence par rapport à une requête de recherche en français. " +
              "Attribue un score de 0 à 100. Réponds uniquement en JSON valide.",
          },
        ],
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: JSON.stringify({ query, candidates: candidates.slice(0, 30) }),
          },
        ],
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "search_rerank",
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            rankings: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  key: { type: "string" },
                  relevance: { type: "number" },
                },
                required: ["key", "relevance"],
              },
            },
          },
          required: ["rankings"],
        },
        strict: true,
      },
    },
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    throw new Error(mapAiHttpError(response.status, bodyText));
  }

  const json = (await response.json()) as {
    output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
  };

  const textPart = json.output?.flatMap((o) => o.content ?? []).find((c) => c.type === "output_text");
  const raw = textPart?.text?.trim();
  if (!raw) {
    throw new Error("Réponse IA vide.");
  }

  const parsed = JSON.parse(raw) as { rankings?: RankedSearchKey[] };
  return Array.isArray(parsed.rankings) ? parsed.rankings : [];
}

async function pickProvider(): Promise<"openai" | "xai" | null> {
  if (await resolveXaiKey()) return "xai";
  if (await resolveOpenAiKey()) return "openai";
  return null;
}

export type RerankSearchResult = {
  scores: Map<string, number>;
  error?: string;
};

/** Reclasse les candidats par pertinence sémantique (top N seulement). */
export async function rerankSearchCandidates(
  query: string,
  candidates: SearchCandidate[]
): Promise<RerankSearchResult> {
  const provider = await pickProvider();
  if (!provider || candidates.length < 2) {
    return { scores: new Map() };
  }

  try {
    const rankings = await callRerankApi(provider, query, candidates);
    const map = new Map<string, number>();
    for (const row of rankings) {
      if (row.key && Number.isFinite(row.relevance)) {
        map.set(row.key, Math.max(0, Math.min(100, row.relevance)));
      }
    }
    return { scores: map };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Reclassement IA indisponible.";
    return { scores: new Map(), error: message };
  }
}
