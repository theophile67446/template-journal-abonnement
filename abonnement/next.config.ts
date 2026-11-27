import type { NextConfig } from "next";
import { validateEnv } from "./lib/env";

// Validate env vars at build time
if (process.env.NODE_ENV === "production") {
  try { validateEnv(); } catch (e) { console.warn("[env]", (e as Error).message); }
}

const strapiUrl = process.env.STRAPI_URL ?? "http://localhost:1337";

// Public R2 URL (e.g. https://pub-xxxxx.r2.dev or https://media.cameroontribune.cm).
// Used to whitelist the R2 hostname for next/image at build time.
type RemotePattern = {
  protocol?: "https" | "http";
  hostname: string;
  port?: string;
  pathname?: string;
};

function getR2RemotePattern(): RemotePattern | null {
  const raw =
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
    process.env.R2_PUBLIC_URL ||
    "";
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return {
      protocol: url.protocol.replace(":", "") === "http" ? "http" : "https",
      hostname: url.hostname,
      pathname: "/**",
    };
  } catch {
    console.warn(`[next.config] Invalid R2_PUBLIC_URL: ${raw}`);
    return null;
  }
}

const r2Pattern = getR2RemotePattern();

const nextConfig: NextConfig = {
  output: "standalone",
  // Override the 10MB default body size limit on Next.js 16 route handlers.
  // The TS type doesn't expose this yet but the runtime supports it.
  // See https://nextjs.org/docs/app/api-reference/config/next-config-js/middlewareClientMaxBodySize
  ...({ middlewareClientMaxBodySize: "500mb" } as object),
  experimental: {
    middlewareClientMaxBodySize: "500mb",
    serverActions: {
      bodySizeLimit: "200mb",
    },
  },
  productionBrowserSourceMaps: true,
  serverExternalPackages: ["@napi-rs/canvas", "firebase", "firebase/app", "firebase/messaging"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "d2xsxph8kpxj0f.cloudfront.net",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "1337",
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "romantic-talent-8b95a3fc79.strapiapp.com",
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "romantic-talent-8b95a3fc79.media.strapiapp.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "flagcdn.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "srv1603650.hstgr.cloud",
        port: "1337",
        pathname: "/uploads/**",
      },
      ...(r2Pattern ? [r2Pattern] : []),
    ],
  },
  async rewrites() {
    return [
      {
        source: "/uploads/:path*",
        destination: `${strapiUrl}/uploads/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
      {
        // Cache static assets aggressively
        source: "/(.*)\\.(js|css|woff2?|png|jpg|jpeg|gif|svg|ico|webp)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        // Apple Universal Links: must be served as application/json, no extension.
        source: "/.well-known/apple-app-site-association",
        headers: [
          { key: "Content-Type", value: "application/json" },
          { key: "Cache-Control", value: "public, max-age=3600" },
        ],
      },
      {
        // Android App Links verification file.
        source: "/.well-known/assetlinks.json",
        headers: [
          { key: "Content-Type", value: "application/json" },
          { key: "Cache-Control", value: "public, max-age=3600" },
        ],
      },
    ];
  },
};

export default nextConfig;
