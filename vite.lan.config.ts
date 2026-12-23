import { defineConfig, mergeConfig } from "vite";
import base from "./vite.config.ts";
import { lanRelayPlugin } from "./scripts/lanRelayPlugin.ts";

export default mergeConfig(
  base,
  defineConfig({
    plugins: [lanRelayPlugin()],
    server: {
      host: true,
      port: 8787,
      strictPort: true,
    },
  }),
);
