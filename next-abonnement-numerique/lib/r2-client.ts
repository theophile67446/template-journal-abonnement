import "server-only";

import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";

// ============================================================================
// CONFIGURATION
// ============================================================================

const BUCKET   = process.env.R2_BUCKET_NAME ?? "";
const ENDPOINT = process.env.R2_ENDPOINT    ?? "";
const KEY_ID   = process.env.R2_ACCESS_KEY_ID    ?? "";
const KEY_SEC  = process.env.R2_SECRET_ACCESS_KEY ?? "";

const R2_CONFIGURED = !!(BUCKET && ENDPOINT && KEY_ID && KEY_SEC);

// Singleton S3 client — ne pas recréer à chaque appel
const r2 = R2_CONFIGURED
  ? new S3Client({
      region: "auto",
      endpoint: ENDPOINT,
      credentials: { accessKeyId: KEY_ID, secretAccessKey: KEY_SEC },
      forcePathStyle: true,
    })
  : null;

if (!R2_CONFIGURED) {
  console.warn("[r2-client] Variables R2 manquantes — stockage local uniquement.");
}

// ============================================================================
// STOCKAGE LOCAL (cache / fallback dev)
// ============================================================================

const STORAGE_ROOT = process.env.PRIVATE_STORAGE_ROOT || path.join(process.cwd(), "storage");

function localPagePath(editionId: string, page: number) {
  return path.join(STORAGE_ROOT, "editions-images", editionId, `page-${page}.webp`);
}

function localMetaPath(editionId: string) {
  return path.join(STORAGE_ROOT, "editions-images", editionId, "metadata.json");
}

// ============================================================================
// CLÉS R2
// ============================================================================

function r2PageKey(editionId: string, page: number) {
  return `editions-images/${editionId}/page-${page}.webp`;
}

function r2MetaKey(editionId: string) {
  return `editions-images/${editionId}/metadata.json`;
}

// ============================================================================
// UPLOAD
// ============================================================================

export async function uploadPageToR2(
  editionId: string,
  page: number,
  buf: Buffer
): Promise<string> {
  // Toujours sauvegarder localement (cache rapide pour la même session)
  const lp = localPagePath(editionId, page);
  await fsp.mkdir(path.dirname(lp), { recursive: true });
  await fsp.writeFile(lp, buf);

  // Upload sur R2 (source de vérité permanente)
  if (r2) {
    await r2.send(new PutObjectCommand({
      Bucket: BUCKET,
      Key:    r2PageKey(editionId, page),
      Body:   buf,
      ContentType:  "image/webp",
      CacheControl: "public, max-age=31536000, immutable",
    }));
    console.info(`[r2] page ${page} uploadée → ${r2PageKey(editionId, page)}`);
  }

  return `/api/reader/editions/${editionId}/pages/${page}/image`;
}

export async function uploadMetadataToR2(
  editionId: string,
  metadata: Record<string, unknown>
): Promise<void> {
  const json = JSON.stringify(metadata);

  // Local
  const lp = localMetaPath(editionId);
  await fsp.mkdir(path.dirname(lp), { recursive: true });
  await fsp.writeFile(lp, json);

  // R2
  if (r2) {
    await r2.send(new PutObjectCommand({
      Bucket: BUCKET,
      Key:    r2MetaKey(editionId),
      Body:   Buffer.from(json),
      ContentType:  "application/json",
      CacheControl: "no-cache",
    }));
    console.info(`[r2] metadata uploadée → ${r2MetaKey(editionId)}`);
  }
}

// ============================================================================
// EXISTENCE CHECK  (R2 prioritaire, fallback local)
// ============================================================================

export async function pageExistsInR2(
  editionId: string,
  page: number
): Promise<boolean> {
  // 1. Vérifier R2 (source de vérité)
  if (r2) {
    try {
      await r2.send(new HeadObjectCommand({
        Bucket: BUCKET,
        Key:    r2PageKey(editionId, page),
      }));
      return true;
    } catch (err: unknown) {
      const code = (err as { name?: string })?.name;
      if (code === "NotFound" || code === "NoSuchKey" || code === "404") {
        // Pas sur R2 — vérifier local (images converties avant la mise à jour)
      } else {
        console.warn(`[r2] HeadObject page ${page}:`, (err as Error).message);
      }
    }
  }

  // 2. Fallback local
  return fs.existsSync(localPagePath(editionId, page));
}

