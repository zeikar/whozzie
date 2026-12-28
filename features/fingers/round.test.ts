import { describe, expect, it } from "vitest";
import { shuffle } from "@/lib/random";
import { EMPTY_ROUND, MAX_PRINTS, draw, isOut, pickedFinger, rubOut, touch, type Round, type TouchPoint } from "./round";

const at = (identifier: number, clientX = identifier * 100, clientY = 50): TouchPoint => ({
  identifier,
  clientX,
  clientY,
});
const keys = (round: Round) => round.fingers.map((finger) => finger.key);
const slots = (round: Round) => round.fingers.map((finger) => finger.slot);
/** The round after an event that leaves `touches` on the pad. */
const sync = (round: Round, touches: TouchPoint[], type = "touchstart", changed: TouchPoint[] = []) =>
  touch(round, { type, touches, changed });
const landed = (...ids: number[]) => sync(EMPTY_ROUND, ids.map((id) => at(id)));

describe("before the draw", () => {
  it("adds fingers as they land and follows them as they move", () => {
    const round = sync(landed(0), [at(0, 12, 34), at(1)]);
    expect(round.fingers).toEqual([
      { key: 0, touch: 0, slot: 0, x: 12, y: 34 },
      { key: 1, touch: 1, slot: 1, x: 100, y: 50 },
    ]);
  });

  it("drops a lifted finger and gives its color, not its key, to the next one", () => {
    const lifted = sync(landed(0, 1, 2), [at(0), at(2)]);
    expect(keys(lifted)).toEqual([0, 2]);
    // Browsers reuse the lifted finger's identifier.
    const joined = sync(lifted, [at(0), at(1), at(2)]);
    expect(keys(joined)).toEqual([0, 2, 3]);
    expect(slots(joined)).toEqual([0, 2, 1]);
  });
});

describe("prints", () => {
  // An iPhone cancels all five touches when a sixth finger lands.
  const printed = sync(landed(0, 1, 2, 3, 4), [], "touchcancel");
  const press = (round: Round, ...points: TouchPoint[]) => sync(round, points, "touchstart", points);

  it("stand in for five or more fingers the device lost", () => {
    expect(printed.prints).toBe(true);
    expect(printed.fingers.map(({ touch, x }) => [touch, x])).toEqual([0, 100, 200, 300, 400].map((x) => [null, x]));
  });

  it("aren't left by fewer: that was some gesture", () => {
    expect(sync(landed(0, 1, 2, 3), [], "touchcancel")).toMatchObject({ prints: false, fingers: [] });
  });

  it("stay when fingers lift or slide", () => {
    expect(sync(printed, [], "touchend")).toBe(printed);
    expect(sync(printed, [at(0, 50)], "touchmove", [at(0, 50)])).toBe(printed);
  });

  it("are added by pressing, but not twice on one spot", () => {
    const six = press(printed, at(0, 600));
    expect(keys(six)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(press(six, at(0, 610, 60))).toBe(six);
  });

  it("stop at the most that fit", () => {
    const full = press(printed, at(0, 600), at(1, 700), at(2, 800));
    expect(full.fingers).toHaveLength(MAX_PRINTS);
    expect(full.refused).toBe(false);
    const round = press(full, at(0, 900));
    expect(round.fingers).toEqual(full.fingers);
    expect(round.refused).toBe(true);
  });

  it("are drawn between like held fingers", () => {
    const round = rubOut(draw(printed, [4, 2, 0, 1, 3]), Infinity);
    expect(pickedFinger(round)?.key).toBe(3);
  });
});

describe("held fingers", () => {
  it("have no limit of their own", () => {
    const ten = landed(0, 1, 2, 3, 4, 5, 6, 7, 8, 9);
    expect(new Set(slots(ten)).size).toBe(10);
    expect(ten.refused).toBe(false);
  });
});

describe("draw", () => {
  it("needs two fingers", () => {
    expect(draw(landed(0), [0]).order).toBeNull();
  });

  it("ignores an order shuffled for other fingers", () => {
    const round = landed(0, 1, 2);
    expect(draw(round, [1, 0])).toBe(round);
    expect(draw(round, [1, 0, 7])).toBe(round);
  });

  it("can't be drawn again", () => {
    const round = draw(landed(0, 1), [1, 0]);
    expect(draw(round, [0, 1])).toBe(round);
  });
});

describe("after the draw", () => {
  const drawn = draw(landed(0, 1, 2), [2, 0, 1]);

  it("keeps a lifted finger in, where it was", () => {
    const round = sync(drawn, [at(0), at(2)]);
    expect(round.fingers[1]).toMatchObject({ key: 1, touch: null, x: 100, y: 50 });
    expect(pickedFinger(rubOut(round, Infinity))?.key).toBe(1);
  });

  it("doesn't let a new touch take over a lifted finger, or join", () => {
    const lifted = sync(drawn, [at(0), at(2)]);
    const round = sync(lifted, [at(0), at(1, 999, 999), at(2), at(3)]);
    expect(keys(round)).toEqual([0, 1, 2]);
    expect(round.fingers[1]).toMatchObject({ x: 100, y: 50 });
  });

  it("rubs out one finger at a time in order, and never the pick", () => {
    const outKeys = (round: Round) => keys(round).filter((key) => isOut(round, key));
    expect(outKeys(drawn)).toEqual([]);
    const one = rubOut(drawn);
    expect(outKeys(one)).toEqual([2]);
    expect(pickedFinger(one)).toBeNull();
    const two = rubOut(one);
    expect(outKeys(two)).toEqual([0, 2]);
    expect(pickedFinger(two)?.key).toBe(1);
    expect(rubOut(two)).toBe(two);
  });

  it("picks every finger equally often, whoever landed first", () => {
    const rounds = 20_000;
    const counts = [0, 0, 0, 0];
    const round = landed(0, 1, 2, 3);
    for (let i = 0; i < rounds; i++) {
      counts[pickedFinger(rubOut(draw(round, shuffle(keys(round))), Infinity))!.key]++;
    }
    // 1/4 each, within 6 standard deviations.
    for (const count of counts) expect(Math.abs(count - rounds / 4)).toBeLessThan(6 * Math.sqrt(rounds * 0.25 * 0.75));
  });
});
