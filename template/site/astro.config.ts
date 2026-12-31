import { defineConfig } from "astro/config";
import { siteConfig } from "./src/site.config";

// Fully static output, no adapter. The default locale lives at `/`, any other
// one under `/<locale>/`.
export default defineConfig({
  output: "static",
  i18n: {
    defaultLocale: siteConfig.defaultLocale,
    locales: siteConfig.locales,
    routing: { prefixDefaultLocale: false },
  },
});
