import { el } from "../../../platform/browser/el";
import { keyboardBack } from "../../../platform/browser/keyboardBack";

/** One answer: what its pad says, what there is to say of it, and the custom property it is coloured in. */
export interface Choice {
  readonly label: string;
  readonly said?: string;
  readonly colour?: string;
}

/**
 * A question the display asks where a hand left it one, as a starship's
 * does: what is asked, and a pad for each answer. The pad pressed is the
 * answer, given once the question is put away; Escape, or a press anywhere
 * else, puts it away with none. Arrows move from pad to pad. Put away, it
 * gives the keyboard back to where it was. Returns how to put it away.
 *
 * @param where where it is asked, in the host's pixels, and the room it is to stand whole in there, where it is given one: as high as it must be for its foot to stand in it, and no higher than its top
 */
export function openChoice(
  host: HTMLElement,
  where: { readonly left: number; readonly top: number; readonly room?: { readonly top: number; readonly bottom: number } },
  asked: string,
  choices: readonly Choice[],
  chose: (at: number) => void,
  closed: () => void,
): () => void {
  const pads = choices.map((choice) => el("button", { type: "button", ...(choice.colour && { style: `--pin: var(${choice.colour})` }) }, el("strong", {}, choice.label), ...(choice.said ? [el("span", {}, choice.said)] : [])));
  const menu = el("div", { class: "lc-choice", role: "dialog", "aria-label": asked, style: `left: ${Math.round(where.left)}px; top: ${Math.round(where.top)}px` }, el("p", {}, asked), el("ul", {}, ...pads.map((pad) => el("li", {}, pad))));
  let open = true;
  const back = keyboardBack(host.ownerDocument);
  const close = () => {
    if (!open) return;
    open = false;
    back(menu);
    menu.remove();
    host.ownerDocument.removeEventListener("pointerdown", outside, true);
    closed();
  };
  const outside = (event: Event) => {
    if (!menu.contains(event.target as Node)) close();
  };
  pads.forEach((pad, at) =>
    pad.addEventListener("click", () => {
      close();
      chose(at);
    }),
  );
  menu.addEventListener("keydown", (event) => {
    // Whatever is under the question has keys of its own: Escape here only puts the question away.
    event.stopPropagation();
    const at = pads.indexOf(host.ownerDocument.activeElement as HTMLButtonElement);
    if (event.key === "Escape") close();
    else if (event.key === "ArrowDown") pads[Math.min(pads.length - 1, at + 1)]?.focus();
    else if (event.key === "ArrowUp") pads[Math.max(0, at - 1)]?.focus();
    else return;
    event.preventDefault();
  });
  host.append(menu);
  // How tall it is is the stylesheet's, which only the laid-out question says: asked near the foot of a phone's window, its pads ran under the site's prompt.
  const { room } = where;
  if (room) menu.style.top = `${Math.round(Math.max(room.top, Math.min(where.top, room.bottom - menu.getBoundingClientRect().height)))}px`;
  pads[0]?.focus();
  host.ownerDocument.addEventListener("pointerdown", outside, true);
  return close;
}
