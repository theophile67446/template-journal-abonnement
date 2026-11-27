/**
 * POST /api/admin/editions/[id]/migrate-r2
 *
 * Pousse les images WebP déjà converties (stockage local) vers R2
 * sans relancer GhostScript. Idempotent : skip les pages déjà présentes sur R2.
 */
import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import {
  S3Client,
  PutObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic    = "force-dynamic";
export const runtime    = "nodejs";
export const maxDuration = 120;

// ── R2 config ────────────────────────────────────────────────────────────────

const BUCKET   = process.env.R2_BUCKET_NAME ?? "";
const ENDPOINT = process.env.R2_ENDPOINT    ?? "";
const KEY_ID   = process.env.R2_ACCESS_KEY_ID    ?? "";
const KEY_SEC  = process.env.R2_SECRET_ACCESS_KEY ?? "";

function makeR2Client() {
  if (!BUCKET || !ENDPOINT || !KEY_ID || !KEY_SEC) return null;
  return new S3Client({
    region: "auto",
    endpoint: ENDPOINT,
    credentials: { accessKeyId: KEY_ID, secretAccessKey: KEY_SEC },
    forcePathStyle: true,
  });
}

// ── Local storage paths ───────────────────────────────────────────────────────

const STORAGE_ROOT = process.env.PRIVATE_STORAGE_ROOT || path.join(process.cwd(), "storage");

function localDir(editionId: string) {
  return path.join(STORAGE_ROOT, "editions-images", editionId);
}

// ── Route handler ─────────────────────────────────────────────────────────────

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session || session.accountType !== "admin") {
      return NextResponse.json({ error: "Accès réservé aux administrateurs." }, { status: 401 });
    }

    const { id } = await params;
    if (!id?.trim()) {
      return NextResponse.json({ error: "Edition introuvable." }, { status: 404 });
    }

    const r2 = makeR2Client();
    if (!r2) {
      return NextResponse.json({ error: "Variables R2 manquantes (BUCKET/ENDPOINT/KEYS)." }, { status: 500 });
    }

    const dir = localDir(id);
    if (!fs.existsSync(dir)) {
      return NextResponse.json({ error: `Aucune image locale pour ${id}.`, dir }, { status: 404 });
    }

    const files = await fsp.readdir(dir);
    const pageFiles  = files.filter(f => f.startsWith("page-") && f.endsWith(".webp"));
    const metaFile   = files.includes("metadata.json");

    let uploaded = 0;
    let skipped  = 0;

    // ── Pages WebP ────────────────────────────────────────────────────────────
    for (const file of pageFiles) {
      const key = `editions-images/${id}/${file}`;

      // Skip si déjà sur R2
      try {
        await r2.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
        skipped++;
        continue;
      } catch { /* not on R2 → upload */ }

      const buf = await fsp.readFile(path.join(dir, file));
      await r2.send(new PutObjectCommand({
        Bucket: BUCKET,
        Key:    key,
        Body:   buf,
        ContentType:  "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }));
      uploaded++;
      console.info(`[migrate-r2] uploaded ${key}`);
    }

    // ── Metadata ──────────────────────────────────────────────────────────────
    let metaUploaded = false;
    if (metaFile) {
      const metaKey = `editions-images/${id}/metadata.json`;
      try {
        await r2.send(new HeadObjectCommand({ Bucket: BUCKET, Key: metaKey }));
        // already on R2
      } catch {
        const buf = await fsp.readFile(path.join(dir, "metadata.json"));
        await r2.send(new PutObjectCommand({
          Bucket: BUCKET,
          Key:    metaKey,
          Body:   buf,
          ContentType:  "application/json",
          CacheControl: "no-cache",
        }));
        metaUploaded = true;
        console.info(`[migrate-r2] uploaded ${metaKey}`);
      }
    }

    return NextResponse.json({
      ok: true,
      editionId: id,
      totalPages:  pageFiles.length,
      uploaded,
      skipped,
      metaUploaded,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Erreur migration R2.";
    console.error("[migrate-r2]", error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
