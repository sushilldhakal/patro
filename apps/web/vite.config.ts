import { defineConfig, loadEnv, type Plugin } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { sentryVitePlugin } from "@sentry/vite-plugin"
import path from "path"
import { spawnSync } from "node:child_process"

function manualChunkId(id: string): string | undefined {
  if (id.includes("samvatsara-table")) return "samvatsara-data"
  if (id.includes("/bs-calendar-data/")) return "bs-calendar-data"
  if (id.includes("/packages/i18n/src/web/ne.json")) return "i18n-ne"

  if (!id.includes("node_modules")) return

  if (id.includes("@tanstack/react-table")) return "table"
  if (id.includes("react-day-picker") || id.includes("date-fns")) {
    return "calendar-picker"
  }
  if (id.includes("@tanstack/react-router")) return "router"
  if (id.includes("@tanstack/react-query")) return "query"
  if (id.includes("lucide-react")) return "icons"
  if (
    id.includes("@base-ui") ||
    id.includes("radix-ui") ||
    id.includes("class-variance-authority") ||
    id.includes("clsx") ||
    id.includes("tailwind-merge")
  ) {
    return "ui"
  }
  if (id.includes("react-dom") || id.includes("/react/")) return "react"
}

/**
 * Regenerate ne.json / en.json whenever the bilingual catalogue changes, so
 * editing a string in packages/i18n/src/strings.ts hot-reloads like any other source
 * file. Runs as a subprocess because the script reads strings.ts through a
 * fresh module graph — an in-process import would serve a cached copy.
 */
function i18nBundles(): Plugin {
  const i18nPackage = path.resolve(__dirname, "../../packages/i18n")
  const catalogue = path.join(i18nPackage, "src/strings.ts")
  return {
    name: "i18n-bundles",
    apply: "serve",
    configureServer(server) {
      server.watcher.add(catalogue)
      server.watcher.on("change", (file) => {
        if (path.resolve(file) !== catalogue) return
        const result = spawnSync("npx", ["tsx", "scripts/generate.ts"], {
          cwd: i18nPackage,
          encoding: "utf8",
        })
        if (result.status !== 0) {
          server.config.logger.error(
            `[i18n] ${result.stderr?.trim() || "failed to regenerate language bundles"}`,
          )
        }
      })
    },
  }
}

/**
 * @react-three/fiber 9 still does `new THREE.Clock()` when Canvas mounts.
 * three r183+ warns on that constructor. Swap in our Timer-backed Clock
 * façade so the console stays quiet until fiber v10 drops Clock.
 */
function rewriteFiberClock(code: string) {
  if (
    !code.includes("new THREE.Clock()") &&
    !code.includes("new THREE__namespace.Clock()")
  ) {
    return null
  }
  const timerClock = JSON.stringify(
    path.resolve(__dirname, "./src/lib/sky3d/timer-clock.ts"),
  )
  return `import { TimerClock as __R3FTimerClock } from ${timerClock};\n${code
    .replaceAll("new THREE.Clock()", "new __R3FTimerClock()")
    .replaceAll("new THREE__namespace.Clock()", "new __R3FTimerClock()")}`
}

function r3fTimerClock(): Plugin {
  return {
    name: "r3f-timer-clock",
    enforce: "pre",
    transform(code, id) {
      const file = id.split("?")[0].replace(/\\/g, "/")
      if (!file.includes("/node_modules/@react-three/fiber/")) return
      if (file.includes(".cjs")) return
      const next = rewriteFiberClock(code)
      return next ? { code: next, map: null } : undefined
    },
  }
}

function injectGaSnippet(measurementId: string | undefined): Plugin {
  return {
    name: "inject-ga-snippet",
    transformIndexHtml(html) {
      if (!measurementId || !/^G-[A-Z0-9]+$/i.test(measurementId)) {
        return html.replace(/\s*<!-- @ga-snippet -->\s*/, "\n")
      }

      const snippet = `<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=${measurementId}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', '${measurementId}', { send_page_view: false });
</script>`

      return html.replace("<!-- @ga-snippet -->", snippet)
    },
  }
}

export default defineConfig(({ mode, isSsrBuild }) => {
  const env = loadEnv(mode, process.cwd(), "")
  const gaId = env.VITE_GA_MEASUREMENT_ID
  /* Sentry source maps: uploaded when the deploy supplies a token, then deleted from the
     output so the site never serves them. Without a token the build is unchanged. */
  const sentryOrg = env.SENTRY_ORG || "nagosi"
  const sentryProject = env.SENTRY_PROJECT || "patro-web"
  const sentryUpload = !isSsrBuild && Boolean(env.SENTRY_AUTH_TOKEN)

  return {
    base: "/",
    plugins: [
      react(),
      tailwindcss(),
      i18nBundles(),
      r3fTimerClock(),
      ...(isSsrBuild ? [] : [injectGaSnippet(gaId)]),
      ...(sentryUpload
        ? [
            sentryVitePlugin({
              org: sentryOrg,
              project: sentryProject,
              authToken: env.SENTRY_AUTH_TOKEN,
              sourcemaps: { filesToDeleteAfterUpload: ["./dist/**/*.map"] },
              telemetry: false,
            }),
          ]
        : []),
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
      // npm installs @sentry/core twice (here and under the hoisted browser-utils),
      // the same version both times; without this the bundle carried both (~60 KB).
      dedupe: ["@sentry/core"],
    },
    ssr: {
      noExternal: [
        "@tanstack/react-router",
        "@tanstack/react-query",
        "@tanstack/history",
        // Workspace packages ship TypeScript source, so SSR must bundle them.
        /^@vedic-patro\//,
      ],
    },
    optimizeDeps: {
      rolldownOptions: {
        plugins: [
          {
            name: "r3f-timer-clock",
            transform(code: string, id: string) {
              const file = id.split("?")[0].replace(/\\/g, "/")
              if (!file.includes("/node_modules/@react-three/fiber/")) return
              if (file.includes(".cjs")) return
              const next = rewriteFiberClock(code)
              return next ? { code: next, map: null } : undefined
            },
          },
        ],
      },
    },
    // In dev, mirror the production nginx setup: forward "/api/*" to the local
    // Rust server with the prefix stripped, so the app is same-origin here too. 127.0.0.1, not localhost:
    // another project listening on IPv6 port 8000 would answer for localhost.
    server: {
      proxy: {
        "/api": {
          target: process.env.VITE_DEV_API_TARGET ?? "http://127.0.0.1:8000",
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/api/, ""),
        },
      },
    },
    // The calendar worker loads engine parts on demand (dynamic imports), which needs ES workers.
    worker: { format: "es" },
    build: {
      sourcemap: sentryUpload ? "hidden" : false,
      rollupOptions: {
        output: {
          manualChunks: manualChunkId,
        },
      },
    },
  }
})
