import "server-only";

import { listEntries, createEntry, updateEntry, UID } from "@/lib/strapi";
import {
  SPONSORSHIP_MODELS,
  buildModelConfig,
  modelPackageCode,
  DEFAULT_PRICE_PER_DAY,
  MODEL_META,
  type SponsorshipModel,
  type SponsorshipModelConfig,
} from "@/lib/sponsored/model-config";

function parsePricePerDay(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function rowToPartial(row: Record<string, unknown>): {
  documentId: string;
  pricePerDay: number | null;
} {
  return {
    documentId: String(row.documentId ?? ""),
    pricePerDay: parsePricePerDay(row.price_per_day),
  };
}

/** Charge les 4 modèles ; crée les entrées ad-package manquantes avec les défauts. */
export async function getSponsorshipModels(token: string): Promise<SponsorshipModelConfig[]> {
  const codes = SPONSORSHIP_MODELS.map(modelPackageCode);
  const listed = await listEntries(token, UID.adPackage, {
    pageSize: 10,
    "filters[code][$in][0]": codes[0],
    "filters[code][$in][1]": codes[1],
    "filters[code][$in][2]": codes[2],
    "filters[code][$in][3]": codes[3],
    "fields[0]": "code",
    "fields[1]": "price_per_day",
    "fields[2]": "min_duration_days",
    "fields[3]": "max_duration_days",
  }).catch(() => ({ results: [] as Record<string, unknown>[] }));

  const byCode = new Map<string, ReturnType<typeof rowToPartial>>();
  for (const row of listed.results ?? []) {
    const code = String(row.code ?? "");
    if (code) byCode.set(code, rowToPartial(row as Record<string, unknown>));
  }

  const configs: SponsorshipModelConfig[] = [];

  for (const model of SPONSORSHIP_MODELS) {
    const code = modelPackageCode(model);
    let row = byCode.get(code);

    if (!row?.documentId) {
      const rules = buildModelConfig(model);
      try {
        const created = await createEntry(token, UID.adPackage, {
          code,
          name: MODEL_META[model].label,
          description: MODEL_META[model].description,
          placementKey: "sponsorship_model",
          format: model,
          price_per_day: DEFAULT_PRICE_PER_DAY[model],
          min_duration_days: rules.minDurationDays,
          max_duration_days: rules.maxDurationDays,
          isActive: true,
          order: SPONSORSHIP_MODELS.indexOf(model) + 1,
        });
        const docId = String(created.documentId ?? created.data?.documentId ?? "");
        row = { documentId: docId, pricePerDay: DEFAULT_PRICE_PER_DAY[model] };
      } catch {
        row = { documentId: "", pricePerDay: null };
      }
    }

    configs.push(
      buildModelConfig(model, {
        documentId: row.documentId || null,
        pricePerDay: row.pricePerDay ?? DEFAULT_PRICE_PER_DAY[model],
      })
    );
  }

  return configs;
}

export async function updateSponsorshipModelPrice(
  token: string,
  model: SponsorshipModel,
  pricePerDay: number
): Promise<SponsorshipModelConfig> {
  const all = await getSponsorshipModels(token);
  const current = all.find((m) => m.model === model);
  if (!current?.documentId) {
    throw new Error("Configuration modèle introuvable");
  }

  await updateEntry(token, UID.adPackage, current.documentId, {
    price_per_day: pricePerDay,
  });

  return buildModelConfig(model, {
    documentId: current.documentId,
    pricePerDay,
  });
}
