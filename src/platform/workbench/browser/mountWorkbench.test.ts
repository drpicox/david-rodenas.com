// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../blueprint/aKit";
import { kitOf } from "../../blueprint/kitOf";
import type { NodeKind } from "../../blueprint/NodeKind";
import { askProgram } from "../../browser/askProgram";
import type { Bench, BenchSetting, Yours } from "../../plugin/Bench";
import type { Feature } from "../../plugin/Feature";
import type { Vocabulary } from "../../plugin/Vocabulary";
import { wordsOf } from "../../plugin/wordsOf";
import { hashOf } from "../hashOf";
import { linkCodeOf } from "../linkCodeOf";
import { mountWorkbench } from "./mountWorkbench";

const place = (source: string) => {
  const host = document.createElement("div");
  host.className = "app";
  host.dataset["app"] = "blueprint";
  host.dataset["source"] = source;
  host.innerHTML = "<p>the still</p>";
  document.body.append(host);
  return host;
};

afterEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("a blueprint written in a page, once the script is there", () => {
  it("takes the still's place, named after its place among the page's blueprints", () => {
    place("n = nights");
    const host = place("bars");
    const stop = mountWorkbench(aKit)(host);
    expect(host.id).toBe("blueprint-2");
    expect(host.textContent).not.toContain("the still");
    expect(host.querySelector(".workbench .wb-node")).not.toBeNull();
    stop();
  });

  it("offers every blueprint of the page, each by the heading it stands under", () => {
    const heading = document.createElement("h2");
    heading.textContent = "Hot nights";
    document.body.append(heading);
    place("n = nights");
    const second = document.createElement("h2");
    second.textContent = "Bars";
    document.body.append(second);
    const host = place("m = nights\nbars table: m");
    mountWorkbench(aKit)(host);
    (host.querySelector(".wb-examples-button") as HTMLButtonElement).click();
    expect([...host.querySelectorAll(".wb-examples li strong")].map((title) => title.textContent)).toEqual(["Hot nights", "Bars"]);
  });

  const MANY = "## Hot nights\n# The nights alone.\nn = nights @ 0 0\n\n## Bars\nm = nights @ 0 0\nbars table: m @ 400 0";
  const nodes = (host: HTMLElement) => [...host.querySelectorAll(".wb-node")].map((node) => node.getAttribute("data-node"));

  it("offers every blueprint one place holds, each by its own title, opening on the first", () => {
    const host = place(MANY);
    mountWorkbench(aKit)(host);
    expect(nodes(host)).toEqual(["n"]);
    (host.querySelector(".wb-examples-button") as HTMLButtonElement).click();
    expect([...host.querySelectorAll(".wb-examples li strong")].map((title) => title.textContent)).toEqual(["Hot nights", "Bars"]);
  });

  it("opens the one the address names, and another when a link names it, standing where the link lands", () => {
    window.history.replaceState(null, "", "/#bars");
    const landed: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      landed.push(this);
    };
    const host = place(MANY);
    mountWorkbench(aKit)(host);
    expect(nodes(host)).toEqual(["m", "bars"]);
    expect(landed).toEqual([document.getElementById("bars")]);
    expect(host.contains(document.getElementById("hot-nights"))).toBe(true);
    window.history.pushState(null, "", "/#hot-nights");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(nodes(host)).toEqual(["n"]);
  });

  it("names in the address only what the place itself holds", () => {
    const host = place("## Hot nights\nn = nights @ 0 0");
    place("## Bars\nm = nights @ 0 0\nbars table: m @ 400 0");
    mountWorkbench(aKit)(host);
    (host.querySelector(".wb-examples-button") as HTMLButtonElement).click();
    (host.querySelectorAll(".wb-examples li button")[1] as HTMLButtonElement).click();
    expect(nodes(host)).toEqual(["m", "bars"]);
    expect(window.location.hash).toBe("");
  });

  it("says in the address which one is open, once the reader opens another", () => {
    const host = place(MANY);
    mountWorkbench(aKit)(host);
    (host.querySelector(".wb-examples-button") as HTMLButtonElement).click();
    (host.querySelectorAll(".wb-examples li button")[1] as HTMLButtonElement).click();
    expect(window.location.hash).toBe("#bars");
  });

  it("starts as the reader left it, kept in their browser", () => {
    const host = place("n = nights @ 0 0");
    const first = mountWorkbench(aKit)(host);
    (host.querySelector(".wb-promote") as HTMLButtonElement).click();
    first();
    const again = place("n = nights @ 0 0");
    mountWorkbench(aKit)(again);
    expect(again.querySelectorAll(".wb-node").length).toBe(2);
    expect(again.querySelector(".wb-status")?.textContent).toContain("As you left it");
  });

  it("keeps in the reader's browser what was typed into the text and not applied, so that the page left by one of its links and come back to, the bench built again, shows it again, saying so; applied, it is kept no more", () => {
    const visit = () => {
      const host = place("n = nights @ 0 0");
      const stop = mountWorkbench(aKit)(host);
      const text = () => host.querySelector<HTMLTextAreaElement>(".wb-text textarea");
      host.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')!.click();
      return { host, stop, text };
    };
    const first = visit();
    first.text()!.value += "\nmore = nights";
    first.text()!.dispatchEvent(new Event("input"));
    first.text()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    first.stop();
    first.host.remove();
    const second = visit();
    expect([second.text()?.value.endsWith("more = nights"), second.host.querySelector<HTMLElement>(".wb-text-draft")?.hidden]).toEqual([true, false]);
    [...second.host.querySelectorAll<HTMLButtonElement>(".wb-text button")].find((button) => button.textContent === "Apply")!.click();
    second.stop();
    second.host.remove();
    const third = visit();
    expect([third.host.querySelector<HTMLElement>(".wb-text-draft")?.hidden, third.host.querySelectorAll(".wb-node").length]).toEqual([true, 2]);
  });

  it("finds nothing typed where what its browser holds is not what it keeps — written by another version of the site, or by hand — and shows the blueprint", () => {
    const shown = (held: string | null) => {
      if (held !== null) window.localStorage.setItem(`blueprint:draft:/#${hashOf("n = nights @ 0 0")}`, held);
      const host = place("n = nights @ 0 0");
      const stop = mountWorkbench(aKit)(host);
      host.querySelector<HTMLButtonElement>('button[title^="The blueprint as text"]')!.click();
      const text = [host.querySelector<HTMLTextAreaElement>(".wb-text textarea")?.value, host.querySelector<HTMLElement>(".wb-text-draft")?.hidden];
      stop();
      host.remove();
      return text;
    };
    const blueprint = shown(null);
    expect(shown('{"typed":"m = nights","over":"n = nights"}'), "what it keeps").toEqual(["m = nights", false]);
    for (const held of ["not written as it writes", "null", '"m = nights"', '{"typed":"m = nights"}', '{"over":"n = nights"}', '{"typed":1,"over":"n = nights"}']) expect(shown(held), held).toEqual([blueprint[0], true]);
  });

  it("puts an agent's blueprint on its canvas when asked, as an edit that can be undone", () => {
    const host = place("n = nights @ 0 0");
    mountWorkbench(aKit)(host);
    askProgram(host, { text: "x = nights @ 0 0\nbars table: x @ 400 0" });
    expect([...host.querySelectorAll(".wb-node")].map((node) => node.getAttribute("data-node"))).toEqual(["x", "bars"]);
    expect(host.querySelector(".wb-status")?.textContent).toBe("Written by an agent. Undo, or Reset, goes back.");
  });

  it("offers a kind on trial only where the flags say its own is on", () => {
    const trial: NodeKind = { ...(aKit.kinds.get("bars") as NodeKind), name: "big-bars", title: "Big bars", flag: "recipes" };
    const kit = kitOf([...aKit.kinds.values(), trial], [...aKit.types.values()]);
    const offered = (isOn?: (flag: string) => boolean) => {
      document.body.replaceChildren();
      const host = place("n = nights @ 0 0");
      mountWorkbench(kit, isOn)(host);
      host.querySelector<HTMLButtonElement>(".wb-add")?.click();
      return [...host.querySelectorAll<HTMLElement>(".wb-menu [role=option]")].map((item) => item.dataset["kind"]);
    };
    expect(offered()).not.toContain("big-bars");
    expect(offered((flag) => flag === "recipes")).toContain("big-bars");
  });

  /** A bench that only says what it was asked, behind a flag of its own: what any other bench is handed, and told. */
  const another = (asked: string[], handed: BenchSetting[] = []) => ({
    flag: "another",
    make: (setting: BenchSetting): Bench => {
      handed.push(setting);
      const element = document.createElement("div");
      element.className = "another-bench";
      return { element, placed: () => asked.push("placed"), wake: () => asked.push("wake"), open: (example) => asked.push(`open ${example.title}`), ask: (text) => asked.push(`ask ${text}`), stop: () => asked.push("stop") };
    },
  });

  it("keeps in the reader's browser the blueprints they began, by name and in order, each with its text apart from any other begun the same way and from the page's own; and a reload opens the one the address names, on the place", () => {
    const landed: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      landed.push(this);
    };
    const handed: BenchSetting[] = [];
    const mount = () => {
      const host = place(MANY);
      return { host, stop: mountWorkbench(aKit, undefined, () => another([], handed))(host), setting: handed.at(-1)! };
    };
    const first = mount();
    expect(first.setting.yours?.get()).toEqual([]);
    const [mine, also]: Yours[] = [
      { title: "Nights", slug: "yours-1", about: "Yours, begun from Nights.", text: "nights" },
      { title: "Torrid nights", slug: "yours-2", about: "Yours, begun from Nights.", text: "nights" },
    ];
    first.setting.yours?.set([mine!, also!]);
    first.setting.own.set(mine!, "nights\nbars table: nights");
    first.setting.own.set(also!, "nights from: 2001");
    first.setting.drafts?.set(also!, { typed: "nights from: 2002", over: "nights from: 2001" });
    first.setting.opened?.(also!);
    expect(window.location.hash).toBe("#blueprint-1-yours-2");
    first.stop();
    first.host.remove();
    const again = mount();
    const kept = again.setting.yours?.get() ?? [];
    expect(kept).toEqual([mine, also]);
    expect([again.setting.start?.example, landed.at(-1)], "the one the address names, the place brought into view").toEqual([kept[1], again.host]);
    expect([again.setting.own.get(kept[0]!), again.setting.own.get(kept[1]!), again.setting.drafts?.get(kept[1]!)?.typed, again.setting.own.get(again.setting.examples[0]!)]).toEqual(["nights\nbars table: nights", "nights from: 2001", "nights from: 2002", null]);
    expect(again.setting.linkTo(kept[1]!, "nights"), "a link to it lands on the place, and carries its name").toBe(`${window.location.origin}/?blueprint=${linkCodeOf("nights")}&name=Torrid%20nights#blueprint-1`);
    expect(again.setting.linkTo(again.setting.examples[1]!, "nights"), "one of the page's carries none: the page names it").toBe(`${window.location.origin}/?blueprint=${linkCodeOf("nights")}#bars`);
    window.history.pushState(null, "", "/#blueprint-1-yours-1");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    again.setting.yours?.set([kept[1]!]);
    again.setting.own.set(kept[0]!, null);
    expect([window.localStorage.getItem("blueprint:yours:/#blueprint-1")?.includes("Torrid nights"), window.localStorage.getItem("blueprint:yours:/#blueprint-1")?.includes('"Nights"')]).toEqual([true, false]);
    again.setting.yours?.set([]);
    expect(Object.keys(window.localStorage).filter((key) => key.includes("yours")), "nothing kept but the text of the one not thrown away").toEqual(["blueprint:/#blueprint-1:yours-2", "blueprint:draft:/#blueprint-1:yours-2"]);
    again.stop();
  });

  it("reads the blueprints the reader began again each time it is asked, as another tab of the page may have begun, renamed or thrown one away since: one still there is the same one, under the name it is kept by now; one begun anew under the same address is another", () => {
    const handed: BenchSetting[] = [];
    const host = place(MANY);
    mountWorkbench(aKit, undefined, () => another([], handed))(host);
    const setting = handed.at(-1)!;
    const mine: Yours = { title: "Nights", slug: "yours-1", about: "Yours, begun from Nights.", text: "nights" };
    setting.yours?.set([mine]);
    const elsewhere = (list: readonly Yours[]) => window.localStorage.setItem("blueprint:yours:/#blueprint-1", JSON.stringify(list));
    elsewhere([{ ...mine, title: "My nights" }, { title: "Days", slug: "yours-2", about: "Yours, begun from Days.", text: "d = nights" }]);
    const now = setting.yours?.get() ?? [];
    expect([now.map((one) => one.title), now[0] === mine, setting.linkTo(now[1]!, "d = nights")], "renamed there, and another begun").toEqual([["My nights", "Days"], true, `${window.location.origin}/?blueprint=${linkCodeOf("d = nights")}&name=Days#blueprint-1`]);
    elsewhere([{ title: "Rain", slug: "yours-1", about: "Yours, begun from Rain.", text: "r = nights" }]);
    expect([setting.yours?.get().map((one) => one.title), setting.yours?.get()[0] === mine], "thrown away there, and another begun under its address").toEqual([["Rain"], false]);
    const rain = setting.yours?.get()[0];
    elsewhere([{ title: "Rain", slug: "yours-1", about: "Yours, from a link.", text: "r = nights" }]);
    expect([setting.yours?.get()[0] === rain, setting.yours?.get()[0]?.about], "thrown away there too, and a link of the same text taken in under its address: another, from a link").toEqual([false, "Yours, from a link."]);
  });

  it("keeps the blueprints the reader began while it stands on the page where their browser keeps none — a private window, a blocked site — or no more, being full", () => {
    const found: unknown[] = [];
    for (const refuse of [
      () => vi.spyOn(window, "localStorage", "get").mockImplementation(() => { throw new DOMException("Not in this window.", "SecurityError"); }),
      () => vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full.", "QuotaExceededError"); }),
    ]) {
      const refused = refuse();
      const handed: BenchSetting[] = [];
      const host = place(MANY);
      mountWorkbench(aKit, undefined, () => another([], handed))(host);
      const setting = handed.at(-1)!;
      const mine: Yours = { title: "Nights", slug: "yours-1", about: "Yours, begun from Nights.", text: "nights" };
      setting.yours?.set([mine]);
      const kept = setting.yours?.get() ?? [];
      found.push([kept.length, kept[0] === mine, setting.linkTo(mine, "nights").includes("&name=Nights")]);
      setting.yours?.set([]);
      found.push(setting.yours?.get().length);
      refused.mockRestore();
      host.remove();
    }
    expect(found, "refused, then full").toEqual([[1, true, true], 0, [1, true, true], 0]);
  });

  it("finds none the reader began where what its browser holds is not what it keeps — written by another version of the site, or by hand", () => {
    const handed: BenchSetting[] = [];
    const found: string[][] = [];
    for (const held of ["not a list", '[{"title": 1}]', '{"title": "Nights"}', '[{"title": "Nights", "slug": "yours-1", "about": "", "text": "nights"}, null]']) {
      window.localStorage.setItem("blueprint:yours:/#blueprint-1", held);
      const host = place(MANY);
      mountWorkbench(aKit, undefined, () => another([], handed))(host)();
      found.push(handed.at(-1)?.yours?.get().map((one) => one.title) ?? []);
      host.remove();
    }
    expect(found).toEqual([[], [], [], ["Nights"]]);
  });

  it("opens the blueprint at another bench where one is asked for, handed what the workbench is and told what it is told", () => {
    window.history.replaceState(null, "", "/#bars");
    const asked: string[] = [];
    const handed: BenchSetting[] = [];
    const host = place(MANY);
    const stop = mountWorkbench(aKit, undefined, () => another(asked, handed))(host);
    expect(host.querySelector(".another-bench")).not.toBeNull();
    expect(host.querySelector(".workbench")).toBeNull();
    expect(handed[0]?.examples.map((example) => example.title)).toEqual(["Hot nights", "Bars"]);
    expect(handed[0]?.start?.example?.title).toBe("Bars");
    window.history.pushState(null, "", "/#hot-nights");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    askProgram(host, { text: "x = nights" });
    stop();
    expect(asked).toEqual(["placed", "wake", "open Hot nights", "ask x = nights", "stop"]);
  });

  it("tells, to be counted, the bench that woke once it comes near the screen — the canvas, or the flag that asked for another — and hands the bench where to tell what is done at it", () => {
    let near: (entries: { isIntersecting: boolean }[]) => void = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(seen: typeof near) {
          near = seen;
        }
        observe() {}
        disconnect() {}
      },
    );
    const told: string[] = [];
    const handed: BenchSetting[] = [];
    mountWorkbench(aKit, undefined, () => another([], handed), undefined, { told: (what) => told.push(what) })(place(MANY));
    expect(told, "not yet near the screen").toEqual([]);
    near([{ isIntersecting: true }]);
    handed[0]?.told?.("undo");
    expect(told).toEqual(["woke-another", "undo"]);
    mountWorkbench(aKit, undefined, undefined, undefined, { told: (what) => told.push(what) })(place("n = nights"));
    near([{ isIntersecting: false }]);
    near([{ isIntersecting: true }]);
    expect(told).toEqual(["woke-another", "undo", "woke-canvas"]);
    vi.unstubAllGlobals();
  });

  it("puts the canvas in the place of another bench the reader asks it of, on the blueprint open there as they left it, with the keyboard; the bench's flag switched off as their own choice, and counted", () => {
    const asked: string[] = [];
    const handed: BenchSetting[] = [];
    const told: string[] = [];
    const chosen: [string, boolean][] = [];
    const host = place(MANY);
    mountWorkbench(aKit, undefined, () => another(asked, handed), undefined, { told: (what) => told.push(what), choose: (flag, on) => chosen.push([flag, on]) })(host);
    const setting = handed[0]!;
    const bars = setting.examples[1]!;
    setting.opened?.(bars);
    setting.own.set(bars, "m = nights @ 0 0\nk = keep table: m @ 200 0\nbars table: k @ 400 0");
    const button = document.createElement("button");
    host.querySelector(".another-bench")?.append(button);
    button.focus();
    setting.instead?.();
    expect(chosen).toEqual([["another", false]]);
    expect(asked, "the bench it replaces stopped").toEqual(["placed", "wake", "stop"]);
    expect([host.querySelector(".another-bench"), host.querySelector(".wb-about strong")?.textContent, nodes(host)]).toEqual([null, "Bars", ["m", "k", "bars"]]);
    expect(host.contains(document.activeElement), "the keyboard, on the canvas").toBe(true);
    expect(told).toEqual(["woke-another", "canvas", "woke-canvas"]);
    setting.instead?.();
    expect([chosen.length, told.length], "asked again by the bench it replaced").toEqual([1, 3]);
  });

  it("leaves the keyboard where it was as it puts the canvas in the place of another bench, where it was not at the place: the page's prompt keeps it", () => {
    const handed: BenchSetting[] = [];
    const host = place(MANY);
    mountWorkbench(aKit, undefined, () => another([], handed), undefined, { choose: () => {} })(host);
    const prompt = document.body.appendChild(document.createElement("input"));
    prompt.focus();
    handed[0]?.instead?.();
    expect([host.querySelector(".wb-canvas") !== null, document.activeElement === prompt]).toEqual([true, true]);
  });

  it("carries to the canvas asked for instead the version a link carried, while it is the one open and the reader has changed nothing", () => {
    const link = `/?blueprint=${linkCodeOf("x = nights @ 0 0\nbars table: x @ 400 0")}`;
    const instead = (changed: (setting: BenchSetting) => void, named = "") => {
      window.history.replaceState(null, "", `${link}${named}#blueprint-1`);
      const handed: BenchSetting[] = [];
      const host = place(MANY);
      mountWorkbench(aKit, undefined, () => another([], handed))(host);
      changed(handed[0]!);
      handed[0]?.instead?.();
      const found = nodes(host);
      host.remove();
      window.localStorage.clear();
      return found;
    };
    expect(instead(() => {}), "as it came").toEqual(["x", "bars"]);
    expect(instead((setting) => setting.own.set(setting.examples[0]!, "y = nights @ 0 0")), "changed since").toEqual(["y"]);
    expect(instead((setting) => setting.opened?.(setting.examples[1]!)), "another opened").toEqual(["m", "bars"]);
    const taken: Yours = { title: "Torrid nights", slug: "yours-1", about: "", text: "x = nights @ 0 0\nbars table: x @ 400 0" };
    // As a bench takes a link of someone's own in among the reader's own, and opens it; and then the page's first.
    const takenIn = (setting: BenchSetting) => {
      setting.yours?.set([taken]);
      setting.own.set(taken, taken.text);
      setting.opened?.(taken);
      setting.opened?.(setting.examples[0]!);
    };
    expect(instead(takenIn, "&name=Torrid%20nights"), "a link of someone's own, taken in, carries nothing to the page's first").toEqual(["n"]);
  });

  /** Other words for the parts of a blueprint, as a feature may bring them, and the kit with a kind of node that says a plain title of its own. */
  const BOXES: Vocabulary = {
    node: { a: "a box", one: "box", many: "boxes" },
    input: { a: "a setting", one: "setting", many: "settings" },
    output: { a: "an answer", one: "answer", many: "answers" },
    pin: { a: "a dot", one: "dot", many: "dots" },
    wire: { a: "a connection", one: "connection", many: "connections", verb: "connect", done: "connected", from: "to", into: "to", outOf: "from" },
    dial: { a: "a setting", one: "setting", many: "settings", verb: "set", does: "sets", done: "set" },
    canvas: { one: "drawing", the: "the drawing", on: "in the drawing" },
    board: { one: "answers", the: "the answers", on: "among the answers" },
    plainTitles: true,
  };
  const plainly = kitOf([...[...aKit.kinds.values()].map((kind) => (kind.name === "nights" ? { ...kind, plain: { title: "Nights of each year" } } : kind))], [...aKit.types.values()]);

  it("says, at its own workbench, the words a feature brings for the parts of a blueprint, and calls its kinds plainly where they say how", () => {
    const host = place("n = nights @ 0 0");
    mountWorkbench(plainly, undefined, undefined, () => BOXES)(host);
    expect(host.querySelector(".wb-add")?.textContent).toBe("＋ Box");
    expect(host.querySelector(".wb-canvas")?.getAttribute("aria-label")).toBe("The blueprint's drawing: its boxes and connections");
    expect(host.querySelector('.wb-node[data-node="n"] .wb-title')?.textContent).toBe("Nights of each year");
  });

  it("hands another bench the kit as it is, and the words asked for, to say them or to keep its own; none, where none are asked for", () => {
    const handed: BenchSetting[] = [];
    mountWorkbench(plainly, undefined, () => another([], handed), () => BOXES)(place("n = nights @ 0 0"));
    expect(handed[0]?.kit).toBe(plainly);
    expect(handed[0]?.words).toBe(BOXES);
    mountWorkbench(plainly, undefined, () => another([], handed))(place("n = nights @ 0 0"));
    expect(handed[1]).not.toHaveProperty("words");
    const own = place("n = nights @ 0 0");
    mountWorkbench(plainly)(own);
    expect(own.querySelector(".wb-add")?.textContent).toBe("＋ Node");
    expect(own.querySelector('.wb-node[data-node="n"] .wb-title')?.textContent).toBe("Nights");
  });

  it("hands the words a feature brings for its flag, as the composition reads them, to the bench a blueprint opens at while the flag is on", () => {
    const boxes: Feature = { name: "boxes", flags: [{ name: "boxes", description: "the parts of a blueprint in other words" }], words: { boxes: BOXES } };
    const handed: BenchSetting[] = [];
    let on = true;
    const mount = mountWorkbench(plainly, undefined, () => another([], handed), () => wordsOf([boxes], (flag) => on && flag === "boxes"));
    mount(place("n = nights @ 0 0"));
    on = false;
    mount(place("n = nights @ 0 0"));
    expect(handed.map((setting) => setting.words)).toEqual([BOXES, undefined]);
  });

  it("asks which bench each time a blueprint is put on a page: a flag switched between two pages is heeded on the second", () => {
    let other = false;
    const mount = mountWorkbench(aKit, undefined, () => (other ? another([]) : undefined));
    const first = place("n = nights @ 0 0");
    mount(first);
    other = true;
    const second = place("n = nights @ 0 0");
    mount(second);
    expect(first.querySelector(".workbench")).not.toBeNull();
    expect(second.querySelector(".another-bench")).not.toBeNull();
  });

  it("starts as a link to it carried it", () => {
    window.history.replaceState(null, "", `/?blueprint=${linkCodeOf("x = nights @ 0 0\nbars table: x @ 400 0")}#blueprint-1`);
    const host = place("n = nights");
    mountWorkbench(aKit)(host);
    expect([...host.querySelectorAll(".wb-node")].map((node) => node.getAttribute("data-node"))).toEqual(["x", "bars"]);
  });

  it("takes a link of a blueprint of a reader's own in among the reader's own here, under the name it carried, on the place: the address names it then, and carries the link no more, so that a reload opens it as it is kept", () => {
    const landed: Element[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      landed.push(this);
    };
    window.history.replaceState(null, "", `/?blueprint=${linkCodeOf("x = nights @ 0 0\nbars table: x @ 400 0")}&name=${encodeURIComponent(" Torrid nights ")}#blueprint-1`);
    const host = place(MANY);
    const stop = mountWorkbench(aKit)(host);
    expect([host.querySelector(".wb-about")?.textContent, nodes(host)]).toEqual(["Torrid nights Yours, from a link.", ["x", "bars"]]);
    expect([window.location.search, window.location.hash, landed.at(-1)]).toEqual(["", "#blueprint-1-yours-1", host]);
    expect(JSON.parse(window.localStorage.getItem("blueprint:yours:/#blueprint-1") ?? "[]").map((one: Yours) => one.title)).toEqual(["Torrid nights"]);
    stop();
    host.remove();
    const again = place(MANY);
    mountWorkbench(aKit)(again);
    expect([again.querySelector(".wb-about")?.textContent, nodes(again)], "loaded again").toEqual(["Torrid nights Yours, from a link.", ["x", "bars"]]);
  });
});
