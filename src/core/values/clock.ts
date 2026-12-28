/**
 * Time comes in from outside, so a test or a replay can hand in its own.
 * Nothing else in core asks the machine what time it is.
 */
export type Clock = () => number;

export const systemClock: Clock = Date.now;
