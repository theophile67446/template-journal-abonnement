export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  clientUrl: process.env.CLIENT_URL ?? "",
  clientUrls: (process.env.CLIENT_URL ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean),
  port: parseInt(process.env.PORT ?? "3000", 10),

  // R2 Storage
  r2AccessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
  r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
  r2Endpoint: process.env.R2_ENDPOINT ?? "",
  r2Bucket: process.env.R2_BUCKET ?? "",
  r2PublicUrl: process.env.R2_PUBLIC_URL ?? "",

  // OAuth
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",

  // SMTP
  smtpEmail: process.env.SMTP_EMAIL ?? "",
  smtpPassword: process.env.SMTP_PASSWORD ?? "",
};

export type Env = typeof ENV;

