#!/usr/bin/env ts-node
/**
 * Script de migration phase 2 : crée les ct-subscriptions depuis les données abonnement.
 * Doit être exécuté APRÈS migrate-subscribers.ts.
 *
 * Usage:
 *   DRY_RUN=true ts-node migrate-subscriptions.ts
 *   ts-node migrate-subscriptions.ts
 */

import * as fs from 'fs';
import * as path from 'path';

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

async function apiFetch(url: string, opts: RequestInit = {}): Promise<any> {
  const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(30_000) } as any);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${url}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

function inferPlanFromCode(subscription: string): { coversDigital: boolean; coversPdf: boolean; planLabel: string } {
  const s = (subscription ?? '').toLowerCase();
  const coversPdf = s.includes('pdf') || s.includes('integrale') || s.includes('intégrale') || s.includes('premium');
  const planLabel = coversPdf ? 'Offre Intégrale' : 'Offre Numérique';
  return { coversDigital: true, coversPdf, planLabel };
}

function inferStatus(accountStatus: string, expiry?: string): string {
  if (accountStatus === 'suspendu') return 'suspendu';
  if (accountStatus === 'inactif') return 'annulé';
  if (expiry) {
    const end = new Date(expiry);
    if (end < new Date()) return 'expiré';
    return 'actif';
  }
  return 'expiré';
}

async function run() {
  console.log(`[migration-sub] Mode: ${DRY_RUN ? 'DRY RUN' : 'PRODUCTION'}`);

  // 1. Récupérer tous les ct-subscribers avec migratedFromAbonnement=true
  let page = 1;
  const allCtSubscribers: any[] = [];
  while (true) {
    const data = await apiFetch(
      `${CT_URL}/api/ct-subscribers?filters[migratedFromAbonnement][$eq]=true&fields[0]=documentId&fields[1]=email&fields[2]=abonnementId&fields[3]=accountStatus&populate[subscription][fields][0]=documentId&pagination[page]=${page}&pagination[pageSize]=100`,
      { headers: { Authorization: `Bearer ${CT_TOKEN}` } }
    );
    allCtSubscribers.push(...(data?.data ?? []));
    if (page >= (data?.meta?.pagination?.pageCount ?? 1)) break;
    page++;
  }
  console.log(`[migration-sub] ${allCtSubscribers.length} ct-subscribers trouvés.`);

  // 2. Pour chacun, récupérer les données abonnement depuis strapi-abonnement-numerique
  let created = 0, skipped = 0, errors = 0;

  for (let i = 0; i < allCtSubscribers.length; i++) {
    const ctSub = allCtSubscribers[i];
    process.stdout.write(`\r[migration-sub] Traitement ${i + 1}/${allCtSubscribers.length}...`);

    // Déjà une subscription ?
    if (ctSub.subscription) {
      skipped++;
      continue;
    }

    try {
      // Récupérer données abonnement originales
      const abResult = await apiFetch(
        `${ABONNEMENT_URL}/api/subscribers?filters[documentId][$eq]=${ctSub.abonnementId}&fields[0]=subscription&fields[1]=expiry&fields[2]=accountStatus&pagination[pageSize]=1`,
        { headers: { Authorization: `Bearer ${ABONNEMENT_TOKEN}` } }
      );
      const abSub = abResult?.data?.[0];
      if (!abSub || !abSub.subscription) {
        skipped++;
        continue;
      }

      const planCode = abSub.subscription;
      const expiry = abSub.expiry;
      const status = inferStatus(abSub.accountStatus ?? 'actif', expiry);
      const { coversDigital, coversPdf, planLabel } = inferPlanFromCode(planCode);

      if (DRY_RUN) {
        console.log(`\n[dry-run] Créerait subscription: ${ctSub.email} plan=${planCode} status=${status} expiry=${expiry}`);
        created++;
        continue;
      }

      // Créer ct-subscription
      const subData = await apiFetch(`${CT_URL}/api/ct-subscriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${CT_TOKEN}` },
        body: JSON.stringify({
          data: {
            subscriber: ctSub.documentId,
            planCode,
            planLabel,
            status,
            coversDigital,
            coversPdf,
            endDate: expiry || null,
            notes: `Migré depuis strapi-abonnement-numerique (abonnementId: ${ctSub.abonnementId})`,
          },
        }),
      });

      created++;
    } catch (err) {
      errors++;
      console.error(`\n[migration-sub] ERREUR ${ctSub.email}: ${err instanceof Error ? err.message : err}`);
    }
  }

  console.log('\n');
  console.log('='.repeat(50));
  console.log(`[migration-sub] Résultat:`);
  console.log(`  ✓ Créés:   ${created}`);
  console.log(`  ~ Ignorés: ${skipped}`);
  console.log(`  ✗ Erreurs: ${errors}`);
}

run().catch(err => {
  console.error('[migration-sub] Erreur fatale:', err);
  process.exit(1);
});
