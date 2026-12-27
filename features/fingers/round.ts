/**
 * One round of Fingers: who has a finger on the screen, and after the draw, who
 * has been rubbed out. Every function returns a new Round (or the same one when
 * nothing changes), so the picker can hold it in plain React state.
 */

/** Fewest fingers worth drawing between. */
export const MIN_FINGERS = 2;

/** The parts of a DOM Touch a round needs. */
export type TouchPoint = Pick<Touch, "identifier" | "clientX" | "clientY">;

export type Finger = {
  /** Unique within the round; browsers hand a lifted finger's touch identifier to the next one. */
  key: number;
  /** The Touch.identifier it's followed by, or null once it lifted after the draw. */
  touch: number | null;
  /** Position in the marker palette: the lowest one free when the finger landed. */
  slot: number;
  /** Where it is (or last was) in the viewport, in px. */
  x: number;
  y: number;
};

export type Round = {
  fingers: readonly Finger[];
  /**
   * Finger keys in the order they're rubbed out, ending with the pick. Null until
   * the draw, while fingers can still come and go.
   */
  order: readonly number[] | null;
  /** How many of `order` are rubbed out so far. */
  out: number;
  nextKey: number;
};

export const EMPTY_ROUND: Round = { fingers: [], order: null, out: 0, nextKey: 0 };

/** The picked finger, once every other one is rubbed out. */
export function pickedFinger({ fingers, order, out }: Round): Finger | null {
  if (!order || out < order.length - 1) return null;
  return fingers.find((finger) => finger.key === order[order.length - 1]) ?? null;
}

export const isOut = ({ order, out }: Round, key: number) => order !== null && order.indexOf(key) < out;

/**
 * Brings the round in line with every touch now on the pad. Before the draw,
 * fingers join and leave freely. After it the players are fixed: a finger that
 * lifts keeps its last spot, so letting go doesn't get anyone out of the draw,
 * and new touches are ignored.
 */
export function syncTouches(round: Round, touches: readonly TouchPoint[]): Round {
  const touchOf = (finger: Finger) => touches.find((touch) => touch.identifier === finger.touch);

  if (round.order) {
    return {
      ...round,
      fingers: round.fingers.map((finger) => {
        const touch = touchOf(finger);
        return touch ? { ...finger, x: touch.clientX, y: touch.clientY } : { ...finger, touch: null };
      }),
    };
  }

  const fingers: Finger[] = [];
  for (const finger of round.fingers) {
    const touch = touchOf(finger);
    if (touch) fingers.push({ ...finger, x: touch.clientX, y: touch.clientY });
  }
  let { nextKey } = round;
  for (const { identifier, clientX, clientY } of touches) {
    if (fingers.some((finger) => finger.touch === identifier)) continue;
    let slot = 0;
    while (fingers.some((finger) => finger.slot === slot)) slot++;
    fingers.push({ key: nextKey++, touch: identifier, slot, x: clientX, y: clientY });
  }
  return { ...round, fingers, nextKey };
}

/**
 * Fixes the players and the order they're rubbed out in: a shuffle of the finger
 * keys. Ignored if the fingers changed since the shuffle, or are too few.
 */
export function draw(round: Round, order: readonly number[]): Round {
  const { fingers } = round;
  if (round.order || fingers.length < MIN_FINGERS || order.length !== fingers.length) return round;
  if (!fingers.every((finger) => order.includes(finger.key))) return round;
  return { ...round, order };
}

/** Rubs out the next `count` fingers; the pick always stays. */
export function rubOut(round: Round, count = 1): Round {
  if (!round.order) return round;
  const out = Math.min(round.out + count, round.order.length - 1);
  return out === round.out ? round : { ...round, out };
}
