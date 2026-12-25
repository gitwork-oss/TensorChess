import { defineConfig } from "vitest/config";

const coverageInclude = [
  "engine/src/**/*.ts",
  "rank/src/**/*.ts",
  "net/src/**/*.ts",
  "persist/src/**/*.ts",
  "src/**/*.ts",
  "scripts/lanAddresses.ts",
];

const coverageExclude = [
  "**/__tests__/**",
  "**/*.test.ts",
  "engine/src/types.ts",
  "engine/src/copy/index.ts",
  "rank/src/types.ts",
  "persist/src/types.ts",
  "src/match/types.ts",
  // Three.js / boot shell: target browser e2e, not unit coverage.
  "src/main.ts",
  "src/board.ts",
  "src/pieces.ts",
  "src/godMoves.ts",
  "src/ambience.ts",
];

export default defineConfig({
  test: {
    environment: "happy-dom",
    include: [
      "engine/src/**/__tests__/**/*.test.ts",
      "rank/src/**/__tests__/**/*.test.ts",
      "src/**/__tests__/**/*.test.ts",
      "persist/src/**/__tests__/**/*.test.ts",
      "net/src/**/__tests__/**/*.test.ts",
      "scripts/**/__tests__/**/*.test.ts",
      "src/e2e/**/__tests__/**/*.e2e.test.ts",
    ],
    coverage: {
      provider: "v8",
      include: coverageInclude,
      exclude: coverageExclude,
      thresholds: {
        lines: 95,
        statements: 95,
        functions: 97,
        branches: 89,
      },
    },
  },
});