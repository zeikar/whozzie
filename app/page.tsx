import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/metadata";
import { SITE_URL } from "@/lib/site";

// Link previews don't run the script below, so a shared bare URL shows the English home's card.
// The card still links here, so whoever opens it gets their own language.
export async function generateMetadata(): Promise<Metadata> {
  const home = await buildMetadata(routing.defaultLocale, "home", "/");
  return { ...home, openGraph: { ...home.openGraph, url: `${SITE_URL}/` } };
}

// There's no server to pick a language, so the bare URL does it in the browser: the one last
// chosen with the language switch (next-intl's cookie), else the first the browser lists that we have.
const PICK_LOCALE = `
var locales = ${JSON.stringify(routing.locales)};
var chosen = (document.cookie.match(/(?:^|; )NEXT_LOCALE=([^;]+)/) || [])[1];
var wanted = [chosen].concat(navigator.languages.map(function (l) { return l.split("-")[0]; }));
var locale = wanted.find(function (l) { return locales.includes(l); }) || "${routing.defaultLocale}";
location.replace(locale + "/" + location.search);
`;

export default function RootPage() {
  return (
    <html lang={routing.defaultLocale}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: PICK_LOCALE }} />
        <noscript>
          <a href="en/">English</a> <a href="ko/">한국어</a>
        </noscript>
      </body>
    </html>
  );
}
