import { describe, expect, it } from "vitest";
import { aKit } from "../blueprint/aKit";
import type { Blueprint } from "../blueprint/Blueprint";
import { coreNodes } from "../blueprint/coreNodes";
import { coreTypes } from "../blueprint/coreTypes";
import type { Example } from "../blueprint/text/examplesOf";
import { kitOf } from "../blueprint/kitOf";
import type { NodeKind } from "../blueprint/NodeKind";
import { Pending } from "../blueprint/Pending";
import type { Suggestion } from "../blueprint/run/suggestionsFor";
import { withTitle } from "../blueprint/edits/withTitle";
import { withWire } from "../blueprint/edits/withWire";
import type { BenchSetting, Yours } from "../plugin/Bench";
import type { BenchEvent } from "../plugin/BENCH_EVENTS";
import { type Keeping, OpenBlueprint } from "./OpenBlueprint";
import { workbenchSaid } from "./said/workbenchSaid";

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const anExample = (text: string, title = ""): Example => ({ title, slug: title.toLowerCase(), about: "", text });
const ids = (open: OpenBlueprint) => open.now.nodes.map((node) => node.id);

/** A blueprint open nowhere in particular: what it keeps, what it tells, and how often it asks to be drawn again. */
function opened(example: string | readonly Example[], more: Partial<BenchSetting> = {}, left: Readonly<Record<string, string>> = {}, kept: Keeping = { positions: false }) {
  const told: (string | null)[] = [];
  const shown: Example[] = [];
  let drawn = 0;
  const examples = typeof example === "string" ? [anExample(example)] : example;
  const open = new OpenBlueprint(
    { kit: aKit, files: { read: () => "", listen: () => () => {} }, examples, own: { get: (one) => left[one.title] ?? null, set: (_, text) => told.push(text) }, opened: (one) => shown.push(one), linkTo: (_, text) => `link:${text}`, copy: async () => {}, ...more },
    () => (drawn += 1),
    kept,
  );
  return { open, told, shown, drawn: () => drawn };
}

const MANY = [anExample("n = nights", "Hot nights"), anExample("m = nights\nbars table: m", "Bars")];

