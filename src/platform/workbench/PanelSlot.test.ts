import { describe, expect, it } from "vitest";
import { PanelSlot } from "./PanelSlot";

/** A panel as a bench opens one: shown, told how to say it closed itself, and giving back how to close it. */
function aPanel(shown: string[]) {
  let closedItself = () => {};
  const open = (name: string) => (closed: () => void) => {
    shown.push(name);
    closedItself = closed;
    return () => {
      shown.splice(shown.indexOf(name), 1);
      closed();
    };
  };
  return { open, closeItself: () => closedItself() };
}

describe("the one place a bench opens its panels", () => {
  it("opens one at a time: another opened puts away the one open, and its own button pressed again puts it away", () => {
    const shown: string[] = [];
    const slot = new PanelSlot();
    const { open } = aPanel(shown);
    slot.toggle("help", open("help"));
    slot.toggle("text", open("text"));
    expect([shown, slot.kind]).toEqual([["text"], "text"]);
    slot.toggle("text", open("text"));
    expect([shown, slot.kind]).toEqual([[], null]);
  });

  it("is empty once the panel open closes itself, by its ✕ or by Escape in it, so that its button opens it again", () => {
    const shown: string[] = [];
    const slot = new PanelSlot();
    const panel = aPanel(shown);
    slot.toggle("help", panel.open("help"));
    panel.closeItself();
    expect(slot.kind).toBeNull();
    slot.toggle("help", panel.open("help"));
    expect(slot.kind).toBe("help");
  });

  it("tells the button of each panel whether it is open, however it opens or closes: by its button, by another opened, by itself, or put away", () => {
    const shown: string[] = [];
    const said: string[] = [];
    const slot = new PanelSlot();
    const panel = aPanel(shown);
    const button = (name: string) => (open: boolean) => said.push(`${name} ${open ? "open" : "shut"}`);
    slot.toggle("help", panel.open("help"), button("help"));
    slot.toggle("text", panel.open("text"), button("text"));
    slot.toggle("text", panel.open("text"), button("text"));
    slot.toggle("help", panel.open("help"), button("help"));
    panel.closeItself();
    panel.closeItself();
    slot.toggle("examples", panel.open("examples"), button("examples"));
    slot.close();
    slot.close();
    expect(said).toEqual(["help open", "help shut", "text open", "text shut", "help open", "help shut", "examples open", "examples shut"]);
  });

  it("puts away what is open, saying whether there was anything", () => {
    const shown: string[] = [];
    const slot = new PanelSlot();
    slot.toggle("examples", aPanel(shown).open("examples"));
    expect([slot.close(), shown, slot.close()]).toEqual([true, [], false]);
  });
});