// ============================================================================
// DOWNLOAD / SERVE  (R2 prioritaire, fallback local)
// ============================================================================

export async function getPageFromR2(
  editionId: string,
  page: number
): Promise<{ body: Buffer; contentType: string } | null> {
  // 1. R2
  if (r2) {
    try {
      const res = await r2.send(new GetObjectCommand({
        Bucket: BUCKET,
        Key:    r2PageKey(editionId, page),
      }));
      if (res.Body) {
        const body = Buffer.from(await res.Body.transformToByteArray());
        return { body, contentType: res.ContentType ?? "image/webp" };
      }
    } catch (err: unknown) {
      const code = (err as { name?: string })?.name;
      if (code !== "NotFound" && code !== "NoSuchKey" && code !== "404") {
        console.warn(`[r2] GetObject page ${page}:`, (err as Error).message);
      }
    }
  }

  // 2. Local (cache / fallback)
  const lp = localPagePath(editionId, page);
  if (fs.existsSync(lp)) {
    const body = await fsp.readFile(lp);
    return { body, contentType: "image/webp" };
  }

  return null;
}

// ============================================================================
// METADATA  (R2 prioritaire, fallback local)
// ============================================================================

export async function getMetadataFromR2(
  editionId: string
): Promise<Record<string, unknown> | null> {
  // 1. R2
  if (r2) {
    try {
      const res = await r2.send(new GetObjectCommand({
        Bucket: BUCKET,
        Key:    r2MetaKey(editionId),
      }));
      if (res.Body) {
        const raw = await res.Body.transformToString("utf-8");
        return JSON.parse(raw) as Record<string, unknown>;
      }
    } catch (err: unknown) {
      const code = (err as { name?: string })?.name;
      if (code !== "NotFound" && code !== "NoSuchKey" && code !== "404") {
        console.warn(`[r2] GetObject metadata:`, (err as Error).message);
      }
    }
  }

  // 2. Local
  const lp = localMetaPath(editionId);
  if (fs.existsSync(lp)) {
    try {
      return JSON.parse(await fsp.readFile(lp, "utf-8")) as Record<string, unknown>;
    } catch { /* ignore */ }
  }

  return null;
}

// ============================================================================
// DELETE (suppression permanente des images d'une édition)
// ============================================================================

export async function deleteEditionFromR2(editionId: string): Promise<number> {
  let deleted = 0;
  const prefix = `editions-images/${editionId}/`;

  if (r2) {
    try {
      const listed = await r2.send(new ListObjectsV2Command({
        Bucket: BUCKET,
        Prefix: prefix,
      }));
      const keys = (listed.Contents ?? []).map((o) => ({ Key: o.Key! }));
      if (keys.length > 0) {
        await r2.send(new DeleteObjectsCommand({
          Bucket: BUCKET,
          Delete: { Objects: keys, Quiet: true },
        }));
        deleted = keys.length;
        console.info(`[r2] ${deleted} objet(s) supprimé(s) pour ${editionId}`);
      }
    } catch (err) {
      console.warn("[r2] deleteEditionFromR2:", (err as Error).message);
    }
  }

  // Stockage local
  const localDir = path.join(STORAGE_ROOT, "editions-images", editionId);
  if (fs.existsSync(localDir)) {
    await fsp.rm(localDir, { recursive: true, force: true });
    console.info(`[r2] dossier local supprimé: ${localDir}`);
  }

  return deleted;
}

// ============================================================================
// COMPAT EXPORTS (non utilisés mais référencés)
// ============================================================================

export function getR2PageUrl(editionId: string, page: number): string {
  return `/api/reader/editions/${editionId}/pages/${page}/image`;
}

export function getR2MetadataUrl(editionId: string): string {
  return `/api/reader/editions/${editionId}/metadata`;
}

export type R2Config = {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
};
