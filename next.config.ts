import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

/** The image optimizer pattern for IMAGEKIT_URL_ENDPOINT, e.g. ik.imagekit.io/<id>/**. */
function imagekitPattern() {
  const endpoint = process.env.IMAGEKIT_URL_ENDPOINT?.trim();
  if (!endpoint) return [];
  const url = new URL(endpoint);
  return [{ protocol: "https" as const, hostname: url.hostname, pathname: `${url.pathname.replace(/\/+$/, "")}/**` }];
}

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  images: {
    // Profile photos from Google and GitHub sign-in.
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      // Course thumbnails from your ImageKit account only, so the optimizer can't
      // be used to resize other accounts' images at your expense.
      ...imagekitPattern(),
    ],
  },
  partialPrefetching: true,
  // Baseline security headers. The CSP only blocks framing, plugins and <base>
  // hijacking; a script-src policy needs nonces for the inline theme script.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withSentryConfig(nextConfig, {
  org: "student-iok",
  project: "meridian",
  // Uploads source maps for readable production stack traces when SENTRY_AUTH_TOKEN
  // is set at build time (e.g. in Vercel). Never commit the token.
  authToken: process.env.SENTRY_AUTH_TOKEN,
  widenClientFileUpload: true,
  // Only print source map upload logs in CI.
  silent: !process.env.CI,
});
