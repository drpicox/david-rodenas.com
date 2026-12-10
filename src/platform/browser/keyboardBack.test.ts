// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { keyboardBack } from "./keyboardBack";

/** A button that opens a panel, the panel with a field in it, and another button elsewhere on the page. */
function opened() {
  document.body.innerHTML = '<button id="opener">Open</button><div id="panel"><input id="field"></div><button id="elsewhere">Else</button>';
  const at = (id: string) => document.getElementById(id) as HTMLElement;
  at("opener").focus();
  const back = keyboardBack(document);
  at("field").focus();
  return { back, at };
}

describe("the keyboard, as something it was in closes", () => {
  beforeEach(() => document.body.replaceChildren());

  it("goes back to what had it when that opened", () => {
    const { back, at } = opened();
    back(at("panel"));
    expect(document.activeElement).toBe(at("opener"));
  });

  it("stays where a press elsewhere took it", () => {
    const { back, at } = opened();
    at("elsewhere").focus();
    back(at("panel"));
    expect(document.activeElement).toBe(at("elsewhere"));
  });

  it("stays where it is when what had it is gone, or when nothing had it", () => {
    const { back, at } = opened();
    at("opener").remove();
    back(at("panel"));
    expect(document.activeElement).toBe(at("field"));
    (document.activeElement as HTMLElement).blur();
    const fromNowhere = keyboardBack(document);
    at("field").focus();
    fromNowhere(at("panel"));
    expect(document.activeElement).toBe(at("field"));
  });
});
