import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `next dev` serves its scripts only to localhost by default; 127.0.0.1 gets a
  // separate cookie jar, which is the quick way to see the app as a first-time visitor.
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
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
