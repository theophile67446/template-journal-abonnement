import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";

const r2 = new S3Client({
  region: "auto",
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
  // R2 requires path-style URLs
  forcePathStyle: true,
});

const BUCKET = process.env.R2_BUCKET_NAME ?? "sopecam";
const PUBLIC_URL = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "").replace(/\/$/, "");

export async function POST(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  const folder = ((formData.get("folder") as string | null) ?? "multimedia")
    .replace(/[^a-z0-9_-]/gi, "");

  if (!file || file.size === 0) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const ext = (file.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const slug = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const key = `${folder}/${slug}.${ext}`;

  const bytes = await file.arrayBuffer();

  await r2.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: Buffer.from(bytes),
      ContentType: file.type || "application/octet-stream",
      ContentLength: file.size,
    })
  );

  return NextResponse.json({ url: `${PUBLIC_URL}/${key}`, key });
}
