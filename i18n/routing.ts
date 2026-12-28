import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ko"],
  defaultLocale: "en",
  // Bare URLs would need a server to rewrite them; app/page.tsx sends the bare root on.
  localePrefix: "always",
});
