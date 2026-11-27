#!/usr/bin/env node
/**
 * Linearise tous les PDF d'éditions via l'API Strapi.
 * Usage (VPS) :
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_API_TOKEN=xxx node scripts/linearize-edition-pdfs.mjs
 */

const strapiUrl = (process.env.STRAPI_URL || 'http://127.0.0.1:1337').replace(/\/$/, '');
const token = process.env.STRAPI_API_TOKEN || '';

if (!token) {
  console.error('STRAPI_API_TOKEN requis.');
  process.exit(1);
}

async function main() {
  const response = await fetch(`${strapiUrl}/api/editions/linearize-pdfs`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error('Échec:', response.status, payload);
    process.exit(1);
  }

  console.log(JSON.stringify(payload, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
