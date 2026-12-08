import { lingui as linguiSolidPlugin } from "@lingui/vite-plugin";
import devtools from "@solid-devtools/transform";
import legacy from "@vitejs/plugin-legacy";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { build, defineConfig } from "vite";
import babelMacrosPlugin from "vite-plugin-babel-macros";
import Inspect from "vite-plugin-inspect";
import { VitePWA } from "vite-plugin-pwa";
import solidPlugin from "vite-plugin-solid";
import solidSvg from "vite-plugin-solid-svg";

import codegenPlugin from "./codegen.plugin";
import { addFontPreload } from "./fontpreload.plugin";

const base = process.env.BASE_PATH ?? "/";
const pwaScope = process.env.PWA_SCOPE || base;

const resolves = {
  alias: {
    "styled-system": resolve(__dirname, "styled-system"),
    ...readdirSync(resolve(__dirname, "components")).reduce(
      (p, f) => ({
        ...p,
        [`@revolt/${f}`]: resolve(__dirname, "components", f),
      }),
      {},
    ),
    "@stoat/lib": resolve(__dirname, "src/lib"),
  },
};

function buildPushWorker() {
  return {
    name: "build-pw",
    async closeBundle() {
      await build({
        configFile: false,
        build: {
          emptyOutDir: false,
          lib: {
            entry: resolve(__dirname, "src/pushWorker.ts"),
            formats: ["iife"],
            name: "pushWorker",
            fileName: () => "pushWorker.js",
          },
          rollupOptions: {
            output: {
              inlineDynamicImports: true,
            },
          },
        },
        resolve: resolves,
      });
    },
  };
}

export default defineConfig({
  base,
  plugins: [
    Inspect(),
    devtools(),
    codegenPlugin(),
    babelMacrosPlugin(),
    solidPlugin({
      babel: {
        plugins: ["@lingui/babel-plugin-lingui-macro"],
      },
    }),
    linguiSolidPlugin(),
    solidSvg({
      defaultAsComponent: false,
    }),
    addFontPreload(),
    legacy({
      // Chrome, Edge and Firefox are set by Uint8Array.prototype.toBase64.
      // Safari stays at 17 on purpose: iPad 6 and similar devices can't update past iPadOS 17
      modernTargets: [
        "chrome >= 140",
        "edge >= 140",
        "firefox >= 133",
        "safari >= 17",
        "ios_saf >= 17",
      ],
      modernPolyfills: true,
      renderLegacyChunks: false,
    }),
    VitePWA({
      srcDir: "src",
      registerType: "prompt",
      filename: "serviceWorker.ts",
      strategies: "injectManifest",
      injectManifest: {
        maximumFileSizeToCacheInBytes: 8000000,
        globPatterns: ["**/*.{js,css,html}", "**/material-symbols-*.woff2"],
      },
      devOptions: {
        enabled: true,
        type: "module",
      },
      manifest: {
        name: "Stoat",
        short_name: "Stoat",
        description: "User-first open source chat platform.",
        categories: ["communication", "chat", "messaging"],
        start_url: base,
        scope: pwaScope,
        display_override: ["window-controls-overlay"],
        display: "standalone",
        background_color: "#191919",
        theme_color: "#191919",
        icons: [
          {
            src: `${base}assets/web/android-chrome-192x192.png`,
            type: "image/png",
            sizes: "192x192",
          },
          {
            src: `${base}assets/web/android-chrome-512x512.png`,
            type: "image/png",
            sizes: "512x512",
          },
          {
            src: `${base}assets/web/monochrome.svg`,
            type: "image/svg+xml",
            sizes: "48x48 72x72 96x96 128x128 256x256",
            purpose: "monochrome",
          },
          {
            src: `${base}assets/web/masking-512x512.png`,
            type: "image/png",
            sizes: "512x512",
            purpose: "maskable",
          },
        ],
        // TODO: take advantage of shortcuts
      },
    }),
    buildPushWorker(),
  ],
  build: {
    target: "esnext",
    cssTarget: "esnext",
    rollupOptions: {
      external: ["hast"],
      output: {
        manualChunks: {
          markdown: [
            "lowlight",
            "rehype-highlight",
            "rehype-katex",
            "remark-breaks",
            "remark-gfm",
            "remark-math",
            "remark-parse",
            "remark-rehype",
            "vfile",
          ],
        },
      },
    },
    sourcemap: true,
  },
  optimizeDeps: {
    exclude: ["hast"],
  },
  resolve: resolves,
});
