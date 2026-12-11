import { el } from "../../browser/el";
import { keyboardBack } from "../../browser/keyboardBack";
import { coreNodes } from "../../blueprint/coreNodes";
import type { Kit } from "../../blueprint/kitOf";
import type { NodeKind } from "../../blueprint/NodeKind";
import { type Dragged, kindsFor, type Offer } from "../kindsFor";
import { type WorkbenchSaid, workbenchSaid } from "../said/workbenchSaid";

/** How far the menu stands clear of the edges of what holds it, where it would run past the right one: as far as its stylesheet keeps it narrower than that, each side. */
const CLEAR = 4;

/** The shelves in the order the menu shows them: the features' first, where the data comes in, then the ones every blueprint has, as the kit calls them. */
function shelvesOf(offers: readonly Offer[], kit: Kit): string[] {
  const core = new Set(coreNodes.map((kind) => kit.kinds.get(kind.name)?.shelf ?? kind.shelf));
  const shelves = [...new Set(offers.map((offer) => offer.kind.shelf))];
  return [...shelves.filter((shelf) => !core.has(shelf)), ...shelves.filter((shelf) => core.has(shelf))];
}

/** What a kind takes and gives, each pin in the colour of what flows along it: how it can be wired, seen before it is added. */
function pinsSaid(offer: Offer, kit: Kit, phrases: WorkbenchSaid): HTMLElement {
  const { kind } = offer;
  const pin = (name: string, type: string) => el("span", { class: "wb-menu-pin" }, el("span", { class: "wb-dot", style: `--pin: var(${kit.types.get(type)?.colour ?? "--dim"})`, "aria-hidden": "true" }), name);
  const listed = (pins: readonly { name: string; label: string; type: string }[]) => pins.flatMap((each, at) => [...(at > 0 ? [", "] : []), pin(each.label || each.name, each.type)]);
  const gives = kind.outputs.length > 0 ? ["gives ", ...listed(kind.outputs)] : kind.role === "paint" ? [phrases.menu.paints] : [];
  const takes = kind.role === "dial" ? [phrases.menu.turned] : kind.inputs.length > 0 ? ["takes ", ...listed(kind.inputs)] : ["takes nothing"];
  return el("p", { class: "wb-menu-pins" }, ...takes, ...(gives.length > 0 ? [" · ", ...gives] : []));
}

/** What each input is for, where there is room to say it: its own words, or that it is chosen when left to the node. */
function inputsSaid(offer: Offer, kit: Kit): HTMLElement {
  const said = (pin: NodeKind["inputs"][number]) => pin.hint ?? (pin.optional && typeof pin.editor === "object" && pin.editor.kind === "column" ? "chosen for you when left empty" : undefined);
  return el(
    "ul",
    { class: "wb-menu-inputs" },
    ...offer.kind.inputs.map((pin) => el("li", {}, el("span", { class: "wb-dot", style: `--pin: var(${kit.types.get(pin.type)?.colour ?? "--dim"})`, "aria-hidden": "true" }), pin.label || pin.name, said(pin) ? ` — ${said(pin)}` : "")),
  );
}

/**
 * The menu a node is added from, where it was asked for: a search, and every
 * kind that fits, shelf by shelf — or, typed into, the kinds that have the
 * words, best first. Pulled out of a pin with a wire, it offers only what the
 * wire could go into. Arrows move, Enter takes, Escape closes, and so do Tab,
 * moving on, and a click anywhere else, but on the button of its own bench
 * that says it opens it and that it is open (`aria-haspopup`,
 * `aria-expanded`), which puts it away itself, as a panel's does: heard here
 * too, the menu went as the press began and came back at its click. A
 * panel's button, its panel open beside the menu, is anywhere else. What the
 * lit kind does is said under
 * the list; where there is room, beside it, with what each of its inputs is
 * for and the examples it is found in, which are where to see it at work.
 * The keyboard stays in its search while it is open, wherever it is pressed,
 * and goes back to where it was once it closes. Under fingers, the menu
 * holds it instead, answering its keys, until the search is tapped or a
 * letter typed asks for it: a phone raises its keyboard over whatever the
 * search is opened on, and Marta's covered the canvas she was reading.
 *
 * @param closed told once it has closed, taking something or not, and by which press, if a press elsewhere closed it: heard
 *   on its way in, that press reaches whatever it was on after the menu has closed, which can then tell it was the menu's
 * @param foundNothing told, to be counted, as the words typed into the search come to find nothing: once, however much more is typed that finds nothing either
 */
