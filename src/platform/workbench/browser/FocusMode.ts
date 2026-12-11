/** What focus mode asks of the bench it gives the whole window to. */
export interface Focused {
  /** What is worked on, as the page calls it: the mode, and the browser's tab, are named after it while it lasts. */
  title(): string;
  /** The last thing opened or taken on the bench let go of — a menu, a panel, a drag, the keyboard in a field, what is chosen — saying whether there was any: Escape leaves only once there is none. */
  dismiss(): boolean;
  /** Where the keyboard goes as it enters: the canvas, or the schematic. */
  home(): HTMLElement;
  /** Told it is to be worked on, wherever on the page it stood: it runs. */
  wake(): void;
  /** Told whenever it is entered or left, or the browser's own full screen is taken or given back: the bench shows the way out, or the way in. */
  changed(): void;
  /** Told once each time the reader goes in by its way in, to be counted; not as the browser's Forward brings them back. */
  entered?(): void;
}

/** The keyboard API that lets Escape reach a page on the browser's own full screen, where the browser has it: held down, it still leaves. */
type KeyboardLock = { readonly keyboard?: { lock?(keys: readonly string[]): Promise<void>; unlock?(): void } };

/**
 * This load of the page, told apart from any other: the browser keeps the
 * steps of its history through a reload, or a tab a phone put away and
 * brought back, while what counts them here starts again, and the step the
 * way out goes back to would carry the mark the next one is given.
 */
const LOAD = Math.random().toString(36).slice(2, 10);
let made = 0;

/**
 * A bench given the whole window to work in, and given back: one way in and
 * one way out, the same for every bench. It is a dialog of its own, named
 * after what is worked on, and the tab is too; the rest of the page is out of
 * reach under it, so the keyboard cannot wander off behind it and a reader
 * listening hears only it. It is a step of the browser's history, so the
 * browser's Back leaves it — a phone's gesture among them — as its way out
 * does, which goes back; and Forward comes back to it. Escape leaves it too,
 * once the bench has nothing left to let go of, one thing at a time.
 *
 * Leaving, the reader is where they were: the place on the page keeps its
 * height while the bench is out of it, so nothing under it moves; what they
 * pressed to come in stands where it stood, though another example opened
 * there made the board over it taller or shorter, as on a phone; the
 * keyboard is back on it; and the address still names the example open,
 * which a page coming back would otherwise read from where it was, and open
 * the first again.
 *
 * Where the browser can give an element the whole screen, its own frame
 * hidden — not on an iPhone — that is one level more, inside, and given back
 * first: Escape is kept for the page there where the browser lets it be,
 * since a browser takes it to leave its full screen, and Escape is the
 * bench's long before it is this; so it lets go of the bench's things, then
 * of the browser's full screen, then of the window. However that level is
 * given back, the reader is still in focus mode.
 */
export class FocusMode {
  private readonly id = `focus-${LOAD}-${(made += 1)}`;
  private on = false;
  /** On its way out: the way out went back in the browser's history, and it is left once the browser has. */
  private leaving = false;
  /** What the reader pressed to come in, to give the keyboard back to, and where it stood then, in a window how tall. */
  private from: HTMLElement | null = null;
  private stood: { readonly element: Element; readonly top: number; readonly room: number } | null = null;
  /** Whether Escape was asked of the browser for the page, on its own full screen: given back with it. */
  private locked = false;
  /** What of the page was put out of reach, and only that: what was already is left so. */
  private readonly outOfReach: Element[] = [];
  /** The place the bench stands in, held at its height while the bench is out of it. */
  private place: { readonly element: HTMLElement; readonly minHeight: string } | null = null;
  private pageTitle = "";
  private titled = "";
  /** The address while it lasts, which names the example open: written back once the browser has gone back from it. */
  private address = "";

  constructor(
    private readonly bench: HTMLElement,
    private readonly hands: Focused,
  ) {
    window.addEventListener("popstate", this.travelled);
    document.addEventListener("fullscreenchange", this.browserFullChanged);
  }

  get open(): boolean {
    return this.on;
  }

  /** Whether the browser's own full screen is taken too, its frame hidden. */
  get browserFull(): boolean {
    return this.on && document.fullscreenElement === this.bench;
  }

  /** Whether the browser can give the bench the whole screen, its own frame hidden. */
  get browserFullOffered(): boolean {
    return document.fullscreenEnabled === true && typeof this.bench.requestFullscreen === "function";
  }

  /** The way in, from what was pressed: a step of the browser's history. */
  enter(from: HTMLElement | null = null): void {
    if (this.on) return;
    window.history.pushState({ ...window.history.state, focus: this.id }, "");
    this.show(from);
    this.hands.entered?.();
  }

  /** The way out: back in the browser's history, once, however often it is asked for on the way. */
  leave(): void {
    if (!this.on || this.leaving) return;
    this.leaving = true;
    window.history.back();
  }

  /** Another example open on the bench: the dialog and the tab say which, and the address that names it is the one written back on leaving. */
  relabel(): void {
    if (!this.on) return;
    const title = this.hands.title();
    this.bench.setAttribute("aria-label", title || "Blueprint");
    this.titled = `Editing: ${title || "a blueprint"}`;
    document.title = this.titled;
    this.address = window.location.href;
  }

  /** The browser's own full screen, inside focus mode: taken, or given back. Escape is kept for the page where the browser lets it be, and held down still leaves. */
  toggleBrowserFull(): void {
    if (!this.on) return;
    if (this.browserFull) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    if (!this.browserFullOffered) return;
    void this.bench
      .requestFullscreen({ navigationUI: "hide" })
      .then(() => {
        this.locked = true;
        return (navigator as Navigator & KeyboardLock).keyboard?.lock?.(["Escape"]);
      })
      .catch(() => {});
  }