describe("a blueprint open at a bench", () => {
  it("is the page's first, or the one it is told to start on, as a link carried it or as the reader left it", () => {
    expect(ids(opened(MANY).open)).toEqual(["n"]);
    const linked = opened(MANY, { start: { example: MANY[1]!, text: "x = nights", said: "Opened as a link carried it." } }).open;
    expect([linked.example.title, ids(linked), linked.notice]).toEqual(["Bars", ["x"], "Opened as a link carried it."]);
    const left = opened(MANY, {}, { "Hot nights": "n = nights\nbars table: n" }).open;
    expect(ids(left)).toEqual(["n", "bars"]);
    expect(left.notice).toContain("As you left it");
    expect(left.own).toBe(true);
  });

  it("shows the board the build wrote only for the page's first blueprint, as the page wrote it", () => {
    const still = { stillBoard: "<figure></figure>" };
    expect(opened(MANY, still).open.still).toBe("<figure></figure>");
    expect(opened(MANY, { ...still, start: { example: MANY[1]! } }).open.still).toBeUndefined();
    expect(opened(MANY, still, { "Hot nights": "n = nights\nbars table: n" }).open.still, "as the reader left it").toBeUndefined();
    expect(opened(MANY, still, { "Hot nights": "nights" }).open.still, "kept as the page wrote it").toBe("<figure></figure>");
  });

  it("keeps the reader's version after every edit, every node called what it was, with where its nodes stand only where that is asked, and forgets it once it is the page's own again", () => {
    const { open, told } = opened("n = nights");
    open.write("n", "from", 2010, true);
    expect(told.at(-1)).toBe("n = nights from: 2010");
    expect(open.own).toBe(true);
    open.undo();
    expect(told.at(-1)).toBeNull();
    expect(open.own).toBe(false);
    const placed = opened("n = nights", {}, {}, { positions: true });
    placed.open.write("n", "from", 2010, true);
    expect(placed.told.at(-1)).toMatch(/^n = nights from: 2010 @ \d+ \d+$/);
  });

  it("steps back and forward through its edits, a value typed in one go being one step, and goes back to the page's own", () => {
    const { open } = opened("n = nights");
    expect([open.canUndo, open.canRedo]).toEqual([false, false]);
    open.write("n", "from", 201, false);
    open.write("n", "from", 2010, false);
    open.write("n", "place", "X4", true);
    expect(open.now.nodes[0]?.values).toEqual({ from: 2010, place: "X4" });
    open.undo();
    expect(open.now.nodes[0]?.values).toEqual({ from: 2010 });
    open.undo();
    expect(open.now.nodes[0]?.values).toEqual({});
    open.redo();
    expect(open.now.nodes[0]?.values).toEqual({ from: 2010 });
    open.reset();
    expect([open.now.nodes[0]?.values, open.own, open.notice]).toEqual([{}, false, "Back to the blueprint as the page wrote it."]);
    open.undo();
    expect(open.now.nodes[0]?.values).toEqual({ from: 2010 });
  });

  it("takes a value typed into a field and the field left as one step, however slowly it was typed: one Undo brings back what the input held", () => {
    const { open } = opened("n = nights");
    for (const typed of [2, 20, 201, 2015]) open.write("n", "from", typed, false);
    open.write("n", "from", 2015, true);
    expect(open.now.nodes[0]?.values).toEqual({ from: 2015 });
    open.undo();
    expect([open.now.nodes[0]?.values, open.canUndo, open.canRedo]).toEqual([{}, false, true]);
    open.write("n", "from", 2016, false);
    open.write("n", "from", 2016, true);
    open.write("n", "from", 2017, false);
    open.undo();
    expect(open.now.nodes[0]?.values, "typed again once the field was left: a step of its own").toEqual({ from: 2016 });
  });

  it("takes a table pasted into a field, and the field left, as one step: one Undo brings back the table that was there", () => {
    const { open } = opened('t = your-data text: "year, value\\n2021, 3"');
    const pasted = "year, value\n2019, 1\n2020, 2";
    open.write("t", "text", pasted, false);
    open.write("t", "text", pasted, true);
    open.undo();
    expect([open.now.nodes[0]?.values["text"], open.canUndo]).toEqual(["year, value\n2021, 3", false]);
  });

  it("takes an edit that leaves the blueprint as it is as nothing done: no step, nothing said wiped, Undo and Redo as they were", () => {
    const { open, drawn } = opened("n = nights from: 2010\nbars table: n");
    const copy = () => ({ nodes: open.now.nodes.map((node) => ({ ...node, values: { ...node.values } })), wires: open.now.wires.map((wire) => ({ ...wire })) });
    open.write("n", "from", 2010, true);
    open.edit(copy());
    expect(open.canUndo, "written again as it was, and copied").toBe(false);
    open.write("n", "from", 2011, true);
    open.undo();
    const before = drawn();
    open.write("n", "from", 2010, true);
    expect([open.canUndo, open.canRedo, open.notice, drawn()], "the field's change told once Undo had put back its value").toEqual([false, true, workbenchSaid.undone("Nights: from 2011"), before]);
    open.edit({ ...copy(), nodes: copy().nodes.map((node) => (node.id === "bars" ? { ...node, x: node.x + 10 } : node)) });
    expect(open.canUndo, "a node moved, and nothing else").toBe(true);
  });

  it("is the page's own again once what was written on it is written back as the page had it, though no Undo took it back", () => {
    const { open, told } = opened("n = nights");
    open.write("n", "from", 2010, true);
    open.write("n", "from", undefined, true);
    expect([open.own, told.at(-1), open.canUndo]).toEqual([false, null, true]);
  });

  it("runs only once it is awake, soon after an edit, and asks to be drawn again each time", async () => {
    const { open, drawn } = opened("n = nights\nbars table: n");
    await settle();
    expect(open.evaluation.size).toBe(0);
    open.wake();
    await settle();
    expect(open.evaluation.get("bars")?.state).toBe("done");
    expect(open.ran).toBe(true);
    const before = drawn();
    open.write("n", "from", 2010, true);
    expect(drawn()).toBe(before + 1);
    await settle();
    expect(drawn()).toBe(before + 2);
  });

  it("counts how many times each node has run, which is only when what it is handed changed", async () => {
    const { open } = opened("n = nights\nbars table: n\nother = nights");
    open.wake();
    await settle();
    expect(Object.fromEntries(open.runs)).toEqual({ n: 1, bars: 1, other: 1 });
    open.write("n", "from", 2010, true);
    await settle();
    expect(Object.fromEntries(open.runs)).toEqual({ n: 2, bars: 2, other: 1 });
  });

  it("waits for a file on its way, and runs again when it arrives", async () => {
    let here = false;
    let arrived = () => {};
    const waiting = { ...(aKit.kinds.get("nights") as NonNullable<ReturnType<typeof aKit.kinds.get>>), name: "far", run: (_: unknown, { read }: { read(path: string): string }) => ({ said: read("/data/far.json") }) };
    const kit = { kinds: new Map([...aKit.kinds, ["far", waiting]]), types: aKit.types };
    const files = {
      read: (path: string) => {
        if (!here) throw new Pending(path);
        return "arrived";
      },
      listen: (listener: () => void) => {
        arrived = listener;
        return () => {};
      },
    };
    const { open } = opened("far", { kit, files });
    open.wake();
    await settle();
    expect([open.evaluation.get("far")?.state, open.ran]).toEqual(["waiting", false]);
    here = true;
    arrived();
    await settle();
    expect(open.evaluation.get("far")).toMatchObject({ state: "done", said: "arrived" });
    expect(open.ran).toBe(true);
  });

  it("opens another of the page's blueprints: its own history and runs, the reader's version of it, and the address told", async () => {
    const { open, shown } = opened(MANY, {}, { Bars: "m = nights" });
    open.wake();
    open.write("n", "from", 2010, true);
    await settle();
    expect(open.open(MANY[1]!)).toBe(true);
    expect([ids(open), open.canUndo, open.evaluation.size, open.notice]).toEqual([["m"], false, 0, expect.stringContaining("As you left it")]);
    expect(shown).toEqual([MANY[1]]);
    expect(open.open(MANY[1]!)).toBe(false);
    open.open(MANY[0]!);
    expect(open.notice).toBe(workbenchSaid.resumed(true));
    await settle();
    expect(Object.fromEntries(open.runs)).toEqual({ n: 1 });
  });

  it("keeps, for each of the page's blueprints opened on the visit, every state it was in: opened again, Undo still takes back its last change, and says so; what a hand did before it went is a step of its own", () => {
    const { open } = opened(MANY);
    open.write("n", "from", 2010, true);
    open.write("n", "to", 2020, false);
    open.open(MANY[1]!);
    expect([open.canUndo, open.notice]).toEqual([false, "Opened here: Bars"]);
    open.write("m", "from", 2015, true);
    open.open(MANY[0]!);
    expect([open.now.nodes[0]?.values, open.canUndo, open.canRedo, open.notice]).toEqual([{ from: 2010, to: 2020 }, true, false, workbenchSaid.resumed(true)]);
    open.write("n", "to", 2021, true);
    open.undo();
    expect(open.now.nodes[0]?.values, "the value typed before it went, kept as a step").toEqual({ from: 2010, to: 2020 });
    open.undo();
    expect(open.now.nodes[0]?.values).toEqual({ from: 2010 });
    open.open(MANY[1]!);
    open.undo();
    expect([ids(open), open.now.nodes[0]?.values, open.canUndo, open.own]).toEqual([["m", "bars"], {}, false, false]);
    open.open(MANY[0]!);
    open.open(MANY[1]!);
    expect([open.canRedo, open.notice], "with nothing to take back, opened as the page wrote it").toEqual([true, "Opened here: Bars"]);
  });

  it("says of one opened again with something for Undo to take back that it is as the reader left it, and that Reset goes back to the page's own only while it is not", () => {
    const { open } = opened(MANY);
    open.write("n", "from", 2010, true);
    open.open(MANY[1]!);
    open.open(MANY[0]!);
    expect(open.notice).toBe("As you left it: Undo still takes back what you did to it, and Reset goes back to the page's own.");
    open.reset();
    open.open(MANY[1]!);
    open.open(MANY[0]!);
    expect([open.canUndo, open.own, open.notice], "reset").toEqual([true, false, "As you left it: Undo still takes back what you did to it."]);
  });

  it("keeps what was typed into its text and not applied, for the blueprint open, until it is applied or thrown away, and says so where it is kept", () => {
    const { open } = opened(MANY);
    const typed = { typed: "n = nights\nbars table: n", over: "n = nights" };
    open.tell("Nights added.");
    open.keep(null);
    expect([open.draft, open.notice], "nothing typed, nothing said").toEqual([null, "Nights added."]);
    open.keep(typed);
    expect([open.draft, open.notice]).toEqual([typed, workbenchSaid.draftKept]);
    open.keep(null);
    expect([open.draft, open.notice], "thrown away, or applied: said to be kept no longer").toEqual([null, ""]);
    open.keep(typed);
    open.tell("Nights added.");
    open.keep(null);
    expect(open.notice, "what was said since, still said").toBe("Nights added.");
    open.tell(workbenchSaid.draftKept);
    open.keep(null);
    expect(open.notice, "with nothing kept, nothing let go of").toBe(workbenchSaid.draftKept);
    open.keep(typed);
    open.open(MANY[1]!);
    expect(open.draft, "another's").toBeNull();
    open.open(MANY[0]!);
    expect(open.draft).toEqual(typed);
    open.keep(null);
    expect(open.draft).toBeNull();
  });

  it("keeps what was typed into its text where the page keeps it, for each example, so that a bench built again — the page left by one of its links and come back to — finds it, and says so; and says so of an example opened again with it", () => {
    const store = new Map<Example, { typed: string; over: string } | null>();
    const drafts = { get: (one: Example) => store.get(one) ?? null, set: (one: Example, draft: { typed: string; over: string } | null) => void store.set(one, draft) };
    const typed = { typed: "n = nights\nbars table: n", over: "n = nights" };
    const first = opened(MANY, { drafts }).open;
    first.keep(typed);
    expect(store.get(MANY[0]!)).toEqual(typed);
    const again = opened(MANY, { drafts }).open;
    expect([again.draft, again.notice], "built again").toEqual([typed, workbenchSaid.draftKept]);
    again.open(MANY[1]!);
    expect([again.draft, again.notice], "another").toEqual([null, "Opened here: Bars"]);
    again.open(MANY[0]!);
    expect([again.draft, again.notice], "opened again").toEqual([typed, workbenchSaid.draftKept]);
    again.keep(null);
    expect([store.get(MANY[0]!), again.notice], "applied, or thrown away").toEqual([null, ""]);
    expect(opened(MANY, { drafts, start: { text: "x = nights", said: "Opened as a link carried it." } }).open.notice, "what a link says first").toBe("Opened as a link carried it.");
  });

  it("keeps what is told of the last thing done, whoever tells it, through the runs that follow, until the next edit or the next thing told", async () => {
    const { open, drawn } = opened("n = nights");
    open.wake();
    const before = drawn();
    open.tell("Nights added.");
    expect([open.notice, drawn()]).toEqual(["Nights added.", before + 1]);
    await settle();
    expect(open.notice, "once it has run").toBe("Nights added.");
    open.tell("Wired: table of Nights into table of Bars.");
    expect(open.notice).toBe("Wired: table of Nights into table of Bars.");
    open.write("n", "from", 2010, true);
    expect(open.notice, "after an edit").toBe("");
  });

  /** What the review of How is this worked out? found: the line still said a picture's way was lit once Escape had let it go. */
  it("stops saying what it told of something that lasted, once that is over, if it is still what is said; and is drawn by whoever says it is over, who is drawing", () => {
    const { open, drawn } = opened("n = nights");
    open.tell("Each decade is worked out by Trend, lit with what it stands on.");
    const [before, tellings] = [drawn(), open.tellings];
    open.stopSaying("Each decade is worked out by Trend, lit with what it stands on.");
    expect([open.notice, drawn(), open.tellings]).toEqual(["", before, tellings]);
    open.tell("Nights added.");
    open.stopSaying("Each decade is worked out by Trend, lit with what it stands on.");
    expect(open.notice, "what was said since, still said").toBe("Nights added.");
  });

  it("says what it took back, and did again, as it steps back and forward, and nothing more where there is nothing to step to", () => {
    const { open, drawn } = opened("n = nights");
    open.tell("Opened as a link carried it.");
    const before = drawn();
    open.undo();
    open.redo();
    expect([open.notice, drawn()], "nothing to step to").toEqual(["Opened as a link carried it.", before]);
    open.write("n", "from", 2010, true);
    open.undo();
    expect(open.notice).toBe("Undone: Nights: from 2010. Redo does it again.");
    open.redo();
    expect(open.notice).toBe("Done again: Nights: from 2010. Undo takes it back.");
  });

  it("names what Undo would take back, and Redo do again, as a reader knows what they did: a dial set, a value typed, a node added, put in after another, taken out, a wire drawn, Reset, an agent's blueprint", async () => {
    const { open } = opened('place = dial "Station" value: WU\nn = nights place: place\nbars "Nights a year" table: n');
    open.wake();
    await settle();
    expect([open.undoing, open.redoing], "nothing done yet").toEqual(["", ""]);
    open.write("place", "value", "X4", true);
    expect(open.undoing, "a station said by its name, as the board says it").toBe("Station set to el Raval");
    for (const typed of [2, 20, 201, 2015]) open.write("n", "from", typed, false);
    open.write("n", "from", 2015, true);
    expect(open.undoing, "typed in one go").toBe("Nights: from 2015");
    await settle();
    expect(open.putAfter("n", "keep")?.readers).toEqual(["bars"]);
    expect(open.undoing).toBe("Keep rows put after Nights");
    const trend = open.add("trend", { x: 0, y: 0 }, { pin: "table", from: { node: "n", pin: "table" } });
    expect(open.undoing).toBe("Trend added, wired from Nights");
    open.takeOut([trend]);
    expect(open.undoing).toBe("Trend taken out");
    open.edit(withWire(open.now, { from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } }));
    expect(open.undoing).toBe("Nights wired into Nights a year");
    open.reset();
    expect(open.undoing).toBe("Reset");
    open.undo();
    expect([open.undoing, open.redoing, open.notice]).toEqual(["Nights wired into Nights a year", "Reset", "Undone: Reset. Redo does it again."]);
    open.ask("x = nights");
    expect(open.undoing).toBe("written by an agent");
    open.edit(open.laidOut("y = nights"), workbenchSaid.edit.tidy);
    expect(open.undoing, "in words its maker gives").toBe("Tidy");
  });

  /** What the review of Undo's sentences found: the list of steps calls a trend Each decade wherever it names it, and Undo called it Trend, taken out, or in the bars' sentence, with the fitted line from Trend. */
  it("names each node in what Undo and Redo say as the bench calls it, where it says how, in the blueprint as it stood: a node taken out, a step a line comes from, a node renamed, said once", async () => {
    // A bench that calls the trend by the number it works out, as the list of steps does, and every other node as the canvas does.
    const called = (state: Blueprint, id: string) => (id === "fit" ? state.nodes.find((node) => node.id === "decade")?.title : undefined);
    const { open } = opened('n = nights\nfit = trend table: n y: nights\ndecade = readout "Each decade" value: fit.per-ten\nbars table: n x: year y: nights line: fit.line', {}, {}, { positions: false, called });
    open.wake();
    await settle();
    open.write("bars", "x", "nights", true);
    expect(open.undoing, "a step a line comes from").toBe("Draw a bar for each nights, with the fitted line from Each decade where they stand one nights after another");
    open.edit(withTitle(open.now, "decade", "Per decade"));
    expect(open.undoing, "the number renamed, the trend called by it now, said once").toBe("Each decade renamed Per decade");
    open.takeOut(["fit"]);
    expect(open.undoing, "taken out, as it was called").toBe("Per decade taken out");
    open.undo();
    expect([open.redoing, open.notice]).toEqual(["Per decade taken out", "Undone: Per decade taken out. Redo does it again."]);
  });

  /** Unheld until the mutation tool broke it: a column said bare, Trend: year, as a choice from the kind's own list is. */
  it("says a column, or a value of one, written on a step whose data is on its way after what its input is called, as the step's row does, where its sentence would leave a hole; a choice from the kind's own list, as itself", async () => {
    const waiting: NodeKind = { ...aKit.kinds.get("nights")!, name: "far", title: "Far", run: (values, context) => (context.read("/data/far.json"), aKit.kinds.get("nights")!.run(values, context)) };
    const kit = { kinds: new Map([...aKit.kinds, ["far", waiting]]), types: aKit.types };
    const files = {
      read: (path: string): string => {
        throw new Pending(path);
      },
      listen: () => () => {},
    };
    const { open } = opened("f = far\nt = trend table: f\nk = keep table: f is: at-least", { kit, files });
    open.wake();
    await settle();
    const said = (id: string, pin: string, value: string) => (open.write(id, pin, value, true), open.undoing);
    expect([said("t", "x", "year"), said("k", "value", "2015"), said("k", "is", "at-most")]).toEqual(["Trend: along year", "Keep rows: value 2015", "Keep rows: is at most"]);
  });

  it("says whose it is: the page's own, as the page wrote it; yours, once changed, or as the reader left it last time; and from a link, as a link carried it, until it is changed", () => {
    const { open } = opened(MANY);
    expect(open.whose).toEqual({ is: "page", ...workbenchSaid.whose.page });
    open.write("n", "from", 2010, true);
    expect(open.whose).toEqual({ is: "yours", ...workbenchSaid.whose.yours });
    open.reset();
    expect(open.whose.is, "Reset").toBe("page");
    open.write("n", "from", 2010, true);
    open.write("n", "from", undefined, true);
    expect(open.whose.is, "written back as the page had it").toBe("page");
    const linked = opened(MANY, { start: { text: "x = nights place: X4" } }).open;
    expect(linked.whose).toEqual({ is: "link", ...workbenchSaid.whose.link });
    linked.write("x", "from", 2010, true);
    expect(linked.whose.is, "changed").toBe("yours");
    linked.undo();
    expect(linked.whose.is, "as the link had it again").toBe("link");
    expect(opened(MANY, { start: { text: "n = nights" } }).open.whose.is, "a link to the page's own").toBe("page");
    expect(opened(MANY, { start: { text: "x = nights" } }).open.whose.is, "the page's own under another name for a node nothing reads, which nothing shows").toBe("page");
    expect(opened(MANY, {}, { "Hot nights": "n = nights\nbars table: n" }).open.whose.is, "as the reader left it").toBe("yours");
  });

  it("knows which of the page's blueprints the reader changed: those opened on the visit, as they were left, the others as the reader's browser keeps them", () => {
    expect(opened(MANY).open.mine(MANY[1]!), "one neither opened nor kept").toBe(false);
    const { open } = opened(MANY, {}, { Bars: "m = nights" });
    const mine = () => MANY.map((example) => open.mine(example));
    expect(mine(), "Bars, kept from another visit").toEqual([false, true]);
    open.write("n", "from", 2010, true);
    open.open(MANY[1]!);
    expect(mine()).toEqual([true, true]);
    open.reset();
    expect(mine(), "Bars reset, though the browser kept it as it was when the page was opened").toEqual([true, false]);
    expect(opened(MANY, { start: { text: "x = nights" } }).open.mine(MANY[0]!), "as a link carried it, which the reader did not change").toBe(false);
  });

  /**
   * What the review of whose a blueprint is found: at the display, a module
   * put on another row was kept as the reader's version, which carries no
   * rows, so that once the page was opened again the page's own was marked
   * yours among the examples, and said to be as the reader left it, beside
   * a chip calling it the page's own.
   */
  it("calls the reader's own only what their browser can keep of it, the blueprint's text: what a bench draws beside it, a display's modules on other rows, is a step for Undo and no version of theirs, kept, marked or said to be kept; nor is a version kept that is the page's own", () => {
    const rows = new WeakMap<object, string>();
    const { open, told } = opened(MANY, {}, {}, { positions: false, beside: (state) => rows.get(state) ?? "" });
    const moved = { ...open.now };
    rows.set(moved, "n on the second row");
    open.edit(moved, "Hot nights put on another row");
    expect([open.undoing, told, open.own, open.whose.is, open.mine(MANY[0]!)], "a module put on another row").toEqual(["Hot nights put on another row", [null], false, "page", false]);
    open.open(MANY[1]!);
    expect(open.mine(MANY[0]!), "and left so").toBe(false);
    const again = opened(MANY, {}, { "Hot nights": "nights" }).open;
    expect([again.own, again.whose.is, again.notice, again.canUndo], "kept as the page wrote it, as a display wrote it").toEqual([false, "page", "", false]);
    again.open(MANY[1]!);
    expect(again.mine(MANY[0]!), "opened, and left").toBe(false);
    expect(opened(MANY, { start: { example: MANY[1]! } }, { "Hot nights": "nights" }).open.mine(MANY[0]!), "not opened on the visit").toBe(false);
  });

  it("counts each thing it says, the same words again among them, so that they can be read aloud again; an edit, which wipes what was said, or a run, is not one", async () => {
    const { open } = opened("n = nights");
    open.wake();
    const at = open.tellings;
    open.write("n", "from", 2010, true);
    open.write("n", "from", 2011, true);
    expect(open.tellings, "two edits").toBe(at);
    open.undo();
    open.undo();
    expect([open.notice, open.tellings], "Undo, twice").toEqual([workbenchSaid.undone("Nights: from 2010"), at + 2]);
    open.tell("Nights added.");
    open.tell("Nights added.");
    await settle();
    expect(open.tellings, "told twice, and run").toBe(at + 4);
  });

  describe("a filter given another column, or another test, by hand, at whichever bench", () => {
    const MONTHS = 't = your-data text: "year, whole\\n2008, yes\\n2007, yes\\n2009, no"\nwhole = keep "Only the whole years" table: t column: whole is: equals value: yes';
    /** The filter, its value turned by a dial on the board, which turns whatever else is wired from it too. */
    const dialled = (more = "") => opened(`${MONTHS.replace("value: yes", "value: which")}\nwhich = dial "Whole" value: yes${more}`).open;
    const valuesOf = (open: OpenBlueprint, id: string) => open.now.nodes.find((node) => node.id === id)?.values;
    const ran = async (open: OpenBlueprint) => {
      open.wake();
      await settle();
      return open;
    };

    it("writes its test and value again to keep every row of the new column, says what it asked before, and Undo takes all of it back in one step", async () => {
      const open = await ran(opened(MONTHS).open);
      open.write("whole", "column", "year", true);
      expect(valuesOf(open, "whole")).toEqual({ column: "year", is: "at-least", value: "2007" });
      expect(open.notice).toBe("Before: whole equals yes. Now: year is at least 2007, keeping every row. Undo brings it back.");
      await settle();
      expect(open.evaluation.get("whole")).toMatchObject({ state: "done", said: "3 of 3 rows" });
      expect(open.notice, "once it has run").toContain("Before: whole equals yes.");
      open.undo();
      expect(valuesOf(open, "whole")).toEqual({ column: "whole", is: "equals", value: "yes" });
    });

    it("sets the dial that turns its value, and nothing else, to keep every row with it, and says so; Undo takes back both in one step", async () => {
      const open = await ran(dialled());
      open.write("whole", "column", "year", true);
      expect([valuesOf(open, "whole"), valuesOf(open, "which")]).toEqual([{ column: "year", is: "at-least" }, { value: "2007" }]);
      expect(open.notice).toBe("Before: whole equals yes. Now: year is at least 2007, keeping every row; Whole set to 2007. Undo brings it back.");
      await settle();
      expect(open.evaluation.get("whole")).toMatchObject({ state: "done", said: "3 of 3 rows" });
      expect(open.dials()[0]?.editor).toMatchObject({ kind: "number", min: 2007, max: 2009 });
      open.undo();
      expect([valuesOf(open, "whole"), valuesOf(open, "which")]).toEqual([{ column: "whole", is: "equals" }, { value: "yes" }]);
    });

    it("sets a dial that turns its value to what the value starts with, where the filter is to ask for none", async () => {
      const open = await ran(opened(`${MONTHS.replace("column: whole is: equals value: yes", "column: year is: at-least value: which")}\nwhich = dial "From" value: 2008`).open);
      open.write("whole", "column", "whole", true);
      expect([valuesOf(open, "whole"), valuesOf(open, "which")]).toEqual([{ column: "whole", is: "has-a-value" }, { value: "" }]);
      expect(open.notice).toBe("Before: year is at least 2008. Now: whole has a value, keeping every row; From cleared. Undo brings it back.");
    });

    it("leaves a filter whose value comes from a dial that turns other inputs too, and says so, rather than turn the others with it", async () => {
      const open = await ran(dialled('\nother = keep "The others" table: t column: whole is: equals value: which'));
      open.write("whole", "column", "year", true);
      expect([valuesOf(open, "whole"), valuesOf(open, "which")]).toEqual([{ column: "year", is: "equals" }, { value: "yes" }]);
      expect(open.notice).toBe("Only the whole years still asks for what Whole gives, which turns other inputs too: turn it, or Undo.");
    });

    it("leaves a filter whose value comes from a node no hand turns, and says so", async () => {
      const word: NodeKind = { name: "word", title: "A word", role: "source", shelf: "Test", summary: "a word, made up for a test", inputs: [], outputs: [{ name: "word", label: "word", type: "text" }], run: () => ({ outputs: { word: "yes" } }) };
      const open = await ran(opened(`${MONTHS.replace("value: yes", "value: said.word")}\nsaid = word`, { kit: kitOf([...coreNodes, word], coreTypes) }).open);
      open.write("whole", "column", "year", true);
      expect(valuesOf(open, "whole")).toEqual({ column: "year", is: "equals" });
      expect(open.notice).toBe("Only the whole years still asks for what A word gives: Undo brings it back.");
    });

    it("lets its value go, given a test under which it keeps no row, and keeps every row until another is chosen; a test that keeps some keeps it", async () => {
      const open = await ran(opened(MONTHS.replace("column: whole is: equals value: yes", "column: year is: at-least value: 2007")).open);
      open.write("whole", "is", "below", true);
      expect(valuesOf(open, "whole")).toEqual({ column: "year", is: "below" });
      expect(open.notice).toBe("Before: year is at least 2007. Now: keeping every row until a value is chosen, as no row's year is below 2007. Undo brings it back.");
      await settle();
      expect(open.evaluation.get("whole")).toMatchObject({ state: "done", said: "3 of 3 rows · choose a value" });
      open.undo();
      open.write("whole", "is", "at-most", true);
      expect([valuesOf(open, "whole"), open.notice]).toEqual([{ column: "year", is: "at-most", value: "2007" }, ""]);
    });

    it("reads its value from the dial wired into it, not from what was written there before the wire, which no run reads", async () => {
      const open = await ran(opened(`${MONTHS.replace("column: whole is: equals value: yes", "column: year is: at-least value: 2007")}\nwhich = dial "From" value: 2015`).open);
      open.edit(withWire(open.now, { from: { node: "which", pin: "value" }, to: { node: "whole", pin: "value" } }));
      open.write("whole", "is", "below", true);
      expect([valuesOf(open, "which"), open.notice]).toEqual([{ value: 2015 }, ""]);
      await settle();
      expect(open.evaluation.get("whole")).toMatchObject({ state: "done", said: "3 of 3 rows" });
    });
  });

  it("takes a blueprint an agent wrote as an edit that can be undone", () => {
    const { open } = opened("n = nights");
    open.ask("x = nights\nbars table: x");
    expect([ids(open), open.notice]).toEqual([["x", "bars"], "Written by an agent. Undo, or Reset, goes back."]);
    open.undo();
    expect(ids(open)).toEqual(["n"]);
  });

  it("writes nothing of an example as it opens it again, so that what another tab of the page wrote of it since is not written over by a version that was only opened", () => {
    const { open, told } = opened(MANY);
    open.ask("n = nights\nbars table: n");
    open.open(MANY[1]!);
    told.splice(0);
    open.open(MANY[0]!);
    expect([told, ids(open)]).toEqual([[], ["n", "bars"]]);
  });

  it("takes a blueprint an agent wrote that is the one open as nothing done, and says so: no step for Undo, and no word of one", () => {
    const { open } = opened("n = nights\nbars table: n");
    open.tell("Nights added.");
    open.ask("n = nights\nbars table: n");
    expect([open.canUndo, open.notice]).toEqual([false, workbenchSaid.byAnAgentTheSame]);
  });

  it("adds a node of a kind under a name no other has, where the bench says, and says what it is called", () => {
    const { open } = opened("nights");
    expect(open.add("nights", { x: 12, y: 34 })).toBe("nights-2");
    expect(open.now.nodes.at(-1)).toEqual({ id: "nights-2", kind: "nights", x: 12, y: 34, values: {} });
  });

  it("adds a node right after one it is about, as a note added with a picture chosen is, so that the board and the text have it beside it", () => {
    const { open } = opened("n = nights\nb = bars table: n\nreadout value: 1");
    expect(open.add("note", { x: 0, y: 0 }, undefined, "b")).toBe("note");
    expect(ids(open)).toEqual(["n", "b", "note", "readout"]);
  });

  it("adds a node with one of its inputs fed at once from an output there is, as the one step Undo takes back", () => {
    const { open } = opened("n = nights");
    expect(open.add("bars", { x: 0, y: 0 }, { pin: "table", from: { node: "n", pin: "table" } })).toBe("bars");
    expect(open.now.wires).toEqual([{ from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } }]);
    open.undo();
    expect([ids(open), open.now.wires]).toEqual([["n"], []]);
  });

  it("takes a next step, and puts an input on the board, saying what was added", () => {
    const { open } = opened("n = nights from: 2010");
    const put = open.follow("n", { label: "Trend of nights", kind: "trend", from: "table", into: "table", values: { y: "nights" } }, (blueprint, step) => ({ ...blueprint, nodes: blueprint.nodes.map((node) => (node.id === step.id ? { ...node, x: 300, y: 40 } : node)) }));
    expect([put, open.now.nodes.at(-1)]).toEqual([{ added: "trend", readers: [], asBefore: [] }, { id: "trend", kind: "trend", x: 300, y: 40, values: { y: "nights" } }]);
    expect(open.promote("n", "from", { x: 0, y: 0 })).toBe("from");
    expect(open.now.wires.at(-1)).toEqual({ from: { node: "from", pin: "value" }, to: { node: "n", pin: "from" } });
    expect(open.promote("n", "nothing", { x: 0, y: 0 })).toBeNull();
  });

  /**
   * The fourth task of the study of the blueprints, which no reader did in
   * fewer than fifteen actions, and three never did: a filter added after a
   * table stood on its own, keeping rows where no one looked, and the answers
   * stayed as they were.
   */
  describe("a step put in after a node", () => {
    const READ_TWICE = 'n = nights\nbars "Nights a year" table: n\ntrend table: n y: nights\nreadout value: trend.per-ten';
    const KEEP = { label: "Keep some years…", kind: "keep", from: "table", into: "table", values: { column: "year", is: "at-least", value: "2000" } };
    const wiresOf = (open: OpenBlueprint) => open.now.wires.map(({ from, to }) => `${from.node}.${from.pin} → ${to.node}.${to.pin}`);
    const ran = async (text: string) => {
      const made = opened(text);
      made.open.wake();
      await settle();
      return made;
    };

    it("goes into the chain where, put in as it is offered, it gives back what it follows as it was, a filter keeping every year until one is chosen: what read the table reads the step, in one step, which one Undo takes back whole", async () => {
      const { open } = await ran(READ_TWICE);
      const before = open.now;
      expect(open.follow("n", KEEP)).toEqual({ added: "keep", readers: ["bars", "trend"], asBefore: [] });
      expect(wiresOf(open)).toEqual(["keep.table → bars.table", "keep.table → trend.table", "trend.per-ten → readout.value", "n.table → keep.table"]);
      open.undo();
      expect([open.now, open.canUndo]).toEqual([before, false]);
    });

    it("moves the picture and the figure after it together once a value is chosen on it, where they read it", async () => {
      const { open } = await ran(READ_TWICE);
      open.follow("n", KEEP);
      await settle();
      const nightsOf = (id: string) => {
        const result = open.evaluation.get(id);
        return result?.state === "done" ? (result.inputs["table"] as { rows: readonly { year: number }[] }).rows.map((row) => row.year) : [];
      };
      expect([nightsOf("bars"), nightsOf("trend")], "every year, until one is chosen").toEqual([
        [2000, 2001, 2002, 2003, 2004],
        [2000, 2001, 2002, 2003, 2004],
      ]);
      open.write("keep", "value", "2002", true);
      await settle();
      expect([nightsOf("bars"), nightsOf("trend")], "the picture and the trend read the years kept, and agree").toEqual([
        [2002, 2003, 2004],
        [2002, 2003, 2004],
      ]);
    });

    /**
     * What the review of the step that goes into the chain found: put in
     * where it changed what it was given, the ten with the most nights made
     * the trend after it one of ten scattered years, the files gathered into
     * boxes left the picture after them asking for a file, and a table joined
     * to another lost a correlation its rows; and nothing said so.
     */
    it("is set beside what it follows where, put in as it is offered, it would change at once what read it — some rows left out, the most first, a table joined to another — so that no answer moves, or stops, that the reader did not move", async () => {
      const changing: readonly Suggestion[] = [
        { ...KEEP, label: "Keep some years from 2002", values: { ...KEEP.values, value: "2002" } },
        { label: "The ten with the most nights", kind: "top", from: "table", into: "table", values: { by: "nights", count: 10 } },
        { label: "Join with Nights", kind: "join", from: "table", into: "left", values: {}, also: { from: { node: "m", pin: "table" }, into: "right" } },
      ];
      for (const offer of changing) {
        const { open } = await ran(`${READ_TWICE}\nm = nights from: 2001`);
        const wires = open.now.wires;
        const put = open.follow("n", offer);
        expect(put?.readers, offer.label).toEqual([]);
        expect(open.now.wires.slice(0, wires.length), offer.label).toEqual(wires);
      }
    });

    it("is set beside what it follows where it makes something else of it, a picture, a statistic, a table made of its rows, or cannot run yet: wired from it, and nothing that read it moved", async () => {
      const MONTHS = 'm = your-data text: "year, month, value\\n2007, 1, 3\\n2007, 2, 4\\n2008, 1, 5"\nlines "By month" table: m x: month y: value';
      for (const [text, offer] of [
        [READ_TWICE, { label: "Bars of nights", kind: "bars", from: "table", into: "table", values: {} }],
        [READ_TWICE, { label: "Summary of nights", kind: "summary", from: "table", into: "table", values: {} }],
        [READ_TWICE, { label: "A formula", kind: "formula", from: "table", into: "table", values: {} }],
        [MONTHS.replace("m = ", "n = ").replace("table: m", "table: n"), { label: "Mean of value by year", kind: "group", from: "table", into: "table", values: { by: "year", value: "value", how: "mean" } }],
      ] as const) {
        const { open } = await ran(text);
        const wires = open.now.wires;
        const put = open.follow("n", offer);
        expect(put?.readers, offer.label).toEqual([]);
        expect(open.now.wires, offer.label).toEqual([...wires, { from: { node: "n", pin: "table" }, to: { node: put?.added, pin: "table" } }]);
      }
    });

    it("joins what a join sets beside it, wherever it goes, and stands it after both", async () => {
      const { open } = await ran(`${READ_TWICE}\nm = nights from: 2001`);
      const join = { label: "Join with Nights", kind: "join", from: "table", into: "left", values: {}, also: { from: { node: "m", pin: "table" }, into: "right" } };
      const handed: unknown[] = [];
      open.follow("n", join, (blueprint, step) => {
        handed.push(step);
        return blueprint;
      });
      expect(wiresOf(open).filter((wire) => wire.endsWith("join.left") || wire.endsWith("join.right"))).toEqual(["n.table → join.left", "m.table → join.right"]);
      expect(handed).toEqual([{ id: "join", feeds: [{ node: "n", pin: "table" }, { node: "m", pin: "table" }], into: "left", readers: [] }]);
    });

    it("stands where the bench puts it, which is handed what it follows, the input it goes into and what reads it now, and may move what else it has to", async () => {
      const { open } = await ran(READ_TWICE);
      const barsAt = () => open.now.nodes.find((node) => node.id === "bars")?.x;
      const stood = barsAt();
      const handed: unknown[] = [];
      open.follow("n", KEEP, (blueprint, step) => {
        handed.push(step);
        return { ...blueprint, nodes: blueprint.nodes.map((node) => (node.id === step.id ? { ...node, x: 316 } : node.id === "bars" ? { ...node, x: 5000 } : node)) };
      });
      expect(handed).toEqual([{ id: "keep", feeds: [{ node: "n", pin: "table" }], into: "table", readers: ["bars", "trend"] }]);
      expect([open.now.nodes.find((node) => node.id === "keep")?.x, barsAt()]).toEqual([316, 5000]);
      open.undo();
      expect(barsAt(), "what moved to make room, taken back with it").toBe(stood);
    });

    it("is set beside what it follows where that is no table, nor becomes one, though it gives back what it was given: whether a step changes nothing is told of the tables a picture or a figure reads", async () => {
      const same: NodeKind = { name: "same", title: "The same", role: "step", shelf: "Test", summary: "a number as it is", inputs: [{ name: "value", label: "value", type: "number" }], outputs: [{ name: "value", label: "value", type: "number" }], run: ({ value }) => ({ outputs: { value } }) };
      const { open } = opened(READ_TWICE, { kit: kitOf([...aKit.kinds.values(), same], [...aKit.types.values()]) });
      open.wake();
      await settle();
      expect(open.putAfter("trend", "same")).toEqual({ added: "same", readers: [], asBefore: ["readout"] });
      expect(wiresOf(open)).toContain("trend.per-ten → readout.value");
    });

    it("puts a node of any kind after a node, as ＋ Node does with one chosen: wired from the first of its outputs the kind takes, into the chain where it changes nothing yet; nothing, where the kind takes nothing the node gives", async () => {
      const { open } = await ran(READ_TWICE);
      expect(open.putAfter("n", "keep")).toEqual({ added: "keep", readers: ["bars", "trend"], asBefore: [] });
      expect(open.now.nodes.at(-1)).toMatchObject({ kind: "keep", values: {} });
      expect(open.putAfter("trend", "readout")).toEqual({ added: "readout-2", readers: [], asBefore: [] });
      expect(open.now.wires.at(-1)).toEqual({ from: { node: "trend", pin: "per-ten" }, to: { node: "readout-2", pin: "value" } });
      const edits = open.now;
      expect([open.putAfter("bars", "keep"), open.putAfter("n", "nights"), open.putAfter("gone", "keep")]).toEqual([null, null, null]);
      expect(open.now, "nothing put, nothing done").toBe(edits);
    });

    /** What the review of the ＋ on a wire found: Group, taken from the ＋ on the wire into Trend, stood beside it, and nothing said that nothing read it. */
    it("says, of a step set beside the chain it would have changed, the nodes that read what it follows as before; of one put into the chain, or that nothing would have read, none", async () => {
      const { open } = await ran(READ_TWICE);
      expect(open.putAfter("n", "group")).toEqual({ added: "group", readers: [], asBefore: ["bars", "trend"] });
      expect(wiresOf(open)).toEqual(["n.table → bars.table", "n.table → trend.table", "trend.per-ten → readout.value", "n.table → group.table"]);
      expect(open.putAfter("group", "group")?.asBefore, "after a node nothing reads").toEqual([]);
    });

    /**
     * What the review of the step that goes into the chain found with a dial
     * chosen: the menu of ＋ Node said it chose what came after the dial, and
     * the dial's value went into the column of the filter taken.
     */
    it("says whether anything can be put after a node, as ＋ Node puts what is taken with it chosen: after one that gives something, but not after a picture, which gives nothing, nor a dial, which a hand wires into what it turns", async () => {
      const { open } = await ran(`${READ_TWICE}\nplace = dial value: X4\nnote text: "a remark"`);
      const puttable = (id: string) =>
        [...aKit.kinds.keys()].some((kind) => {
          const put = open.putAfter(id, kind);
          if (put) open.undo();
          return put !== null;
        });
      expect(["n", "trend", "bars", "readout", "place", "note", "gone"].map((id) => [id, open.followable(id)])).toEqual([
        ["n", true],
        ["trend", true],
        ["bars", false],
        ["readout", false],
        ["place", false],
        ["note", false],
        ["gone", false],
      ]);
      expect(open.now.nodes.map((node) => [node.id, open.followable(node.id)]), "as ＋ Node finds it").toEqual(open.now.nodes.map((node) => [node.id, puttable(node.id)]));
    });

    /**
     * What the review of the step that goes into the chain found on a slow
     * line: the station turned, and a filter put in before its file came was
     * set beside, where a moment later it would have gone into the chain.
     */
    it("is judged, while what it follows waits for a file, on what that last gave: put in, what read it reads the step once the file comes; and set beside where it has never given anything", async () => {
      const here = new Set(["/data/far-2000.json"]);
      let arrived = () => {};
      const nights = aKit.kinds.get("nights") as NodeKind;
      const far: NodeKind = { ...nights, name: "far", run: (inputs, context) => (context.read(`/data/far-${inputs["from"]}.json`), nights.run(inputs, context)) };
      const kit = kitOf([...aKit.kinds.values(), far], [...aKit.types.values()]);
      const files = {
        read: (path: string) => {
          if (!here.has(path)) throw new Pending(path);
          return "";
        },
        listen: (listener: () => void) => {
          arrived = listener;
          return () => {};
        },
      };
      const { open } = opened("f = far\nbars table: f\ntrend table: f y: nights", { kit, files });
      open.wake();
      await settle();
      open.write("f", "from", 2010, true);
      await settle();
      expect(open.evaluation.get("f")?.state).toBe("waiting");
      expect(open.putAfter("f", "keep")).toEqual({ added: "keep", readers: ["bars", "trend"], asBefore: [] });
      here.add("/data/far-2010.json");
      arrived();
      await settle();
      const bars = open.evaluation.get("bars");
      expect(bars?.state === "done" && (bars.inputs["table"] as { rows: readonly { year: number }[] }).rows.map((row) => row.year)).toEqual([2010, 2011, 2012, 2013, 2014]);
      const never = opened("f = far from: 1999\nbars table: f", { kit, files }).open;
      never.wake();
      await settle();
      expect(never.putAfter("f", "keep")).toEqual({ added: "keep", readers: [], asBefore: ["bars"] });
    });

    it("puts a node of a kind after one output of a node, and no other, as a ＋ on a wire out of it does", async () => {
      const { open } = await ran(READ_TWICE);
      expect(open.putAfter("trend", "readout", undefined, "slope")).toEqual({ added: "readout-2", readers: [], asBefore: [] });
      expect(open.now.wires.at(-1)).toEqual({ from: { node: "trend", pin: "slope" }, to: { node: "readout-2", pin: "value" } });
      const edits = open.now;
      expect([open.putAfter("n", "keep", undefined, "nothing"), open.putAfter("trend", "keep", undefined, "per-ten")]).toEqual([null, null]);
      expect(open.now, "nothing put, nothing done").toBe(edits);
    });
  });

  /**
   * The study of the blueprints found a step taken away leaving what read it
   * with nothing to read, the picture blank and the figure gone, where the
   * reader had only wanted it gone from the chain.
   */
  describe("a node taken out", () => {
    const CHAINED = 'n = nights\nkeep table: n column: year is: at-least value: 2002\nbars "Nights a year" table: keep\ntrend table: keep y: nights\nreadout value: trend.per-ten';
    const wiresOf = (open: OpenBlueprint) => open.now.wires.map(({ from, to }) => `${from.node}.${from.pin} → ${to.node}.${to.pin}`);

    it("takes a step out of the chain it stood in, joined again, as one step: what read it reads what fed it, said by which reads what, and one Undo puts it all back", () => {
      const { open } = opened(CHAINED);
      const before = open.now;
      expect(open.takeOut(["keep"])).toEqual({ joined: [{ from: "n", readers: ["bars", "trend"] }], dials: [] });
      expect(wiresOf(open)).toEqual(["n.table → bars.table", "n.table → trend.table", "trend.per-ten → readout.value"]);
      expect(ids(open)).toEqual(["n", "bars", "trend", "readout"]);
      open.undo();
      expect([open.now, open.canUndo]).toEqual([before, false]);
    });

    it("takes out what stood in no chain as taking it away does, joining nothing: a source, a picture, a figure's trend, a join", () => {
      for (const [text, id, wires] of [
        [CHAINED, "n", ["keep.table → bars.table", "keep.table → trend.table", "trend.per-ten → readout.value"]],
        [CHAINED, "bars", ["n.table → keep.table", "keep.table → trend.table", "trend.per-ten → readout.value"]],
        [CHAINED, "trend", ["n.table → keep.table", "keep.table → bars.table"]],
        ["n = nights\nm = nights\nboth = join left: n right: m\nbars table: both", "both", []],
      ] as const) {
        const { open } = opened(text);
        expect([open.takeOut([id]), wiresOf(open)], id).toEqual([{ joined: [], dials: [] }, wires]);
      }
    });

    it("takes several out at once, as one step, the chain joined again past all of them", () => {
      const { open } = opened('n = nights\nkeep table: n column: year is: at-least value: 2002\nsorted = sort table: keep by: year\nbars "Nights a year" table: sorted');
      expect(open.takeOut(["sorted", "keep"])).toEqual({ joined: [{ from: "n", readers: ["bars"] }], dials: [] });
      expect(wiresOf(open)).toEqual(["n.table → bars.table"]);
      open.undo();
      expect([ids(open), open.canUndo]).toEqual([["n", "keep", "sorted", "bars"], false]);
    });

    it("does nothing, and keeps no step, where nothing it is asked to take out is there", () => {
      const { open } = opened(CHAINED);
      const before = open.now;
      expect([open.takeOut(["gone"]), open.now, open.canUndo]).toEqual([{ joined: [], dials: [] }, before, false]);
    });

    /**
     * What the review of Delete found: in One season, the filter of the
     * season taken out, the board still showed the Season dial, turning
     * nothing, over a chart of every month, where it had chosen the summer.
     */
    it("takes out with it, in the same step, a dial that turned nothing else, which would stand on the board turning nothing, and says which; a dial that turns something else too stays", () => {
      const { open } = opened('from = dial "From" value: 2002\nn = nights\nkeep table: n column: year is: at-least value: from\nbars "Nights a year" table: keep');
      const before = open.now;
      expect(open.takeOut(["keep"])).toEqual({ joined: [{ from: "n", readers: ["bars"] }], dials: ["from"] });
      expect([ids(open), wiresOf(open)]).toEqual([["n", "bars"], ["n.table → bars.table"]]);
      open.undo();
      expect([open.now, open.canUndo]).toEqual([before, false]);
      const shared = opened('from = dial "From" value: 2002\nn = nights from: from\nkeep table: n column: year is: at-least value: from\nbars "Nights a year" table: keep');
      expect(shared.open.takeOut(["keep"]).dials).toEqual([]);
      expect(ids(shared.open)).toEqual(["from", "n", "bars"]);
      const away = opened('place = dial "Station" value: X4\nn = nights place: place\nbars table: n');
      expect(away.open.takeOut(["n"]), "a source taken away, with what turned it").toEqual({ joined: [], dials: ["place"] });
      expect(ids(away.open)).toEqual(["bars"]);
      const chosen = opened('place = dial "Station" value: X4\nn = nights place: place\nbars table: n');
      expect(chosen.open.takeOut(["n", "place"]).dials, "a dial chosen with it is among what is taken out, not said again").toEqual([]);
    });

    it("names once a node that read what was taken out twice, as a join of a table with itself", () => {
      const { open } = opened("n = nights\nkeep table: n\nboth = join left: keep right: keep\nbars table: both");
      expect(open.takeOut(["keep"]).joined).toEqual([{ from: "n", readers: ["both"] }]);
      expect(wiresOf(open)).toEqual(["n.table → both.left", "n.table → both.right", "both.table → bars.table"]);
    });
  });

  it("says what its board holds, how each input is written, and what could come next, once it has run", async () => {
    const { open } = opened('place = dial "Station" value: X4\nn = nights place: place\nbars "Nights a year" table: n');
    open.wake();
    await settle();
    expect(open.dials().map((dial) => [dial.label, dial.said])).toEqual([["Station", "el Raval"]]);
    expect(open.cards().map((card) => [card.title, card.painting?.caption])).toEqual([["Nights a year", "nights by year, 5 bars"]]);
    expect(open.editorsOf(open.now.nodes[1]!).get("from")).toMatchObject({ kind: "number", min: 1990 });
    expect(open.nextFor("n").map((offer) => offer.label)).toContain("Trend of nights");
  });

  it("offers a way to write each input a hand writes, a number, some words, yes or no, and none to write what a hand does not, a table, which is read from what feeds it: words written there are never read", async () => {
    const { open } = opened("n = nights\nk = keep\ns = scatter");
    open.wake();
    await settle();
    const [nights, keep, scatter] = open.now.nodes;
    const written = (node: typeof nights) => [...open.editorsOf(node!)].map(([pin, editor]) => `${pin}: ${editor.kind}`);
    expect([written(nights), written(keep), written(scatter)]).toEqual([
      ["from: number", "place: choice"],
      ["column: choice", "is: choice", "value: text"],
      ["x: choice", "y: choice", "colour: choice", "label: choice", "fit: flag", "caption: text"],
    ]);
  });

  it("offers a kind on trial, among what could come next, only while its flag is on", async () => {
    const trial = { ...(aKit.kinds.get("trend") as NonNullable<ReturnType<typeof aKit.kinds.get>>), flag: "recipes" };
    const kit = { kinds: new Map([...aKit.kinds, ["trend", trial]]), types: aKit.types };
    const offered = async (isOn?: (flag: string) => boolean) => {
      const { open } = opened("n = nights", { kit, ...(isOn && { isOn }) });
      open.wake();
      await settle();
      return [open.offers(trial), open.nextFor("n").some((offer) => offer.kind === "trend")];
    };
    expect(await offered()).toEqual([false, false]);
    expect(await offered((flag) => flag === "recipes")).toEqual([true, true]);
  });

  it("is written as text to be written in, every node named, and linked to as it now is, every node called what it was: the link saying where its nodes stand only for a bench that places them", () => {
    const { open } = opened("n = nights\nbars table: n");
    open.write("n", "from", 2010, true);
    expect(open.text()).toBe("n = nights from: 2010\nbars = bars table: n");
    expect(open.link()).toBe("link:n = nights from: 2010\nbars table: n");
    expect(opened("n = nights\nbars table: n", {}, {}, { positions: true }).open.link()).toMatch(/^link:n = nights @ \d+ \d+\nbars table: n @ \d+ \d+$/);
    const taken = opened("n = nights\nbars table: n\nbars table: n").open;
    taken.takeOut(["bars"]);
    expect([taken.text(), taken.link()], "the second of two pictures, the first taken out").toEqual(["n = nights\nbars-2 = bars table: n", "link:n = nights\nbars-2 = bars table: n"]);
  });

  /**
   * The text a reader writes in at a bench: it names every node, so a line
   * written among its lines is a node of its own, and no other is called
   * by another name, which would hand it where another stood, a module's
   * row at the display, what is chosen. What Apply did, after a node was
   * taken out, was lay the whole canvas out again.
   */
  describe("its text written by hand", () => {
    const PLACED = "n = nights @ 10 20\nbars table: n @ 300 40\nbars table: n @ 300 260";
    const standing = (open: OpenBlueprint) => open.now.nodes.map((node) => [node.id, node.x, node.y]);

    it("is nothing done, applied as it stands: no step, and every node where it stood", () => {
      const { open } = opened(PLACED);
      const before = open.now;
      expect(open.rewrite(open.text())).toEqual([]);
      expect([open.canUndo, open.now]).toEqual([false, before]);
    });

    it("reads back, applied as it stands after a node was taken out, every node it had, where it stood: the one of the same kind left keeps its name", () => {
      const { open } = opened(PLACED);
      open.takeOut(["bars"]);
      const before = open.now;
      open.rewrite(open.text());
      expect([open.now, open.undoing]).toEqual([before, "Bars taken out"]);
      expect(standing(open)).toEqual([
        ["n", 10, 20],
        ["bars-2", 300, 260],
      ]);
    });

    it("renames nothing for a line written above another of its kind, given no name: the node written anew is named apart, and stands where the bench puts it; every other stands where it stood, and is what it was", () => {
      const { open } = opened(PLACED);
      const lines = open.text().split("\n");
      const asked: (readonly string[])[] = [];
      const placed = (blueprint: Blueprint, anew: readonly string[]) => {
        asked.push(anew);
        return { ...blueprint, nodes: blueprint.nodes.map((node) => (anew.includes(node.id) ? { ...node, x: 600, y: 480 } : node)) };
      };
      expect(open.rewrite([lines[0], 'bars "Written above" table: n', ...lines.slice(1)].join("\n"), placed)).toEqual(["bars-3"]);
      expect(asked).toEqual([["bars-3"]]);
      expect(standing(open)).toEqual([
        ["n", 10, 20],
        ["bars-3", 600, 480],
        ["bars", 300, 40],
        ["bars-2", 300, 260],
      ]);
      expect(open.now.nodes.find((node) => node.id === "bars-3")?.title).toBe("Written above");
      open.undo();
      expect(ids(open), "one Undo takes it all back").toEqual(["n", "bars", "bars-2"]);
    });

    it("lays a text out as a page's blueprint is laid out where nothing it names stood, and no line says where: written whole anew, it has nothing to stand beside", () => {
      const { open } = opened(PLACED);
      const asked: Blueprint[] = [];
      expect(open.rewrite("m = nights\nshow-table table: m", (blueprint) => (asked.push(blueprint), blueprint))).toEqual(["m", "show-table"]);
      expect([asked, open.now]).toEqual([[], open.laidOut("m = nights\nshow-table table: m")]);
    });

    it("puts a node whose line says where it stands there, one it names anew among them", () => {
      const { open } = opened(PLACED);
      open.rewrite("n = nights @ 7 9\nbars = bars table: n\nbars-2 = bars table: n\nmore = nights @ -40 -60", () => {
        throw new Error("nothing to place");
      });
      expect(standing(open)).toEqual([
        ["n", 7, 9],
        ["bars", 300, 40],
        ["bars-2", 300, 260],
        ["more", -40, -60],
      ]);
    });
  });

  it("runs nothing more once it is stopped, and no longer listens for files", async () => {
    let listening = true;
    const { open } = opened("n = nights", { files: { read: () => "", listen: () => () => void (listening = false) } });
    open.wake();
    open.stop();
    await settle();
    expect([open.evaluation.size, listening]).toEqual([0, false]);
  });
});

