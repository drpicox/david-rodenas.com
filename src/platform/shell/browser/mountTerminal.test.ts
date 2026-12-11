// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Site } from "../../content/Site";
import { renderDocument } from "../../page/renderDocument";
import { mountTerminal } from "./mountTerminal";

const site = new Site([{ file: "index.md", markdown: "---\ntitle: Home\n---\n# Home\n\nHello." }]);

/** The page the build writes, its prompt wired as the composition root wires it, and something that can stand over the prompt. */
function page() {
  const home = site.at("/");
  if (!home) throw new Error("no page at /");
  document.replaceChild(document.adoptNode(new DOMParser().parseFromString(renderDocument(site, home, { origin: "https://example.com" }), "text/html").documentElement), document.documentElement);
  expect(mountTerminal(site, "/"), "the prompt is on the page").not.toBeNull();
  const prompt = document.querySelector<HTMLInputElement>(".terminal form.prompt input");
  if (!prompt) throw new Error("no prompt");
  const over = document.createElement("div");
  document.body.append(over);
  /** What the browser says stands where the prompt is: the prompt, or what was put over it. */
  const standing = (what: "the prompt" | "something over it") => {
    document.elementFromPoint = () => (what === "the prompt" ? prompt : over);
  };
  return { prompt, standing };
}

