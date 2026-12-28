import * as Sentry from "@sentry/nextjs";

// Error and performance reporting for the browser. Next.js loads this
// file before the app hydrates. There is no server or edge config because the
// site is a static export: nothing of ours runs on a server after the build.

const isDevelopment = process.env.NODE_ENV === "development";

/** Pull request previews and local builds are production builds too, so go by the host. */
function getEnvironment() {
  if (isDevelopment) return "development";
  return window.location.hostname === "jbritton.uk" ? "production" : "preview";
}

Sentry.init({
  // A DSN is public: it can only send events. Its host is in the CSP's
  // connect-src (public/_headers), so change the two together.
  dsn: "https://52b81ceb67db170bdcb93699ba5e9996@o4512674750922752.ingest.de.sentry.io/4512678806356048",
  environment: getEnvironment(),
  tracesSampleRate: isDevelopment ? 1 : 0.1,
  // The console isn't captured. The site doesn't log in the browser, so
  // anything there comes from elsewhere, such as an extension, and Sentry
  // would send its text and objects unfiltered.
  integrations: (defaults) => defaults.filter(({ name }) => name !== "Console"),
  // Leaving these out would collect them. The user agent is kept because it
  // tells us which browser broke.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: { request: { allow: ["user-agent"] }, response: false },
    httpBodies: [],
    urlQueryParams: false,
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
