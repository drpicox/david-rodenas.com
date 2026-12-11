// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { el } from "../../../platform/browser/el";
import { HowPanel } from "./HowPanel";

const folded = (count: number, from: number, to: number) => ({ label: `${count} steps more, ${from} to ${to}`, about: `Show steps ${from} to ${to}` });
const step = (node: string) => el("li", { class: "st-step", "data-node": node }, el("input", { type: "text" }));

describe("the steps unfolded under an answer", () => {
  it("lists the steps it is handed, in their order, under what is said of them, the middle of a long chain one press that says how many steps it folds, and which", () => {
    const unfolded: string[] = [];
    const panel = new HowPanel({ folded }, { unfold: () => unfolded.push("unfold"), instead: () => {} });
    const [first, last] = [step("a"), step("z")];
    panel.show({ label: "The steps that make Each decade", head: "Made in 14 steps:" }, [first, { folded: 8, from: 4 }, last]);
    expect(panel.element.querySelector(".an-how-head")?.textContent).toBe("Made in 14 steps:");
    const list = panel.element.querySelector("ol");
    expect(list?.getAttribute("aria-label")).toBe("The steps that make Each decade");
    expect([...(list?.children ?? [])].map((item) => item.getAttribute("data-node") ?? item.textContent)).toEqual(["a", "8 steps more, 4 to 11", "z"]);
    const fold = panel.element.querySelector<HTMLButtonElement>(".an-folded button");
    expect(fold?.title).toBe("Show steps 4 to 11");
    fold?.click();
    expect(unfolded).toEqual(["unfold"]);
    panel.show({ label: "The steps that make Each decade", head: "Made in 2 steps:" }, [first, last]);
    expect([...(list?.children ?? [])].map((item) => item.getAttribute("data-node"))).toEqual(["a", "z"]);
    panel.show({ label: "The steps that make Days a year", head: "Made in 2 steps:" }, [step("b"), last]);
    expect([...(list?.children ?? [])].map((item) => item.getAttribute("data-node")), "as many steps, another among them").toEqual(["b", "z"]);
  });

  it("leaves a step a hand is in where it stands as it is drawn again with the same steps, the keyboard with it", () => {
    const panel = new HowPanel({ folded }, { unfold: () => {}, instead: () => {} });
    document.body.replaceChildren(panel.element);
    const [first, last] = [step("a"), step("b")];
    panel.show({ label: "", head: "" }, [first, last]);
    const field = last.querySelector("input");
    field?.focus();
    panel.show({ label: "", head: "Made in 2 steps:" }, [first, last]);
    expect([panel.element.querySelectorAll("li")[1], document.activeElement]).toEqual([last, field]);
    document.body.replaceChildren();
  });

  it("offers at their foot the way to the canvas, in the words it is handed, only where it is handed one", () => {
    const asked: string[] = [];
    const offered = new HowPanel({ folded, instead: { label: "Work on these steps as boxes", about: "The drawing in this place" } }, { unfold: () => {}, instead: () => asked.push("instead") });
    const these = offered.element.querySelector<HTMLButtonElement>(".an-how-foot button");
    expect([these?.textContent, these?.title, offered.element.querySelector<HTMLElement>(".an-how-foot")?.hidden]).toEqual(["Work on these steps as boxes", "The drawing in this place", false]);
    these?.click();
    expect(asked).toEqual(["instead"]);
    const none = new HowPanel({ folded }, { unfold: () => {}, instead: () => asked.push("instead") });
    expect([none.element.querySelector(".an-how-foot button"), none.element.querySelector<HTMLElement>(".an-how-foot")?.hidden]).toEqual([null, true]);
  });
});