  /** The bench taken off the page: everything given back where it is, and nowhere gone to in the history, which is going elsewhere. */
  stop(): void {
    window.removeEventListener("popstate", this.travelled);
    document.removeEventListener("fullscreenchange", this.browserFullChanged);
    if (this.on) this.hide(false);
  }

  private show(from: HTMLElement | null): void {
    const { bench } = this;
    this.on = true;
    this.leaving = false;
    this.from = from;
    const anchor = from ?? bench;
    this.stood = { element: anchor, top: anchor.getBoundingClientRect().top, room: window.innerHeight };
    const place = bench.parentElement;
    if (place && place !== document.body) {
      this.place = { element: place, minHeight: place.style.minHeight };
      place.style.minHeight = `${place.getBoundingClientRect().height}px`;
    }
    for (let at: Element = bench; at.parentElement && at !== document.body; at = at.parentElement)
      for (const other of at.parentElement.children)
        if (other !== at && !other.hasAttribute("inert")) {
          other.setAttribute("inert", "");
          this.outOfReach.push(other);
        }
    bench.classList.add("full");
    bench.setAttribute("role", "dialog");
    bench.setAttribute("aria-modal", "true");
    // A press on what holds no keyboard of its own leaves the keyboard on the bench, not on the page's body under it.
    bench.tabIndex = -1;
    document.body.classList.add("focus-mode");
    this.pageTitle = document.title;
    this.relabel();
    document.addEventListener("keydown", this.escaped);
    this.hands.wake();
    this.hands.changed();
    this.hands.home().focus({ preventScroll: true });
  }

  /** Everything given back: the page, the tab's title, the place's height; and, where the reader is to be brought back, the address, where they were and the keyboard. */
  private hide(bringBack: boolean): void {
    const { bench } = this;
    this.on = false;
    this.leaving = false;
    document.removeEventListener("keydown", this.escaped);
    if (document.fullscreenElement === bench) void document.exitFullscreen().catch(() => {});
    for (const element of this.outOfReach.splice(0)) element.removeAttribute("inert");
    bench.classList.remove("full");
    for (const name of ["role", "aria-modal", "aria-label", "tabindex"]) bench.removeAttribute(name);
    document.body.classList.remove("focus-mode");
    if (document.title === this.titled) document.title = this.pageTitle;
    if (this.place) this.place.element.style.minHeight = this.place.minHeight;
    this.place = null;
    this.hands.changed();
    if (!bringBack) return;
    this.readdress();
    const from = this.from;
    const keyboard = from?.isConnected && from.closest("[hidden]") === null ? from : this.hands.home();
    keyboard.focus({ preventScroll: true });
    this.settle();
    // Going back in the history, a browser may then put the page where it stood when the step was taken, and, the address
    // naming a place on the page that holds no keyboard, take the keyboard off what has it, as going to that place does
    // (Chrome does): the reader is brought back again after it, and the keyboard given back, if it is nowhere.
    const again = () => {
      this.settle();
      if (document.activeElement === null || document.activeElement === document.body) keyboard.focus({ preventScroll: true });
    };
    setTimeout(again, 0);
    window.requestAnimationFrame?.(again);
  }

  /** The address the reader left with, written back where the browser went back to, so that it names the example open there. */
  private readdress(): void {
    const { address } = this;
    if (!address || address === window.location.href || new URL(address).pathname !== window.location.pathname) return;
    window.history.replaceState(window.history.state, "", address);
  }

  /**
   * The page moved under the reader so that what they pressed to come in
   * stands where it stood then; in a window of another height — a phone
   * turned meanwhile — as far down this one as it stood down that one, where
   * the same distance from the top could be past its foot.
   */
  private settle(): void {
    const { stood } = this;
    if (!stood?.element.isConnected) return;
    const box = stood.element.getBoundingClientRect();
    const room = window.innerHeight;
    const top = room === stood.room || stood.room <= 0 ? stood.top : Math.round((stood.top * room) / stood.room);
    const by = box.top - Math.max(0, Math.min(top, room - box.height));
    if (Math.abs(by) >= 1) window.scrollBy(0, by);
  }

  /**
   * The browser went back, or forth: away from the step that is this, which
   * leaves it, or onto it, which comes back to it. On its way out, wherever
   * the browser lands is away: a step there that says it is this one cannot
   * hold the reader in it, with its way out gone dead.
   */
  private readonly travelled = (event: PopStateEvent): void => {
    if (!this.bench.isConnected) return;
    const here = (event.state as { focus?: unknown } | null)?.focus === this.id;
    if (this.on && (!here || this.leaving)) this.hide(true);
    else if (!this.on && here) this.show(this.from);
  };

  /**
   * Escape no one on the bench answered: the bench lets go of one thing; or
   * else the browser's own full screen is given back; or else the window.
   * Held down, it goes on letting go of what the bench holds, and stops
   * there: the browser's full screen and the window each take a press of
   * their own, and a browser that tells the reader to hold Escape to leave
   * its full screen leaves only that.
   */
  private readonly escaped = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
    event.preventDefault();
    if (this.hands.dismiss() || event.repeat) return;
    if (this.browserFull) this.toggleBrowserFull();
    else this.leave();
  };

  /** The browser's own full screen taken or given back, by the bench or by the browser: Escape is the browser's again once it is given back. */
  private readonly browserFullChanged = (): void => {
    if (this.locked && document.fullscreenElement !== this.bench) {
      this.locked = false;
      (navigator as Navigator & KeyboardLock).keyboard?.unlock?.();
    }
    if (this.on) this.hands.changed();
  };
}
