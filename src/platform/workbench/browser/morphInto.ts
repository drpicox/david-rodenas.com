/** Two elements are the same one drawn again when they are of one tag and, if either is keyed, of one key. */
const same = (a: Node, b: Node) =>
  a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== Node.ELEMENT_NODE || (a as Element).getAttribute("data-key") === (b as Element).getAttribute("data-key"));

/**
 * One element made to look like another, attributes and all, without being
 * replaced. One marked `data-own` is a place whoever drew the markup left to
 * someone else to fill — a bench, under a picture of the board — whose
 * insides are theirs: only its own attributes are drawn again.
 */
function morphElement(from: Element, to: Element): void {
  for (const { name } of [...from.attributes]) if (!to.hasAttribute(name)) from.removeAttribute(name);
  for (const { name, value } of [...to.attributes]) if (from.getAttribute(name) !== value) from.setAttribute(name, value);
  if (!to.hasAttribute("data-own")) morphChildren(from, to);
}

/**
 * A child found further on put where `current` stands. Moved, an element
 * takes the keyboard off whatever in it has it, as a browser takes it off
 * what leaves the page, and the way to how a picture is worked out lost it
 * where the picture above it went: where the keyboard is in it, what stands
 * from `current` up to it is moved after it instead, which comes to the
 * same order.
 */
function moveTo(from: Node, match: Node, current: Node | undefined): void {
  if (!current || !match.contains(match.ownerDocument?.activeElement ?? null)) return void from.insertBefore(match, current ?? null);
  const before: Node[] = [];
  for (let node: Node | null = current; node && node !== match; node = node.nextSibling) before.push(node);
  (match as ChildNode).after(...before);
}

/** A list of children made to look like another: those that are the same, by key where there is one, kept and changed; the rest added or taken away. */
function morphChildren(from: Node, to: Node): void {
  const keyed = new Map<string, Element>();
  for (const child of [...from.childNodes]) if (child instanceof Element && child.hasAttribute("data-key")) keyed.set(child.getAttribute("data-key") ?? "", child);
  const wanted = [...to.childNodes];
  wanted.forEach((target, at) => {
    const key = target instanceof Element ? target.getAttribute("data-key") : null;
    const current = from.childNodes[at];
    const match = key !== null ? keyed.get(key) : current && same(current, target) ? current : undefined;
    if (match && same(match, target)) {
      if (match !== current) moveTo(from, match, current);
      if (match instanceof Element) morphElement(match, target as Element);
      else if (match.textContent !== target.textContent) match.textContent = target.textContent;
    } else from.insertBefore(target.cloneNode(true), current ?? null);
  });
  while (from.childNodes.length > wanted.length) from.lastChild?.remove();
}

/**
 * An element's insides made to look like some markup, changing what is there
 * rather than replacing it: a bar that grows is the same bar, so the
 * stylesheet can let it grow, and a dot that moves glides. Keyed elements
 * are matched by key, wherever they stand; the rest by place and tag. What
 * the keyboard is in stays where it is, and the keyboard with it.
 */
export function morphInto(element: Element, html: string): void {
  const template = element.ownerDocument.createElement("template");
  template.innerHTML = html;
  morphChildren(element, template.content);
}