export function openKindMenu(
  host: HTMLElement,
  kit: Kit,
  where: { readonly left: number; readonly top: number; readonly height?: number; readonly side?: boolean },
  dragged: Dragged | undefined,
  chose: (offer: Offer) => void,
  closed: (by?: Event) => void,
  seenIn: (kind: NodeKind) => readonly string[] = () => [],
  phrases: WorkbenchSaid = workbenchSaid,
  foundNothing: () => void = () => {},
): () => void {
  const search = el("input", { type: "search", placeholder: dragged ? `What could ${kit.types.get(dragged.type)?.label ?? dragged.type} ${dragged.side === "output" ? "go into" : "come from"}?` : phrases.menu.search, "aria-label": phrases.menu.searchLabel, spellcheck: "false" });
  const list = el("ul", { role: "listbox", "aria-label": phrases.menu.listLabel });
  const about = el("div", { class: "wb-menu-about" });
  const height = where.height === undefined ? "" : ` max-height: ${Math.round(where.height)}px;`;
  const menu = el("div", { class: where.side ? "wb-menu side" : "wb-menu", role: "dialog", "aria-label": phrases.menu.label, tabindex: -1, style: `left: ${Math.round(where.left)}px; top: ${Math.round(where.top)}px;${height}` }, search, list, about);
  let offers: Offer[] = [];
  let lit = 0;
  /** Whether the words in the search found nothing, so that words typed on after them, finding nothing either, are not told again. */
  let none = false;
  const back = keyboardBack(host.ownerDocument);

  const light = (at: number) => {
    lit = Math.max(0, Math.min(offers.length - 1, at));
    for (const item of list.querySelectorAll<HTMLElement>("[role=option]")) item.setAttribute("aria-selected", String(Number(item.dataset["at"]) === lit));
    const offer = offers[lit];
    const seen = offer ? seenIn(offer.kind) : [];
    const more = offer && where.side ? [inputsSaid(offer, kit), ...(seen.length > 0 ? [el("p", { class: "wb-menu-seen" }, `In the examples: ${seen.join(", ")}.`)] : [])] : [];
    about.replaceChildren(...(offer ? [el("p", {}, offer.kind.summary), pinsSaid(offer, kit, phrases), ...more] : [el("p", {}, "Nothing fits. Try other words.")]));
    list.querySelector(`[data-at="${lit}"]`)?.scrollIntoView?.({ block: "nearest" });
  };
  const fill = () => {
    const found = kindsFor(kit, search.value, dragged);
    const query = search.value.trim();
    offers = query ? found : shelvesOf(found, kit).flatMap((shelf) => found.filter((offer) => offer.kind.shelf === shelf));
    const items: HTMLElement[] = [];
    let shelf = "";
    offers.forEach((offer, at) => {
      if (!query && offer.kind.shelf !== shelf) {
        shelf = offer.kind.shelf;
        items.push(el("li", { class: "wb-shelf", role: "presentation" }, shelf));
      }
      items.push(el("li", { role: "option", "data-at": at, "data-kind": offer.kind.name, class: `wb-role-${offer.kind.role}` }, el("span", { class: "wb-glyph", "aria-hidden": "true" }), el("span", { class: "wb-offer" }, offer.kind.title)));
    });
    list.replaceChildren(...items);
    light(0);
    if (query && offers.length === 0 && !none) foundNothing();
    none = query !== "" && offers.length === 0;
  };
  const close = (by?: Event) => {
    back(menu);
    menu.remove();
    host.ownerDocument.removeEventListener("pointerdown", outside, true);
    closed(by);
  };
  const take = (at: number) => {
    const offer = offers[at];
    if (!offer) return;
    close();
    chose(offer);
  };
  const outside = (event: Event) => {
    const target = event.target as Node;
    const opener = target instanceof Element ? target.closest('button[aria-haspopup="dialog"][aria-expanded="true"]') : null;
    if (menu.contains(target) || (opener && (host.closest("[data-bench]") ?? host).contains(opener))) return;
    close(event);
  };

  search.addEventListener("input", fill);
  // Every key pressed in the menu is the menu's, on its list as in its search: what stands under it has keys of its own,
  // and the canvas would open another menu on them. Heard on its way in, so nothing under it hears it first.
  menu.addEventListener(
    "keydown",
    (event) => {
      event.stopPropagation();
      if (event.key === "ArrowDown") light(lit + 1);
      else if (event.key === "ArrowUp") light(lit - 1);
      else if (event.key === "Enter") take(lit);
      else if (event.key === "Escape") close();
      // Tab moves on from the menu, as anywhere, and the menu closes behind it, taking nothing.
      else if (event.key === "Tab") return close();
      // A letter typed while the menu holds the keyboard, as it does under fingers, is a search begun: it goes there.
      else if (event.target !== search && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) return search.focus();
      else return;
      event.preventDefault();
    },
    true,
  );
  // A press on the menu away from its search would hand the keyboard to what the menu stands on — the canvas, whose keys
  // open another menu, or the page, whose prompt takes the letters — and what is typed next would not narrow it.
  menu.addEventListener("mousedown", (event) => {
    if (event.target !== search) event.preventDefault();
  });
  list.addEventListener("pointermove", (event) => {
    const item = (event.target as Element).closest<HTMLElement>("[role=option]");
    if (item && Number(item.dataset["at"]) !== lit) light(Number(item.dataset["at"]));
  });
  // The wheel scrolls the list, never the canvas under it, whatever the canvas does with a wheel.
  menu.addEventListener("wheel", (event) => event.stopPropagation());
  list.addEventListener("click", (event) => {
    const item = (event.target as Element).closest<HTMLElement>("[role=option]");
    if (item) take(Number(item.dataset["at"]));
  });
  host.append(menu);
  // Its width is its type's, which the one who asks for it can only reckon: on a phone, a ＋ halfway along a wire near the
  // right edge asked for it where it ran past the edge. Where it would, it opens as far to the left as it must, and no
  // further, as clear of the edge as its stylesheet, which keeps it no wider than what holds it less that each side, keeps
  // it of both; where what holds it has no width yet, laid out nowhere, it stands where it was asked for.
  const over = Math.round(where.left) + menu.offsetWidth - (host.clientWidth - CLEAR);
  if (host.clientWidth > 0 && over > 0) menu.style.left = `${Math.max(CLEAR, Math.round(where.left) - over)}px`;
  fill();
  if (host.ownerDocument.defaultView?.matchMedia?.("(pointer: coarse)").matches) menu.focus();
  else search.focus();
  host.ownerDocument.addEventListener("pointerdown", outside, true);
  return () => close();
}