const press = (target: EventTarget, key: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

/** The page's first script run, as a browser runs it before the page's own arrives: it keeps what is typed for the prompt. */
function beforeTheScript() {
  const home = site.at("/");
  if (!home) throw new Error("no page at /");
  const head = new DOMParser().parseFromString(renderDocument(site, home, { origin: "https://example.com" }), "text/html").querySelector("head script")?.textContent ?? "";
  expect(head, "the page's first script keeps what is typed").toContain("window.__typed");
  new Function(head)();
}

describe("the prompt, which takes what is typed anywhere on the page", () => {
  beforeEach(() => {
    // jsdom lays nothing out, so it has nowhere to scroll to.
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });
  afterEach(() => {
    Reflect.deleteProperty(document, "elementFromPoint");
    vi.restoreAllMocks();
  });

  it("takes a letter typed where nothing else answers it", () => {
    const { prompt, standing } = page();
    standing("the prompt");
    press(document.body, "l");
    expect(document.activeElement).toBe(prompt);
  });

  it("leaves alone a letter typed while something else stands over it, a bench on the whole window: unseen, what was typed would be run by the next Enter", () => {
    const { prompt, standing } = page();
    standing("something over it");
    press(document.body, "l");
    expect(document.activeElement).not.toBe(prompt);
    standing("the prompt");
    press(document.body, "l");
    expect(document.activeElement).toBe(prompt);
  });

  it("leaves alone a key that types nothing — Enter, an arrow, Tab — and a letter held with Ctrl, ⌘ or Alt", () => {
    const { prompt, standing } = page();
    standing("the prompt");
    for (const key of ["Enter", "ArrowDown", "Tab"]) {
      press(document.body, key);
      expect(document.activeElement, key).not.toBe(prompt);
    }
    for (const held of ["ctrlKey", "metaKey", "altKey"]) {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "l", [held]: true, bubbles: true, cancelable: true }));
      expect(document.activeElement, held).not.toBe(prompt);
    }
  });

  it("leaves a letter typed into another field on the page to that field", () => {
    const { prompt, standing } = page();
    standing("the prompt");
    const field = document.createElement("input");
    document.querySelector("main")?.append(field);
    field.focus();
    press(field, "l");
    expect(document.activeElement).toBe(field);
    expect(prompt.value).toBe("");
  });

  it("keeps Tab, which completes what is typed, and lets Shift+Tab leave it, so that the keyboard is never shut in it", () => {
    const { prompt } = page();
    prompt.focus();
    expect(press(prompt, "Tab"), "Tab, taken").toBe(false);
    expect(prompt.value).toBe("help");
    expect(prompt.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true })), "Shift+Tab, left to the browser").toBe(true);
    expect(prompt.value).toBe("help");
  });

  it("leaves alone a key someone already answered", () => {
    const { prompt } = page();
    const answer = (event: Event) => event.preventDefault();
    document.body.addEventListener("keydown", answer);
    press(document.body, "l");
    document.body.removeEventListener("keydown", answer);
    expect(document.activeElement).not.toBe(prompt);
  });

  /** What the study of the blueprints found: Anna's first key on the page, the space bar, to read on, threw the page to its end and typed a space into the prompt. */
  it("leaves the space bar to the page, which it scrolls a screen on, as anywhere on the web, with Shift a screen back", () => {
    const { prompt, standing } = page();
    standing("the prompt");
    expect(press(document.body, " "), "left to the browser, which scrolls").toBe(true);
    expect(document.activeElement).not.toBe(prompt);
    expect(document.body.dispatchEvent(new KeyboardEvent("keydown", { key: " ", shiftKey: true, bubbles: true, cancelable: true }))).toBe(true);
    expect([document.activeElement === prompt, prompt.value]).toEqual([false, ""]);
    expect(window.scrollTo, "nor the paper moved to its end").not.toHaveBeenCalled();
  });

  it("leaves the space bar to the page before this script arrives too, where the page keeps what is typed for the prompt", () => {
    beforeTheScript();
    try {
      expect([press(document.body, " "), press(document.body, "l"), window.__typed]).toEqual([true, false, ["l"]]);
    } finally {
      window.__stopTyped?.();
    }
  });

  /**
   * What the review of the space bar given back to the page found: a command
   * typed before the script arrived lost its spaces, cd projects replayed as
   * cdprojects, which Enter would have run. Once a letter has taken the
   * keyboard to the prompt, a space is the line's there.
   */
  it("gives the prompt whole a line typed on the page before this script arrived, a space within it the line's, as at the prompt", () => {
    beforeTheScript();
    const kept = [..."cd projects"].filter((key) => !press(document.body, key));
    const { prompt } = page();
    expect([kept, prompt.value], "every key of it kept for the prompt, and given it").toEqual([[..."cd projects"], "cd projects"]);
  });

  it("leaves to the page, before this script arrives, a space, Enter or Backspace pressed with no line begun, which would give the prompt nothing: the space bar scrolls it on, and Enter is the link's the keyboard is on", () => {
    beforeTheScript();
    try {
      const link = document.createElement("a");
      link.href = "#elsewhere";
      document.body.append(link);
      expect(["Enter", " ", "Backspace"].map((key) => press(link, key)), "with nothing typed").toEqual([true, true, true]);
      expect(["l", " ", "Backspace", "Backspace"].map((key) => press(document.body, key)), "a line begun, and taken back").toEqual([false, false, false, false]);
      expect(["Backspace", " ", "Enter"].map((key) => press(link, key)), "with the line taken back").toEqual([true, true, true]);
      expect(["l", "s", "Enter"].map((key) => press(document.body, key)), "a line begun and run").toEqual([false, false, false]);
      expect([" ", "Enter"].map((key) => press(link, key)), "once it is run").toEqual([true, true]);
      expect(window.__typed).toEqual(["l", " ", "Backspace", "Backspace", "l", "s", "Enter"]);
    } finally {
      window.__stopTyped?.();
    }
  });

  it("gives the prompt what was typed on the page before this script arrived, without moving the page, nor as the line goes on there", () => {
    const focus = HTMLElement.prototype.focus;
    const asked: (FocusOptions | undefined)[] = [];
    vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (this: HTMLElement, options?: FocusOptions) {
      if (this.isConnected && this.matches(".terminal form.prompt input")) asked.push(options);
      focus.call(this, options);
    });
    window.__typed = ["l", "s"];
    const { prompt } = page();
    expect([prompt.value, document.activeElement === prompt, asked]).toEqual(["ls", true, [{ preventScroll: true }]]);
    expect(window.scrollTo).not.toHaveBeenCalled();
    // The reader goes on typing the line, now at the prompt, where the keyboard was put.
    prompt.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    prompt.value = "ls ";
    prompt.dispatchEvent(new Event("input", { bubbles: true }));
    expect(window.scrollTo, "the page where it was read").not.toHaveBeenCalled();
  });

  it("takes a letter typed on the page without moving the page: the prompt at the foot of the window shows the line, and the paper follows once it runs", () => {
    const { prompt, standing } = page();
    standing("the prompt");
    const focus = HTMLElement.prototype.focus;
    const asked: (FocusOptions | undefined)[] = [];
    // The prompts of the pages written before this one are still wired to the window, and asked about nothing that is here.
    vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (this: HTMLElement, options?: FocusOptions) {
      if (this === prompt) asked.push(options);
      focus.call(this, options);
    });
    press(document.body, "l");
    expect([document.activeElement, asked]).toEqual([prompt, [{ preventScroll: true }]]);
    // The letter lands where the keyboard now is, as a browser types it.
    prompt.value = "l";
    prompt.dispatchEvent(new Event("input", { bubbles: true }));
    expect(window.scrollTo, "the page where it was read").not.toHaveBeenCalled();
    prompt.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true, cancelable: true }));
    prompt.value = "ls";
    prompt.dispatchEvent(new Event("input", { bubbles: true }));
    expect(window.scrollTo, "nor as the line goes on").not.toHaveBeenCalled();
  });

  it("brings the paper to its end at the first key of a line typed at the prompt itself, where the line appears", () => {
    const { prompt } = page();
    prompt.focus();
    prompt.dispatchEvent(new KeyboardEvent("keydown", { key: "l", bubbles: true, cancelable: true }));
    prompt.value = "l";
    prompt.dispatchEvent(new Event("input", { bubbles: true }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: document.documentElement.scrollHeight });
  });

  it("brings the paper to its end at the first key of a line typed at the prompt once the line taken from the page is wiped", () => {
    const { prompt, standing } = page();
    standing("the prompt");
    press(document.body, "l");
    prompt.value = "l";
    prompt.dispatchEvent(new Event("input", { bubbles: true }));
    for (const [key, value] of [["Backspace", ""], ["c", "c"]] as const) {
      prompt.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      prompt.value = value;
      prompt.dispatchEvent(new Event("input", { bubbles: true }));
    }
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
  });

  it("brings the paper to its end at a line pasted into the prompt with no key pressed, as at one typed there, however its last line came", () => {
    const { prompt, standing } = page();
    const given = (value: string) => {
      prompt.value = value;
      prompt.dispatchEvent(new Event("input", { bubbles: true }));
    };
    given("ls");
    expect(window.scrollTo, "pasted first").toHaveBeenCalledTimes(1);
    given("");
    standing("the prompt");
    press(document.body, "l");
    given("l");
    // Cut and pasted again with the mouse, at the prompt itself.
    given("");
    given("ls");
    expect(window.scrollTo, "pasted after a line taken from the page").toHaveBeenCalledTimes(2);
  });
});
