import "./globals.css";
import { routing } from "@/i18n/routing";
import LocaleLayout from "./[locale]/layout";
import LocaleNotFound from "./[locale]/not-found";

// Rendered as a component here, the layout doesn't apply its route exports.
export { viewport } from "./[locale]/layout";

// Exported as 404.html, the one file GitHub Pages serves for every unknown URL, so it's
// in the default locale whatever the URL.
// From an exported 404 the client router changes the URL but not the page, so links here
// skip it and load the page they point to.
const PLAIN_LINKS = `addEventListener("click", (e) => { if (e.target.closest("a")) e.stopPropagation(); }, true);`;

export default function GlobalNotFound() {
  return (
    <LocaleLayout params={Promise.resolve({ locale: routing.defaultLocale })}>
      <script dangerouslySetInnerHTML={{ __html: PLAIN_LINKS }} />
      <LocaleNotFound />
    </LocaleLayout>
  );
}
