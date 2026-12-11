/**
 * What a reader does at a bench that is counted, by what it is alone: never
 * what it was done to, nor what was typed, nor which station or blueprint,
 * which are the reader's. A closed list, so that one bench's events are set
 * against another's by the same names: what a canvas, a display or a list of
 * steps does alike is told alike, by whichever of them it happened at.
 *
 * - `dial`: a dial turned to another value, on the board or wherever a bench shows it, told as it is let go
 * - `traced`: how an answer of the board is worked out asked for under it, or the step that holds it back found
 * - `choice`: an input that is no dial written
 * - `step-added`: a step added, however a bench adds it
 * - `step-feeds-answer`: a step added by which an edit of the reader's own moved an answer of the board: an edit of it, or of what it feeds, while it gives on something it was not handed
 * - `answer-moved`: an answer of the board that stood shows another figure or picture after an edit that turned no dial
 * - `step-removed`: a step taken out
 * - `trouble`: an answer of the board that stood fails or is held back after the reader's own edit
 * - `search-none`: the words typed into the search of what to add find nothing
 * - `undo`: an Undo that took a step back
 * - `reset`: Reset, taking the blueprint back to the page's
 * - `own`: a table of the reader's own written in
 * - `example`: another blueprint opened
 * - `full`: the whole window taken to work in
 * - `text`: the blueprint opened as text
 * - `canvas`: the canvas asked for instead of the bench a trial showed
 *
 * And `woke-` and the bench that woke near the screen, as it is asked for:
 * `canvas`, or the flag a feature brings it behind, which is how often each
 * was there to be used at all.
 */
export const BENCH_EVENTS = ["dial", "traced", "choice", "step-added", "step-feeds-answer", "answer-moved", "step-removed", "trouble", "search-none", "undo", "reset", "own", "example", "full", "text", "canvas"] as const;

/** An event of the list, or a bench woken. */
export type BenchEvent = (typeof BENCH_EVENTS)[number] | `woke-${string}`;
