import { renderBlueprintSvg } from "../../../platform/blueprint/still/renderBlueprintSvg";
import { tidyBlueprint } from "../../../platform/blueprint/layout/tidyBlueprint";
import { el } from "../../../platform/browser/el";

/** What the drawing is made of: the blueprint as it now is, its kit, its last run, and how a file is read. */
type Drawn = Parameters<typeof renderBlueprintSvg>;

/**
 * The blueprint open drawn as boxes and wires, folded under the steps, to
 * look at and not to work on: the drawing the page's still is, laid out
 * tidily, since a list places no node, of the version open now, every value
 * a step was told written where it is and what each gave at its foot. Drawn
 * only while it is unfolded, and drawn again as the blueprint changes then:
 * a list a reader reads as steps does not draw for nothing a picture nobody
 * opened.
 */
export class MapView {
  readonly element: HTMLDetailsElement;
  private readonly drawing = el("figure", { class: "bp-drawn st-map-drawing" });
  private shown: Drawn | null = null;
  private label = "";
  private drawn: string | null = null;

  /** @param summary what it is called, folded: as boxes and wires, in the words a reader is told */
  constructor(summary: string) {
    this.element = el("details", { class: "st-map" }, el("summary", {}, summary), this.drawing);
    this.element.addEventListener("toggle", () => this.paint());
  }

  /** The blueprint as it now is: drawn at once if it is unfolded, or once it is; and called, for whoever cannot see it, what it is in the words a reader is told for its parts, which the drawing, made for the page's still, does not know. */
  show(blueprint: Drawn[0], kit: Drawn[1], evaluation: Drawn[2], read: Drawn[3], label: string): void {
    this.shown = [blueprint, kit, evaluation, read];
    this.label = label;
    this.paint();
  }

  private paint(): void {
    if (!this.element.open || !this.shown) return;
    const [blueprint, kit, evaluation, read] = this.shown;
    const html = renderBlueprintSvg(tidyBlueprint(blueprint, kit), kit, evaluation, read);
    if (html !== this.drawn) {
      this.drawn = html;
      this.drawing.innerHTML = html;
    }
    this.drawing.querySelector("svg")?.setAttribute("aria-label", this.label);
  }
}
