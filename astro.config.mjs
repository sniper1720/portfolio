import { defineConfig } from "astro/config";

import cloudflare from "@astrojs/cloudflare";

// worker/index.js sets the CSP response header; Astro's meta CSP cannot carry
// the nonce Cloudflare's injected Bot Fight Mode script needs.
export default defineConfig({
  site: "https://www.djaleloukid.com",
  // Every page is prerendered. Server output is required so the adapter bundles
  // the Worker that sets the CSP header for Cloudflare's injected scripts.
  output: "server",
  session: false,
  trailingSlash: "always",

  // Markdown syntax highlighting would emit inline styles that the CSP blocks.
  markdown: {
    syntaxHighlight: false,
  },

  adapter: cloudflare({ imageService: "compile" }),
});
