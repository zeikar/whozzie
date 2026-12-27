import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PickerNotes } from "@/components/picker/PickerNotes";
import { FingersPicker } from "@/features/fingers/FingersPicker";
import { localeFrom } from "@/i18n/locale";
import { buildMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[locale]/fingers">): Promise<Metadata> {
  return buildMetadata(await localeFrom(params), "fingers", "/fingers");
}

export default async function FingersPage({ params }: PageProps<"/[locale]/fingers">) {
  setRequestLocale(await localeFrom(params));
  return (
    <>
      <FingersPicker />
      <PickerNotes picker="fingers" />
    </>
  );
}
