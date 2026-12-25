import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "happy-dom",
    include: ["src/e2e/**/__tests__/**/*.e2e.test.ts"],
    testTimeout: 60_000,
  },
});