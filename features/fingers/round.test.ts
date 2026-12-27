import { describe, expect, it } from "vitest";
import { shuffle } from "@/lib/random";
import { EMPTY_ROUND, draw, isOut, pickedFinger, rubOut, syncTouches, type Round, type TouchPoint } from "./round";

const touch = (identifier: number, clientX = identifier * 100, clientY = 50): TouchPoint => ({
  identifier,
  clientX,
  clientY,
});
const keys = (round: Round) => round.fingers.map((finger) => finger.key);
const slots = (round: Round) => round.fingers.map((finger) => finger.slot);
const landed = (...ids: number[]) => syncTouches(EMPTY_ROUND, ids.map((id) => touch(id)));

describe("before the draw", () => {
  it("adds fingers as they land and follows them as they move", () => {
    const round = syncTouches(landed(0), [touch(0, 12, 34), touch(1)]);
    expect(round.fingers).toEqual([
      { key: 0, touch: 0, slot: 0, x: 12, y: 34 },
      { key: 1, touch: 1, slot: 1, x: 100, y: 50 },
    ]);
  });

  it("drops a lifted finger and gives its color, not its key, to the next one", () => {
    const lifted = syncTouches(landed(0, 1, 2), [touch(0), touch(2)]);
    expect(keys(lifted)).toEqual([0, 2]);
    // Browsers reuse the lifted finger's identifier.
    const joined = syncTouches(lifted, [touch(0), touch(1), touch(2)]);
    expect(keys(joined)).toEqual([0, 2, 3]);
    expect(slots(joined)).toEqual([0, 2, 1]);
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
    const round = syncTouches(drawn, [touch(0), touch(2)]);
    expect(round.fingers[1]).toMatchObject({ key: 1, touch: null, x: 100, y: 50 });
    expect(pickedFinger(rubOut(round, Infinity))?.key).toBe(1);
  });

  it("doesn't let a new touch take over a lifted finger, or join", () => {
    const lifted = syncTouches(drawn, [touch(0), touch(2)]);
    const round = syncTouches(lifted, [touch(0), touch(1, 999, 999), touch(2), touch(3)]);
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
