"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { PICKER_DOODLES } from "@/components/icons";
import { PickerLayout } from "@/components/picker/PickerLayout";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { cx } from "@/lib/cx";
import { shuffle } from "@/lib/random";
import { pickerHref } from "@/lib/site";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useTouchScreen } from "@/lib/use-touch-screen";
import { FingerMark } from "./FingerMark";
import { EMPTY_ROUND, MIN_FINGERS, draw, isOut, pickedFinger, rubOut, syncTouches } from "./round";
import { HOLD_MS, rubOutDelay } from "./timing";

const FingersDoodle = PICKER_DOODLES.fingers;

export function FingersPicker() {
  const t = useTranslations("fingers");
  const reducedMotion = useReducedMotion();
  const touchScreen = useTouchScreen();

  const [round, setRound] = useState(EMPTY_ROUND);
  // The device cancelled the touches; shown only if that ended the round, i.e. before the draw.
  const [lost, setLost] = useState(false);

  const surfaceRef = useRef<HTMLDivElement>(null);

  const { fingers, order, out } = round;
  const picked = pickedFinger(round);
  // The pad covers the screen while in use: more room for hands, and no links to press by accident.
  const open = fingers.length > 0;
  const enough = fingers.length >= MIN_FINGERS;
  const holdKey = fingers.map((finger) => finger.key).join();

  // Listened to directly, as React's touchstart listener is passive and can't preventDefault().
  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    const onTouch = (event: TouchEvent) => {
      // Keeps a long press from selecting text on the page or opening the magnifier.
      if (event.type === "touchstart" && event.cancelable) event.preventDefault();
      // Nothing inside the surface takes touches, so these are all the fingers on it,
      // which also clears any whose touchend never came.
      const touches = Array.from(event.targetTouches);
      setRound((current) => syncTouches(current, touches));
      setLost(event.type === "touchcancel");
    };
    const types = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
    for (const type of types) surface.addEventListener(type, onTouch, { passive: false });
    return () => {
      for (const type of types) surface.removeEventListener(type, onTouch);
    };
  }, [touchScreen]);

  // Everyone has held still long enough: fix the players and draw.
  useEffect(() => {
    if (order || !enough) return;
    const timer = setTimeout(() => {
      const shuffled = shuffle(holdKey.split(",").map(Number));
      setRound((current) => {
        const drawn = draw(current, shuffled);
        return reducedMotion ? rubOut(drawn, Infinity) : drawn;
      });
    }, HOLD_MS);
    return () => clearTimeout(timer);
  }, [order, enough, holdKey, reducedMotion]);

  // Then rub out one finger after another until the pick is left.
  const left = order ? order.length - out : 0;
  useEffect(() => {
    if (left < 2) return;
    const timer = setTimeout(() => setRound((current) => rubOut(current)), rubOutDelay(left));
    return () => clearTimeout(timer);
  }, [left]);

  const status = picked
    ? t("picked")
    : order
      ? t("drawing")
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
            {/* Everything over the surface lets touches through to it, bar the button. */}
            <div
              className={cx(
                "pointer-events-none absolute inset-0 flex flex-col items-center gap-5 px-8 py-[max(1.5rem,5dvh)] text-center",
                // In play it keeps to the top, clear of most hands; the verdict sits in whichever half the picked finger isn't.
                !open ? "justify-center" : picked && picked.y < window.innerHeight / 2 ? "justify-end" : "justify-start",
              )}
            >
              {!open && <FingersDoodle className="chalk size-24" />}
              <p aria-live="polite" className="max-w-md font-hand text-3xl/9 font-bold text-balance">
                {status}
              </p>
              {!open && !lost && <p className="max-w-sm text-ink-soft">{t("startHint")}</p>}
              {picked && (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => {
                    setRound(EMPTY_ROUND);
                    setLost(false);
                  }}
                  // Browsers send no click for a tap while another finger is still down.
                  onTouchEnd={(event) => {
                    // The touch turned into a scroll, not a tap.
                    if (!event.cancelable) return;
                    event.preventDefault();
                    event.currentTarget.click();
                  }}
                  className="pointer-events-auto"
                >
                  {t("again")}
                </Button>
              )}
            </div>
            <div className="pointer-events-none absolute inset-0">
              {fingers.map(({ key, slot, x, y }) => (
                <FingerMark
                  key={key}
                  slot={slot}
                  x={x}
                  y={y}
                  holdKey={holdKey}
                  state={
                    picked?.key === key ? "picked" : isOut(round, key) ? "out" : order ? "in" : enough ? "holding" : "waiting"
                  }
                />
              ))}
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
