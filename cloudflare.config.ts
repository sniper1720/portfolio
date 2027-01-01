import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker/index.js" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "djaleloukid-portfolio",
    compatibilityDate: "2026-12-23",
    entrypoint,
    workersDev: false,
    previewUrls: false,
    assets: {
      notFoundHandling: "404-page",
      runWorkerFirst: [
        "/*",
        "!/_astro/*",
        "!/assets/*",
        "!/main.js",
        "!/theme-init.js",
      ],
    },
    env: {
      ASSETS: bindings.assets(),
    },
  },
});
