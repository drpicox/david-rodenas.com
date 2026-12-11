import type { InputPin, NodeKind } from "../NodeKind";
import type { PinType } from "../PinType";

/**
 * The input a step is handed by the step before it — the rows a filter keeps
 * some of — which a sentence of the steps leaves unsaid, as the steps follow
 * one another: its first, where no hand writes it, and where it is the one
 * such input the kind has to be given. A kind that has to be handed two
 * tables, as a join has, has none: either may come from a step further up
 * than the one before, so its sentence names both, by the steps they come
 * from.
 */
export function handedInputOf(kind: NodeKind, types: ReadonlyMap<string, PinType>): InputPin | undefined {
  const unwritten = (pin: InputPin) => types.get(pin.type)?.writable !== true;
  const [first, ...rest] = kind.inputs;
  return first !== undefined && unwritten(first) && !rest.some((pin) => pin.optional !== true && unwritten(pin)) ? first : undefined;
}
