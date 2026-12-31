import { defineConfig } from "vitest/config";

// Unit tests in Node, next to the code they cover.
export default defineConfig({
  test: {
    projects: [
      { test: { name: "site", root: "site", include: ["src/**/*.test.ts"] } },
      { test: { name: "scripts", root: "scripts", include: ["**/*.test.ts"] } },
    ],
    coverage: {
      provider: "v8",
      include: ["site/src/**/*.ts", "scripts/**/*.mjs"],
      exclude: ["**/*.test.ts", "**/*.d.ts"],
      reporter: ["text-summary", "cobertura"],
      reportsDirectory: "coverage",
    },
  },
});
