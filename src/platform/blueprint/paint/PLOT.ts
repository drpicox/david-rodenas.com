const [height, top, bottom, away, line] = [300, 14, 46, 6, 10];

/**
 * The box every picture a blueprint paints is drawn in, in its own units:
 * the page scales it to the width it has. And the words a straight line
 * says by its end: how far over what is under them they stand, how tall a
 * line of them is, how wide a letter of them is drawn at the most, as a
 * phone draws them, a picture a third of its size and its words bigger to
 * make up for it; and the share of the frame's height they take over what
 * is under them, which an axis keeps free over its highest value wherever
 * a line is drawn, so that they always have somewhere to stand.
 */
export const PLOT = { width: 560, height, pad: { top, right: 18, bottom, left: 58 }, said: { away, line, letter: 9, room: (away + line) / (height - top - bottom) } } as const;
