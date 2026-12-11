// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { aKit } from "../../../platform/blueprint/aKit";
import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { parseBlueprint } from "../../../platform/blueprint/text/parseBlueprint";
import { resolvedEditor } from "../../../platform/blueprint/run/resolvedEditor";
import { OpenBlueprint } from "../../../platform/workbench/OpenBlueprint";
import { type QueryShown, QueryView } from "./QueryView";

const read = () => "";

/** A query, what it was asked to do, and how to show it a node of a blueprint, run. */
function query(text: string) {
  const asked: unknown[][] = [];
  const view = new QueryView(aKit, {
    write: (...said) => asked.push(["write", ...said]),
    promote: (...said) => asked.push(["promote", ...said]),
    go: (...said) => asked.push(["go", ...said]),
    follow: (...said) => asked.push(["follow", ...said]),
    remove: (...said) => asked.push(["remove", ...said]),
    feed: (...said) => asked.push(["feed", ...said]),
    cut: (...said) => asked.push(["cut", ...said]),
    readFrom: (...said) => asked.push(["readFrom", ...said]),
  });
  const shown = (id: string, written = text, more: Partial<QueryShown> = {}): QueryShown => {
    const { blueprint } = parseBlueprint(written, aKit);
    const evaluation = evaluateBlueprint(blueprint, aKit, { read });
    const node = blueprint.nodes.find((each) => each.id === id)!;
    // As the blueprint open hands them: none for what no hand writes, a table.
    const writable = (aKit.kinds.get(node.kind)?.inputs ?? []).filter((pin) => aKit.types.get(pin.type)?.writable === true);
    const editors = new Map(writable.map((pin) => [pin.name, resolvedEditor(node, pin, aKit, read, evaluation)]));
    return { node, result: evaluation.get(id), from: new Map(), editors, sources: () => [], next: [], ...more };
  };
  const take = (pin: string) => view.element.querySelector(`.lc-take[data-pin="${pin}"]`) as HTMLElement;
  return { view, asked, shown, take, element: view.element };
}

