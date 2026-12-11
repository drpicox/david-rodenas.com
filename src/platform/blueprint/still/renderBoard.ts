import type { Blueprint, PlacedNode } from "../Blueprint";
import { dialsOf } from "../run/dialsOf";
import type { Evaluation } from "../Evaluation";
import { footOf } from "../run/footOf";
import type { Kit } from "../kitOf";
import { leftOutOf } from "../answers/leftOutOf";
import { type Markup, tag } from "../tag";

/**
 * A blueprint's board, as the page has it before any script: its dials, each
 * saying what it is set to, and what that is where its list says, then every picture its paint nodes made, in the
 * order the blueprint's text has them, each under its node's title and over the words its caption holds, its
 * caption, the few rows a step before it left out, and whose numbers it shows. A picture that could not be made says
 * why, where it would have been: held back by a step before it, which one,
 * by its title, as the board in the browser says it. Nothing here is on its
 * way: the build has read every file before it draws. A note stands among
 * the pictures, where the blueprint has it, as its words, under the title a
 * reader gave it, if any; a note of no words is not there.
 */
export function renderBoard(blueprint: Blueprint, kit: Kit, evaluation: Evaluation, read: (path: string) => string): string {
  const dials = dialsOf(blueprint, kit, read, evaluation);
  const byId = new Map(blueprint.nodes.map((node) => [node.id, node]));
  const titleOf = (node: PlacedNode) => node.title ?? kit.kinds.get(node.kind)?.title ?? node.kind;
  const heldBy = (id: string) => {
    const holder = byId.get(id);
    const why = footOf(evaluation.get(id), holder?.kind ?? "").said;
    return `Held back: ${holder ? titleOf(holder) : id} cannot run${why === "" ? "" : ` — ${why}`}`;
  };
  const roleOf = (node: PlacedNode) => kit.kinds.get(node.kind)?.role;
  const painters = blueprint.nodes.filter((node) => roleOf(node) === "paint" || roleOf(node) === "note");
  const cards = painters.map((node): Markup | null => {
    const result = evaluation.get(node.id);
    const title = titleOf(node);
    const painting = result?.state === "done" ? result.painting : undefined;
    if (roleOf(node) === "note") return painting?.words ? tag("figure", { class: "bp-card note", "data-node": node.id }, node.title ? tag("figcaption", {}, title) : null, tag("p", { class: "bp-words" }, painting.words)) : null;
    if (!painting) {
      // What its own node says at its foot, as the board in the browser says it: why it failed, or where to choose what it reads from.
      const why = result?.state === "blocked" ? heldBy(result.by) : result?.state === "done" ? "" : footOf(result, node.kind).said;
      return tag("figure", { class: "bp-card unpainted", "data-node": node.id }, tag("figcaption", {}, title), tag("p", { class: "bp-problem" }, why));
    }
    const leftOut = leftOutOf(blueprint, kit, evaluation, node.id);
    return tag(
      "figure",
      { class: "bp-card", "data-node": node.id },
      tag("figcaption", {}, title),
      tag("div", { class: "bp-painting" }, { html: painting.html }),
      painting.words ? tag("p", { class: "bp-words" }, painting.words) : null,
      painting.caption ? tag("p", { class: "bp-caption" }, painting.caption) : null,
      leftOut ? tag("p", { class: "bp-left-out" }, leftOut) : null,
      (painting.credits ?? []).length > 0 ? tag("p", { class: "bp-credits" }, `Source: ${(painting.credits ?? []).join(" ")}`) : null,
    );
  });
  const dialed = dials.length > 0 ? tag("dl", { class: "bp-dials" }, dials.map((dial) => tag("div", { class: "bp-dial" }, tag("dt", {}, dial.label), tag("dd", {}, dial.said), dial.about ? tag("dd", { class: "about" }, dial.about) : null))) : null;
  return tag("div", { class: "bp-board" }, dialed, cards).html;
}
