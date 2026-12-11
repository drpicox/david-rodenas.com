// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { type ChooserHands, type ChooserSaid, StepChooser } from "./StepChooser";

const SAID: ChooserSaid = {
  label: "Add a step after step 4",
  close: "Close: add nothing here",
  change: ["Change the rows on their way", "what comes after uses them"],
  look: ["Look at them here", "nothing after changes"],
  uses: "Will use them:",
  words: "or say what you want:",
  hint: "filter, average, chart…",
  none: "Nothing here is called that.",
  nothing: "Nothing can come after this step here.",
  back: "← Other steps",
  would: (value, answers) => `${value} → ${answers}`,
};
type Offer = { readonly label: string; readonly kind: string };
const KEEP: Offer = { label: "Keep some years…", kind: "keep" };
const SORT: Offer = { label: "Sort the rows by…", kind: "sort" };
const BARS: Offer = { label: "Bars of tn, year by year", kind: "bars" };

/** A chooser after A year a row of One season, as a list of steps hands it: what each hand did, in order. */
function handsOf(more: Partial<ChooserHands<Offer>> = {}): { hands: ChooserHands<Offer>; did: unknown[] } {
  const did: unknown[] = [];
  const hands: ChooserHands<Offer> = {
    at: "After step 4, A year a row: 19 years, from 2007 to 2025.",
    readers: [
      { node: "lines", name: "The season's mean night" },
      { node: "trend", name: "Each decade" },
    ],
    offers: (words) => (words.trim() === "" ? { change: [KEEP, SORT], look: [BARS] } : /filter/.test(words) ? { change: [KEEP], look: [] } : { change: [], look: [] }),
    values: (offer) =>
      offer === KEEP
        ? {
            pin: "value",
            asks: "Keep the rows where year is at least",
            choices: [
              { value: "2007", label: "2007", gives: "all 19 years" },
              { value: "2015", label: "2015", gives: "keeps 11 of 19 years" },
            ],
          }
        : null,
    answer: (_offer, readers, written) => `Each decade: ${written["value"] === "2015" ? "+1.01" : "+1.12"} °C a decade, for ${readers.join(" and ")}.`,
    put: (offer, readers, written) => did.push(["put", offer.kind, readers, written]),
    foundNothing: () => did.push("found nothing"),
    closed: () => did.push("closed"),
    ...more,
  };
  return { hands, did };
}

