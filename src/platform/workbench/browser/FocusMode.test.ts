// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Focused, FocusMode } from "./FocusMode";

/** A page as the site writes one, a bench in a place on it, and focus mode for the bench; and what the bench is asked, and told. */
function onAPage(more: Partial<Focused> = {}) {
  document.title = "Blueprints — David Rodenas";
  document.body.innerHTML = `
    <header class="site-header"><a href="/">Home</a></header>
    <main><h1>Blueprints</h1><p>Before.</p><section><div class="app"><span class="wb-anchor" id="nights"></span><div class="bench"><button class="full">Full screen</button><div class="canvas" tabindex="0"></div><input class="field"></div></div></section><p>After.</p></main>
    <section class="terminal"><input class="prompt"></section>`;
  const bench = document.querySelector<HTMLElement>(".bench")!;
  const told: string[] = [];
  const hands: Focused = {
    title: () => "Nights that do not cool",
    dismiss: () => false,
    home: () => bench.querySelector<HTMLElement>(".canvas")!,
    wake: () => told.push("wake"),
    changed: () => told.push("changed"),
    ...more,
  };
  const focus = new FocusMode(bench, hands);
  modes.push(focus);
  const button = bench.querySelector<HTMLButtonElement>(".full")!;
  return { focus, bench, button, told, host: bench.parentElement!, canvas: bench.querySelector<HTMLElement>(".canvas")! };
}

const modes: FocusMode[] = [];
/** The browser gone back, or forth, in its history: told once it has, as a page is. */
const travelled = () => new Promise<void>((resolve) => window.addEventListener("popstate", () => setTimeout(resolve, 0), { once: true }));
const escape = (target: Element) => target.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));

