import { useMemo } from "react";
import { RedPenCircle } from "@/components/ui/RedPenCircle";
import { cx } from "@/lib/cx";
import { MARKER_COUNT, markerVar } from "@/lib/markers";
import { seededRandom } from "@/lib/random";
import { sketchLoop } from "@/lib/sketch";
import { HOLD_MS } from "./timing";

/** Wide enough to show all round a fingertip, which is about 60px. */
const SIZE = 136;
const CENTER = SIZE / 2;

/**
 * The marker blot under one finger, or where it was, centered on (x, y) in the viewport. While
 * fingers gather, a pen ring draws itself round it as the hold runs down. No
 * `.chalk` grain: it's an SVG filter, too slow to redraw under moving fingers.
 */
export function FingerMark({
  slot,
  x,
  y,
  state,
  holdKey,
}: {
  slot: number;
  x: number;
  y: number;
  state: "waiting" | "holding" | "still" | "in" | "out" | "picked";
  /** Changes when the hold starts over, which redraws the ring. */
  holdKey: string;
}) {
  const ring = useMemo(() => sketchLoop(CENTER, CENTER, 61, 61, seededRandom(slot + 1)), [slot]);

  return (
    <div className="absolute top-0 left-0 size-0" style={{ transform: `translate(${x}px, ${y}px)` }}>
      <div
        className={cx(
          "absolute -translate-1/2 transition-[scale,opacity] duration-300 ease-out",
          state === "out" && "scale-50 opacity-0",
          state === "picked" && "z-10 scale-110",
        )}
      >
        <RedPenCircle active={state === "picked"} seed={`finger ${slot}`}>
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            width={SIZE}
            height={SIZE}
            className={cx("block", state === "in" && "finger-pulse")}
            aria-hidden
          >
            <ellipse cx={CENTER} cy={CENTER} rx={53} ry={50.5} transform={`rotate(${slot * 50} ${CENTER} ${CENTER})`} fill={markerVar(slot, MARKER_COUNT)} />
            {state !== "waiting" && (
              <path
                key={holdKey}
                d={ring}
                pathLength={1}
                fill="none"
                stroke="var(--ink)"
                strokeWidth={3}
                strokeLinecap="round"
                className={state === "holding" ? "finger-hold" : undefined}
                style={state === "holding" ? { animationDuration: `${HOLD_MS}ms` } : undefined}
              />
            )}
          </svg>
        </RedPenCircle>
      </div>
    </div>
  );
}