/** Where the reader's own blueprints are kept, as a page keeps them: read, the list as it was last written; and the names in it, each time it is written. */
function keptList(held: Yours[] = []) {
  const written: (readonly string[])[] = [];
  let now: readonly Yours[] = held;
  const yours = {
    get: () => now,
    set: (list: readonly Yours[]) => {
      now = [...list];
      written.push(list.map((one) => one.title));
    },
  };
  return { yours, written };
}

describe("a blueprint of the reader's own, begun at a bench", () => {
  it("begins from a source, called what the source is, numbered where one of the blueprints is called so already, and is opened, kept in the reader's browser among their own, and theirs: there is no page's own for Reset to go back to", () => {
    const { yours, written } = keptList();
    const { open, shown } = opened(MANY, { yours });
    const begun = open.begin("nights");
    expect([begun.title, begun.slug, begun.about]).toEqual(["Nights", "yours-1", "Yours, begun from Nights."]);
    expect([open.example, shown.at(-1), open.examples, written.at(-1)]).toEqual([begun, begun, [...MANY, begun], ["Nights"]]);
    expect([open.isYours(begun), open.isYours(MANY[0]!), open.mine(begun)]).toEqual([true, false, true]);
    expect([ids(open), open.whose, open.own, open.canReset, open.canUndo, open.notice]).toEqual([["nights"], { is: "yours", ...workbenchSaid.whose.begun }, true, false, false, workbenchSaid.yours.begun("Nights")]);
    open.reset();
    expect([ids(open), open.canUndo, open.notice], "Reset, which has nothing to go back to").toEqual([["nights"], false, workbenchSaid.yours.begun("Nights")]);
    const again = open.begin("nights");
    expect([again.title, again.slug, open.examples, written.at(-1)]).toEqual(["Nights 2", "yours-2", [...MANY, begun, again], ["Nights", "Nights 2"]]);
    expect([open.open(MANY[0]!), open.canReset, open.whose.is], "the page's own, as before").toEqual([true, false, "page"]);
  });

  it("begins only from a kind that brings data in, one on trial only while its flag is on", () => {
    const trial: NodeKind = { ...aKit.kinds.get("nights")!, name: "far", title: "Far", flag: "recipes" };
    const kit = { kinds: new Map([...aKit.kinds, ["far", trial]]), types: aKit.types };
    expect(opened(MANY, { kit }).open.sources().map((kind) => kind.name)).toEqual(["your-data", "nights"]);
    expect(opened(MANY, { kit, isOn: (flag) => flag === "recipes" }).open.sources().map((kind) => kind.name)).toEqual(["your-data", "nights", "far"]);
  });

  it("puts in after its source, once the source has answered, the picture what comes next offers it first, laid out beside it, as part of what was begun, which Undo does not take apart; and, once it has run and been drawn, tells the bench which it is", async () => {
    const pictured: string[][] = [];
    const told: (string | null)[] = [];
    let drawn: string[] = [];
    const open: OpenBlueprint = new OpenBlueprint(
      { kit: aKit, files: { read: () => "", listen: () => () => {} }, examples: MANY, own: { get: () => null, set: (_, text) => void told.push(text) }, linkTo: String, copy: async () => {} },
      () => (drawn = open.cards().flatMap((card) => (card.painting ? [card.title] : []))),
      { positions: true },
      undefined,
      (picture) => pictured.push([picture, ...drawn]),
    );
    open.wake();
    open.begin("nights");
    expect([ids(open), pictured]).toEqual([["nights"], []]);
    await settle();
    expect([ids(open), open.canUndo, open.whose.is]).toEqual([["nights", "bars"], false, "yours"]);
    expect(open.now.wires).toEqual([{ from: { node: "nights", pin: "table" }, to: { node: "bars", pin: "table" } }]);
    const [source, bars] = open.now.nodes;
    expect([bars!.x > source!.x, bars!.y], "a column to the right of its source, as tidying lays it out").toEqual([true, source!.y]);
    expect(told.at(-1), "kept with it").toMatch(/^nights = nights @ -?\d+ -?\d+\nbars table: nights x: year y: "nights" @ -?\d+ -?\d+$/);
    expect(open.notice, "what was said of it as it began").toBe(workbenchSaid.yours.begun("Nights"));
    await settle();
    expect(pictured, "told once, the picture drawn painted").toEqual([["bars", "Bars"]]);
  });

  it("puts in the first picture what comes next offers that can be drawn of what its source gave: after two hundred and fifty years, too many to be bars, the table of them shown", async () => {
    const nights = aKit.kinds.get("nights")!;
    const long: NodeKind = {
      ...nights,
      name: "long",
      title: "Long",
      run: () => ({ outputs: { table: { columns: [{ name: "year", kind: "number", key: true }, { name: "nights", kind: "number", unit: "nights" }], rows: Array.from({ length: 250 }, (_, at) => ({ year: 1776 + at, nights: at % 30 })) } } }),
    };
    const { open } = opened(MANY, { kit: { kinds: new Map([...aKit.kinds, ["long", long]]), types: aKit.types } });
    open.wake();
    open.begin("long");
    await settle();
    expect(open.nextFor("long").find((offer) => aKit.kinds.get(offer.kind)?.role === "paint")?.kind, "offered first, and too many to be drawn").toBe("bars");
    await settle();
    expect([ids(open), open.cards().map((card) => [card.title, card.painting !== undefined])]).toEqual([["long", "show-table"], [["Table", true]]]);
  });

  it("gives its picture to one begun and left, or the page loaded again, before its source answered, once it does, where nothing was kept of it since; not to one whose picture the reader took out", async () => {
    const kept = new Map<string, string>();
    const own = { get: (one: Example) => kept.get(one.slug) ?? null, set: (one: Example, text: string | null) => void (text === null ? kept.delete(one.slug) : kept.set(one.slug, text)) };
    let held: Yours[] = [];
    const yours = { get: () => held, set: (list: readonly Yours[]) => void (held = [...list]) };
    // Begun where it does not run, as on a page left at once: the source never answered there.
    const left = opened(MANY, { yours, own }).open;
    const begun = left.begin("nights");
    left.stop();
    const again = opened(MANY, { yours, own, start: { example: begun } }).open;
    again.wake();
    await settle();
    await settle();
    expect([ids(again), kept.has("yours-1")], "the page loaded again").toEqual([["nights", "bars"], true]);
    again.takeOut(["bars"]);
    const third = opened(MANY, { yours, own, start: { example: begun } }).open;
    third.wake();
    await settle();
    await settle();
    expect(ids(third), "its picture taken out by the reader").toEqual(["nights"]);
    const away = opened(MANY, { yours }).open;
    away.wake();
    const other = away.begin("nights");
    away.open(MANY[0]!);
    await settle();
    away.open(other);
    await settle();
    await settle();
    expect(ids(away), "left for another before its source answered, and opened again").toEqual(["nights", "bars"]);
  });

  it("gives no picture to a blueprint of the page's that is a source alone: the page wrote it so", async () => {
    const { open, told } = opened(MANY);
    open.wake();
    await settle();
    await settle();
    expect([ids(open), open.canUndo, told]).toEqual([["n"], false, []]);
  });

  it("waits for a file its source is fetching before it puts the picture in; and puts none in a blueprint the reader changed first, or left for another", async () => {
    let here = false;
    let arrived = () => {};
    const waiting: NodeKind = { ...aKit.kinds.get("nights")!, name: "far", title: "Far", run: (values, context) => (context.read("/data/far.json"), aKit.kinds.get("nights")!.run(values, context)) };
    const kit = { kinds: new Map([...aKit.kinds, ["far", waiting]]), types: aKit.types };
    const files = {
      read: (path: string) => {
        if (!here) throw new Pending(path);
        return "";
      },
      listen: (listener: () => void) => {
        arrived = listener;
        return () => {};
      },
    };
    const { open } = opened(MANY, { kit, files });
    open.wake();
    open.begin("far");
    await settle();
    expect(ids(open), "waiting").toEqual(["far"]);
    here = true;
    arrived();
    await settle();
    expect(ids(open), "come").toEqual(["far", "bars"]);
    here = false;
    const changed = open.begin("far");
    open.write("far", "from", 2010, true);
    here = true;
    arrived();
    await settle();
    expect([open.example, ids(open)], "changed first").toEqual([changed, ["far"]]);
    here = false;
    open.begin("far");
    open.open(MANY[1]!);
    here = true;
    arrived();
    await settle();
    expect(ids(open), "left for another").toEqual(["m", "bars"]);
  });

  /** The review of New found nothing offered after a source whose file was still on its way, and the row under the canvas saying nothing is. */
  it("says that what could come after a node is still to come while the file it reads, or a node before it reads, is on its way, and whose file that is; not after a picture, after which nothing comes, nor once the file has come", async () => {
    let here = false;
    let arrived = () => {};
    const waiting: NodeKind = { ...aKit.kinds.get("nights")!, name: "far", title: "Far", run: (values, context) => (context.read("/data/far.json"), aKit.kinds.get("nights")!.run(values, context)) };
    const kit = { kinds: new Map([...aKit.kinds, ["far", waiting]]), types: aKit.types };
    const files = {
      read: (path: string) => {
        if (!here) throw new Pending(path);
        return "";
      },
      listen: (listener: () => void) => {
        arrived = listener;
        return () => {};
      },
    };
    // A filter put to a test there is none of fails, and holds back the step after it: whose data never comes, since none is on its way.
    const { open } = opened("f = far\nk = keep table: f\nb = bars table: k\nn = nights\nx = keep table: n is: nonesuch value: 3\ny = keep table: x", { kit, files });
    open.wake();
    await settle();
    const coming = () => ["f", "k", "b", "n", "x", "y"].map((id) => [id, open.nextFor(id).length > 0, open.nextComing(id)]);
    expect(open.evaluation.get("y")).toMatchObject({ state: "blocked", by: "x" });
    expect(coming(), "on its way").toEqual([
      ["f", false, "f"],
      ["k", false, "f"],
      ["b", false, undefined],
      ["n", true, undefined],
      ["x", false, undefined],
      ["y", false, undefined],
    ]);
    here = true;
    arrived();
    await settle();
    expect(coming(), "come").toEqual([
      ["f", true, undefined],
      ["k", true, undefined],
      ["b", false, undefined],
      ["n", true, undefined],
      ["x", false, undefined],
      ["y", false, undefined],
    ]);
  });

  it("is renamed, kept so, what was typed without the spaces round it; a name of nothing, or a blueprint of the page's, is left as it is", () => {
    const { yours, written } = keptList();
    const { open } = opened(MANY, { yours });
    const begun = open.begin("nights");
    open.rename(begun, "  My nights ");
    expect([open.example.title, open.examples.at(-1)?.title, written.at(-1)]).toEqual(["My nights", "My nights", ["My nights"]]);
    open.rename(begun, "   ");
    open.rename(MANY[0]!, "Mine");
    expect([begun.title, MANY[0]!.title, written.length]).toEqual(["My nights", "Hot nights", 2]);
  });

  it("is thrown away: no longer among the blueprints, nothing of it kept in the reader's browser, its text nor what was typed into it and not applied, and the page's first opened where it was the one open; a blueprint of the page's is never thrown away", () => {
    const { yours, written } = keptList();
    const dropped: string[] = [];
    const drafts = { get: () => null, set: (example: Example, draft: unknown) => void (draft === null && dropped.push(example.slug)) };
    const { open, told, shown } = opened(MANY, { yours, drafts });
    const one = open.begin("nights");
    const two = open.begin("nights");
    // What beginning them let go of, which was nothing of theirs.
    dropped.length = 0;
    open.throwAway(one);
    expect([open.examples, open.example, written.at(-1), told.at(-1), dropped]).toEqual([[...MANY, two], two, ["Nights 2"], null, ["yours-1"]]);
    open.throwAway(two);
    expect([open.examples, open.example, shown.at(-1), written.at(-1), open.notice]).toEqual([MANY, MANY[0], MANY[0], [], workbenchSaid.yours.thrownAway("Nights 2")]);
    open.throwAway(MANY[1]!);
    expect([open.examples, written.length]).toEqual([MANY, 4]);
  });

  it("is begun under an address none of the reader's own has as the page keeps them now, another tab of the page having begun one since this one read them, which is kept with it; and is given nothing kept under that address before", () => {
    const { kept, texts, own, yours } = keptHere();
    const drafts = new Map<string, unknown>();
    const { open } = opened(MANY, { yours, own, drafts: { get: () => null, set: (one, draft) => void (draft === null ? drafts.delete(one.slug) : drafts.set(one.slug, draft)) } });
    kept.held = [{ title: "Days", slug: "yours-1", about: "Yours, begun from Days.", text: "d = nights" }];
    texts.set("yours-2", "old = nights\nbars table: old");
    drafts.set("yours-2", { typed: "old", over: "old" });
    const begun = open.begin("nights");
    expect([begun.slug, kept.held.map((one) => one.title), ids(open), texts.has("yours-2"), drafts.has("yours-2")]).toEqual(["yours-2", ["Days", "Nights"], ["nights"], false, false]);
  });

  it("is renamed, and thrown away, over the reader's own as the page keeps them now: one another tab of the page began meanwhile is kept", () => {
    const { kept, own, yours } = keptHere();
    const { open } = opened(MANY, { yours, own });
    const begun = open.begin("nights");
    kept.held = [...kept.held, { title: "Days", slug: "yours-2", about: "Yours, begun from Days.", text: "d = nights" }];
    open.rename(begun, "My nights");
    expect(kept.held.map((one) => one.title), "renamed").toEqual(["My nights", "Days"]);
    kept.held = [...kept.held, { title: "Rain", slug: "yours-3", about: "Yours, begun from Rain.", text: "r = nights" }];
    open.throwAway(begun);
    expect(kept.held.map((one) => one.title), "thrown away").toEqual(["Days", "Rain"]);
  });

  it("is opened with the page's blueprints as the reader's browser keeps it, its text as they left it, and said to be theirs, and the next begun is called what none of them is", () => {
    const mine: Yours = { title: "Nights", slug: "yours-1", about: "Yours, begun from Nights.", text: "nights" };
    const { yours } = keptList([mine]);
    const { open } = opened(MANY, { yours, start: { example: mine } }, { Nights: "nights\nbars table: nights" });
    expect([open.examples, open.example, ids(open), open.whose.is, open.canReset, open.notice]).toEqual([[...MANY, mine], mine, ["nights", "bars"], "yours", false, ""]);
    expect(opened(MANY, { yours }).open.open(mine), "opened from the list").toBe(true);
    const next = open.begin("nights");
    expect([next.title, next.slug]).toEqual(["Nights 2", "yours-2"]);
  });
});

