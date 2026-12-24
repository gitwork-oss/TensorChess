import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["engine/src/**/__tests__/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["engine/src/**/*.ts"],
      exclude: [
        "**/__tests__/**",
        "**/*.test.ts",
        "engine/src/types.ts",
        "engine/src/copy/index.ts",
      ],
      thresholds: {
        lines: 100,
        statements: 100,
        functions: 100,
        branches: 100,
      },
    },
  },
});