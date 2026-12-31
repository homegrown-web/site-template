import config from "./site.config.json" with { type: "json" };

interface SiteConfig {
  /** The site's name, as visitors read it. */
  name: string;
  /** Locale of the pages at `/`. */
  defaultLocale: string;
  locales: string[];
}

/** Facts about this site; the values live in site.config.json. */
export const siteConfig: SiteConfig = config;
