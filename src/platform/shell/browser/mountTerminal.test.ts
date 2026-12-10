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

describe("the prompt, which takes what is typed anywhere on the page", () => {
  beforeEach(() => {
    // jsdom lays nothing out, so it has nowhere to scroll to.
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });
  afterEach(() => Reflect.deleteProperty(document, "elementFromPoint"));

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
});
