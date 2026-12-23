import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "engine/src/**/__tests__/**/*.test.ts",
      "rank/src/**/__tests__/**/*.test.ts",
      "src/**/__tests__/**/*.test.ts",
      "persist/src/**/__tests__/**/*.test.ts",
      "net/src/**/__tests__/**/*.test.ts",
    ],
  },
});
