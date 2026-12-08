import type { NextConfig } from "next";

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
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
