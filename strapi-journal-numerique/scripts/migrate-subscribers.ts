#!/usr/bin/env ts-node
/**
 * Script de migration : copie les subscribers de strapi-abonnement-numerique → strapi-journal-numerique.
 *
 * Usage:
 *   DRY_RUN=true ts-node migrate-subscribers.ts
 *   ts-node migrate-subscribers.ts
 *
 * Variables d'env requises (ou dans .env.migration):
 *   ABONNEMENT_URL       = URL interne Strapi strapi-abonnement-numerique  (ex: http://strapi-abonnement-numerique:1337)
 *   ABONNEMENT_TOKEN     = API token strapi-abonnement-numerique
 *   CT_URL               = URL interne Strapi strapi-journal-numerique           (ex: http://strapi-journal-numerique:1337)
 *   CT_TOKEN             = API token strapi-journal-numerique
 */

import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';

// Charger .env.migration si présent
const envFile = path.join(__dirname, '.env.migration');
if (fs.existsSync(envFile)) {
  const lines = fs.readFileSync(envFile, 'utf8').split('\n');
  for (const line of lines) {
    const match = line.match(/^([A-Z_]+)=(.+)$/);
    if (match) process.env[match[1]] = match[2].trim();
  }
}

const ABONNEMENT_URL = (process.env.ABONNEMENT_URL ?? 'http://localhost:1337').replace(/\/$/, '');
const ABONNEMENT_TOKEN = process.env.ABONNEMENT_TOKEN ?? '';
const CT_URL = (process.env.CT_URL ?? 'http://localhost:1338').replace(/\/$/, '');
const CT_TOKEN = process.env.CT_TOKEN ?? '';
const DRY_RUN = process.env.DRY_RUN === 'true' || process.argv.includes('--dry-run');

if (!ABONNEMENT_TOKEN || !CT_TOKEN) {
  console.error('[migration] ABONNEMENT_TOKEN et CT_TOKEN sont requis.');
  process.exit(1);
}

interface AbonnementSubscriber {
  documentId: string;
  name: string;
  email: string;
  phone?: string;
  phoneNumber?: string;
  accountStatus?: string;
  subscription?: string;
  expiry?: string;
  password?: string;
  defaultPassword?: string;
  mustChangePassword?: boolean;
  isActive?: boolean;
  registeredAt?: string;
  lastAccess?: string;
  deletedAt?: string;
}

async function apiFetch(url: string, opts: RequestInit = {}): Promise<any> {
  const res = await fetch(url, {
    ...opts,
    // @ts-ignore — Node 18+ native fetch
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${url}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

async function fetchAllSubscribers(): Promise<AbonnementSubscriber[]> {
  const all: AbonnementSubscriber[] = [];
  let page = 1;
  const pageSize = 100;

  while (true) {
    const fields = [
      'documentId', 'name', 'email', 'phone', 'phoneNumber',
      'accountStatus', 'subscription', 'expiry', 'password',
      'defaultPassword', 'mustChangePassword', 'isActive',
      'registeredAt', 'lastAccess', 'deletedAt',
    ];
    const fieldParams = fields.map((f, i) => `fields[${i}]=${f}`).join('&');
    const url = `${ABONNEMENT_URL}/api/subscribers?${fieldParams}&pagination[page]=${page}&pagination[pageSize]=${pageSize}`;

    const data = await apiFetch(url, {
      headers: { Authorization: `Bearer ${ABONNEMENT_TOKEN}` },
    });

    const items: AbonnementSubscriber[] = data?.data ?? [];
    all.push(...items);

    const meta = data?.meta?.pagination;
    if (!meta || page >= meta.pageCount) break;
    page++;
    process.stdout.write(`\r[migration] Récupérés: ${all.length}/${meta.total}...`);
  }

  console.log(`\n[migration] ${all.length} subscribers trouvés dans strapi-abonnement-numerique.`);
  return all;
}

async function emailExistsInCt(email: string): Promise<boolean> {
  try {
    const data = await apiFetch(
      `${CT_URL}/api/ct-subscribers?filters[email][$eqi]=${encodeURIComponent(email)}&fields[0]=documentId&pagination[pageSize]=1`,
      { headers: { Authorization: `Bearer ${CT_TOKEN}` } }
    );
    return (data?.data?.length ?? 0) > 0;
  } catch {
    return false;
  }
}

async function createCtSubscriber(sub: AbonnementSubscriber): Promise<void> {
  await apiFetch(`${CT_URL}/api/ct-subscribers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${CT_TOKEN}`,
    },
    body: JSON.stringify({
      data: {
        name: sub.name,
        email: sub.email.toLowerCase().trim(),
        phone: sub.phone || sub.phoneNumber || null,
        accountStatus: sub.accountStatus || 'actif',
        isActive: sub.isActive !== false,
        password: sub.password || null,
        defaultPassword: sub.defaultPassword || null,
        mustChangePassword: sub.mustChangePassword ?? false,
        registeredAt: sub.registeredAt || null,
        lastAccess: sub.lastAccess || null,
        deletedAt: sub.deletedAt || null,
        migratedFromAbonnement: true,
        abonnementId: sub.documentId,
      },
    }),
  });
}

async function run() {
  console.log(`[migration] Mode: ${DRY_RUN ? 'DRY RUN (aucune écriture)' : 'PRODUCTION'}`);
  console.log(`[migration] Source: ${ABONNEMENT_URL}`);
  console.log(`[migration] Cible:  ${CT_URL}`);
  console.log('');

  const subscribers = await fetchAllSubscribers();

  let created = 0;
  let skipped = 0;
  let errors = 0;
  const errorList: string[] = [];

  for (let i = 0; i < subscribers.length; i++) {
    const sub = subscribers[i];
    process.stdout.write(`\r[migration] Traitement ${i + 1}/${subscribers.length}...`);

    try {
      const exists = await emailExistsInCt(sub.email);
      if (exists) {
        skipped++;
        continue;
      }

      if (DRY_RUN) {
        console.log(`\n[dry-run] Créerait: ${sub.email} (${sub.accountStatus ?? 'actif'})`);
        created++;
        continue;
      }

      await createCtSubscriber(sub);
      created++;
    } catch (err) {
      errors++;
      const msg = `${sub.email}: ${err instanceof Error ? err.message : String(err)}`;
      errorList.push(msg);
      console.error(`\n[migration] ERREUR ${msg}`);
    }
  }

  console.log('\n');
  console.log('='.repeat(50));
  console.log(`[migration] Résultat:`);
  console.log(`  ✓ Créés:   ${created}`);
  console.log(`  ~ Ignorés: ${skipped} (email déjà présent)`);
  console.log(`  ✗ Erreurs: ${errors}`);

  if (errorList.length > 0) {
    console.log('\n[migration] Détail des erreurs:');
    errorList.forEach(e => console.log('  -', e));
  }

  if (!DRY_RUN && errors > 0) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('[migration] Erreur fatale:', err);
  process.exit(1);
});
