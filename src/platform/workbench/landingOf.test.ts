import { describe, expect, it } from "vitest";
import { aKit } from "../blueprint/aKit";
import type { PinRef } from "../blueprint/Blueprint";
import { parseBlueprint } from "../blueprint/text/parseBlueprint";
import { plainKitOf } from "./plainKitOf";
import { landingOf } from "./landingOf";
import { workbenchSaid } from "./said/workbenchSaid";

const of = (text: string) => parseBlueprint(text, aKit).blueprint;
const out = (node: string, pin = "table"): PinRef => ({ node, pin });
const into = (from: PinRef, node: string, pin: string) => ({ from, to: { node, pin } });
const BOXES = workbenchSaid.in({
  node: { a: "a box", one: "box", many: "boxes" },
  input: { a: "a setting", one: "setting", many: "settings" },
  output: { a: "an answer", one: "answer", many: "answers" },
  pin: { a: "a dot", one: "dot", many: "dots" },
  wire: { a: "a connection", one: "connection", many: "connections", verb: "connect", done: "connected", from: "to", into: "to", outOf: "from" },
  dial: { a: "a setting", one: "setting", many: "settings", verb: "set", does: "sets", done: "set", asNode: "a Setting box" },
  canvas: { one: "drawing", the: "the drawing", on: "in the drawing" },
  board: { one: "answers", the: "the answers", on: "among the answers" },
  plainTitles: true,
});

describe("where an output held lands, on the box pressed next", () => {
  it("goes into the one input of the box that takes what the output gives, whatever else the box takes", () => {
    expect(landingOf(of("n = nights\nb = bars"), aKit, out("n"), "b", workbenchSaid)).toEqual({ kind: "wire", wire: into(out("n"), "b", "table") });
    const trend = of("n = nights\nt = trend table: n\nb = bars table: n");
    expect(landingOf(trend, aKit, out("t", "line"), "b", workbenchSaid), "a line, among inputs that take a table and words").toEqual({ kind: "wire", wire: into(out("t", "line"), "b", "line") });
  });

  it("goes in place of what fed that input, where something did", () => {
    expect(landingOf(of("n = nights\nm = nights\nb = bars table: m"), aKit, out("n"), "b", workbenchSaid)).toEqual({ kind: "wire", wire: into(out("n"), "b", "table") });
  });

  it("is a question, where more than one input takes it: every one, in the box's own order, but one that reads it there already", () => {
    expect(landingOf(of("d = dial value: 3\nk = keep"), aKit, out("d", "value"), "k", workbenchSaid)).toEqual({ kind: "which", wires: ["column", "is", "value"].map((pin) => into(out("d", "value"), "k", pin)) });
    expect(landingOf(of("d = dial value: 3\nk = keep value: d"), aKit, out("d", "value"), "k", workbenchSaid)).toEqual({ kind: "which", wires: ["column", "is"].map((pin) => into(out("d", "value"), "k", pin)) });
    expect(landingOf(of("a = nights\nb = nights\nj = join left: a"), aKit, out("b"), "j", workbenchSaid), "one fed by something else is among them").toEqual({ kind: "which", wires: ["left", "right"].map((pin) => into(out("b"), "j", pin)) });
  });

  it("goes into the one left, where every other input that takes it reads it there already", () => {
    expect(landingOf(of("d = dial value: 3\nk = keep is: d value: d"), aKit, out("d", "value"), "k", workbenchSaid)).toEqual({ kind: "wire", wire: into(out("d", "value"), "k", "column") });
  });

  it("reads it there already, where every input that takes it does", () => {
    expect(landingOf(of("n = nights\nb = bars table: n"), aKit, out("n"), "b", workbenchSaid)).toEqual({ kind: "there", wire: into(out("n"), "b", "table") });
  });

  it("is refused, in the bench's words, where the box is the one held, a dial, takes nothing the output gives, would close a circle, or is of no kind there is", () => {
    const blueprint = of('n = nights\nd = dial value: 3\nr = readout "Each decade"\nk = keep table: n\ng = group table: k\nu = weather');
    const refused = (from: PinRef, onto: string, words: Parameters<typeof landingOf>[4] = workbenchSaid) => {
      const landing = landingOf(blueprint, aKit, from, onto, words);
      return landing.kind === "refused" ? landing.why : landing.kind;
    };
    expect(refused(out("n"), "n")).toBe("a node cannot feed itself");
    expect(refused(out("n"), "d")).toBe("a dial is turned by hand, and takes no wire");
    expect(refused(out("n"), "r")).toBe("Each decade cannot take a table");
    expect(refused(out("g"), "k")).toBe("that would make a circle: Group needs Keep rows already");
    expect(refused(out("n"), "u")).toBe("there is no kind of node called weather");
    expect([refused(out("n"), "n", BOXES), refused(out("n"), "d", BOXES), refused(out("n"), "u", BOXES)]).toEqual(["a box cannot feed itself", "a Setting box is set by hand, and takes no connection", "there is no kind of box called weather"]);
  });

  it("names a box by the title it stands under, its own or its kind's, as the kit calls it", () => {
    const landing = landingOf(of("n = nights\nr = readout"), plainKitOf(aKit), out("n"), "r", BOXES);
    expect(landing).toEqual({ kind: "refused", why: `${plainKitOf(aKit).kinds.get("readout")?.title} cannot take a table` });
  });
});
