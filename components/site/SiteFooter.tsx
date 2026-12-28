import { SITE_NAME } from "@/lib/site";

// Every project on zeikar.dev ends with this link to the lab, worded the same in any language.
export function SiteFooter() {
  return (
    <footer className="mt-auto pt-20 pb-8 text-sm text-ink-faint">
      © {SITE_NAME} ·{" "}
      <span lang="en">
        Made by{" "}
        <a href="https://zeikar.dev/" className="underline underline-offset-4 hover:text-ink">
          Singular Gadget Lab
        </a>
      </span>
    </footer>
  );
}
