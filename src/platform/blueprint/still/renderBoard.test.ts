import { describe, expect, it } from "vitest";
import { aKit } from "../aKit";
import { evaluateBlueprint } from "../run/evaluateBlueprint";
import { parseBlueprint } from "../text/parseBlueprint";
import { renderBoard } from "./renderBoard";

const read = () => "";
const board = (text: string) => {
  const { blueprint } = parseBlueprint(text, aKit);
  return renderBoard(blueprint, aKit, evaluateBlueprint(blueprint, aKit, { read }), read);
};

describe("a blueprint's board, before any script", () => {
  const html = board(['where = dial "Place" value: X4 @ 0 0', "n = nights place: where @ 300 0", 'bars "Nights a year" table: n @ 600 200', 'readout "Too few" @ 600 0'].join("\n"));

  it("says what each dial is set to, and what that is, where the list it is chosen from says", () => {
    expect(html).toContain('<dl class="bp-dials"><div class="bp-dial"><dt>Place</dt><dd>el Raval</dd><dd class="about">a station in the old town</dd></div></dl>');
    expect(board(['where = dial "Place" value: WU', "n = nights place: where"].join("\n"))).toContain('<div class="bp-dial"><dt>Place</dt><dd>Badalona</dd></div>');
  });

  it("shows every picture under its node's title, over its caption and whose numbers it shows, in the order the text has them", () => {
    expect(html.indexOf("Nights a year")).toBeLessThan(html.indexOf("Too few"));
    expect(html).toContain("<figcaption>Nights a year</figcaption>");
    expect(html).toContain('<p class="bp-caption">nights by year, 5 bars</p>');
    expect(html).toContain('<p class="bp-credits">Source: Made up.</p>');
  });

  it("says under a picture the few rows a step before it left out of what it shows, before whose numbers they are", () => {
    expect(board(["n = nights", 'some = keep "From 2001" table: n column: year is: at-least value: 2001', 'bars "Nights a year" table: some'].join("\n"))).toContain('<p class="bp-caption">nights by year, 4 bars</p><p class="bp-left-out">2000 left out by From 2001</p><p class="bp-credits">');
    expect(html, "where none were").not.toContain("bp-left-out");
  });

  it("says under a picture the words its caption holds, on the one line its field holds, before what the picture says of itself", () => {
    const captioned = board(['n = nights', 'bars "Nights a year" table: n caption: "Made up: two more each year.\\nNot measured."'].join("\n"));
    expect(captioned).toContain('</svg></div><p class="bp-words">Made up: two more each year. Not measured.</p><p class="bp-caption">nights by year, 5 bars</p>');
    expect(html, "where it holds none").not.toContain("bp-words");
  });

  /** What David asked of the blueprints: words that can be put on the blueprint being made, for whoever reads it next, said where its answers are. */
  it("puts a note among the pictures, where the blueprint has it: its words, as they were written, under the title a reader gave it, if any; and nothing of a note of no words", () => {
    const noted = board(['n = nights', 'note text: "Turn the station.\\nSee the line move."', 'bars "Nights a year" table: n', "quiet = note", 'titled = note "Read me" text: "Two words."'].join("\n"));
    expect(noted).toContain('<div class="bp-board"><figure class="bp-card note" data-node="note"><p class="bp-words">Turn the station.\nSee the line move.</p></figure><figure class="bp-card" data-node="bars">');
    expect(noted).toContain('<figure class="bp-card note" data-node="titled"><figcaption>Read me</figcaption><p class="bp-words">Two words.</p></figure></div>');
    expect(noted).not.toContain('data-node="quiet"');
  });

  it("says why a picture could not be made, where it would have been", () => {
    expect(html).toContain('<figure class="bp-card unpainted" data-node="readout"><figcaption>Too few</figcaption><p class="bp-problem">choose where it reads its value from</p></figure>');
  });

  /**
   * A picture held back by a step before it said it waited for a node
   * before it, which named none, and said so whether that one could not
   * run or was only waiting.
   */
  it("says, of a picture held back, which step before it cannot run, however far back, by its title, and why", () => {
    const held = board(['n = nights "Hot nights"', "some = keep table: n column: year is: at-least value: 2004", 'fit = trend "The slope" table: some y: nights', 'readout "Each decade" value: fit.per-ten'].join("\n"));
    expect(held).toContain('<p class="bp-problem">Held back: The slope cannot run — a trend needs nights for at least two different years, and has only 2004</p>');
    expect(held).not.toMatch(/waits for|Fetching/);
    expect(board("u = weather\nfit = trend table: u\nreadout value: fit.per-ten")).toContain('<p class="bp-problem">Held back: weather cannot run — there is no kind of node called weather</p>');
    const { blueprint } = parseBlueprint("fit = trend\nreadout value: fit.per-ten", aKit);
    expect(renderBoard(blueprint, aKit, new Map([["readout", { state: "blocked", by: "fit" }]]), read), "and no why, where the step has not said one").toContain('<p class="bp-problem">Held back: Trend cannot run</p>');
  });
});