/** Where the reader's own blueprints and their texts are kept, as a page keeps them: each read as it was last written. */
function keptHere(held: Yours[] = []) {
  const texts = new Map<string, string>();
  const kept = { held };
  const own = { get: (one: Example) => texts.get(one.slug) ?? null, set: (one: Example, text: string | null) => void (text === null ? texts.delete(one.slug) : texts.set(one.slug, text)) };
  const yours = { get: () => kept.held, set: (list: readonly Yours[]) => void (kept.held = [...list]) };
  return { kept, texts, own, yours };
}

describe("a link of a blueprint of the reader's own, followed", () => {
  const start = { text: "x = nights", name: "Hot nights" };

  it("takes it in among the reader's own here: under the name it carried, numbered where one is called so already, as it came, theirs with nothing for Reset to go back to, kept, its address told, and said so; never under the name and words of the page's first", async () => {
    const { kept, texts, own, yours } = keptHere();
    const { open, shown } = opened(MANY, { yours, own, start });
    const taken = kept.held[0]!;
    expect([kept.held.length, open.example, shown, taken.title, taken.slug, taken.about]).toEqual([1, taken, [taken], "Hot nights 2", "yours-1", workbenchSaid.yours.linked]);
    expect([ids(open), open.isYours(taken), open.whose.is, open.canReset, open.canUndo, open.notice, texts.get("yours-1")]).toEqual([["x"], true, "yours", false, false, workbenchSaid.yours.takenIn("Hot nights 2"), "x = nights"]);
    open.wake();
    await settle();
    await settle();
    expect(ids(open), "as the link carried it: a source alone, given no picture").toEqual(["x"]);
  });

  it("opens, followed again, the one it was taken in as, or the reader's own it was made from, not another; one changed since is not what the link carries, and it is taken in again", () => {
    const { kept, own, yours } = keptHere();
    const first = opened(MANY, { yours, own, start }).open.example;
    const again = opened(MANY, { yours, own, start });
    expect([again.open.example, again.shown, kept.held.length]).toEqual([first, [first], 1]);
    again.open.ask("x = nights\nbars table: x");
    expect([opened(MANY, { yours, own, start }).open.example.title, kept.held.map((one) => one.title)]).toEqual(["Hot nights 3", ["Hot nights 2", "Hot nights 3"]]);
    const mine: Yours = { title: "Nights", slug: "yours-1", about: "Yours, begun from Nights.", text: "nights = nights" };
    const theirs = keptHere([mine]);
    expect([opened(MANY, { own: theirs.own, yours: theirs.yours, start: { text: "nights = nights", name: "Nights" } }).open.example, theirs.kept.held], "the link its own reader copied").toEqual([mine, [mine]]);
    const raval: Yours = { title: "Hot nights in Raval", slug: "yours-1", about: "Yours, begun from Nights.", text: "x = nights" };
    const named = keptHere([raval]);
    expect(opened(MANY, { own: named.own, yours: named.yours, start }).open.example.title, "one whose name only begins as the link's does is another").toBe("Hot nights 2");
  });

  it("is taken in as a new blueprint of the reader's own, where what was kept of one called as the next is called is left from before: none of it is the link's", () => {
    const { own, yours, texts } = keptHere();
    texts.set("yours-1", "old = nights\nbars table: old");
    const drafts = new Map<string, unknown>([["yours-1", { typed: "old", over: "old" }]]);
    const { open } = opened(MANY, { yours, own, start, drafts: { get: () => null, set: (one, draft) => void (draft === null ? drafts.delete(one.slug) : drafts.set(one.slug, draft)) } });
    expect([ids(open), texts.get("yours-1"), drafts.has("yours-1")]).toEqual([["x"], "x = nights", false]);
  });
});

