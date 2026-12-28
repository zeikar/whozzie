/**
 * One round of Fingers: who has a finger on the screen, and after the draw, whose
 * was picked. Every function returns a new Round (or the same one when
 * nothing changes), so the picker can hold it in plain React state.
 */

/** Fewest fingers worth drawing between. */
export const MIN_FINGERS = 2;
/**
 * Most players once fingers leave prints: past this there's no room round a phone.
 * Held fingers have no limit but the device's.
 */
export const MAX_PRINTS = 8;
/**
 * An iPhone follows five touches and cancels them all when a sixth lands. A cancel with
 * at least this many down therefore means the group is too big to hold, not a stray gesture.
 */
const PRINTS_FROM = 5;
/** A press this close to a print, in px, is the same finger coming back. */
const SAME_SPOT = 48;

/** The parts of a DOM Touch a round needs. */
export type TouchPoint = Pick<Touch, "identifier" | "clientX" | "clientY">;

export type Finger = {
  /** Unique within the round; browsers hand a lifted finger's touch identifier to the next one. */
  key: number;
  /** The Touch.identifier it's followed by, or null for a print or once it lifted after the draw. */
  touch: number | null;
  /** Position in the marker palette: the lowest one free when the finger landed. */
  slot: number;
  /** Where it is (or last was) in the viewport, in px. */
  x: number;
  y: number;
};

export type Round = {
  fingers: readonly Finger[];
  /** Fingers have left prints (marks that stay once they lift), so nobody holds: others press to add theirs, and a button starts the draw. */
  prints: boolean;
  /** Someone just pressed for a print with no room left. */
  refused: boolean;
  /** Key of the picked finger. Null until the draw, while fingers can still come and go. */
  picked: number | null;
  nextKey: number;
};

export const EMPTY_ROUND: Round = { fingers: [], prints: false, refused: false, picked: null, nextKey: 0 };

/** The parts of a TouchEvent a round needs. */
export type TouchChange = {
  type: string;
  /** Every touch now on the pad. */
  touches: readonly TouchPoint[];
  /** The touches this event is about. */
  changed: readonly TouchPoint[];
};

/**
 * Takes in a touch event. Before the draw, fingers join and leave freely. If the
 * device can't follow them all, their prints stand in for them.
 */
export function touch(round: Round, { type, touches, changed }: TouchChange): Round {
  if (round.picked !== null) return follow(round, touches);
  if (round.prints) return type === "touchstart" ? addPrints(round, changed) : round;
  if (type === "touchcancel" && round.fingers.length >= PRINTS_FROM) {
    return { ...round, prints: true, fingers: round.fingers.map((finger) => ({ ...finger, touch: null })) };
  }

  const staying = round.fingers.filter((finger) => touches.some((touch) => touch.identifier === finger.touch));
  const kept = follow({ ...round, fingers: staying }, touches);
  const arriving = touches.filter((touch) => !kept.fingers.some((finger) => finger.touch === touch.identifier));
  return arriving.reduce((current, touch) => join(current, touch, touch.identifier), kept);
}

/**
 * Moves each finger with its touch. One whose touch is gone keeps its last spot, so
 * the picked mark is still there once everyone lets go.
 */
function follow(round: Round, touches: readonly TouchPoint[]): Round {
  return {
    ...round,
    fingers: round.fingers.map((finger) => {
      const touch = touches.find((touch) => touch.identifier === finger.touch);
      return touch ? { ...finger, x: touch.clientX, y: touch.clientY } : { ...finger, touch: null };
    }),
  };
}

function join(round: Round, { clientX, clientY }: TouchPoint, touch: number | null): Round {
  const { fingers, nextKey } = round;
  let slot = 0;
  while (fingers.some((finger) => finger.slot === slot)) slot++;
  return {
    ...round,
    fingers: [...fingers, { key: nextKey, touch, slot, x: clientX, y: clientY }],
    nextKey: nextKey + 1,
  };
}

/** Pressing a print again changes nothing: people do, to check that it took. */
function addPrints(round: Round, presses: readonly TouchPoint[]): Round {
  return presses.reduce((current, press) => {
    const again = current.fingers.some(({ x, y }) => Math.hypot(x - press.clientX, y - press.clientY) < SAME_SPOT);
    if (again) return current;
    return current.fingers.length < MAX_PRINTS ? join(current, press, null) : { ...current, refused: true };
  }, round);
}

/** Picks the finger with this key. Ignored if it's gone, or there are too few to draw between. */
export function draw(round: Round, key: number): Round {
  const { fingers, picked } = round;
  if (picked !== null || fingers.length < MIN_FINGERS || !fingers.some((finger) => finger.key === key)) return round;
  return { ...round, picked: key };
}
