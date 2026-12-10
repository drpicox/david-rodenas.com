// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { isCovered } from "./isCovered";

/** A prompt with a part of its own, and something else on the page; what stands where the prompt is, as the browser would say. */
function aPage(over: "nothing" | "its own" | "something else") {
  document.body.innerHTML = '<form id="prompt"><span id="line">ls</span><input id="input"></form><div id="bench"></div>';
  const at = (id: string) => document.getElementById(id) as HTMLElement;
  const standing = { nothing: at("input"), "its own": at("line"), "something else": at("bench") }[over];
  document.elementFromPoint = () => standing;
  return { input: at("input"), prompt: at("prompt") };
}

describe("whether something stands over what is on the page", () => {
  afterEach(() => {
    // jsdom lays nothing out, and has no way to say what stands where.
    Reflect.deleteProperty(document, "elementFromPoint");
    document.body.replaceChildren();
  });

  it("is not, when what stands at its middle is itself, or a part of what it belongs to", () => {
    expect(isCovered(aPage("nothing").input)).toBe(false);
    const { input, prompt } = aPage("its own");
    expect(isCovered(input, prompt)).toBe(false);
  });

  it("is, when what stands at its middle is something else: a bench on the whole window over the site's prompt", () => {
    const { input, prompt } = aPage("something else");
    expect(isCovered(input, prompt)).toBe(true);
  });

  it("is not, as far as anyone can tell, when it is not on the page, or the browser cannot say what stands where", () => {
    const { input } = aPage("something else");
    input.remove();
    expect(isCovered(input)).toBe(false);
    const again = aPage("something else");
    Reflect.deleteProperty(document, "elementFromPoint");
    expect(isCovered(again.input)).toBe(false);
  });
});
