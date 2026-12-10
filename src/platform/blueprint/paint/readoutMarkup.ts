import { type Markup, tag } from "../tag";

/** What a number on the board says: the figure as it is read, what it is counted in, which way it goes where it is a change, and what it is. */
export interface Readout {
  readonly figure: string;
  readonly unit?: string;
  readonly way?: string;
  readonly about?: string;
}

/** One number, large, with its unit, which way it goes where it is a change, and a line on what it is. */
export function readoutMarkup({ figure, unit, way, about }: Readout): Markup {
  return tag("div", { class: "bp-readout" }, tag("span", { class: "value" }, figure), unit ? tag("span", { class: "unit" }, ` ${unit}`) : null, way ? tag("p", { class: "way" }, way) : null, about ? tag("p", { class: "about" }, about) : null);
}
