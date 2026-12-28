import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";
import { SITE_URL } from "./lib/site";

const nextConfig: NextConfig = {
  // Plain files for GitHub Pages: no server, so no proxy, redirects or image optimizer.
  output: "export",
  // Project sites live under a path (zeikar.dev/whozzie).
  basePath: new URL(SITE_URL).pathname.replace(/\/$/, ""),
  // Writes en/index.html beside en/wheel/index.html, so /en/ is a page and not just a folder.
  trailingSlash: true,
  // app/global-not-found.tsx: the root layout sits under [locale], so unknown URLs need their own page.
  experimental: { globalNotFound: true },
};

const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);