/** The mean of the nights of the years kept from a year a dial says, as a number and the bars of those years: 14 from 2000, 16 from 2002. */
const MEAN = ['from = dial "From" value: 2000', "n = nights", "some = keep table: n column: year is: at-least value: from", "s = summary table: some column: nights", 'readout "The mean" value: s.mean', 'bars "Nights a year" table: some'].join("\n");

describe("what the last edit did, said under the dials", () => {
  it("is nothing before the first edit; then what was done, each figure as it is now and as it was before, and the pictures drawn again; kept until the next edit", async () => {
    const { open } = opened(MEAN);
    open.wake();
    await settle();
    expect(open.report).toBeNull();
    open.write("from", "value", 2002, true);
    expect(open.report, "before it has run, what was done alone").toEqual({ edit: "From set to 2002", done: "From set to 2002.", answers: "", back: "undo", changed: new Set(), was: new Map() });
    await settle();
    expect(open.report).toEqual({ edit: "From set to 2002", done: "From set to 2002.", answers: "The mean: 16, was 14. Nights a year redrawn.", back: "undo", changed: new Set(["from", "some", "s", "readout", "bars"]), was: new Map([["readout", "14"]]) });
    open.edit(open.now);
    expect(open.report?.answers, "a blueprint as it is is no edit").toBe("The mean: 16, was 14. Nights a year redrawn.");
    expect(open.report, "worked out once a run, however often a bench asks").toBe(open.report);
  });

  it("sets a figure against where the hand that changed it began, however many runs its edits made on the way, and says nothing once they come back there", async () => {
    const { open } = opened(MEAN);
    open.wake();
    await settle();
    for (const year of [2001, 2002]) {
      open.write("from", "value", year, false);
      await settle();
    }
    open.write("from", "value", 2003, true);
    await settle();
    expect(open.report?.answers).toBe("The mean: 17, was 14. Nights a year redrawn.");
    open.write("from", "value", 2001, false);
    await settle();
    expect(open.report?.answers, "a step of its own, from where the last left it").toBe("The mean: 15, was 17. Nights a year redrawn.");
    open.write("from", "value", 2003, false);
    await settle();
    expect(open.report, "back where the hand began: nothing done").toBeNull();
  });

  it("says what Undo took back, and what Redo did again, each against how the pictures stood when it was pressed, with the button that does the other", async () => {
    const { open } = opened(MEAN);
    open.wake();
    await settle();
    open.write("from", "value", 2002, true);
    await settle();
    open.undo();
    await settle();
    expect([open.report?.edit, open.report?.done, open.report?.answers, open.report?.back]).toEqual(["From set to 2002", "Undone: From set to 2002.", "The mean: 14, was 16. Nights a year redrawn.", "redo"]);
    open.redo();
    await settle();
    expect([open.report?.edit, open.report?.done, open.report?.answers, open.report?.back]).toEqual(["From set to 2002", "Done again: From set to 2002.", "The mean: 16, was 14. Nights a year redrawn.", "undo"]);
  });

  it("says Reset, and what an agent wrote, as what was done; nothing of a Reset or an agent's blueprint that changed nothing; and is forgotten once another blueprint is opened", async () => {
    const { open } = opened([anExample(MEAN, "Mean"), anExample("m = nights", "Other")]);
    open.wake();
    await settle();
    open.reset();
    open.ask(MEAN);
    expect(open.report, "nothing was done").toBeNull();
    open.write("from", "value", 2002, true);
    await settle();
    open.reset();
    await settle();
    expect([open.report?.done, open.report?.answers]).toEqual(["Reset.", "The mean: 14, was 16. Nights a year redrawn."]);
    open.ask(MEAN.replace("value: 2000", "value: 2002"));
    await settle();
    expect([open.report?.done, open.report?.answers]).toEqual(["Written by an agent.", "The mean: 16, was 14. Nights a year redrawn."]);
    open.open(open.examples[1]!);
    expect(open.report).toBeNull();
  });

  it("says only what was done of an edit that ran nothing, and that no picture changed of one that ran something, and changed none", async () => {
    const { open } = opened(`${MEAN}\nlone = nights`);
    open.wake();
    await settle();
    open.edit({ ...open.now, nodes: open.now.nodes.map((node) => (node.id === "lone" ? { ...node, x: node.x + 40 } : node)) });
    await settle();
    expect([open.report?.done, open.report?.answers]).toEqual(["Nights moved.", ""]);
    open.write("lone", "from", 2001, true);
    await settle();
    expect(open.report?.answers).toBe("No picture on the board changed.");
  });

  it("says a file is on its way while it is, and then what came", async () => {
    let here = false;
    let arrived = () => {};
    const far = { ...(aKit.kinds.get("nights") as NonNullable<ReturnType<typeof aKit.kinds.get>>), name: "far", outputs: [{ name: "value", label: "value", type: "number" }], run: ({ from }: Record<string, unknown>, { read }: { read(path: string): string }) => ({ outputs: { value: Number(read(`/data/${String(from)}.json`)) } }) };
    const kit = { kinds: new Map([...aKit.kinds, ["far", far]]), types: aKit.types };
    const files = {
      read: (path: string) => {
        if (!here && path.endsWith("2001.json")) throw new Pending(path);
        return path.endsWith("2001.json") ? "8" : "7";
      },
      listen: (listener: () => void) => {
        arrived = listener;
        return () => {};
      },
    };
    const { open } = opened('f = far\nreadout "The number" value: f', { kit, files });
    open.wake();
    await settle();
    open.write("f", "from", 2001, true);
    await settle();
    expect(open.report?.answers).toBe("Fetching its data…");
    here = true;
    arrived();
    await settle();
    expect(open.report?.answers).toBe("The number: 8, was 7.");
  });
});

