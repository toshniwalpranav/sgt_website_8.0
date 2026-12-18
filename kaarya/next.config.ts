import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Served at www.shreegajanantechnologies.com/kaarya (the website forwards /kaarya here).
  basePath: "/kaarya",
  serverExternalPackages: ["web-push", "nodemailer"],
  // Story and task files are capped at 4 MB per upload (Vercel allows 4.5 MB per request).
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    }];
  },
};

export default nextConfig;
