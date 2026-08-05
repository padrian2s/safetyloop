import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Inspection photos are stored as base64 data URLs and synced in one payload,
  // so the sync endpoint needs a body limit well above the default.
  experimental: {
    serverActions: {
      bodySizeLimit: "25mb",
    },
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
