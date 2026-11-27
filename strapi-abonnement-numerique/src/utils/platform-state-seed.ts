import fs from 'fs';
import path from 'path';
import type { Core } from '@strapi/strapi';

const uid = 'api::platform-state.platform-state' as any;
const seedVersion = 'cameroon-tribune-v1';

function getSeedFilePath() {
    return path.resolve(process.cwd(), 'data', 'cameroon-tribune-seed.json');
}

export function readPlatformSeedData() {
    const seedFilePath = getSeedFilePath();
    const raw = fs.readFileSync(seedFilePath, 'utf8');
    return JSON.parse(raw);
}

async function findPlatformStateDocument(strapi: Core.Strapi) {
    return (strapi.documents(uid) as any).findFirst({});
}

export async function seedPlatformState(strapi: Core.Strapi, force = false) {
    const payload = readPlatformSeedData();
    const existing: any = await findPlatformStateDocument(strapi);
    const seededAt = new Date().toISOString();

    if (!existing) {
        await (strapi.documents(uid) as any).create({
            data: {
                payload,
                seedVersion,
                seededAt,
            } as any,
        });
        return { created: true, updated: false };
    }

    if (!force && existing.seedVersion === seedVersion) {
        return { created: false, updated: false };
    }

    await (strapi.documents(uid) as any).update({
        documentId: existing.documentId,
        data: {
            payload,
            seedVersion,
            seededAt,
        } as any,
    });

    return { created: false, updated: true };
}