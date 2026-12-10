/**
 * Where a bench opens its panels — the examples, the text, the help — one at
 * a time: one opened puts away the one open, and its own button pressed
 * again puts it away. Every bench opens its panels here, so that each keeps
 * the rule the page counts on of any of them.
 */
export class PanelSlot {
  private open: { readonly kind: string; close: () => void } | null = null;

  /** Which panel is open, if any. */
  get kind(): string | null {
    return this.open?.kind ?? null;
  }

  /**
   * The panel of a kind opened, or put away if it was the one open: `show`
   * opens it, is handed what to call once it closes itself, and gives back
   * how to close it.
   */
  toggle(kind: string, show: (closed: () => void) => () => void): void {
    const was = this.open;
    was?.close();
    if (was?.kind === kind) return;
    const panel = { kind, close: () => {} };
    panel.close = show(() => {
      if (this.open === panel) this.open = null;
    });
    this.open = panel;
  }

  /** Whatever is open put away: says whether there was anything. */
  close(): boolean {
    if (!this.open) return false;
    this.open.close();
    this.open = null;
    return true;
  }
}
