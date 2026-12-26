import type { NextConfig } from "next";

const securityHeaders = [
  // Stops other sites from framing your page and tricking guests into clicking. To embed the page in
  // your own website, replace 'none' with that site's address, e.g. "frame-ancestors https://example.com".
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Manage links are private, so never send them to other sites.
  { key: "Referrer-Policy", value: "no-referrer" },
];

const nextConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined, // used by the Dockerfile
  poweredByHeader: false,
  images: { unoptimized: true }, // art ships ready-sized, so the image optimizer stays off
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
};

export default nextConfig;
