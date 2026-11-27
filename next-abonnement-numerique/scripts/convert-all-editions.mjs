/**
 * Script de migration batch : convertit toutes les éditions PDF existantes
 * en images WebP et les upload sur Cloudflare R2.
 *
 * Usage : node scripts/convert-all-editions.mjs
 *
 * Idempotent : peut être relancé sans risque.
 * Parallélisme : MAX 2 éditions simultanées.
 */

// ─── Configuration ────────────────────────────────────────────────────────────

const STRAPI_URL = (process.env.STRAPI_URL ?? "http://localhost:1337").replace(/\/$/, "");
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN ?? "";
const PARALLEL = 2;
const TIMEOUT_PER_EDITION_MS = 5 * 60 * 1000; // 5 minutes

// ─── Helpers ──────────────────────────────────────────────────────────────────

function strapiHeaders() {
  const headers = { Accept: "application/json" };
  if (STRAPI_API_TOKEN) {
    headers["Authorization"] = `Bearer ${STRAPI_API_TOKEN}`;
  }
  return headers;
}

async function fetchAllEditionsWithPdf() {
  const params = new URLSearchParams({
    "publicationState": "preview",
    "filters[pdfUrl][$notNull]": "true",
    "pagination[pageSize]": "100",
    "fields[0]": "documentId",
    "fields[1]": "title",
    "fields[2]": "date",
    "fields[3]": "pdfUrl",
    "fields[4]": "pdf",
  });

  const url = `${STRAPI_URL}/api/editions?${params.toString()}`;
  const response = await fetch(url, { headers: strapiHeaders() });

  if (!response.ok) {
    throw new Error(`Strapi a retourne ${response.status}`);
  }

  const json = await response.json();
  const data = json?.data ?? [];

  return data.map((item) => ({
    documentId: item.documentId ?? item.id,
    title: item.title ?? "Sans titre",
    date: item.date ?? "",
    pdfUrl: item.pdfUrl ?? item.pdf?.url ?? null,
  })).filter((e) => e.pdfUrl);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log("=== Migration batch editions PDF → R2 ===\n");

  // Vérifier config R2
  if (!process.env.R2_ENDPOINT || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY) {
    console.error("ERREUR : Configuration R2 manquante.");
    console.error("Variables requises : R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY");
    process.exit(1);
  }

  try {
    console.log("Recuperation de la liste des editions...");
    const editions = await fetchAllEditionsWithPdf();
    console.log(`${editions.length} editions a traiter\n`);

    if (editions.length === 0) {
      console.log("Aucune edition avec PDF trouvee.");
      process.exit(0);
    }

    // Import dynamique (evite server-only en top-level)
    const { convertEditionFromStrapi } = await import("../lib/edition-conversion.js");

    let success = 0;
    let cached = 0;
    let failed = 0;
    const errors = [];

    for (let i = 0; i < editions.length; i += PARALLEL) {
      const batch = editions.slice(i, i + PARALLEL);

      const results = await Promise.allSettled(
        batch.map(async (edition) => {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), TIMEOUT_PER_EDITION_MS);

          try {
            const start = Date.now();
            const metadata = await convertEditionFromStrapi(edition.documentId);
            const duration = ((Date.now() - start) / 1000).toFixed(1);
            clearTimeout(timeout);
            return { edition, metadata, duration };
          } catch (err) {
            clearTimeout(timeout);
            throw err;
          }
        })
      );

      for (const result of results) {
        if (result.status === "fulfilled") {
          const { edition, duration } = result.value;
          console.log(`  OK  ${edition.documentId} : "${edition.title}" (${duration}s)`);
          success++;
        } else {
          const edition = batch[results.indexOf(result)];
          const errMsg = result.reason?.message ?? String(result.reason);
          console.error(`  ERR ${edition?.documentId ?? "?"} : ${errMsg}`);
          failed++;
          errors.push({ editionId: edition?.documentId, error: errMsg });
        }
      }

      const done = Math.min(i + PARALLEL, editions.length);
      console.log(`\nProgression : ${done}/${editions.length} (${Math.round(done / editions.length * 100)}%)\n`);
    }

    console.log("=== Rapport final ===");
    console.log(`Succes : ${success}`);
    console.log(`Echecs : ${failed}`);
    if (errors.length > 0) {
      console.log("\nErreurs :");
      errors.forEach((e) => console.log(`  - ${e.editionId} : ${e.error}`));
    }
    console.log("");

    process.exit(failed > 0 ? 1 : 0);
  } catch (error) {
    console.error("Erreur fatale :", error.message);
    process.exit(1);
  }
}

main();