/** A blueprint open, and what it has told of what the reader did at it, in the order told. */
function heard(example: string | readonly Example[]) {
  const events: BenchEvent[] = [];
  return { ...opened(example, { told: (what) => events.push(what) }), events };
}

describe("what the reader does at it, told to be counted once each time, as it is done", () => {
  it("tells a dial turned once the hand lets it go, however many values it passed through; nothing of a hand that came back where it began, nor of a field left as it was", async () => {
    const { open, events } = heard(MEAN);
    open.wake();
    await settle();
    open.write("from", "value", 2001, false);
    open.write("from", "value", 2002, false);
    expect(events, "still in the hand").toEqual([]);
    open.write("from", "value", 2002, true);
    expect(events).toEqual(["dial"]);
    open.write("from", "value", 2003, false);
    open.write("from", "value", 2002, true);
    open.write("from", "value", 2002, true);
    expect(events).toEqual(["dial"]);
  });

  it("tells an input that is no dial written as a choice, words of the reader's own under a picture among them, and a table written into one of the reader's own as their own", () => {
    const { open, events } = heard("n = nights\nt = your-data\nbars table: t");
    open.write("n", "from", 2001, true);
    open.write("t", "text", "year, value\n2024, 3", false);
    open.write("t", "text", "year, value\n2024, 3", true);
    open.write("bars", "caption", "As I pasted it", true);
    expect(events).toEqual(["choice", "own", "choice"]);
  });

  it("tells an answer moved once of the writes of one hand, however many runs come between them, and again of the next edit", async () => {
    const { open, events } = heard(MEAN);
    open.wake();
    await settle();
    open.write("n", "from", 2001, false);
    await settle();
    open.write("n", "from", 2002, false);
    await settle();
    open.write("n", "from", 2002, true);
    expect(events, "one hand, writing").toEqual(["answer-moved", "choice"]);
    open.write("n", "from", 2003, true);
    await settle();
    expect(events).toEqual(["answer-moved", "choice", "choice", "answer-moved"]);
  });

  it("tells nothing of an agent's blueprint written after the reader's own edit, though it moves an answer and leaves a picture failing: it is not theirs", async () => {
    const { open, events } = heard('x = nights\nn = nights\nm = nights\nbars "Nights a year" table: n\nlines "Again" table: m');
    open.wake();
    await settle();
    open.write("x", "from", 2001, true);
    await settle();
    expect(events, "a choice on the way to no picture").toEqual(["choice"]);
    open.ask('x = nights from: 2001\nn = nights\nm = nights from: 2001\nbars "Nights a year"\nlines "Again" table: m');
    await settle();
    expect(open.cards().map((card) => [card.node, card.problem !== undefined]), "an answer moved, a picture failing").toEqual([["bars", true], ["lines", false]]);
    expect(events).toEqual(["choice"]);
  });

  it("tells no trouble of a picture failing again as Undo or Reset take back the reader's own edit that mended it: a step back is counted as that", async () => {
    const mended = async () => {
      const { open, events } = heard('n = nights\nbars "Nights a year"');
      open.wake();
      await settle();
      open.edit(withWire(open.now, { from: { node: "n", pin: "table" }, to: { node: "bars", pin: "table" } }));
      await settle();
      expect(open.cards()[0]?.painting, "mended").toBeDefined();
      return { open, events };
    };
    const undone = await mended();
    undone.open.undo();
    await settle();
    expect([undone.open.cards()[0]?.problem !== undefined, undone.events], "undone").toEqual([true, ["undo"]]);
    const reset = await mended();
    reset.open.reset();
    await settle();
    expect([reset.open.cards()[0]?.problem !== undefined, reset.events], "reset").toEqual([true, ["reset"]]);
  });

  it("tells a step added as it is added, and that it feeds an answer only at the run in which the reader's own edit of it moves a picture it reaches, once", async () => {
    const { open, events } = heard('n = nights\nbars "Nights a year" table: n');
    open.wake();
    await settle();
    const alone = open.add("keep", { x: 0, y: 0 });
    expect(events, "added, and not yet run").toEqual(["step-added"]);
    await settle();
    expect(events, "run, it reaches no picture").toEqual(["step-added"]);
    open.edit(withWire(withWire(open.now, { from: { node: "n", pin: "table" }, to: { node: alone, pin: "table" } }), { from: { node: alone, pin: "table" }, to: { node: "bars", pin: "table" } }));
    await settle();
    expect(events, "wired in, it gives on every row it was handed: the picture is as it was").toEqual(["step-added"]);
    open.write(alone, "value", "2002", true);
    expect(events, "not yet run").toEqual(["step-added", "choice"]);
    await settle();
    expect(events).toEqual(["step-added", "choice", "answer-moved", "step-feeds-answer"]);
    open.write(alone, "value", "2003", true);
    await settle();
    expect(events.filter((what) => what === "step-feeds-answer"), "once").toHaveLength(1);
  });

  it("tells a step put in after another as added, and as feeding the answer once a value chosen on it moves the picture after it; a note added, or an input put on the board as a dial, as nothing: neither works anything out", async () => {
    const { open, events } = heard('n = nights\nbars "Nights a year" table: n');
    open.wake();
    await settle();
    const some = open.putAfter("n", "keep")?.added ?? "";
    open.add("note", { x: 0, y: 0 });
    open.promote("n", "from", { x: 0, y: 0 });
    expect(events).toEqual(["step-added"]);
    await settle();
    expect(events, "in the chain, it changes nothing yet").toEqual(["step-added"]);
    open.write(some, "value", "2002", true);
    await settle();
    expect(events).toEqual(["step-added", "choice", "answer-moved", "step-feeds-answer"]);
  });

  it("watches a step taken out and brought back by Undo, which is still the reader's own: a value chosen on it that moves the picture, it feeds the answer", async () => {
    const { open, events } = heard('n = nights\nbars "Nights a year" table: n');
    open.wake();
    await settle();
    const some = open.putAfter("n", "keep")?.added ?? "";
    await settle();
    open.takeOut([some]);
    await settle();
    open.undo();
    await settle();
    open.write(some, "value", "2002", true);
    await settle();
    expect(events).toEqual(["step-added", "step-removed", "undo", "choice", "answer-moved", "step-feeds-answer"]);
  });

  it("tells no step feeding an answer that moved through it while it gave on every row it was handed: a dial turned or a source written before it, a picture set otherwise after it", async () => {
    const { open, events } = heard('from = dial "From" value: 2000\nn = nights from: from\nm = nights\nbars "Nights a year" table: n\nlines "Again" table: m');
    open.wake();
    await settle();
    const some = open.putAfter("n", "keep")?.added ?? "";
    open.putAfter("m", "keep");
    await settle();
    open.write("from", "value", 2001, true);
    await settle();
    open.write("m", "from", 2001, true);
    await settle();
    open.write("bars", "y", "year", true);
    await settle();
    expect(events).toEqual(["step-added", "step-added", "dial", "choice", "answer-moved", "choice", "answer-moved"]);
    open.write(some, "value", "2003", true);
    await settle();
    expect(events.slice(7), "its own value chosen").toEqual(["choice", "answer-moved", "step-feeds-answer"]);
  });

  it("tells trouble of a picture the reader's own edit left failing, and no answer moved as they mend it, painted again as it stood; then a step put beside it, set on, as feeding the answer once the picture is set on what it works out", async () => {
    const { open, events } = heard('n = nights\nbars "Nights a year" table: n');
    open.wake();
    await settle();
    open.write("bars", "y", "rain", true);
    await settle();
    expect(events, "a column there is none of").toEqual(["choice", "trouble"]);
    open.write("bars", "y", "nights", true);
    await settle();
    expect(events, "mended, the picture as it stood").toEqual(["choice", "trouble", "choice"]);
    const twice = open.putAfter("n", "formula")?.added ?? "";
    open.write(twice, "formula", "nights * 2", true);
    open.edit(withWire(open.now, { from: { node: twice, pin: "table" }, to: { node: "bars", pin: "table" } }));
    await settle();
    expect(events.slice(3), "wired in, the picture as it was").toEqual(["step-added", "choice"]);
    open.write("bars", "y", "result", true);
    await settle();
    expect(events.slice(5), "the picture set on what it works out").toEqual(["choice", "answer-moved", "step-feeds-answer"]);
  });

  it("tells no trouble of a picture added that asks for its table, which is the next thing to do, and no fright", async () => {
    const { open, events } = heard('n = nights\nbars "Nights a year" table: n');
    open.wake();
    await settle();
    open.add("lines", { x: 0, y: 0 });
    await settle();
    expect(events).toEqual(["step-added"]);
  });

  it("forgets the steps added to a blueprint left for another: one called as one of them was there feeds an answer of its own", async () => {
    const { open, events } = heard([anExample('n = nights\nbars "Nights a year" table: n', "Alone"), anExample("n = nights\nkeep = keep table: n\nbars table: keep", "Kept")]);
    open.wake();
    await settle();
    expect(open.add("keep", { x: 0, y: 0 })).toBe("keep");
    open.open(open.examples[1]!);
    await settle();
    expect(events).toEqual(["step-added", "example"]);
  });

  it("tells an answer moved once, at the run in which an edit that turned no dial changed a figure or picture; never of a dial", async () => {
    const { open, events } = heard(MEAN);
    open.wake();
    await settle();
    open.write("from", "value", 2002, true);
    await settle();
    expect(events, "a dial").toEqual(["dial"]);
    open.write("n", "from", 2001, true);
    expect(events, "not yet run").toEqual(["dial", "choice"]);
    await settle();
    expect(events).toEqual(["dial", "choice", "answer-moved"]);
    open.wake();
    await settle();
    expect(events, "run again, the same edit").toEqual(["dial", "choice", "answer-moved"]);
  });

  it("tells trouble once, at the run in which the reader's own edit left a picture failing that did not, and nothing of one that failed already", async () => {
    const { open, events } = heard('n = nights\nm = nights\nbars "Nights a year" table: n\nlines "Again" table: m');
    open.wake();
    await settle();
    open.takeOut(["n"]);
    expect(events, "not yet run").toEqual(["step-removed"]);
    await settle();
    expect(events).toEqual(["step-removed", "trouble"]);
    open.wake();
    await settle();
    expect(events, "run again, the same edit").toEqual(["step-removed", "trouble"]);
    open.write("m", "from", 2001, true);
    await settle();
    expect(events, "the picture failing still is no news").toEqual(["step-removed", "trouble", "choice", "answer-moved"]);
  });

  it("tells an Undo only where it took a step back, and Reset only where it took the blueprint back to the page's", () => {
    const { open, events } = heard("n = nights");
    open.undo();
    open.reset();
    expect(events).toEqual([]);
    open.write("n", "from", 2001, true);
    open.undo();
    open.redo();
    open.reset();
    expect(events).toEqual(["choice", "undo", "reset"]);
  });

  it("tells another blueprint opened, and not the one open opened again, one of the reader's own begun, or the first opened for one thrown away", () => {
    const { open, events } = heard(MANY);
    open.open(MANY[1]!);
    open.open(MANY[1]!);
    expect(events).toEqual(["example"]);
    const begun = open.begin("nights");
    open.throwAway(begun);
    expect(events).toEqual(["example"]);
  });

  it("tells nothing of what an agent wrote, nor of the first picture a blueprint of the reader's own is given", async () => {
    const { open, events } = heard(MEAN);
    open.wake();
    await settle();
    open.ask(MEAN.replace("value: 2000", "value: 2002").replace("n = nights", "n = nights from: 2001\nx = nights"));
    open.begin("nights");
    await settle();
    await settle();
    expect(open.now.nodes.map((node) => node.kind)).toEqual(["nights", "bars"]);
    expect(events).toEqual([]);
  });
});
