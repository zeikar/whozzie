/** How long the same fingers must stay down before the draw; anyone joining or leaving starts it over. */
export const HOLD_MS = 2500;

/** The wait before the next finger is rubbed out, with `left` still in. The last two get a longer stare. */
export const rubOutDelay = (left: number) => (left === 2 ? 1500 : 550);
