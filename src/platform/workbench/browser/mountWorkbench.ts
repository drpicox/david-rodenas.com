import { el } from "../../browser/el";
import { type Example, examplesOf } from "../../blueprint/text/examplesOf";
import type { Kit } from "../../blueprint/kitOf";
import { PROGRAM_ASKED } from "../../browser/PROGRAM_ASKED";
import type { Bench, BenchMaker, BenchSetting, Yours } from "../../plugin/Bench";
import type { BenchEvent } from "../../plugin/BENCH_EVENTS";
import type { Vocabulary } from "../../plugin/Vocabulary";
import { hashOf } from "../hashOf";
import { linkCodeOf } from "../linkCodeOf";
import { plainKitOf } from "../plainKitOf";
import { textOfLinkCode } from "../textOfLinkCode";
import { FilesInBrowser } from "./FilesInBrowser";
import { KeptBlueprints } from "./KeptBlueprints";
import { Workbench } from "./Workbench";

/** One for the page, and for every page after it: a station fetched for one blueprint is there for the next. */
let files: FilesInBrowser | undefined;

/** Told once an element comes near the screen; at once, in a browser that cannot tell. Returns how to stop watching. */
function wakeWhenNear(element: Element, wake: () => void): () => void {
  if (typeof IntersectionObserver !== "function") {
    wake();
    return () => {};
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      wake();
    },
    { rootMargin: "400px" },
  );
  observer.observe(element);
  return () => observer.disconnect();
}

/** The heading a place stands under, which is what its blueprint is called when it does not say. */
function headingOver(element: Element): string | null {
  for (let at = element.previousElementSibling; at; at = at.previousElementSibling) if (/^H[1-4]$/.test(at.tagName)) return at.textContent;
  return null;
}

/** What was typed into the text and kept, read back: nothing, where what is there is not what was kept — written by another version of the site, or by hand. */
function draftOf(kept: string | null): { readonly typed: string; readonly over: string } | null {
  try {
    const read = JSON.parse(kept ?? "null");
    return typeof read?.typed === "string" && typeof read?.over === "string" ? { typed: read.typed, over: read.over } : null;
  } catch {
    return null;
  }
}

/** The blueprints a reader began at a place, read back: only those written as this site writes them, where what is there was written by another version of it, or by hand. */
function yoursOf(kept: string | null): Yours[] {
  try {
    const read: unknown = JSON.parse(kept ?? "[]");
    const whole = (one: unknown): one is Yours => ["title", "slug", "about", "text"].every((key) => typeof (one as Record<string, unknown> | null)?.[key] === "string");
    return Array.isArray(read) ? read.filter(whole) : [];
  } catch {
    return [];
  }
}

const fetched = (path: string) => fetch(path).then((response) => (response.ok ? response.text() : Promise.reject(new Error(`${path}: ${response.status}`))));

/**
 * A blueprint written in a page, made something to work on: the canvas and
 * the board in the still's place. A place may hold many, each under its
 * title: it opens on the first, or on the one the address names, and any
 * blueprint of the page can be opened in it. Each starts as the page wrote
 * it — or as a link to it carried it, or as the reader left it last time,
 * kept in their browser — and a link to it as it is can be copied at any
 * time. A link on the page to one of its blueprints lands on the place, and
 * opens it. Where another bench is asked for — a feature's, behind a flag —
 * the blueprint opens there, handed the same and told the same; which, is
 * asked each time a place is filled, since a flag can be switched between
 * two pages. Where other words are asked for, the frame's own workbench says
 * them for the parts of a blueprint, and calls the kinds of node by their
 * plain titles if the words say to; another bench is handed them, to say
 * them or to keep its own. What the reader does at whichever bench is told,
 * to be counted (`hands.told`), and so is the bench, as it wakes near the
 * screen: by the flag that asked for it, or as the canvas. Another bench can
 * ask for the canvas in its place (`BenchSetting.instead`): the reader's own
 * choice of its flag, switched off for them (`hands.choose`), and the canvas
 * on the blueprint open there, as it is.
 */
