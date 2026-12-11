// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import type { Example } from "../../blueprint/text/examplesOf";
import { openExamples, type OwnBlueprints } from "./openExamples";

const example = (title: string, about = ""): Example => ({ title, slug: title.toLowerCase(), about, text: "" });


// A panel left open on the page would answer the next test's presses and Escape: off the page, it hears nothing.
afterEach(() => document.body.replaceChildren());

describe("the page's blueprints, to open one", () => {
  it("lists each by its title and what it is about, marks the one open, and gives the one chosen, closing", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const [nights, bars] = [example("Nights", "The nights alone."), example("Bars")];
    const taken: Example[] = [];
    openExamples(host, [nights, bars], nights, (chosen) => taken.push(chosen));
    const buttons = [...host.querySelectorAll<HTMLButtonElement>(".wb-examples li button")];
    expect(buttons.map((button) => [button.querySelector("strong")?.textContent, button.querySelector("span")?.textContent ?? "", button.className])).toEqual([
      ["Nights", "The nights alone.", "current"],
      ["Bars", "", ""],
    ]);
    expect(document.activeElement).toBe(buttons[1]);
    buttons[1]?.click();
    expect(taken).toEqual([bars]);
    expect(host.querySelector(".wb-examples")).toBeNull();
  });

  it("marks with ● each the reader changed, which the bench says, and says what ● means: the title is still the title", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const [nights, bars, sea] = [example("Nights", "The nights alone."), example("Bars"), example("Sea")];
    openExamples(host, [nights, bars, sea], bars, () => {}, () => {}, (one) => one !== sea);
    const marks = [...host.querySelectorAll<HTMLButtonElement>(".wb-examples li button")].map((button) => [button.querySelector("strong")?.textContent, button.querySelector(".wb-mine")?.textContent ?? "", button.querySelector(".wb-mine")?.getAttribute("aria-label") ?? ""]);
    expect(marks).toEqual([
      ["Nights", "●", "yours"],
      ["Bars", "●", "yours"],
      ["Sea", "", ""],
    ]);
    expect(host.querySelector(".wb-examples p")?.textContent).toContain("● marks those you changed");
    expect(host.querySelector(".wb-mine")?.getAttribute("title")).toBe("Yours: you changed it, and this browser keeps it so. Reset, with it open, goes back to the page's own.");
    openExamples(host, [nights, bars], nights, () => {});
    expect(host.querySelectorAll(".wb-examples")[1]?.querySelector(".wb-mine"), "a bench that says nothing of which are yours").toBeNull();
  });

  it("closes on Escape pressed in it, choosing none and saying it closed, the bench under it hearing nothing of it", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const heard: string[] = [];
    host.addEventListener("keydown", (event) => heard.push(event.key));
    const taken: Example[] = [];
    let closed = 0;
    openExamples(host, [example("Nights"), example("Bars")], example("Nights"), (chosen) => taken.push(chosen), () => (closed += 1));
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect([host.querySelector(".wb-examples"), taken, closed, heard]).toEqual([null, [], 1, []]);
  });

  it("closes at a press anywhere else, and at an Escape nothing else answered, choosing none, as anything opened over a page does", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const taken: Example[] = [];
    let closed = 0;
    const open = () => openExamples(host, [example("Nights"), example("Bars")], example("Nights"), (chosen) => taken.push(chosen), () => (closed += 1));
    open();
    host.querySelector(".wb-examples p")?.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    open();
    (document.activeElement as HTMLElement | null)?.blur();
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect([host.querySelector(".wb-examples"), taken, closed]).toEqual([null, [], 2]);
  });

  describe("and the reader's own, which they began", () => {
    /** What a bench does with the reader's own: which they are, renamed as the bench renames them, and thrown away, as it was asked. */
    function owning(theirs: Example[]) {
      const done: string[] = [];
      const yours: OwnBlueprints = {
        isYours: (example) => theirs.includes(example),
        rename: (example, title) => {
          done.push(`${example.title} renamed ${title}`);
          if (title.trim()) (example as { title: string }).title = title.trim();
        },
        throwAway: (example) => void done.push(`${example.title} thrown away`),
      };
      return { yours, done };
    }
    const keyed = (target: Element | null, key: string) => target?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    const rowOf = (host: HTMLElement, title: string) => [...host.querySelectorAll<HTMLElement>(".wb-yours li")].find((row) => row.querySelector("strong")?.textContent === title);

    it("lists them apart, before the page's, each by its name and what it is about, the one open marked, and numbered where the bench leafs through them, after the page's; chosen, one is handed over, as the page's are", () => {
      const host = document.createElement("div");
      document.body.append(host);
      const [nights, mine, other] = [example("Nights"), example("My nights", "Yours, begun from Nights."), example("Days")];
      const { yours } = owning([mine, other]);
      const taken: Example[] = [];
      openExamples(host, [nights, mine, other], mine, (chosen) => taken.push(chosen), () => {}, () => true, yours);
      const page = [...host.querySelectorAll<HTMLButtonElement>(".wb-examples > ul:not(.wb-yours) li button")].map((button) => button.querySelector("strong")?.textContent);
      const theirs = [...host.querySelectorAll<HTMLElement>(".wb-yours li")].map((row) => [row.querySelector("strong")?.textContent, row.querySelector("button span")?.textContent ?? "", row.querySelector("button")?.className, row.querySelector(".wb-mine")]);
      expect([...host.querySelectorAll(".wb-examples > :not(button)")].map((part) => part.className || part.tagName), "theirs first").toEqual(["wb-yours-head", "wb-yours", "P", "UL"]);
      expect([...host.querySelectorAll<HTMLButtonElement>(".wb-examples li > button")].map((button) => `${button.dataset["n"]} ${button.querySelector("strong")?.textContent}`), "numbered as leafed through").toEqual(["02 My nights", "03 Days", "01 Nights"]);
      expect([page, host.querySelector(".wb-yours-head")?.textContent, theirs]).toEqual([
        ["Nights"],
        "Yours, kept in this browser:",
        [
          ["My nights", "Yours, begun from Nights.", "current", null],
          ["Days", "", "", null],
        ],
      ]);
      expect([...(rowOf(host, "Days")?.querySelectorAll(".wb-yours-tools button") ?? [])].map((button) => [button.textContent, button.getAttribute("aria-label")])).toEqual([
        ["✎", "Rename Days"],
        ["Throw away", "Throw away Days"],
      ]);
      rowOf(host, "Days")?.querySelector("button")?.click();
      expect([taken, host.querySelector(".wb-examples")]).toEqual([[other], null]);
      openExamples(host, [nights, mine], nights, () => {}, () => {}, () => false, owning([]).yours);
      expect(host.querySelector(".wb-yours"), "none of their own").toBeNull();
    });

    it("renames one in place, its name chosen whole to type over: Enter, or leaving it, keeps what was typed; Escape leaves it as it was, and the list open", async () => {
      const host = document.createElement("div");
      document.body.append(host);
      const mine = example("My nights");
      const { yours, done } = owning([mine]);
      openExamples(host, [example("Nights"), mine], mine, () => {}, () => {}, () => false, yours);
      rowOf(host, "My nights")?.querySelector<HTMLButtonElement>(".wb-yours-rename")?.click();
      const field = () => host.querySelector<HTMLInputElement>(".wb-yours input");
      expect([field()?.value, field()?.getAttribute("aria-label"), document.activeElement === field(), field()?.selectionStart, field()?.selectionEnd]).toEqual(["My nights", "A new name for My nights", true, 0, 9]);
      field()!.value = "Torrid nights";
      const left = field()!;
      keyed(left, "Escape");
      // The field leaves the page as Escape ends it, and a browser then says it was left.
      left.dispatchEvent(new FocusEvent("blur"));
      expect([done, field(), rowOf(host, "My nights")?.querySelector("button")?.className, host.querySelector(".wb-examples") !== null], "left as it was").toEqual([[], null, "current", true]);
      rowOf(host, "My nights")?.querySelector<HTMLButtonElement>(".wb-yours-rename")?.click();
      field()!.value = "Torrid nights";
      keyed(field(), "Enter");
      expect([done, field(), rowOf(host, "Torrid nights")?.querySelector("button")?.getAttribute("class"), document.activeElement === rowOf(host, "Torrid nights")?.querySelector("button"), rowOf(host, "Torrid nights")?.querySelector(".wb-mine")]).toEqual([["My nights renamed Torrid nights"], null, "current", true, null]);
      expect([...(rowOf(host, "Torrid nights")?.querySelectorAll(".wb-yours-tools button") ?? [])].map((button) => button.getAttribute("aria-label")), "the tools named for its new name").toEqual(["Rename Torrid nights", "Throw away Torrid nights"]);
      const row = rowOf(host, "Torrid nights")!;
      const pen = row.querySelector<HTMLButtonElement>(".wb-yours-rename")!;
      pen.click();
      field()!.value = "Hot nights";
      // Left by Tab, for the pen after it, which keeps the keyboard.
      pen.focus();
      await new Promise((resolve) => setTimeout(resolve));
      expect([done.at(-1), document.activeElement === pen], "left").toEqual(["Torrid nights renamed Hot nights", true]);
    });

    it("takes a press on the pen or on Throw away while a name is being written, which leaves the field: the field stays where it is until the press is over, so that nothing pressed moves from under it, and what was pressed does what it does, the name typed kept first", async () => {
      const host = document.createElement("div");
      document.body.append(host);
      const mine = example("My nights");
      const { yours, done } = owning([mine]);
      openExamples(host, [example("Nights"), mine], mine, () => {}, () => {}, () => false, yours);
      const row = rowOf(host, "My nights")!;
      const tool = (selector: string) => row.querySelector<HTMLButtonElement>(selector)!;
      const field = () => row.querySelector<HTMLInputElement>("input");
      const press = async (button: HTMLButtonElement) => {
        const left = field();
        // A pointer pressed on it, which takes the keyboard there and leaves the field, then let go of, and the click it makes.
        button.dispatchEvent(new Event("pointerdown", { bubbles: true }));
        button.focus();
        // Held a moment, as a hand holds it.
        await new Promise((resolve) => setTimeout(resolve));
        const during = [field() === left, button.isConnected, done.length];
        document.dispatchEvent(new Event("pointerup"));
        button.click();
        await new Promise((resolve) => setTimeout(resolve));
        return during;
      };
      tool(".wb-yours-rename").click();
      field()!.value = "Torrid nights";
      expect(await press(tool(".wb-throw")), "while pressed: the field where it was, the button pressed there, nothing renamed yet").toEqual([true, true, 0]);
      expect([done, row.className, host.querySelector(".wb-ask")?.textContent], "asked, of its new name").toEqual([["My nights renamed Torrid nights"], "asking", "Throw Torrid nights away for good?"]);
      host.querySelector<HTMLButtonElement>(".wb-keep")?.click();
      tool(".wb-yours-rename").click();
      field()!.value = "Hot nights";
      await press(tool(".wb-yours-rename"));
      expect([done.at(-1), field()?.value, document.activeElement === field()], "the pen, pressed while its own field was open: the name kept, and written over again").toEqual(["Torrid nights renamed Hot nights", "Hot nights", true]);
      field()!.value = "Warm nights";
      tool(".wb-throw").focus();
      await new Promise((resolve) => setTimeout(resolve));
      expect(done.at(-1), "left by the keyboard once the press is over").toBe("Hot nights renamed Warm nights");
    });

    it("throws one away only once asked again, for good: Keep it leaves it; Throw it away hands it over and takes it off the list, and the list too once none is left", () => {
      const host = document.createElement("div");
      document.body.append(host);
      const [mine, other] = [example("My nights"), example("Days")];
      const { yours, done } = owning([mine, other]);
      openExamples(host, [example("Nights"), mine, other], mine, () => {}, () => {}, () => false, yours);
      const ask = (title: string) => rowOf(host, title)?.querySelector<HTMLButtonElement>(".wb-throw")?.click();
      const asked = () => [host.querySelector(".wb-ask")?.textContent, [...(host.querySelector(".wb-ask")?.parentElement?.querySelectorAll("button") ?? [])].map((button) => button.textContent)];
      ask("Days");
      expect([asked(), done, document.activeElement?.textContent, rowOf(host, "Days")?.className]).toEqual([["Throw Days away for good?", ["Throw it away", "Keep it"]], [], "Keep it", "asking"]);
      host.querySelector<HTMLButtonElement>(".wb-keep")?.click();
      expect([host.querySelector(".wb-ask"), done, document.activeElement?.getAttribute("aria-label"), rowOf(host, "Days")?.className], "kept").toEqual([null, [], "Throw away Days", ""]);
      ask("Days");
      host.querySelector<HTMLButtonElement>(".wb-throw-yes")?.click();
      expect([done, rowOf(host, "Days"), rowOf(host, "My nights") !== undefined]).toEqual([["Days thrown away"], undefined, true]);
      ask("My nights");
      host.querySelector<HTMLButtonElement>(".wb-throw-yes")?.click();
      expect([done.at(-1), host.querySelector(".wb-yours"), host.querySelector(".wb-yours-head"), host.querySelector(".wb-examples") !== null]).toEqual(["My nights thrown away", null, null, true]);
    });
  });
});
