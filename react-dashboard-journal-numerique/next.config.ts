import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "srv1603650.hstgr.cloud" },
      { protocol: "http", hostname: "localhost" },
    ],
  },
};

export default nextConfig;
