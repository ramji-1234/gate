import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    serverActions: {
      // Profile photos are capped at 2MB in src/app/settings/actions.ts, which
      // shows a friendly message. This limit just needs to stay above any
      // real camera photo a visitor might pick, so that check runs instead
      // of Next.js silently rejecting the request first.
      bodySizeLimit: "20mb",
    },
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

export default nextConfig;