beforeEach(() => window.history.replaceState(null, "", "/projects/blueprints/#nights"));
afterEach(() => {
  for (const mode of modes.splice(0)) mode.stop();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe("focus mode: the whole window, to work on a blueprint", () => {
  it("gives the bench the whole window as a dialog named after what is worked on, the rest of the page out of reach until it is left", async () => {
    const { focus, bench, button } = onAPage();
    const terminal = document.querySelector(".terminal")!;
    terminal.setAttribute("inert", "");
    focus.enter(button);
    expect([focus.open, bench.classList.contains("full"), bench.getAttribute("role"), bench.getAttribute("aria-modal"), bench.getAttribute("aria-label")]).toEqual([true, true, "dialog", "true", "Nights that do not cool"]);
    const outOfReach = [...document.querySelectorAll("[inert]")].map((element) => element.className || element.tagName);
    expect(outOfReach.sort()).toEqual(["H1", "P", "P", "site-header", "terminal", "wb-anchor"].sort());
    expect(document.body.classList.contains("focus-mode"), "the page under it held still").toBe(true);
    const back = travelled();
    focus.leave();
    await back;
    expect([focus.open, bench.classList.contains("full"), bench.hasAttribute("role"), bench.hasAttribute("aria-modal"), bench.hasAttribute("aria-label"), document.body.classList.contains("focus-mode")]).toEqual([false, false, false, false, false, false]);
    expect([...document.querySelectorAll("[inert]")], "what was out of reach before still is, and only that").toEqual([terminal]);
  });

  it("names the browser's tab after what is worked on, another example opened there too, and gives the page's title back", async () => {
    let title = "Nights that do not cool";
    const { focus, bench, button } = onAPage({ title: () => title });
    focus.enter(button);
    expect(document.title).toBe("Editing: Nights that do not cool");
    title = "One season, year by year";
    focus.relabel();
    expect([document.title, bench.getAttribute("aria-label")]).toEqual(["Editing: One season, year by year", "One season, year by year"]);
    const back = travelled();
    focus.leave();
    await back;
    expect(document.title).toBe("Blueprints — David Rodenas");
  });

  it("takes the keyboard into the bench, and gives it back to the button that opened it", async () => {
    const { focus, button, canvas } = onAPage();
    button.focus();
    focus.enter(button);
    expect(document.activeElement).toBe(canvas);
    const back = travelled();
    focus.leave();
    await back;
    expect(document.activeElement).toBe(button);
  });

  it("gives the keyboard back to that button though the browser takes it off whatever has it, once gone back, as Chrome does going back to an address that names a place holding no keyboard", async () => {
    const { focus, button } = onAPage();
    button.focus();
    focus.enter(button);
    const taken = () => (document.activeElement as HTMLElement | null)?.blur();
    window.addEventListener("popstate", taken, { once: true });
    const back = travelled();
    focus.leave();
    await back;
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.activeElement).toBe(button);
  });

  it("leaves the keyboard where a reader put it meanwhile, once gone back", async () => {
    const { focus, button, bench } = onAPage();
    const field = bench.querySelector<HTMLInputElement>(".field")!;
    focus.enter(button);
    const back = travelled();
    focus.leave();
    await back;
    field.focus();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.activeElement).toBe(field);
  });

  it("wakes the bench as it enters, wherever on the page it stood: one opened before it came near the screen runs", () => {
    const { focus, button, told } = onAPage();
    focus.enter(button);
    expect(told).toContain("wake");
  });

  it("tells the bench whenever it is entered or left, so that the bench shows the way out, or the way in", async () => {
    const { focus, button, told } = onAPage();
    focus.enter(button);
    expect(told.filter((each) => each === "changed")).toHaveLength(1);
    const back = travelled();
    focus.leave();
    await back;
    expect(told.filter((each) => each === "changed")).toHaveLength(2);
  });

  it("is a step of the browser's history: its way out goes back, and so does the browser's own Back, which leaves it as well", async () => {
    const { focus, button } = onAPage();
    window.history.replaceState({ route: "/projects/blueprints/" }, "", "");
    focus.enter(button);
    expect([window.history.state, window.location.href], "a step on the same page, keeping what the page's own steps say").toEqual([{ route: "/projects/blueprints/", focus: expect.any(String) }, "http://localhost:3000/projects/blueprints/#nights"]);
    let back = travelled();
    focus.leave();
    await back;
    expect([focus.open, window.history.state], "its way out").toEqual([false, { route: "/projects/blueprints/" }]);
    focus.enter(button);
    back = travelled();
    window.history.back();
    await back;
    expect(focus.open, "the browser's Back").toBe(false);
  });

  it("comes back on the browser's Forward, as any step of its history does", async () => {
    const { focus, button } = onAPage();
    focus.enter(button);
    const back = travelled();
    focus.leave();
    await back;
    const forth = travelled();
    window.history.forward();
    await forth;
    expect(focus.open).toBe(true);
    const again = travelled();
    focus.leave();
    await again;
  });

  it("leaves on Escape only once the bench has nothing left to let go of: each Escape before lets go of one thing", async () => {
    let held = 2;
    const { focus, button, canvas } = onAPage({ dismiss: () => (held > 0 ? ((held -= 1), true) : false) });
    focus.enter(button);
    escape(canvas);
    escape(document.body);
    expect([held, focus.open], "two let go of").toEqual([0, true]);
    const back = travelled();
    escape(document.body);
    await back;
    expect(focus.open).toBe(false);
  });

  it("leaves an Escape that something on the bench answered alone", () => {
    const dismiss = vi.fn(() => false);
    const { focus, button, canvas } = onAPage({ dismiss });
    focus.enter(button);
    canvas.addEventListener("keydown", (event) => event.preventDefault());
    escape(canvas);
    expect([dismiss.mock.calls.length, focus.open]).toEqual([0, true]);
  });

  it("leaves an Escape that ends a letter still being written to the writing: the bench is not asked, and the window is not left", () => {
    const dismiss = vi.fn(() => false);
    const back = vi.spyOn(window.history, "back");
    const { focus, button, canvas } = onAPage({ dismiss });
    focus.enter(button);
    canvas.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, isComposing: true }));
    expect([dismiss.mock.calls.length, back.mock.calls.length, focus.open]).toEqual([0, 0, true]);
  });

  it("goes back once however often its way out is pressed on the way: the page before it is not left", async () => {
    const { focus, button } = onAPage();
    focus.enter(button);
    const back = vi.spyOn(window.history, "back");
    const travelling = travelled();
    focus.leave();
    focus.leave();
    escape(document.body);
    await travelling;
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("keeps the page where it was under it, and brings the reader back to the button they pressed, where it stood, though what is above it changed meanwhile", async () => {
    const { focus, button, host } = onAPage();
    let scrolled = 0;
    let above = 0;
    vi.spyOn(window, "scrollBy").mockImplementation(((_x: number, y: number) => void (scrolled += y)) as typeof window.scrollBy);
    vi.spyOn(host, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 800, 1200));
    vi.spyOn(button, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, 300 + above - scrolled, 100, 30));
    focus.enter(button);
    expect(host.style.minHeight, "the place as tall as it was, the bench out of it").toBe("1200px");
    above = 420;
    const back = travelled();
    focus.leave();
    await back;
    expect([host.style.minHeight, button.getBoundingClientRect().top]).toEqual(["", 300]);
  });

  it("keeps the address naming the example open as it is left, though another was opened there: the address the page comes back to would open the first again", async () => {
    const { focus, button } = onAPage();
    focus.enter(button);
    window.history.replaceState(window.history.state, "", "/projects/blueprints/#one-season-year-by-year");
    focus.relabel();
    const read: string[] = [];
    const hashRead = new Promise<void>((resolve) =>
      window.addEventListener(
        "hashchange",
        () => {
          read.push(window.location.hash);
          resolve();
        },
        { once: true },
      ),
    );
    focus.leave();
    await hashRead;
    expect([window.location.hash, read]).toEqual(["#one-season-year-by-year", ["#one-season-year-by-year"]]);
  });

  it("offers the browser's own full screen inside it where the browser has one, and giving that back leaves the reader in focus mode", () => {
    const { focus, bench, button, told } = onAPage();
    expect(focus.wholeOffered, "a browser that has none: an iPhone, or this one").toBe(false);
    let whole: Element | null = null;
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, get: () => true });
    Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => whole });
    try {
      const asked = vi.fn(async () => void (whole = bench));
      bench.requestFullscreen = asked;
      focus.enter(button);
      expect(focus.wholeOffered).toBe(true);
      focus.toggleWhole();
      expect(asked).toHaveBeenCalledWith({ navigationUI: "hide" });
      expect(focus.whole).toBe(true);
      whole = null;
      told.length = 0;
      document.dispatchEvent(new Event("fullscreenchange"));
      expect([focus.open, focus.whole, told]).toEqual([true, false, ["changed"]]);
    } finally {
      Reflect.deleteProperty(document, "fullscreenEnabled");
      Reflect.deleteProperty(document, "fullscreenElement");
    }
  });

  it("gives back the browser's own full screen on Escape before the window, once the bench has nothing left to let go of: one level at a time", async () => {
    const { focus, bench, button, canvas } = onAPage();
    let whole: Element | null = null;
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, get: () => true });
    Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => whole });
    const exit = vi.fn(async () => {
      whole = null;
    });
    Object.defineProperty(document, "exitFullscreen", { configurable: true, value: exit });
    try {
      bench.requestFullscreen = async () => void (whole = bench);
      focus.enter(button);
      focus.toggleWhole();
      await Promise.resolve();
      expect(focus.whole).toBe(true);
      escape(canvas);
      expect([exit.mock.calls.length, focus.whole, focus.open]).toEqual([1, false, true]);
      const back = travelled();
      escape(canvas);
      await back;
      expect(focus.open).toBe(false);
    } finally {
      for (const name of ["fullscreenEnabled", "fullscreenElement", "exitFullscreen"]) Reflect.deleteProperty(document, name);
    }
  });

  it("gives everything back, going nowhere in the browser's history, when the bench is taken off the page", () => {
    const { focus, bench, button } = onAPage();
    const back = vi.spyOn(window.history, "back");
    focus.enter(button);
    focus.stop();
    expect([focus.open, bench.classList.contains("full"), document.querySelectorAll("[inert]").length, document.title, back.mock.calls.length]).toEqual([false, false, 0, "Blueprints — David Rodenas", 0]);
  });
});
