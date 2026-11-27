import fs from 'node:fs/promises';
import path from 'node:path';
import type { Core } from '@strapi/strapi';
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { linearizePdfBuffer, linearizePdfFileAtPath } from './pdf-linearize';

type UploadFileRecord = {
  id: number;
  name?: string;
  mime?: string;
  url?: string;
  hash?: string;
  ext?: string;
  size?: number;
  provider?: string;
};

function isPdfFile(file: UploadFileRecord): boolean {
  const mime = typeof file.mime === 'string' ? file.mime.toLowerCase() : '';
  const ext = typeof file.ext === 'string' ? file.ext.toLowerCase() : '';
  return mime === 'application/pdf' || ext === '.pdf';
}

function resolveLocalUploadPath(strapi: Core.Strapi, file: UploadFileRecord): string | null {
  if (file.provider && file.provider !== 'local') {
    return null;
  }

  const url = typeof file.url === 'string' ? file.url.trim() : '';
  if (!url) return null;

  const relative = url.startsWith('/') ? url.slice(1) : url;
  return path.join(strapi.dirs.static.public, relative);
}

function buildS3Client(): S3Client | null {
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const endpoint = process.env.R2_ENDPOINT;
  const bucket = process.env.R2_BUCKET;

  if (!accessKeyId || !secretAccessKey || !endpoint || !bucket) {
    return null;
  }

  return new S3Client({
    credentials: { accessKeyId, secretAccessKey },
    region: 'auto',
    endpoint,
    forcePathStyle: true,
  });
}

function resolveObjectKey(file: UploadFileRecord): string | null {
  const url = typeof file.url === 'string' ? file.url.trim() : '';
  if (url) {
    try {
      const parsed = new URL(url);
      return parsed.pathname.replace(/^\//, '');
    } catch {
      // relative url below
    }
    if (url.startsWith('/')) {
      return url.slice(1);
    }
  }

  const hash = typeof file.hash === 'string' ? file.hash : '';
  const ext = typeof file.ext === 'string' ? file.ext : '';
  if (!hash) return null;

  const rootPath = (process.env.R2_ROOT_PATH || '').replace(/^\/+|\/+$/g, '');
  const base = `${hash}${ext}`;
  return rootPath ? `${rootPath}/${base}` : base;
}

async function linearizeRemotePdf(
  strapi: Core.Strapi,
  file: UploadFileRecord,
): Promise<boolean> {
  const client = buildS3Client();
  const bucket = process.env.R2_BUCKET;
  const key = resolveObjectKey(file);

  if (!client || !bucket || !key) {
    strapi.log.warn(
      `[pdf-linearize] stockage distant non configuré pour file #${file.id}, linearisation ignorée.`,
    );
    return false;
  }

  const object = await client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );

  const original = Buffer.from(await object.Body!.transformToByteArray());
  const linearized = await linearizePdfBuffer(original);
  if (linearized === original) {
    return false;
  }

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: linearized,
      ContentType: 'application/pdf',
      CacheControl: 'public, max-age=86400',
    }),
  );

  await strapi.db.query('plugin::upload.file').update({
    where: { id: file.id },
    data: { size: linearized.length },
  });

  return true;
}

/** Linearise un fichier upload Strapi (local ou R2). */
export async function linearizeUploadFileRecord(
  strapi: Core.Strapi,
  file: UploadFileRecord,
): Promise<boolean> {
  if (!isPdfFile(file)) return false;

  const localPath = resolveLocalUploadPath(strapi, file);
  if (localPath) {
    try {
      await fs.access(localPath);
      const changed = await linearizePdfFileAtPath(localPath);
      if (changed) {
        const stat = await fs.stat(localPath);
        await strapi.db.query('plugin::upload.file').update({
          where: { id: file.id },
          data: { size: stat.size },
        });
      }
      return changed;
    } catch (error) {
      strapi.log.warn(
        `[pdf-linearize] échec local file #${file.id}: ${error instanceof Error ? error.message : error}`,
      );
      return false;
    }
  }

  return linearizeRemotePdf(strapi, file);
}

export async function linearizeUploadFileById(
  strapi: Core.Strapi,
  fileId: number,
): Promise<boolean> {
  const file = (await strapi.db.query('plugin::upload.file').findOne({
    where: { id: fileId },
  })) as UploadFileRecord | null;

  if (!file) {
    throw new Error(`Fichier upload #${fileId} introuvable.`);
  }

  return linearizeUploadFileRecord(strapi, file);
}
