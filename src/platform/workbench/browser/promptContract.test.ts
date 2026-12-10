// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aKit } from "../../blueprint/aKit";
import { Site } from "../../content/Site";
import { renderDocument } from "../../page/renderDocument";
import { mountTerminal } from "../../shell/browser/mountTerminal";
import { FilesInBrowser } from "./FilesInBrowser";
import { Workbench } from "./Workbench";

/**
 * The site's prompt takes a letter typed anywhere on the page, as a terminal
 * would, and the canvas answers letters of its own: the space bar and A open
 * the menu of kinds, F fits. No import joins the two — the prompt listens to
 * the whole window, and the workbench never names it — and when they
 * disagreed, a node asked for with the space bar had its name typed into the
 * prompt, and run there as a command. They agree that a key someone answered
 * is answered, and that a key pressed on a bench is the bench's, whether it
 * does anything with it or not. This is that agreement, where breaking it
 * fails.
 */
const site = new Site([{ file: "index.md", markdown: "---\ntitle: Home\n---\n# Home\n\nHello." }]);

/** The page the build writes, its prompt wired as the composition root wires it, and a workbench on it. */
function page() {
  const home = site.at("/");
  if (!home) throw new Error("no page at /");
  const html = renderDocument(site, home, { origin: "https://example.com" });
  document.replaceChild(document.adoptNode(new DOMParser().parseFromString(html, "text/html").documentElement), document.documentElement);
  expect(mountTerminal(site, "/"), "the prompt is on the page").not.toBeNull();
  const workbench = new Workbench({ kit: aKit, files: new FilesInBrowser(async () => ""), examples: [{ title: "Nights", slug: "nights", about: "", text: "n = nights @ 0 0" }], own: { get: () => null, set: () => {} }, linkTo: String, copy: async () => {} });
  document.querySelector("main")?.append(workbench.element);
  const prompt = document.querySelector<HTMLInputElement>(".terminal form.prompt input");
  const canvas = workbench.element.querySelector<HTMLElement>(".wb-canvas");
  if (!prompt || !canvas) throw new Error("no prompt, or no canvas");
  return { element: workbench.element, canvas, prompt };
}

const press = (element: Element, key: string) => element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

describe("the workbench, and the prompt that takes what is typed anywhere", () => {
  beforeEach(() => {
    // jsdom lays nothing out, so it has nowhere to scroll to.
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Element.prototype.scrollIntoView ??= () => {};
  });

  it("leaves the prompt alone when the space bar, A or F is pressed on the canvas: what is typed next lands in the menu's search, or stays on the canvas", () => {
    const { element, canvas, prompt } = page();
    for (const key of [" ", "a", "f"]) {
      canvas.focus();
      press(canvas, key);
      expect(document.activeElement, `after ${JSON.stringify(key)}`).toBe(element.querySelector(".wb-menu input") ?? canvas);
      expect(prompt.value).toBe("");
      press(document.activeElement ?? canvas, "Escape");
    }
  });

  it("leaves the prompt alone for a letter pressed on the bench that the bench does nothing with, on its canvas or on a button", () => {
    const { element, canvas, prompt } = page();
    for (const where of [canvas, element.querySelector(".wb-rename"), element.querySelector(".wb-bar button")]) {
      if (!where) throw new Error("nothing to press on");
      press(where, "x");
      expect(document.activeElement).not.toBe(prompt);
    }
  });

  it("still takes a letter typed anywhere else on the page into the prompt", () => {
    const { prompt } = page();
    press(document.body, "l");
    expect(document.activeElement).toBe(prompt);
  });
});
