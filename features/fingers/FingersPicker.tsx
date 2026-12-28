"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { PICKER_DOODLES } from "@/components/icons";
import { PickerLayout } from "@/components/picker/PickerLayout";
import { Button, type ButtonProps } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { cx } from "@/lib/cx";
import { randomInt } from "@/lib/random";
import { pickerHref } from "@/lib/site";
import { useTouchScreen } from "@/lib/use-touch-screen";
import { FingerMark } from "./FingerMark";
import { EMPTY_ROUND, MIN_FINGERS, draw, touch } from "./round";
import { FULL_NOTE_MS, HOLD_MS } from "./timing";

const FingersDoodle = PICKER_DOODLES.fingers;

export function FingersPicker() {
  const t = useTranslations("fingers");
  const touchScreen = useTouchScreen();

  const [round, setRound] = useState(EMPTY_ROUND);
  // The device cancelled the touches; shown only if that ended the round, i.e. before the draw.
  const [lost, setLost] = useState(false);

  const surfaceRef = useRef<HTMLDivElement>(null);

  const { fingers, prints, refused } = round;
  const picked = fingers.find((finger) => finger.key === round.picked);
  // The pad covers the screen while in use: more room for hands, and no links to press by accident.
  const open = fingers.length > 0;
  const printing = prints && !picked;
  const enough = fingers.length >= MIN_FINGERS;
  const holdKey = fingers.map((finger) => finger.key).join();

  // Listened to directly, as React's touchstart listener is passive and can't preventDefault().
  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    const onTouch = (event: TouchEvent) => {
      const { type } = event;
      // Keeps a long press from selecting text on the page or opening the magnifier.
      if (type === "touchstart" && event.cancelable) event.preventDefault();
      // Nothing inside the surface takes touches, so targetTouches are all the fingers on
      // it, which also clears any whose touchend never came.
      const touches = Array.from(event.targetTouches);
      const changed = Array.from(event.changedTouches);
      setRound((current) => touch(current, { type, touches, changed }));
      setLost(type === "touchcancel");
    };
    const types = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
    for (const type of types) surface.addEventListener(type, onTouch, { passive: false });
    return () => {
      for (const type of types) surface.removeEventListener(type, onTouch);
    };
  }, [touchScreen]);

  function start() {
    const { key } = fingers[randomInt(fingers.length)];
    setRound((current) => draw(current, key));
  }

  // Everyone has held still long enough.
  const startHeld = useEffectEvent(start);
  useEffect(() => {
    if (picked || prints || !enough) return;
    const timer = setTimeout(startHeld, HOLD_MS);
    return () => clearTimeout(timer);
  }, [picked, prints, enough, holdKey]);

  useEffect(() => {
    if (!refused) return;
    const timer = setTimeout(() => setRound((current) => ({ ...current, refused: false })), FULL_NOTE_MS);
    return () => clearTimeout(timer);
  }, [refused]);

  function reset() {
    setRound(EMPTY_ROUND);
    setLost(false);
  }

  const status = picked
    ? t("picked")
    : refused
      ? t("full")
      : prints
        ? t("prints")
        : enough
          ? t("hold")
          : open
            ? t("oneMore")
            : lost
              ? t("lost")
              : t("start");

  return (
    <PickerLayout picker="fingers">
      {touchScreen ? (
        // Holds the pad's place on the page while the pad covers the screen. It stops short of
        // the bottom of a phone, as a swipe that starts on the pad doesn't scroll.
        <div className="h-[max(20rem,45dvh)]">
          <div
            className={cx(
              "bg-card select-none [-webkit-touch-callout:none]",
              open ? "fixed inset-0 z-50 overflow-hidden" : "sketch relative size-full border-2 border-ink",
            )}
          >
            <div ref={surfaceRef} className="absolute inset-0 touch-none" />
            {/* Everything over the surface lets touches through to it, bar the buttons. */}
            <div className="pointer-events-none absolute inset-0">
              {fingers.map(({ key, slot, x, y }) => (
                <FingerMark
                  key={key}
                  slot={slot}
                  x={x}
                  y={y}
                  holdKey={holdKey}
                  state={
                    picked
                      ? picked.key === key
                        ? "picked"
                        : "out"
                      : prints
                        ? "still"
                        : enough
                          ? "holding"
                          : "waiting"
                  }
                />
              ))}
            </div>
            <div
              className={cx(
                "pointer-events-none absolute inset-0 flex flex-col items-center gap-5 px-8 py-[max(1.5rem,5dvh)] text-center",
                // While prints gather, the buttons keep to the middle, as hands reach in from the edges. In play the
                // status keeps to the top; after the draw, the button sits in whichever half the picked finger isn't.
                !open || printing
                  ? "justify-center"
                  : picked && picked.y < window.innerHeight / 2
                    ? "justify-end"
                    : "justify-start",
              )}
            >
              {!open && <FingersDoodle className="chalk size-24" />}
              <p
                aria-live="polite"
                className={cx(
                  // The red circle says it all to anyone who can see it.
                  picked ? "sr-only" : "sketch-sm bg-card/85 px-3 font-hand font-bold text-balance",
                  // Always two lines high, so the buttons don't move when the shorter "full" note shows.
                  printing ? "min-h-[2lh] max-w-72 content-center text-2xl/8 whitespace-pre-line" : "max-w-md text-3xl/9",
                )}
              >
                {status}
              </p>
              {!open && !lost && <p className="max-w-sm text-ink-soft">{t("startHint")}</p>}
              {picked && (
                <div className="finger-again">
                  <PadButton onPress={reset}>{t("again")}</PadButton>
                </div>
              )}
              {printing && (
                <div className="flex flex-col gap-3">
                  <PadButton size="md" onPress={start}>{t("begin", { count: fingers.length })}</PadButton>
                  <PadButton size="md" variant="secondary" onPress={reset}>
                    {t("startOver")}
                  </PadButton>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="sketch flex flex-col items-center gap-5 border-2 border-dashed border-ink/40 px-8 py-16 text-center">
          <FingersDoodle className="chalk size-32 opacity-50" />
          <p className="max-w-md text-lg text-ink-soft">
            {t.rich("needTouch", {
              wheel: (chunks) => (
                <Link href={pickerHref("wheel")} className="font-bold text-ink underline underline-offset-4">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </div>
      )}
    </PickerLayout>
  );
}

/** A button on the open pad, which works while others still have a finger down. */
function PadButton({
  onPress,
  variant = "primary",
  size = "lg",
  children,
}: Pick<ButtonProps, "variant" | "size"> & {
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      variant={variant}
      size={size}
      onClick={onPress}
      // Browsers send no click for a tap while another finger is still down.
      onTouchEnd={(event) => {
        // The touch turned into a scroll, not a tap.
        if (!event.cancelable) return;
        event.preventDefault();
        event.currentTarget.click();
      }}
      className="pointer-events-auto"
    >
      {children}
    </Button>
  );
}
