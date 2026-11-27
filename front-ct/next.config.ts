import type { NextConfig } from "next";

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";
const strapiHost = (() => {
  try {
    return new URL(STRAPI_URL).hostname;
  } catch {
    return "localhost";
  }
})();

const ABONNEMENT_URL =
  process.env.ABONNEMENT_URL ||
  process.env.NEXT_PUBLIC_ABONNEMENT_URL ||
  "http://localhost:3001";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  /**
   * Dev local : proxy same-origin vers abonnement (évite CORS navigateur).
   * Les appels auth privilégient le server-to-server (`ABONNEMENT_URL` dans les route handlers).
   * Ex. : fetch("/api/abonnement-proxy/auth/sso-bootstrap", { credentials: "include" })
   */
  async rewrites() {
    return [
      {
        source: "/api/abonnement-proxy/:path*",
        destination: `${ABONNEMENT_URL}/api/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      { source: "/favoris", destination: "/favorites", permanent: true },
    ];
  },
  experimental: {
    staleTimes: {
      dynamic: 0,
      static: 180,
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "source.unsplash.com" },
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "cdn.cameroon-tribune.cm" },
      { protocol: "http", hostname: strapiHost, port: "1337", pathname: "/uploads/**" },
      { protocol: "https", hostname: strapiHost, pathname: "/uploads/**" },
      { protocol: "https", hostname: strapiHost, port: "1338", pathname: "/uploads/**" },
    ],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;