export function mountWorkbench(
  kit: Kit,
  isOn: (flag: string) => boolean = () => false,
  another: () => { readonly flag: string; readonly make: BenchMaker } | undefined = () => undefined,
  words: () => Vocabulary | undefined = () => undefined,
  hands: { readonly told?: (what: BenchEvent) => void; readonly choose?: (flag: string, on: boolean) => void } = {},
): (host: HTMLElement) => () => void {
  const told = hands.told ?? (() => {});
  /** The frame's own workbench, in the words asked for when it is made. */
  const canvas: BenchMaker = (setting) => {
    const vocabulary = words();
    return new Workbench(vocabulary?.plainTitles ? { ...setting, kit: plainKitOf(setting.kit) } : setting, vocabulary);
  };
  return (host) => {
    const other = another();
    const read = (files ??= new FilesInBrowser(fetched));
    const places = [...document.querySelectorAll<HTMLElement>('.app[data-app="blueprint"]')];
    host.id ||= `blueprint-${places.indexOf(host) + 1}`;
    const held = places.map((place, at) => examplesOf(place.dataset["source"] ?? "").map((example) => (example.title ? example : { ...example, title: headingOver(place) ?? `Blueprint ${at + 1}` })));
    const mine = held[places.indexOf(host)] ?? [];
    const kept = new KeptBlueprints(() => window.localStorage);
    // The blueprints the reader began here are the place's: a page that held two places would not open one at both.
    const yoursKey = `yours:${window.location.pathname}#${host.id}`;
    /** Each of the reader's own this place has handed out, by its address, to be handed out again as the same one to whatever holds it. */
    const handedOut = new Map<string, Yours>();
    /** The reader's own as last told, where their browser would not keep them — a private window, a blocked site, one full — which this place keeps while it stands on the page. */
    let unkept: Yours[] | null = null;
    /** The reader's own as their browser keeps them now, read again each time, since another tab of the page may have begun, renamed or thrown one away: one still there is the one handed out before, under the name it is kept by now; one begun anew under the same address is another. */
    const yours = (): Yours[] =>
      unkept
        ? [...unkept]
        : yoursOf(kept.get(yoursKey)).map((read) => {
            const known = handedOut.get(read.slug);
            if (!known || known.text !== read.text || known.about !== read.about) {
              handedOut.set(read.slug, read);
              return read;
            }
            known.title = read.title;
            return known;
          });
    /** Where the address names one: one the page wrote by its slug, one the reader began by its slug at the place; nowhere, one of another place, or with no title. */
    const addressOf = (example: Example) => (mine.includes(example) ? example.slug : yours().includes(example as Yours) ? `${host.id}-${example.slug}` : "");
    const named = () => [...mine, ...yours()].find((example) => addressOf(example) !== "" && `#${addressOf(example)}` === decodeURIComponent(window.location.hash));
    const asked = named();
    const query = new URLSearchParams(window.location.search);
    const code = window.location.hash === `#${host.id}` || asked ? query.get("blueprint") : null;
    const linked = code ? textOfLinkCode(code) : null;
    // A link of a blueprint of someone's own carries its name, and lands on the place, naming none of the page's.
    const name = linked && !asked ? query.get("name") : null;
    const page = new Set(held.flat());
    // One the page wrote is kept by its text, so that what was kept of a blueprint the page has since changed is not taken for it; one the reader began, by its address, since two begun alike are written alike.
    const keyOf = (example: Example) => `${window.location.pathname}#${page.has(example) ? hashOf(example.text) : `${host.id}:${example.slug}`}`;
    const still = host.querySelector(".bp-board")?.innerHTML;
    /** The blueprint open at the place, as the bench last said; and the text a link carried, while that one shows it, changed in nothing: where the canvas asked for instead opens. */
    let shown = asked ?? held.flat()[0];
    let carried = linked && !name ? { example: shown, text: linked } : null;
    const settingFor = (start: BenchSetting["start"], instead?: () => void, vocabulary = words()): BenchSetting => ({
      kit,
      files: read,
      examples: held.flat(),
      start,
      ...(still && { stillBoard: still }),
      own: {
        get: (example) => kept.get(keyOf(example)),
        set: (example, text) => {
          if (carried?.example === example) carried = null;
          if (text === null) kept.forget(keyOf(example));
          else kept.set(keyOf(example), text);
        },
      },
      yours: {
        get: yours,
        set: (list) => {
          for (const one of list) handedOut.set(one.slug, one);
          const text = list.length > 0 ? JSON.stringify(list) : null;
          if (text !== null) kept.set(yoursKey, text);
          else kept.forget(yoursKey);
          unkept = kept.get(yoursKey) === text ? null : [...list];
        },
      },
      // Kept as the reader's own version is, so that following a link of the page and coming back loses nothing typed.
      drafts: { get: (example) => draftOf(kept.get(`draft:${keyOf(example)}`)), set: (example, draft) => (draft === null ? kept.forget(`draft:${keyOf(example)}`) : kept.set(`draft:${keyOf(example)}`, JSON.stringify(draft))) },
      // The address says which is open, so that it is the one a reload, or a copied address, opens.
      opened: (example) => {
        shown = example;
        const address = addressOf(example);
        if (address) window.history.replaceState(window.history.state, "", `${window.location.pathname}#${address}`);
      },
      // One of the reader's own is none of the page's: its link carries its name, for whoever follows it to keep it under.
      linkTo: (example, text) =>
        `${window.location.origin}${window.location.pathname}?blueprint=${linkCodeOf(text)}${yours().includes(example as Yours) ? `&name=${encodeURIComponent(example.title)}` : ""}#${(mine.includes(example) && example.slug) || host.id}`,
      copy: (text) => navigator.clipboard.writeText(text),
      isOn,
      told,
      ...(vocabulary && { words: vocabulary }),
      ...(instead && { instead }),
    });
    /** The flag that asked for the bench shown, none once it is the canvas. */
    let flag = other?.flag;
    let workbench: Bench;
    let stopWatching = () => {};
    // Where a link to each of them lands: on the place, whichever of them is open.
    const anchors = mine.filter((example) => example.slug).map((example) => el("span", { id: example.slug, class: "wb-anchor" }));
    /** A bench put in the place, woken once near the screen, and counted then, by the bench it is: how often each was there to be used, which is what everything done at it is set against. */
    const put = (bench: Bench) => {
      workbench = bench;
      host.replaceChildren(...anchors, bench.element);
      bench.placed();
      stopWatching = wakeWhenNear(host, () => {
        told(`woke-${flag ?? "canvas"}`);
        bench.wake();
      });
    };
    /** The canvas, asked for by the reader in place of the bench a flag asked for: their own choice of the flag, which is off for them from now on; on the blueprint open there, as it is, the keyboard on it if it was on the bench. */
    const instead = () => {
      if (flag === undefined) return;
      hands.choose?.(flag, false);
      told("canvas");
      flag = undefined;
      const keyboard = host.contains(document.activeElement);
      stopWatching();
      workbench.stop();
      put(canvas(settingFor({ ...(shown && { example: shown }), ...(carried && carried.example === shown && { text: carried.text }) })));
      if (keyboard) workbench.element.querySelector<HTMLElement>(".wb-canvas")?.focus({ preventScroll: true });
    };
    put((other?.make ?? canvas)(settingFor({ ...(asked && { example: asked }), ...(linked && { text: linked }), ...(name && { name }) }, other && instead)));
    // The browser went where the address points before the place was drawn; drawn, the place stands elsewhere. One the reader began has no anchor of its own: it is the place's, as one a link of someone's own carried, which the address names now.
    if (asked || name) (asked && mine.includes(asked) ? document.getElementById(asked.slug) : host)?.scrollIntoView?.();
    const followed = () => {
      const example = named();
      if (example) workbench.open(example);
    };
    window.addEventListener("hashchange", followed);
    // An agent's blueprint, shown to the reader: the tool asks the place the way it asks a program's.
    const agentAsked = (event: Event) => {
      const text = (event as CustomEvent<Record<string, unknown>>).detail?.["text"];
      if (typeof text === "string") workbench.ask(text);
    };
    host.addEventListener(PROGRAM_ASKED, agentAsked);
    return () => {
      host.removeEventListener(PROGRAM_ASKED, agentAsked);
      window.removeEventListener("hashchange", followed);
      stopWatching();
      workbench.stop();
    };
  };
}
