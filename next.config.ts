import type { NextConfig } from "next";
import { BASE_PATH, HELPER_URL } from "./src/lib/site";

const securityHeaders = [
  // Stops other sites from framing your page and tricking guests into clicking. To embed the page in
  // your own website, replace 'none' with that site's address, e.g. "frame-ancestors https://example.com".
  // public/_headers holds the same three lines for hosts that serve plain files.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Manage links are private, so never send them to other sites.
  { key: "Referrer-Policy", value: "no-referrer" },
];

if (HELPER_URL && !/^https:\/\/script\.google\.com\/.*\/exec$|^http:\/\/localhost/.test(HELPER_URL)) {
  throw new Error("NEXT_PUBLIC_HELPER_URL should start with https://script.google.com/ and end with /exec. Copy the web app address from Deploy, Manage deployments.");
}

const nextConfig: NextConfig = {
  ...(HELPER_URL
    ? // Plain files in out/, for any simple host. Leaving .ts out of the page types skips src/app/api, which needs a server.
      { output: "export", trailingSlash: true, pageExtensions: ["tsx"] }
    : {
        output: process.env.BUILD_STANDALONE ? "standalone" : undefined, // used by the Dockerfile
        headers: async () => [{ source: "/:path*", headers: securityHeaders }],
      }),
  basePath: BASE_PATH,
  poweredByHeader: false,
  images: { unoptimized: true }, // art ships ready-sized, so the image optimizer stays off
};

export default nextConfig;
