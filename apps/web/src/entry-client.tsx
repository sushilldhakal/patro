import "./lib/email-link-token";
import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./index.css";
import "./i18n/index";
import i18n from "./i18n/index";
import { syncDocumentLang } from "./lib/fonts";
import { initAnalytics } from "./lib/analytics";
import * as Sentry from "@sentry/react";
import { initSentry, sentryRootErrorHandlers } from "./lib/sentry";
import { recoverFromStaleChunks } from "./lib/lazy-route";
import { guardAgainstDomTranslation } from "./lib/dom-translate-guard";
import { tFor } from "@vedic-patro/i18n/runtime";
import App from "./App";

syncDocumentLang(i18n.language);

initAnalytics();
initSentry();
guardAgainstDomTranslation();
recoverFromStaleChunks();

const root = document.getElementById("root");
if (!root) {
  throw new Error("Root element #root not found");
}

/** Above the providers (auth, query, theme): their crash would otherwise leave a blank page. Routes have their own. */
// eslint-disable-next-line react-refresh/only-export-components -- the entry file mounts the app; nothing here hot-reloads
function RootCrash() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-sm">{tFor(undefined, "common.route_error_body")}</p>
      <button type="button" onClick={() => window.location.reload()} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
        {tFor(undefined, "common.reload")}
      </button>
    </div>
  );
}

const app = (
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<RootCrash />}>
      <App />
    </Sentry.ErrorBoundary>
  </StrictMode>
);

// Only hydrate when the served HTML was prerendered for this exact URL. When a
// path has no prerendered file the server falls back to another route's HTML
// (already swapped for the boot loader by the inline script in index.html), and
// in dev there is no prerender at all — render from scratch in both cases.
const normalize = (p: string) => p.replace(/\/+$/, "") || "/";
const ssrPath = root.getAttribute("data-ssr-path");

if (ssrPath && normalize(ssrPath) === normalize(window.location.pathname)) {
  // Prerendered pages contain date-dependent content (today's BS date,
  // calendar grid, countdowns) that will mismatch when the user visits on a
  // different day than the build. React 19 recovers automatically; we silence
  // the console noise from those expected mismatches.
  hydrateRoot(root, app, {
    ...sentryRootErrorHandlers,
    onRecoverableError(error) {
      if (
        import.meta.env.DEV &&
        error instanceof Error &&
        !error.message.includes("418")
      ) {
        console.error(error);
      }
    },
  });
} else {
  root.innerHTML = "";
  createRoot(root, sentryRootErrorHandlers).render(app);
}
