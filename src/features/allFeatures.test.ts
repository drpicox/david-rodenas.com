import { isDeepStrictEqual } from "node:util";
import { describe, expect, it } from "vitest";
import type { Blueprint } from "../platform/blueprint/Blueprint";
import { evaluateBlueprint } from "../platform/blueprint/run/evaluateBlueprint";
import { handedInputOf } from "../platform/blueprint/sentences/handedInputOf";
import type { Kit } from "../platform/blueprint/kitOf";
import type { InputPin, NodeKind } from "../platform/blueprint/NodeKind";
import { CAPTION } from "../platform/blueprint/nodes/CAPTION";
import { parseBlueprint } from "../platform/blueprint/text/parseBlueprint";
import { printBlueprint } from "../platform/blueprint/text/printBlueprint";
import { type SentencePart, sentenceOf } from "../platform/blueprint/sentences/sentenceOf";
import { sentenceTemplateOf } from "../platform/blueprint/sentences/sentenceTemplateOf";
import { blueprintKitOf } from "../platform/plugin/blueprintKitOf";
import { siteCommands } from "../platform/shell/commands/siteCommands";
import { kindsFor } from "../platform/workbench/kindsFor";
import { allFeatures } from "./allFeatures";

/** What the list of features is: each one once, and nothing in it that would take another's place. */
describe("the features the site installs", () => {
  it("are each installed once, by a name of its own", () => {
    const names = allFeatures.map((feature) => feature.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("bring no command by a name another feature's command, or one of the site's own, already has: the shell would answer only one", () => {
    const names = [...siteCommands, ...allFeatures.flatMap((feature) => feature.commands ?? [])].map((command) => command.name);
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
  });

  /** The first bench whose flag is on is the one a blueprint opens at: a reader who switched on both the display and the steps chose the display first. */
  it("put the list of steps after the LCARS display, so that a reader who chose the display keeps it", () => {
    const names = allFeatures.map((feature) => feature.name);
    expect(names.indexOf("lcars")).toBeGreaterThanOrEqual(0);
    expect(names.indexOf("steps")).toBeGreaterThan(names.indexOf("lcars"));
  });

  it("bring no program, and no place on a page, by a name another already has", () => {
    const programs = allFeatures.flatMap((feature) => feature.programs ?? []).map((program) => program.name);
    expect(programs.filter((name, index) => programs.indexOf(name) !== index)).toEqual([]);
    const places = allFeatures.flatMap((feature) => Object.keys(feature.apps ?? {}));
    expect(places.filter((name, index) => places.indexOf(name) !== index)).toEqual([]);
  });
});

/**
 * A kind of node is written once and met everywhere: as a line of a
 * blueprint's text, a box on a bench, a step of the still the build draws.
 * Nothing checks what a feature's kinds promise until a reader meets one, so
 * it is said here of every kind the site has, the frame's, each feature's and
 * each program's, and holds while the engine is changed under them.
 */
describe("the kinds of node a blueprint on the site can name", () => {
  const site = (): { kit: Kit; kinds: NodeKind[] } => {
    const kit = blueprintKitOf(allFeatures);
    return { kit, kinds: [...kit.kinds.values()] };
  };
  const editorOf = (pin: InputPin) => (typeof pin.editor === "object" ? pin.editor : undefined);

  it("are each called by a name of their own, which a blueprint's text could not tell from another's", () => {
    expect(site).not.toThrow();
  });

  it("can each be written in a blueprint's text and read back as itself: each input written as it starts, or else wired, and each thing it gives wired on, all by name", () => {
    const { kit, kinds } = site();
    const unread = kinds.flatMap((kind) => {
      // Kinds there are none of give and take whatever is wired, so every pin can be named on a wire of its own.
      const blueprint: Blueprint = {
        nodes: [
          { id: "before", kind: "before", x: 0, y: 0, values: {} },
          { id: kind.name, kind: kind.name, x: 0, y: 0, values: Object.fromEntries(kind.inputs.flatMap((pin) => (pin.initial === undefined ? [] : [[pin.name, pin.initial]]))) },
          { id: "after", kind: "after", x: 0, y: 0, values: {} },
        ],
        wires: [
          ...kind.inputs.filter((pin) => pin.initial === undefined).map((pin) => ({ from: { node: "before", pin: pin.name }, to: { node: kind.name, pin: pin.name } })),
          ...kind.outputs.map((pin) => ({ from: { node: kind.name, pin: pin.name }, to: { node: "after", pin: pin.name } })),
        ],
      };
      const read = parseBlueprint(printBlueprint(blueprint, kit, { positions: false }), kit);
      return read.problems.length === 0 && isDeepStrictEqual(read.blueprint, blueprint) ? [] : [kind.name];
    });
    expect(unread).toEqual([]);
  });

  it("name each input once, and each output once: the text, and a wire, find one by its name", () => {
    const twice = site().kinds.flatMap((kind) =>
      [kind.inputs, kind.outputs].flatMap((pins) => pins.filter((pin, at) => pins.findIndex((other) => other.name === pin.name) !== at).map((pin) => `${kind.name}.${pin.name}`)),
    );
    expect(twice).toEqual([]);
  });

  it("take and give only what flows along the wires the site has", () => {
    const { kit, kinds } = site();
    const strange = kinds.flatMap((kind) => [...kind.inputs, ...kind.outputs].filter((pin) => !kit.types.has(pin.type)).map((pin) => `${kind.name}.${pin.name}: ${pin.type}`));
    expect(strange).toEqual([]);
  });

  it("each say in a line what they do, for the menu", () => {
    expect(site().kinds.filter((kind) => kind.summary.length < 20).map((kind) => kind.name)).toEqual([]);
  });

  /** What David asked of the blueprints, words to be shown on the pictures: a picture that took none would be the one a reader could say nothing under. */
  it("take, where they paint a picture, words of a reader's own to say under it, as the last of their inputs: the frame's, each feature's and each program's", () => {
    const { kinds } = site();
    expect(kinds.filter((kind) => kind.role === "paint" && kind.inputs.at(-1) !== CAPTION.pin).map((kind) => kind.name)).toEqual([]);
    expect(kinds.filter((kind) => kind.role === "paint").map((kind) => kind.name)).toEqual(expect.arrayContaining(["bars", "picture", "cross", "rocket", "technical-debt"]));
  });

  it("pick a column, or a value of one, only of a table an input of their own takes, or of what becomes one; and a value by a column and a test of their own", () => {
    const { kit, kinds } = site();
    const astray = kinds.flatMap((kind) => {
      const takes = (name: string) => kind.inputs.find((pin) => pin.name === name);
      const tabled = (name: string) => {
        const type = takes(name)?.type;
        return type !== undefined && (type === "table" || kit.types.get(type)?.becomes?.["table"] !== undefined);
      };
      return kind.inputs.flatMap((pin) => {
        const editor = editorOf(pin);
        if (editor?.kind === "column" && !tabled(editor.of)) return [`${kind.name}.${pin.name}: a column of ${editor.of}`];
        if (editor?.kind === "values" && (!tabled(editor.of) || !takes(editor.column) || !takes(editor.test))) return [`${kind.name}.${pin.name}: a value of ${editor.of}, by ${editor.column} and ${editor.test}`];
        return [];
      });
    });
    expect(astray).toEqual([]);
  });

  /**
   * Its list offers only columns of numbers, and the run holds to it: a column
   * of words written there by hand, in the text, or by an agent, is refused in
   * words that say why, where it would have drawn or worked out nonsense.
   */
  it("refuse, where they offer only a column of numbers of a table, a column of words written there, saying so", () => {
    const { kit, kinds } = site();
    const text = "station, year, month, hour, no2, tn\nGràcia, 2024, 1, 13, 40, 8.5\nGràcia, 2024, 1, 20, 52, 7.1\nEixample, 2025, 2, 13, 38, 9\nEixample, 2025, 2, 20, 47, 7.9";
    const numeric = kinds.flatMap((kind) =>
      kind.inputs.flatMap((pin) => {
        const editor = editorOf(pin);
        return editor?.kind === "column" && editor.numeric === true && kind.inputs.find((each) => each.name === editor.of)?.type === "table" ? [{ kind, pin }] : [];
      }),
    );
    const taken = numeric.flatMap(({ kind, pin }) => {
      const blueprint: Blueprint = {
        nodes: [
          { id: "data", kind: "your-data", x: 0, y: 0, values: { text } },
          { id: "node", kind: kind.name, x: 0, y: 0, values: { [pin.name]: "station" } },
        ],
        wires: kind.inputs.filter((each) => each.type === "table").map((each) => ({ from: { node: "data", pin: "table" }, to: { node: "node", pin: each.name } })),
      };
      const result = evaluateBlueprint(blueprint, kit, { read: () => "" }).get("node");
      return result?.state === "failed" && result.message.endsWith("station holds words, and this needs numbers") ? [] : [`${kind.name}.${pin.name}: ${result?.state === "failed" ? result.message : result?.state}`];
    });
    expect(taken).toEqual([]);
    expect(numeric.map(({ kind, pin }) => `${kind.name}.${pin.name}`)).toEqual(expect.arrayContaining(["bars.y", "trend.x", "trend.y", "histogram.column", "scatter.x", "correlation.y", "heatmap.value", "cross.x", "cross.y", "day-parts.value"]));
  });

  it("show as it is handed only what an input of their own takes, and only as a picture: How is this worked out? follows the wire into it", () => {
    const strays = site().kinds.flatMap((kind) => (kind.shows === undefined || (kind.role === "paint" && kind.inputs.some((pin) => pin.name === kind.shows)) ? [] : [`${kind.name}: ${kind.shows}`]));
    expect(strays).toEqual([]);
    expect(site().kinds.filter((kind) => kind.shows !== undefined).map((kind) => kind.name)).toEqual(expect.arrayContaining(["readout", "show-table"]));
  });

  /**
   * A bench that lists a blueprint as steps says each in a sentence, with a
   * blank where an input of the step fills it, which a reader sets there: a
   * blank of an input the kind has not would stand empty for good, and an
   * input the kind has to be given that the sentence leaves out, a setting
   * no reader of the steps could reach — or, of a join, a table the steps
   * would leave the reader to take for the one before, where it comes from
   * further up.
   */
  it("are each said in a sentence naming only inputs of their own, and leaving unsaid only what may be: what they do without, and the one table the step before hands them, which no hand writes", () => {
    const { kit, kinds } = site();
    const blanksOf = (parts: readonly SentencePart[]): string[] => parts.flatMap((part) => ("blank" in part ? [part.blank] : "run" in part ? blanksOf(part.run) : []));
    const strays = kinds.flatMap((kind) => {
      const parts = sentenceOf(sentenceTemplateOf(kind, kit.types), {});
      const named = blanksOf(parts);
      const handed = handedInputOf(kind, kit.types);
      return [
        ...named.filter((name) => !kind.inputs.some((pin) => pin.name === name)).map((name) => `${kind.name}: {${name}}, which it does not take`),
        ...kind.inputs.filter((pin) => !named.includes(pin.name) && pin.optional !== true && pin !== handed).map((pin) => `${kind.name}: ${pin.name}, left unsaid`),
        ...parts.filter((part) => "run" in part && blanksOf(part.run).length === 0).map(() => `${kind.name}: words in brackets, said for no input`),
      ];
    });
    expect(strays).toEqual([]);
  });

  /**
   * A yes or no is said in a sentence by the words of its label where it is
   * yes, and by nothing where it is no, so that a scatter with its fitted
   * line reads with the fitted line, and one without it says nothing of a
   * line: named out of brackets, it would stand as a blank asking yes or no.
   */
  it("name a yes or no only in brackets, which are said where it is yes and left unsaid where it is no", () => {
    const { kit, kinds } = site();
    const strays = kinds.flatMap((kind) => {
      const bare = sentenceOf(sentenceTemplateOf(kind, kit.types), {}).flatMap((part) => ("blank" in part ? [part.blank] : []));
      return kind.inputs.filter((pin) => pin.type === "flag" && bare.includes(pin.name)).map((pin) => `${kind.name}: {${pin.name}}`);
    });
    expect(strays).toEqual([]);
  });

  it("start an input that is one of a list at one of its choices, which the list then shows chosen", () => {
    const strays = site().kinds.flatMap((kind) =>
      kind.inputs.flatMap((pin) => {
        const editor = editorOf(pin);
        return editor?.kind === "choice" && pin.initial !== undefined && !editor.choices.some((choice) => choice.value === String(pin.initial)) ? [`${kind.name}.${pin.name}: ${pin.initial}`] : [];
      }),
    );
    expect(strays).toEqual([]);
  });

  it("are looked for, besides by their titles, by words of their own, where they have some: each one word, in lower case, said once", () => {
    const strays = site().kinds.flatMap((kind) => {
      if (kind.words === undefined) return [];
      if (kind.words.length === 0) return [`${kind.name}: no words`];
      return kind.words.filter((word, at) => !/^[\p{Ll}\p{Nd}]+$/u.test(word) || kind.words?.indexOf(word) !== at).map((word) => `${kind.name}: ${word}`);
    });
    expect(strays).toEqual([]);
  });

  /** What the readers who tried the blueprints typed into the menu, and found nothing under, or not first. */
  it("are found first, on the site, by the words a newcomer looks for them by: a filter, a chart, an average, the pollution, the temperature", () => {
    const { kit } = site();
    const first = (query: string) => kindsFor(kit, query)[0]?.kind.name;
    expect(["filter", "chart", "average", "pollution", "temperature"].map(first)).toEqual(["keep", "bars", "group", "no2-months", "weather-months"]);
  });

  /** What David asked of the blueprints: words on the blueprint being made, which a reader looks for by whatever they call words put beside a drawing. */
  it("find a note first, on the site, by whatever a reader calls words put on a blueprint: a note, text, a comment, a label, to explain", () => {
    const { kit } = site();
    const first = (query: string) => kindsFor(kit, query)[0]?.kind.name;
    expect(["note", "text", "comment", "label", "explain"].map(first)).toEqual(["note", "note", "note", "note", "note"]);
  });

  /** The help says a reader's own words go under a picture in its caption; the review of the notes found caption, typed into the menu, finding nothing. */
  it("find a note, on the site, by a caption too, which says where a picture's own words go: in its caption, the last of its inputs", () => {
    const { kit } = site();
    const [found] = kindsFor(kit, "caption");
    expect([found?.kind.name, found?.kind.summary]).toEqual(["note", expect.stringContaining("a picture's own go in its caption, the last of its inputs")]);
  });

  /** What a reader who began to type a kind's own title was offered first, and added with Enter: the season taken out for sea, Your numbers for number. */
  it("are found first, on the site, by the start of their own titles, before a kind whose name only begins with the word: the sea, the Number, Barcelona's rain; and the bars are not Barcelona's", () => {
    const { kit } = site();
    const first = (query: string) => kindsFor(kit, query)[0]?.kind.name;
    expect(["sea", "number", "barcelona's"].map(first)).toEqual(["sea-months", "readout", "barcelona-rain"]);
    expect(kindsFor(kit, "bars").map((offer) => offer.kind.name)).toEqual(["bars"]);
  });
});