describe("a module of the schematic, asked what it is", () => {
  it("is put away until one is chosen, and then says its name, its kind where it has a name of its own, what it does and what came out of it", () => {
    const { view, element, shown } = query('n = nights "Hot nights"');
    expect(element.hidden).toBe(true);
    view.show(shown("n"));
    expect(element.hidden).toBe(false);
    expect(element.querySelector(".lc-query-name")?.textContent).toBe("Hot nights");
    expect(element.querySelector(".lc-query-kind")?.textContent).toBe("Nights");
    expect(element.querySelector(".lc-query-summary")?.textContent).toBe("the nights of each year, made up for a test");
    expect(element.querySelector(".lc-query-said")?.textContent).toBe("5 rows · year, nights");
    view.show(null);
    expect(element.hidden).toBe(true);
  });

  it("says in red what a module in trouble lacks, and what the holder knows better than the module does", () => {
    const { view, element, shown } = query("bars");
    view.show(shown("bars"));
    expect(element.querySelector(".lc-query-said")?.textContent).toBe("choose where it reads its table from");
    expect(element.querySelector(".lc-query-said")?.classList.contains("trouble")).toBe(true);
    view.show(shown("bars", "bars", { said: "on the board: el Raval" }));
    expect(element.querySelector(".lc-query-said")?.textContent).toBe("on the board: el Raval");
  });

  it("names the module that holds it back by the title it is handed, where it says what came out and where it looks at what it gives", () => {
    const { view, element, shown } = query("n = nights\nt = trend table: n");
    view.show({ ...shown("t"), result: { state: "blocked", by: "n" }, holder: "Hot nights" });
    expect(element.querySelector(".lc-query-said")?.textContent).toBe("held back by Hot nights");
    expect([...element.querySelectorAll(".lc-peek")].map((look) => look.textContent)).toEqual(["held back by Hot nights", "held back by Hot nights", "held back by Hot nights", "held back by Hot nights"]);
  });

  it("has a control for each input, as its kind asks for it to be written, and tells what is written there", () => {
    const { view, asked, shown, take } = query("n = nights");
    view.show(shown("n"));
    const from = take("from").querySelector('input[type="number"]') as HTMLInputElement;
    expect(from.placeholder).toBe("2000");
    from.value = "2010";
    from.dispatchEvent(new Event("change"));
    const place = take("place").querySelector("select") as HTMLSelectElement;
    expect([...place.options].map((option) => option.textContent)).toEqual(["Badalona", "el Raval"]);
    place.value = "X4";
    place.dispatchEvent(new Event("change"));
    expect(asked).toEqual([
      ["write", "n", "from", 2010, true],
      ["write", "n", "place", "X4", true],
    ]);
  });

  it("keeps a control a hand may be in when only its value changed, and builds the rows again for another module", () => {
    const { view, shown, take } = query("n = nights\nm = nights");
    view.show(shown("n"));
    const place = take("place").querySelector("select");
    view.show(shown("n", "n = nights place: X4"));
    expect(take("place").querySelector("select")).toBe(place);
    expect(place?.value).toBe("X4");
    view.show(shown("m", "n = nights\nm = nights"));
    expect(take("place").querySelector("select")).not.toBe(place);
  });

  it("never builds again a field a hand is typing in, though where its numbers run changed, but shows it what the input holds now: what Undo put back", () => {
    const { view, shown, take } = query("n = nights from: 2015");
    view.show(shown("n"));
    document.body.append(view.element);
    const field = take("from").querySelector<HTMLInputElement>('input[type="number"]')!;
    field.focus();
    const asked = shown("n", "n = nights");
    view.show({ ...asked, editors: new Map([...asked.editors, ["from", { kind: "number", min: 1990, max: 2025 }]]) });
    expect([take("from").querySelector('input[type="number"]'), field.value, document.activeElement]).toEqual([field, "", field]);
    view.element.remove();
  });

  it("builds again a list the keyboard is in once Undo writes its input another way, and leaves the keyboard in it, showing what the input holds: a list of stations shown another's would show nothing", () => {
    const { view, shown, take } = query("n = nights place: X4");
    view.show(shown("n"));
    document.body.append(view.element);
    take("place").querySelector("select")?.focus();
    const asked = shown("n", "n = nights place: B1");
    view.show({ ...asked, editors: new Map([...asked.editors, ["place", { kind: "choice", choices: [{ value: "B1", label: "Barcelona" }, { value: "G1", label: "Girona" }] }]]) });
    const list = take("place").querySelector("select")!;
    expect([list.value, list.selectedIndex, document.activeElement]).toEqual(["B1", 0, list]);
    view.element.remove();
  });

  it("says where a wired input comes from instead, as a pad that goes there, and writes it by hand again once the wire is gone", () => {
    const { view, asked, shown, take } = query("n = nights");
    view.show(shown("n", "n = nights", { from: new Map([["place", { node: "station", pin: "value", said: "Station" }]]) }));
    expect(take("place").classList.contains("wired")).toBe(true);
    expect(take("place").querySelector("select")).toBeNull();
    const go = take("place").querySelector(".lc-from") as HTMLButtonElement;
    expect(go.textContent).toBe("Station");
    go.click();
    expect(asked).toEqual([["go", "station"]]);
    document.body.append(view.element);
    take("place").querySelector<HTMLButtonElement>(".lc-cut")?.focus();
    view.show(shown("n"));
    expect(take("place").classList.contains("wired"), "cut with the keyboard on Cut").toBe(false);
    expect(take("place").querySelector("select")).not.toBeNull();
    view.element.remove();
  });

  it("asks where a table nothing feeds reads from, as a list of what could feed it, offering nothing to write there; and with nothing to choose from, says so", () => {
    const { view, asked, shown, take } = query("n = nights\nk = keep");
    const sought: string[] = [];
    const sources = (pin: string) => (sought.push(pin), pin === "table" ? [{ node: "n", pin: "table", said: "Nights" }] : []);
    view.show(shown("k", "n = nights\nk = keep", { sources }));
    expect(sought, "asked only of what no hand writes").toEqual(["table"]);
    expect(take("table").querySelector("input, textarea"), "a field to write a table in").toBeNull();
    const list = take("table").querySelector("select")!;
    expect([list.getAttribute("aria-label"), [...list.options].map((option) => [option.textContent, option.disabled]), list.selectedIndex]).toEqual(["Where table reads from", [["Choose…", true], ["Nights", false]], 0]);
    list.dispatchEvent(new Event("change"));
    expect(asked, "the question itself, which is no answer").toEqual([]);
    list.selectedIndex = 1;
    list.dispatchEvent(new Event("change"));
    expect(asked).toEqual([["readFrom", "k", "table", { node: "n", pin: "table" }]]);
    view.show(shown("k", "k = keep"));
    expect([take("table").querySelector("select"), take("table").querySelector("dd")?.textContent]).toEqual([null, "No module here gives a table yet: Add one."]);
  });

  it("asks where it reads from of each input nothing feeds that the blueprint open gives no way to write, and of no other: a table, beside every input a hand writes, each with its control", async () => {
    const text = "n = nights\nk = keep\ns = scatter\nbars";
    const open = new OpenBlueprint(
      { kit: aKit, files: { read, listen: () => () => {} }, examples: [{ title: "", slug: "", about: "", text }], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} },
      () => {},
      { positions: false },
    );
    open.wake();
    await new Promise((resolve) => setTimeout(resolve, 5));
    const { view, take } = query(text);
    const asked = open.now.nodes.map((node) => {
      view.show({ node, result: open.evaluation.get(node.id), from: new Map(), editors: open.editorsOf(node), sources: () => [], next: [] });
      const inputs = aKit.kinds.get(node.kind)?.inputs ?? [];
      const asksWhere = inputs.filter((pin) => take(pin.name).querySelector(".lc-reads, .lc-reads-none") !== null).map((pin) => pin.name);
      const unwritten = inputs.filter((pin) => !asksWhere.includes(pin.name) && take(pin.name).querySelector("input, select, textarea") === null).map((pin) => pin.name);
      return [node.id, asksWhere, unwritten];
    });
    expect(asked).toEqual([
      ["n", [], []],
      ["k", ["table"], []],
      ["s", ["table"], []],
      ["bars", ["table", "line"], []],
    ]);
  });

  it("keeps the list a table is chosen in as the input's own, wired or not, saying where it reads from with Cut beside it: what is chosen there runs another conduit, never takes the list away nor the keyboard off it, so that the next key goes on down it", () => {
    const BOTH = "n = nights\nm = nights\nk = keep";
    const { view, asked, shown, take } = query(BOTH);
    const sources = () => [
      { node: "n", pin: "table", said: "Nights" },
      { node: "m", pin: "table", said: "More nights" },
    ];
    const readingFrom = (node: string, said: string) => ({ sources, from: new Map([["table", { node, pin: "table", said }]]) });
    view.show(shown("k", BOTH, { sources }));
    document.body.append(view.element);
    const list = take("table").querySelector("select")!;
    list.focus();
    // What a browser does with a closed list at ArrowDown on Windows, or at a letter typed anywhere: the next chosen, and said to be.
    list.selectedIndex = 1;
    list.dispatchEvent(new Event("change"));
    view.show(shown("k", `${BOTH} table: n`, readingFrom("n", "Nights")));
    const cut = take("table").querySelector<HTMLButtonElement>(".lc-cut");
    expect([take("table").querySelector("select"), document.activeElement, list.selectedIndex, take("table").classList.contains("wired"), cut?.title], "chosen").toEqual([list, list, 1, true, "Take this conduit out: it asks again where it reads from"]);
    list.selectedIndex = 2;
    list.dispatchEvent(new Event("change"));
    view.show(shown("k", `${BOTH} table: m`, readingFrom("m", "More nights")));
    expect([take("table").querySelector("select"), document.activeElement, list.selectedIndex], "the next chosen").toEqual([list, list, 2]);
    expect(asked).toEqual([
      ["readFrom", "k", "table", { node: "n", pin: "table" }],
      ["readFrom", "k", "table", { node: "m", pin: "table" }],
    ]);
    take("table").querySelector<HTMLButtonElement>(".lc-cut")?.focus();
    view.show(shown("k", BOTH, { sources }));
    expect([take("table").querySelector("select"), document.activeElement, list.selectedIndex, take("table").querySelector(".lc-cut")], "cut, with the keyboard on Cut").toEqual([list, list, 0, null]);
    view.element.remove();
  });

  it("says where a table reads from though the list would not offer it, a conduit written in the text, say", () => {
    const { view, shown, take } = query("n = nights\nk = keep table: n");
    view.show(shown("k", "n = nights\nk = keep table: n", { from: new Map([["table", { node: "n", pin: "table", said: "Nights" }]]) }));
    const list = take("table").querySelector("select")!;
    expect([[...list.options].map((option) => option.textContent), list.selectedIndex, take("table").querySelector(".lc-cut") !== null]).toEqual([["Choose…", "Nights"], 1, true]);
  });

  it("builds the list again once what could feed the table changes, the keyboard kept in it if it was there, and left where it was if it was not", () => {
    const BOTH = "n = nights\nm = nights\nk = keep";
    const { view, shown, take } = query(BOTH);
    const one = () => [{ node: "n", pin: "table", said: "Nights" }];
    const two = () => [...one(), { node: "m", pin: "table", said: "More nights" }];
    const elsewhere = document.createElement("button");
    document.body.append(view.element, elsewhere);
    view.show(shown("k", BOTH, { sources: one }));
    elsewhere.focus();
    view.show(shown("k", BOTH, { sources: two }));
    const offered = () => [...take("table").querySelector("select")!.options].map((option) => option.textContent);
    expect([offered(), document.activeElement], "the keyboard elsewhere").toEqual([["Choose…", "Nights", "More nights"], elsewhere]);
    take("table").querySelector("select")?.focus();
    view.show(shown("k", BOTH, { sources: one }));
    expect([offered(), document.activeElement], "the keyboard in it").toEqual([["Choose…", "Nights"], take("table").querySelector("select")]);
    view.element.remove();
    elsewhere.remove();
  });

  it("asks for the conduit into a wired input to be taken out, beside where it comes from, saying what is asked of the input then", () => {
    const { view, asked, shown, take } = query("n = nights");
    view.show(shown("n", "n = nights", { from: new Map([["place", { node: "station", pin: "value", said: "Station" }]]) }));
    const cut = take("place").querySelector(".lc-cut") as HTMLButtonElement;
    expect([cut.getAttribute("aria-label"), cut.title]).toEqual(["Take out the conduit into place", "Take this conduit out: the input is written by hand again"]);
    cut.click();
    expect(asked).toEqual([["cut", "n", "place"]]);
    expect(take("from").querySelector(".lc-cut")).toBeNull();
  });

  it("offers to put on the board what a dial can stand for, and nothing wired, nor a table, nor words of a reader's own: a picture's caption, a note's words", () => {
    const { view, asked, shown, take } = query("n = nights\nbars table: n\nnote text: \"Turn the station.\"");
    view.show(shown("n"));
    (take("from").querySelector(".lc-promote") as HTMLButtonElement).click();
    expect(asked).toEqual([["promote", "n", "from"]]);
    view.show(shown("bars", "n = nights\nbars table: n\nnote text: \"Turn the station.\"", { from: new Map([["table", { node: "n", pin: "table", said: "Nights" }]]) }));
    expect(take("table").querySelector(".lc-promote")).toBeNull();
    expect(take("x").querySelector(".lc-promote")).not.toBeNull();
    expect(take("caption").querySelector(".lc-promote"), "a caption, which no one turns").toBeNull();
    view.show(shown("note", "n = nights\nbars table: n\nnote text: \"Turn the station.\""));
    expect(take("text").querySelector(".lc-promote"), "a note's words").toBeNull();
  });

  it("shows what each output gives, with a look at it: a table's first rows, a number as it is; and nothing for a module that only paints", () => {
    const { view, element, shown } = query("n = nights\nt = trend table: n y: nights\nbars table: n");
    view.show(shown("n"));
    expect(element.querySelector('.lc-give[data-pin="table"] .bp-peek-said')?.textContent).toBe("a table: 5 rows · year, nights");
    expect(element.querySelector('.lc-give[data-pin="table"] table')?.textContent).toContain("2004");
    view.show(shown("t"));
    expect([...element.querySelectorAll(".lc-give .bp-peek-said")].map((said) => said.textContent)[0]).toBe("a number: 20");
    view.show(shown("bars"));
    expect(element.querySelector<HTMLElement>(".lc-gives")?.hidden).toBe(true);
  });

  it("offers to run a conduit from each output, tells which was asked for, and says which is being run while one is", () => {
    const TREND = "n = nights\nt = trend table: n y: nights";
    const { view, element, asked, shown } = query(TREND);
    view.show(shown("t"));
    const feed = (pin: string) => element.querySelector(`.lc-give[data-pin="${pin}"] .lc-feed`) as HTMLButtonElement;
    expect([feed("slope").textContent, feed("slope").getAttribute("aria-pressed")]).toEqual(["Feed", "false"]);
    feed("slope").click();
    expect(asked).toEqual([["feed", "t", "slope"]]);
    view.show(shown("t", TREND, { feeding: "slope" }));
    expect([feed("slope").getAttribute("aria-pressed"), feed("per-ten").getAttribute("aria-pressed")]).toEqual(["true", "false"]);
  });

  it("says a module has not run yet where it has nothing to show", () => {
    const { view, element, shown } = query("n = nights");
    view.show({ ...shown("n"), result: undefined });
    expect(element.querySelector(".lc-give .bp-peek-said")?.textContent).toBe("It has not run yet.");
  });

  it("offers what could come next as pads, tells which was pressed by what it says, and builds them again only when what is offered changes", () => {
    const { view, element, asked, shown } = query("n = nights");
    const next = [
      { label: "Trend of nights", kind: "trend" },
      { label: "Show the table", kind: "show-table" },
    ];
    view.show(shown("n"));
    expect(element.querySelector<HTMLElement>(".lc-next")?.hidden).toBe(true);
    view.show(shown("n", "n = nights", { next }));
    const pads = [...element.querySelectorAll<HTMLButtonElement>(".lc-next button")];
    expect(pads.map((pad) => [pad.textContent, pad.title])).toEqual([
      ["Trend of nights", "Add it, fed from this module: Trend"],
      ["Show the table", "Add it, fed from this module: Table"],
    ]);
    view.show(shown("n", "n = nights from: 2010", { next }));
    expect([...element.querySelectorAll(".lc-next button")]).toEqual(pads);
    pads[0]?.click();
    expect(asked).toEqual([["follow", "n", "Trend of nights"]]);
    view.show(shown("n", "n = nights", { next: next.slice(1) }));
    expect(element.querySelectorAll(".lc-next button").length).toBe(1);
  });

  it("says at Next, in place of its pads, what it is told of what could come after it while the data that waits for is on its way; and the pads once there are some", () => {
    const { view, element, shown } = query("n = nights");
    view.show(shown("n", "n = nights", { coming: "offered once Far's data has come." }));
    const next = element.querySelector<HTMLElement>(".lc-next")!;
    expect([next.hidden, next.textContent, next.querySelectorAll("button").length]).toEqual([false, "Nextoffered once Far's data has come.", 0]);
    view.show(shown("n", "n = nights", { next: [{ label: "Trend of nights", kind: "trend" }] }));
    expect([next.hidden, next.textContent]).toEqual([false, "NextTrend of nights"]);
    view.show(shown("n"));
    expect(next.hidden).toBe(true);
  });

  it("asks for the module chosen to be taken away", () => {
    const { view, element, asked, shown } = query("n = nights");
    view.show(shown("n"));
    (element.querySelector(".lc-remove") as HTMLButtonElement).click();
    expect(asked).toEqual([["remove", "n"]]);
  });
});
