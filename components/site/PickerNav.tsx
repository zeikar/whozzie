"use client";

import { useTranslations } from "next-intl";
import { PICKER_DOODLES } from "@/components/icons";
import { Link, usePathname } from "@/i18n/navigation";
import { cx } from "@/lib/cx";
import { PICKER_IDS, pickerHref } from "@/lib/site";

export function PickerNav({ className }: { className?: string }) {
  const t = useTranslations();
  const pathname = usePathname();

  return (
    <nav aria-label={t("site.pickers")} className={className}>
      <ul className="flex gap-2 sm:gap-3">
        {PICKER_IDS.map((id) => {
          const href = pickerHref(id);
          // The pathname ends in a slash (trailingSlash in next.config.ts); hrefs here don't.
          const active = pathname === `${href}/`;
          const Doodle = PICKER_DOODLES[id];
          return (
            <li key={id}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                // Phones scroll the nav sideways, which would clip a focus ring drawn outside the link.
                className="group flex h-11 items-center gap-1.5 px-1.5 whitespace-nowrap max-sm:focus-visible:outline-offset-[-3px]"
              >
                {/* No room for it beside every name on a phone; the home page has it there. */}
                <Doodle className="chalk size-7 shrink-0 transition-transform group-hover:-rotate-8 max-sm:hidden" />
                <span
                  className={cx(
                    "font-hand text-xl font-bold sm:text-2xl",
                    active ? "highlighter current-mark text-ink" : "text-ink-soft group-hover:text-ink",
                  )}
                >
                  {t(`${id}.name`)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
