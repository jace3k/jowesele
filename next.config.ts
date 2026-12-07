import type { NextConfig } from "next";

// Security headers that do not depend on the request. The CSP (with a per-request
// nonce) is set in src/proxy.ts; HSTS is set by Caddy.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  // Cache Components is intentionally OFF: nearly every page is personalized
  // (guest cookie) and CSP nonces require dynamic rendering anyway.
  cacheComponents: false,
  poweredByHeader: false,
  // Native / wasm modules must not be bundled by Next.
  // (@react-pdf/renderer is on Next's built-in external list.)
  // file-type is pure JS, but bundled it can't resolve its own lazily
  // imported deps (strtok3) under pnpm's strict node_modules layout.
  serverExternalPackages: [
    "sharp",
    "@node-rs/argon2",
    "heic-convert",
    "file-type",
  ],
  // Read from disk at runtime by the printable-invitation PDF routes.
  outputFileTracingIncludes: {
    "/admin/zaproszenia/**": [
      "./src/assets/fonts/*.ttf",
      "./src/assets/wood-planks.webp",
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // The service worker must never be served stale.
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
