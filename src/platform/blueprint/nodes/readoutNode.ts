import type { NodeKind } from "../NodeKind";
import { numberSaid } from "../numberSaid";
import { readoutMarkup } from "../paint/readoutMarkup";
import { wayOf } from "../wayOf";
import { CAPTION } from "./CAPTION";

/**
 * One number on the board, large: a correlation, a trend, a count. Handed a
 * change, as a trend's figures are, it says it with its sign, what it is for
 * and which way it goes — +5.65 days a decade, more each decade — so that
 * more such nights are never left to be told from fewer by a sign alone.
 */
export const readoutNode: NodeKind = {
  name: "readout",
  title: "Number",
  role: "paint",
  shelf: "Paint",
  summary: "One number on the board, large: a correlation, a trend, a count.",
  words: ["figure", "answer", "result"],
  plain: { summary: "One number among the answers, large: a correlation, a trend, a count." },
  sentence: "Show {value}[ {unit}][, {about}][, captioned {caption}]",
  shows: "value",
  inputs: [
    { name: "value", label: "value", type: "number" },
    { name: "unit", label: "unit", type: "text", optional: true, editor: { kind: "text" } },
    // Beside the caption, another row of words: each says, where a reader points, which it is.
    { name: "about", label: "what it is", type: "text", optional: true, editor: { kind: "text" }, hint: "what the number is, said small under it, as part of it; words of your own about it go in its caption" },
    CAPTION.pin,
  ],
  outputs: [],
  run: (inputs, { changeOf }) => {
    const value = Number(inputs["value"]);
    const change = changeOf?.("value");
    const figure = numberSaid(value, { signed: change !== undefined });
    const unit = [inputs["unit"] ? String(inputs["unit"]) : "", change?.per ?? ""].filter(Boolean).join(" ") || undefined;
    const way = change && wayOf(value, change);
    const about = inputs["about"] ? String(inputs["about"]) : undefined;
    // The number is the picture: said again under it, it would say it twice.
    return { painting: CAPTION.under({ html: readoutMarkup({ figure, unit, way, about }).html, figure: { said: figure, ...(unit && { unit }) } }, inputs["caption"]), said: [unit ? `${figure} ${unit}` : figure, way].filter(Boolean).join(", ") };
  },
};
