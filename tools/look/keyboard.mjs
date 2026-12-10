/** The keys a step may name that are not characters: the code a page sees, the number Chrome needs to act on them, and what they type. */
const KEYS = {
  Enter: { vk: 13, text: "\r" },
  Tab: { vk: 9 },
  Escape: { vk: 27 },
  Backspace: { vk: 8 },
  Delete: { vk: 46 },
  ArrowLeft: { vk: 37 },
  ArrowUp: { vk: 38 },
  ArrowRight: { vk: 39 },
  ArrowDown: { vk: 40 },
  Home: { vk: 36 },
  End: { vk: 35 },
  PageUp: { vk: 33 },
  PageDown: { vk: 34 },
  Space: { key: " ", vk: 32, text: " " },
  " ": { code: "Space", vk: 32, text: " " },
};
/** The protocol's bits for each key held down, by the names a reader knows them by. */
const MODIFIERS = { Alt: 1, Option: 1, Control: 2, Ctrl: 2, Meta: 4, Command: 4, Cmd: 4, Shift: 8 };

/** The key a step names, as Chrome is to press it. */
function keyOf(name) {
  const known = KEYS[name];
  if (known) return { key: known.key ?? name, code: known.code ?? name, vk: known.vk, text: known.text };
  if (/^F([1-9]|1[0-2])$/.test(name)) return { key: name, code: name, vk: 111 + Number(name.slice(1)) };
  if ([...name].length !== 1) throw new Error(`there is no key ${name}`);
  const upper = name.toUpperCase();
  if (/^[A-Z]$/.test(upper)) return { key: name, code: `Key${upper}`, vk: upper.charCodeAt(0), text: name };
  if (/^[0-9]$/.test(name)) return { key: name, code: `Digit${name}`, vk: name.charCodeAt(0), text: name };
  return { key: name, code: "", vk: 0, text: name };
}

/**
 * A keyboard, as Chrome is to be told of it: the bits the protocol knows the
 * keys held down by, which a click or a drag carries too; and what a key
 * pressed sends, down and up, named as a reader names it — `Meta+z`,
 * `Control+Shift+ArrowLeft`, `F6`, `é` — with the keys held with it. Held
 * with Alt, Control or Meta, a key is a shortcut, and types nothing.
 */
export const keyboard = {
  /** The protocol's bits for the keys held: a number of them already, or their names. */
  heldOf(held = 0) {
    if (typeof held === "number") return held;
    let bits = 0;
    for (const name of held) {
      if (!(name in MODIFIERS)) throw new Error(`there is no key ${name} to hold`);
      bits |= MODIFIERS[name];
    }
    return bits;
  },
  /** A chord, as Meta+z or Control+Shift+ArrowLeft, pressed: the events Chrome is to be sent, down and up. A letter pressed with Shift is a capital, as on a keyboard. */
  pressOf(spec, held = 0) {
    const at = spec.length > 1 ? spec.lastIndexOf("+", spec.length - 2) : -1;
    const bits = keyboard.heldOf(at < 0 ? [] : spec.slice(0, at).split("+")) | keyboard.heldOf(held);
    const name = spec.slice(at + 1);
    const { key, code, vk, text } = keyOf(bits & MODIFIERS.Shift && /^[a-z]$/.test(name) ? name.toUpperCase() : name);
    const types = text && !(bits & 7);
    const base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers: bits };
    return [{ type: types ? "keyDown" : "rawKeyDown", ...base, ...(types && { text, unmodifiedText: text }) }, { type: "keyUp", ...base }];
  },
};
