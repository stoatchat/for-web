import { resolve } from "node:path";
import solidPlugin from "vite-plugin-solid";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "unit", include: ["**/*.test.ts"] } },
      {
        // component tests need Solid's compiler and a DOM
        plugins: [solidPlugin()],
        resolve: { alias: { "@revolt": resolve(__dirname, "components") } },
        test: {
          name: "components",
          include: ["**/*.test.tsx"],
          environment: "jsdom",
        },
      },
    ],
  },
});
