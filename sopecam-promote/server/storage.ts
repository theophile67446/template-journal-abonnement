import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ENV } from "./_core/env";

function getR2Config() {
  const accessKeyId = ENV.r2AccessKeyId;
  const secretAccessKey = ENV.r2SecretAccessKey;
  const endpoint = ENV.r2Endpoint;
  const bucket = ENV.r2Bucket;

  if (!accessKeyId || !secretAccessKey || !endpoint || !bucket) {
    throw new Error(
      "R2 config missing: set R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ENDPOINT and R2_BUCKET"
    );
  }

  return { accessKeyId, secretAccessKey, endpoint, bucket };
}

function getS3Client(): S3Client {
  const { accessKeyId, secretAccessKey, endpoint } = getR2Config();

  return new S3Client({
    region: "auto",
    endpoint,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

function appendHashSuffix(relKey: string): string {
  const hash = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const lastDot = relKey.lastIndexOf(".");
  if (lastDot === -1) return `${relKey}_${hash}`;
  return `${relKey.slice(0, lastDot)}_${hash}${relKey.slice(lastDot)}`;
}

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream"
): Promise<{ key: string; url: string }> {
  const { bucket } = getR2Config();
  const key = appendHashSuffix(normalizeKey(relKey));
  const client = getS3Client();

  const body = typeof data === "string" ? Buffer.from(data) : Buffer.from(data);

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );

  const publicUrl = ENV.r2PublicUrl
    ? `${ENV.r2PublicUrl.replace(/\/+$/, "")}/${key}`
    : `/storage/${key}`;

  return { key, url: publicUrl };
}

export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);
  const publicUrl = ENV.r2PublicUrl
    ? `${ENV.r2PublicUrl.replace(/\/+$/, "")}/${key}`
    : `/storage/${key}`;
  return { key, url: publicUrl };
}

export async function storageGetSignedUrl(relKey: string): Promise<string> {
  const { bucket } = getR2Config();
  const key = normalizeKey(relKey);
  const client = getS3Client();

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });

  return getSignedUrl(client, command, { expiresIn: 3600 });
}
