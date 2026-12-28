import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  outputFileTracingRoot: __dirname,
};

// Uploads source maps so Sentry can show readable stack traces, then deletes
// them so they never ship. Without SENTRY_AUTH_TOKEN (local builds and pull
// requests) nothing is uploaded and the build still works.
export default withSentryConfig(nextConfig, {
  org: "jbritton",
  project: "jbritton-uk",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  sourcemaps: { delete: true },
  // A Sentry outage must not stop a deploy.
  errorHandler: (error) => {
    console.warn("Sentry source map upload failed:", error.message);
  },
});
