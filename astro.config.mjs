import { defineConfig } from "astro/config";
import preact from "@astrojs/preact";
import tailwind from "@astrojs/tailwind";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://browserqr.online",
  integrations: [preact(), tailwind(), sitemap()],
  output: "static",
});