/** A chooser opened under a button that had the keyboard, as a list of steps opens it. */
function opened(hands: ChooserHands<Offer>, now?: () => number): { chooser: StepChooser<Offer>; opener: HTMLButtonElement } {
  const opener = document.createElement("button");
  const host = document.createElement("div");
  document.body.append(opener, host);
  opener.focus();
  return { chooser: now ? new StepChooser(host, hands, SAID, now) : new StepChooser(host, hands, SAID), opener };
}
const buttons = (selector: string) => [...document.querySelectorAll<HTMLButtonElement>(selector)];
const typed = (words: string) => {
  const search = document.querySelector<HTMLInputElement>(".st-chooser input[type=search]");
  if (!search) throw new Error("no words to type in");
  search.value = words;
  search.dispatchEvent(new Event("input", { bubbles: true }));
};
const press = (selector: string, words?: string) => {
  const found = buttons(selector).find((button) => words === undefined || button.textContent?.includes(words));
  if (!found) throw new Error(`nothing to press at ${selector} ${words ?? ""}`);
  found.click();
};
const shown = (element: Element | null) => element !== null && element.closest("[hidden]") === null;

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe("what can be put in after a step, chosen where the step stands", () => {
  it("opens in place, under the step, in two groups that say what a choice does, each thing to put in a button, a field for words under them, the keyboard in it", () => {
    opened(handsOf().hands);
    const chooser = document.querySelector(".st-chooser");
    expect(chooser?.parentElement?.previousElementSibling?.tagName).toBe("BUTTON");
    expect(chooser?.getAttribute("aria-label")).toBe("Add a step after step 4");
    expect(chooser?.querySelector(".st-chooser-at")?.textContent).toBe("After step 4, A year a row: 19 years, from 2007 to 2025.");
    expect([...document.querySelectorAll(".st-chooser-group .st-chooser-title")].map((head) => head.textContent)).toEqual(["Change the rows on their way — what comes after uses them", "Look at them here — nothing after changes"]);
    expect([...document.querySelectorAll(".st-chooser-group")].map((group) => [...group.querySelectorAll("button.st-offer")].map((button) => button.textContent))).toEqual([["Keep some years…", "Sort the rows by…"], ["Bars of tn, year by year"]]);
    expect(document.activeElement).toBe(document.querySelector(".st-chooser input[type=search]"));
    expect(document.querySelector(".st-chooser-words")?.compareDocumentPosition(document.querySelector(".st-chooser-groups") as Node)).toBe(Node.DOCUMENT_POSITION_PRECEDING);
    expect(shown(document.querySelector(".st-chooser-values")), "no values before an offer asks for them").toBe(false);
  });

  it("asks which of the steps that read the rows a step that changes them is to hand them on to, each ticked, among what changes them alone; and nothing where one reads them", () => {
    opened(handsOf().hands);
    const uses = document.querySelectorAll(".st-chooser-group")[0]?.querySelector(".st-chooser-uses");
    expect(uses?.textContent).toBe("Will use them: The season's mean night Each decade");
    expect([...(uses?.querySelectorAll<HTMLInputElement>("input[type=checkbox]") ?? [])].map((box) => box.checked)).toEqual([true, true]);
    expect(document.querySelectorAll(".st-chooser-group")[1]?.querySelector(".st-chooser-uses")).toBeNull();
    document.body.replaceChildren();
    opened(handsOf({ readers: [{ node: "trend", name: "Each decade" }] }).hands);
    expect(document.querySelector(".st-chooser-uses")).toBeNull();
  });

  it("does not offer a finger the keyboard, which would rise over the list on a phone: the chooser holds it", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)" }));
    opened(handsOf().hands);
    expect(document.activeElement).toBe(document.querySelector(".st-chooser"));
  });

  it("offers only what the words typed name, says so where they name nothing, and tells it once until words find something again", () => {
    const { hands, did } = handsOf();
    opened(hands);
    typed("filter");
    expect(buttons("button.st-offer").map((button) => button.textContent)).toEqual(["Keep some years…"]);
    expect(shown(document.querySelector(".st-chooser-none"))).toBe(false);
    typed("qqxzq");
    typed("qqxzqq");
    expect(buttons("button.st-offer")).toEqual([]);
    expect(shown(document.querySelector(".st-chooser-offers > .st-chooser-none"))).toBe(true);
    expect(did).toEqual(["found nothing"]);
    typed("filter");
    typed("qqxzq");
    expect(did).toEqual(["found nothing", "found nothing"]);
  });

  it("puts in at once what asks for no value, handed on to the steps ticked", () => {
    const { hands, did } = handsOf();
    opened(hands);
    const box = document.querySelector<HTMLInputElement>(".st-chooser-uses input[value=lines]");
    if (box) box.checked = false;
    box?.dispatchEvent(new Event("change"));
    press("button.st-offer", "Sort");
    expect(did).toEqual([["put", "sort", ["trend"], undefined]]);
  });

  it("lists the values a step asks for, each with what it would keep, under the step's sentence as far as the value; over them, what the answers would become with the one under a hand, its line kept; and choosing it puts the step in with it", () => {
    const { hands, did } = handsOf();
    opened(hands);
    press("button.st-offer", "Keep");
    expect([shown(document.querySelector(".st-chooser-groups")), shown(buttons("button.st-value")[0] ?? null)], "the values in the offers' place").toEqual([false, true]);
    expect(document.querySelector(".st-chooser-asks")?.textContent).toBe("Keep the rows where year is at least …");
    expect(buttons("button.st-value").map((button) => [button.querySelector(".st-value-label")?.textContent, button.querySelector(".st-gives")?.textContent])).toEqual([
      ["2007", "all 19 years"],
      ["2015", "keeps 11 of 19 years"],
    ]);
    expect(document.activeElement).toBe(buttons("button.st-value")[0]);
    const answer = document.querySelector(".st-chooser-values .st-chooser-answer");
    expect(answer?.textContent, "the keyboard on the first value, what it would give").toBe("2007 → Each decade: +1.12 °C a decade, for lines and trend.");
    expect(answer?.compareDocumentPosition(buttons("button.st-value")[0] as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    buttons("button.st-value")[1]?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(answer?.textContent).toBe("2015 → Each decade: +1.01 °C a decade, for lines and trend.");
    expect(buttons("button.st-value").map((button) => button.classList.contains("st-previewed"))).toEqual([false, true]);
    buttons("button.st-value")[0]?.dispatchEvent(new Event("focusin", { bubbles: true }));
    expect(answer?.textContent).toBe("2007 → Each decade: +1.12 °C a decade, for lines and trend.");
    press("button.st-value", "2015");
    expect(did).toEqual([["put", "keep", ["lines", "trend"], { value: "2015" }]]);
  });

  it("works out again what a value would give once the steps ticked change: the answer is of the steps that use it", () => {
    opened(handsOf().hands);
    press("button.st-offer", "Keep");
    const box = document.querySelector<HTMLInputElement>(".st-chooser-values .st-chooser-uses input[value=lines]");
    if (box) box.checked = false;
    box?.dispatchEvent(new Event("change"));
    buttons("button.st-value")[1]?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(document.querySelector(".st-chooser-answer")?.textContent).toBe("2015 → Each decade: +1.01 °C a decade, for trend.");
  });

  it("works out no more answers once one took longer than its time budget: the values still say what they keep", () => {
    let clock = 0;
    const answer = vi.fn(() => {
      clock += 100;
      return "Each decade: +1.01 °C a decade.";
    });
    opened(handsOf({ answer }).hands, () => clock);
    press("button.st-offer", "Keep");
    buttons("button.st-value")[0]?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    buttons("button.st-value")[1]?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(answer).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".st-chooser-answer")?.textContent).toBe("");
  });

  it("goes back to everything it offers, the words typed as they were", () => {
    opened(handsOf().hands);
    typed("filter");
    press("button.st-offer", "Keep");
    const focused = vi.spyOn(HTMLElement.prototype, "focus");
    press("button.st-chooser-back");
    expect(buttons("button.st-offer").map((button) => button.textContent)).toEqual(["Keep some years…"]);
    expect([shown(buttons("button.st-offer")[0] ?? null), shown(document.querySelector(".st-chooser-values"))], "the offers in the values' place").toEqual([true, false]);
    expect(document.activeElement).toBe(document.querySelector(".st-chooser input[type=search]"));
    expect(focused.mock.calls.at(-1), "the page left where it stood").toEqual([{ preventScroll: true }]);
    focused.mockRestore();
  });

  it("goes back to everything it offers under a finger with the keyboard on the chooser, not in the words, which would raise a phone's keyboard over the list", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)" }));
    opened(handsOf().hands);
    press("button.st-offer", "Keep");
    press("button.st-chooser-back");
    expect(shown(buttons("button.st-offer")[0] ?? null)).toBe(true);
    expect(document.activeElement).toBe(document.querySelector(".st-chooser"));
  });

  it("takes the first thing the words found on Enter, and moves along what can be pressed with the arrows", () => {
    const { hands } = handsOf();
    opened(hands);
    const search = document.querySelector<HTMLInputElement>(".st-chooser input[type=search]");
    search?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(document.activeElement?.textContent).toBe("Keep some years…");
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(document.activeElement).toBe(search);
    typed("filter");
    search?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(document.querySelector(".st-chooser-asks")?.textContent).toBe("Keep the rows where year is at least …");
  });

  it("says when nothing can come after the step, and tells nothing of it", () => {
    const { hands, did } = handsOf({ offers: () => ({ change: [], look: [] }) });
    opened(hands);
    expect(document.querySelector(".st-chooser-groups")?.textContent).toBe("Nothing can come after this step here.");
    expect(did).toEqual([]);
  });

  it("is closed by its own button, and, taken away, gives the keyboard back to what opened it", () => {
    const { hands, did } = handsOf();
    const { chooser, opener } = opened(hands);
    press("button.st-chooser-close");
    expect(did).toEqual(["closed"]);
    chooser.close();
    expect(document.querySelector(".st-chooser")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("works out again, on a newer run, what the value under a hand would give, the values listed left where they are", () => {
    const { hands } = handsOf();
    const { chooser } = opened(hands);
    press("button.st-offer", "Keep");
    const listed = buttons("button.st-value");
    listed[1]?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    chooser.refresh({ ...hands, answer: () => "Each decade: +0.98 °C a decade, a file come." });
    expect(buttons("button.st-value")).toEqual(listed);
    expect(document.querySelector(".st-chooser-answer")?.textContent).toBe("2015 → Each decade: +0.98 °C a decade, a file come.");
    listed[0]?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    expect(document.querySelector(".st-chooser-answer")?.textContent).toBe("2007 → Each decade: +0.98 °C a decade, a file come.");
  });

  it("offers again what a newer run offers, the words and the steps ticked kept, a step that reads it now ticked", () => {
    const { hands } = handsOf();
    const { chooser } = opened(hands);
    const box = document.querySelector<HTMLInputElement>(".st-chooser-uses input[value=lines]");
    if (box) box.checked = false;
    box?.dispatchEvent(new Event("change"));
    chooser.refresh({ ...hands, readers: [...hands.readers, { node: "bars", name: "Bars" }], offers: () => ({ change: [KEEP], look: [] }) });
    expect(buttons("button.st-offer").map((button) => button.textContent)).toEqual(["Keep some years…"]);
    expect([...document.querySelectorAll<HTMLInputElement>(".st-chooser-uses input")].map((each) => [each.value, each.checked])).toEqual([
      ["lines", false],
      ["trend", true],
      ["bars", true],
    ]);
  });
});
