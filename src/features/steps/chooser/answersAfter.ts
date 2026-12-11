import { evaluateBlueprint } from "../../../platform/blueprint/run/evaluateBlueprint";
import { cardsOf } from "../../../platform/workbench/cardsOf";

/*
 * What it works with, named through the two it works with them by rather
 * than from the files that say them, so that the core of the source stays
 * as deep: a blueprint, its kit, a run of it, and how a file is read.
 */
type Blueprint = Parameters<typeof cardsOf>[0];
type Kit = Parameters<typeof cardsOf>[1];
type Evaluation = Parameters<typeof cardsOf>[2];
type RunContext = Parameters<typeof evaluateBlueprint>[2];

/** A figure of the board as it would be: as it would be said, with what it is in, and what it is said as now where that would change; with nothing said, it could not be worked out. */
export interface AnswerAfter {
  readonly title: string;
  readonly said?: string;
  readonly was?: string;
}

/** What a change is run on before it is made: nothing from a file, which a preview never fetches. */
const UNFETCHED: RunContext = {
  read: (path) => {
    throw new Error(`${path} is not fetched to say what a change would give`);
  },
};

/**
 * What each figure of the board would be with a blueprint changed, said
 * before the change is made — Each decade: +1.01 °C a decade, was +1.12 —
 * so that a reader sees what a choice does to the answer before making it.
 * Worked out on the run of the blueprint as it stands: only what the change
 * reaches runs again, on what each step was last handed, and no file is
 * fetched, so that a step that would need one cannot answer. A figure that
 * could no longer be worked out says nothing.
 */
export function answersAfter(now: Blueprint, next: Blueprint, kit: Kit, before: Evaluation): readonly AnswerAfter[] {
  const said = (figure: { readonly said: string; readonly unit?: string } | undefined) => figure && (figure.unit ? `${figure.said} ${figure.unit}` : figure.said);
  const then = new Map(cardsOf(now, kit, before).map((card) => [card.node, card.painting?.figure]));
  return cardsOf(next, kit, evaluateBlueprint(next, kit, UNFETCHED, before)).flatMap((card): AnswerAfter[] => {
    const figure = card.painting?.figure;
    const was = then.get(card.node);
    if (!figure && !was) return [];
    return [{ title: card.title, ...(figure && { said: said(figure) }), ...(figure && was && was.said !== figure.said && { was: was.said }) }];
  });
}
