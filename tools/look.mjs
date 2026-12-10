import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { headlessChrome } from "./headlessChrome.mjs";
import { keyboard } from "./look/keyboard.mjs";
import { sightOf } from "./look/sightOf.mjs";
import { stepsOf } from "./look/stepsOf.mjs";

/**
 * Looks at the site as a reader does — a page at a size, in a theme, with a
 * mouse or a finger — and says what it saw: the pictures it took, the values
 * it read, and every error the page logged or threw, any of which makes it
 * end in failure. It is how an agent sees a change it made. The Chrome
 * extension cannot show it: its tab is hidden, so timers crawl,
 * requestAnimationFrame and IntersectionObserver never run, and the first
 * drag after a page is loaded is lost; this tab is the one in view.
 */
const USAGE = `Usage:
  node tools/look.mjs <route or url> [flags, in the order they are to happen]
  node tools/look.mjs <steps.json, or - to read them from stdin> [--console]

Before the page loads, or, written after an action, switched there:
  --width <px> --height <px>   the window (1400 × 1000)
  --scale <n>                  device pixels to a CSS pixel (1)
  --theme light|dark           the colour scheme the reader's system asks for
  --touch                      a touch screen: a phone's viewport, and a click or a drag is a finger's
  --reduced-motion             a reader who asked for less motion
Then, in the order given:
  --wait <ms>        --wait-for <selector>    --scroll <selector>
  --click <selector> --key <key: Escape, Meta+z, F6…>   --type <text>
  --eval <js>        its value, printed
  --shot <file>      a picture of the window, .png or .jpg; --of <selector> after it, of that
                     element, brought clear of the prompt; --full after it, of the whole page,
                     scrolled through first so that what loads as it comes into view has
And:
  --console          every message the page logs, not only its errors
  SITE=              where a route is looked for (http://localhost:5180)

Steps in a file are a JSON array of {"do": …}: go {url}, size {width, height, scale,
mobile}, theme {theme}, touch {on}, motion {reduce}, wait {ms}, waitFor {selector | js,
ms: the longest it waits, 10000}, scroll {selector, block | x, y}, eval {js, label,
expect}, shot {file, selector, full}, click, dblclick and move {x, y | selector},
drag {from, to, steps, shotBeforeRelease, hold}, key {key, modifiers}, type {text, paste},
wheel {x, y | selector, dx, dy}. A point is [x, y] or a selector. Every step but wait and
waitFor then waits ms, for what it did to show: go 1000 once the page has loaded, drag
400, scroll, click and dblclick 300, move, key, type and wheel 200, the others none.

A step that fails ends the run, and so does a command Chrome does not answer in 30 s.
Errors the page logs or throws are printed, and the run exits 1.
A picture of more than a reader sees whole at once, --full or an element taller than the
window less the prompt, says so in a note: what is fixed to the window, as the prompt is,
is drawn across it where the window ends. To see what a reader sees, scroll there and
take the window.`;

const SITE = (process.env.SITE ?? "http://localhost:5180").replace(/\/$/, "");
/** How long each step waits after itself, unless its ms says otherwise: long enough for what it did to show. */
const AFTER = { go: 1000, drag: 400, scroll: 300, click: 300, dblclick: 300, move: 200, key: 200, type: 200, wheel: 200 };

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** A promise that settles in time, or is refused saying why: its timer let go either way, so it never holds the tool open once all is done. */
function within(promise, ms, why) {
  let timer;
  const late = new Promise((_, reject) => (timer = setTimeout(() => reject(new Error(why)), ms)));
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}
const say = (line) => process.stdout.write(`${line}\n`);
const oneLine = (text) => text.replace(/\s+/g, " ").trim();

/** What a value the page logged reads as. */
const textOf = (remote) => (remote.type === "string" ? remote.value : (remote.unserializableValue ?? remote.description ?? (remote.value === undefined ? remote.type : JSON.stringify(remote.value))));
/** Where in the page something happened, if it says. */
const placeOf = (frame) => (frame?.url ? ` (${frame.url}:${(frame.lineNumber ?? 0) + 1})` : "");

/**
 * In the page, what sightOf needs to say how a reader sees an element: its
 * box in the window and where that is in the page, the window, and what is
 * fixed or held there that is not part of it, each with its box and whether
 * it is drawn on top where it is.
 */
const MEASURE = (selector) => `(() => {
  const element = document.querySelector(${JSON.stringify(selector)});
  if (!element) return null;
  const { top, bottom, left, right } = element.getBoundingClientRect();
  const bars = [...document.querySelectorAll("body *")]
    .filter((bar) => !bar.contains(element) && !element.contains(bar) && ["fixed", "sticky"].includes(getComputedStyle(bar).position))
    .map((bar) => {
      const edge = bar.getBoundingClientRect();
      return { top: edge.top, bottom: edge.bottom, width: edge.width, height: edge.height, onTop: bar.contains(document.elementFromPoint(edge.left + edge.width / 2, edge.top + edge.height / 2)) };
    });
  return { box: { top, bottom, left, right }, at: { x: left + scrollX, y: top + scrollY }, bars, window: { width: innerWidth, height: innerHeight } };
})()`;

/** What a step is about, in a few words: where it goes, what it reads, takes, points at or presses. */
function labelOf(step) {
  const point = (target) => (Array.isArray(target) ? target.join(",") : target);
  if (step.do === "drag") return `${point(step.from)} → ${point(step.to)}`;
  const about = step.url ?? step.label ?? step.js ?? step.file ?? step.selector ?? step.key ?? step.text ?? step.theme ?? (step.x === undefined ? "" : `${step.x},${step.y}`);
  return oneLine(String(about)).slice(0, 60);
}

/**
 * Runs the steps in the page: what each did, said as it is done, and every
 * error the page logs or throws meanwhile, said as it comes. Ends at the
 * first step that fails, since the steps after it would be looking at
 * something else. Says whether one failed, and how many errors there were.
 */
async function look(page, steps, { everything }) {
  const state = { width: 1400, height: 1000, scale: 1, mobile: undefined, touch: false, theme: null, reduce: false };
  let errors = 0;
  const complain = (line) => {
    errors += 1;
    say(`error: ${line}`);
  };
  page.on("Runtime.exceptionThrown", ({ exceptionDetails }) => complain(`${exceptionDetails.exception?.description ?? exceptionDetails.text}${placeOf(exceptionDetails)}`));
  page.on("Runtime.consoleAPICalled", ({ type, args, stackTrace }) => {
    const text = `console.${type}: ${args.map(textOf).join(" ")}`;
    if (type === "error" || type === "assert") complain(`${text}${placeOf(stackTrace?.callFrames?.[0])}`);
    else if (everything) say(text);
  });
  page.on("Log.entryAdded", ({ entry }) => {
    const text = `${entry.text}${entry.url ? ` (${entry.url})` : ""}`;
    if (entry.level === "error") complain(text);
    else if (everything) say(`log.${entry.level}: ${text}`);
  });

  /** What an expression comes to in the page, awaited; one that throws throws here, with what it threw. */
  const valueOf = async (expression) => {
    const { result, exceptionDetails } = await page.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (exceptionDetails) throw new Error(`it threw ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
    return result.value;
  };
  const metrics = () => page.send("Emulation.setDeviceMetricsOverride", { width: state.width, height: state.height, deviceScaleFactor: state.scale, mobile: state.mobile ?? state.touch });
  const media = () =>
    page.send("Emulation.setEmulatedMedia", {
      features: [...(state.theme ? [{ name: "prefers-color-scheme", value: state.theme }] : []), ...(state.reduce ? [{ name: "prefers-reduced-motion", value: "reduce" }] : [])],
    });
  const touching = () => page.send("Emulation.setTouchEmulationEnabled", state.touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  const mouse = (type, [x, y], more = {}) => page.send("Input.dispatchMouseEvent", { type, x, y, ...more });
  const finger = (type, point) => page.send("Input.dispatchTouchEvent", { type, touchPoints: point ? [{ x: point[0], y: point[1] }] : [] });

  /** Where an element is in the window and in the page, its middle, and how a reader sees it. */
  const sightIn = async (selector) => {
    const measured = await valueOf(MEASURE(selector));
    if (!measured) throw new Error(`nothing matches ${selector}`);
    const { box, at, bars, window } = measured;
    const [x, y] = [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
    return {
      ...sightOf(box, bars, window),
      clip: { x: at.x, y: at.y, width: box.right - box.left, height: box.bottom - box.top, scale: 1 },
      middle: [x, y],
      reached: sightOf({ top: y, bottom: y, left: x, right: x }, bars, window).whole,
    };
  };
  /** The first element a selector matches, scrolled to the middle of the window and then by as much as asked, and two frames drawn since. */
  const centre = (selector, by = 0) =>
    valueOf(`(async () => {
      document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      scrollBy({ top: ${by}, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    })()`);

  /**
   * Where a step points: at [x, y], or at the middle of the first element a
   * selector matches, brought into view first if a reader could not point
   * there, out of the window or under the prompt, which a click would reach.
   */
  const pointOf = async (target) => {
    if (Array.isArray(target)) return target;
    const sight = await sightIn(target);
    if (sight.reached) return sight.middle;
    await centre(target);
    return (await sightIn(target)).middle;
  };
  const pointed = (step) => pointOf(step.selector ?? [step.x, step.y]);

  const press = async (spec, modifiers) => {
    for (const event of keyboard.pressOf(spec, modifiers)) await page.send("Input.dispatchKeyEvent", event);
  };

  /**
   * The page scrolled through between two heights, a window at a time, and
   * back to where it was, so that what loads only as it comes into view has
   * loaded, as for a reader who scrolled down: the images on the way, that
   * are shown, are waited for, three seconds at most.
   */
  const scrollThrough = (top, bottom) =>
    valueOf(`(async () => {
      const back = scrollY;
      const settled = (image) => image.complete || new Promise((resolve) => ["load", "error"].forEach((event) => image.addEventListener(event, resolve, { once: true })));
      const onTheWay = (image) => { const box = image.getBoundingClientRect(); return image.getClientRects().length > 0 && box.bottom + scrollY >= ${top} && box.top + scrollY <= ${bottom}; };
      for (let y = ${top}; y < ${bottom}; y += innerHeight) {
        scrollTo({ top: y, behavior: "instant" });
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      await Promise.race([Promise.all([...document.images].filter(onTheWay).map(settled)), new Promise((resolve) => setTimeout(resolve, 3000))]);
      scrollTo({ top: back, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    })()`);
  /**
   * A shot's clip: none, for the window as it is; an element, brought into
   * the middle of what a reader sees uncovered if it fits there, as they
   * would scroll it; or one taller than that, or the whole page, scrolled
   * through first and taken beyond the window if it reaches there, which
   * lays the page out again at its whole height. Says whether the picture
   * is more than a reader sees whole.
   */
  const clipOf = async ({ selector, full }) => {
    if (full) {
      await scrollThrough(0, await valueOf("document.documentElement.scrollHeight"));
      const { cssContentSize } = await page.send("Page.getLayoutMetrics");
      const beyond = cssContentSize.height > (await valueOf("innerHeight"));
      return { clip: { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 }, beyond, more: beyond };
    }
    if (!selector) return {};
    let sight = await sightIn(selector);
    if (sight.fits && !sight.whole) {
      // Centred in the window, then in what the prompt leaves clear, measured once centred: a page near its end scrolls less than it is asked.
      await centre(selector);
      sight = await sightIn(selector);
      await centre(selector, sight.middle[1] - (sight.clear.top + sight.clear.bottom) / 2);
      sight = await sightIn(selector);
    } else if (!sight.fits) {
      await scrollThrough(sight.clip.y, sight.clip.y + sight.clip.height);
      sight = await sightIn(selector);
    }
    return { clip: sight.clip, beyond: sight.beyond, more: !sight.whole };
  };
  const shoot = async (step, file) => {
    const format = /\.jpe?g$/i.test(file) ? "jpeg" : "png";
    const { clip, beyond, more } = await clipOf(step);
    const { data } = await page.send("Page.captureScreenshot", { format, ...(format === "jpeg" && { quality: 85 }), ...(clip && { clip }), captureBeyondViewport: !!beyond });
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(data, "base64"));
    say(`shot ${file}${step.selector ? ` of ${step.selector}` : step.full ? " of the whole page" : ""}`);
    if (more) say(`note: ${file} is more than a reader sees whole at once: what is fixed to the window, as the prompt is, is drawn across it where the window ends`);
  };

  const act = {
    async go({ url }) {
      const address = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `${SITE}${url.startsWith("/") ? "" : "/"}${url}`;
      let off = () => {};
      const loaded = new Promise((resolve) => (off = page.on("Page.loadEventFired", resolve)));
      try {
        const { errorText, loaderId } = await page.send("Page.navigate", { url: address });
        // Only a site that cannot be reached at all asks whether it is running: one that answers with an error has no page there.
        if (errorText) throw new Error(`${errorText}${/ERR_CONNECTION/.test(errorText) && address.startsWith(SITE) ? `: is the dev server running at ${SITE}? (npm run dev; SITE= if it is elsewhere)` : ""}`);
        // A move within the page, to an anchor, loads nothing.
        if (loaderId) await within(loaded, 30_000, "it did not finish loading in 30 s");
      } finally {
        off();
      }
      say(`go ${address}`);
    },
    async size({ width, height, scale, mobile, touch }) {
      for (const [name, value] of Object.entries({ width, height, scale, mobile })) if (value !== undefined) state[name] = value;
      if (touch !== undefined) {
        state.touch = touch;
        await touching();
      }
      await metrics();
      say(`size ${state.width}×${state.height}${state.scale === 1 ? "" : ` at ${state.scale}×`}`);
    },
    async theme({ theme }) {
      if (theme !== "light" && theme !== "dark") throw new Error(`a theme is light or dark, not ${theme}`);
      state.theme = theme;
      await media();
      say(`theme ${theme}`);
    },
    async touch({ on = true }) {
      state.touch = on;
      await touching();
      await metrics();
      say(`touch ${on ? "on: a click or a drag is a finger's" : "off"}`);
    },
    async motion({ reduce = true }) {
      state.reduce = reduce;
      await media();
      say(`motion ${reduce ? "reduced" : "as it comes"}`);
    },
    async wait({ ms }) {
      await wait(ms);
      say(`wait ${ms} ms`);
    },
    async waitFor({ selector, js, ms = 10_000 }) {
      const test = js ?? `!!document.querySelector(${JSON.stringify(selector)})`;
      const until = Date.now() + ms;
      while (!(await valueOf(test))) {
        if (Date.now() > until) throw new Error(`not there after ${ms / 1_000} s`);
        await wait(100);
      }
      say(`waited for ${selector ?? oneLine(js)}`);
    },
    async scroll({ selector, block = "start", x = 0, y = 0 }) {
      const found = await valueOf(
        selector
          ? `(() => { const element = document.querySelector(${JSON.stringify(selector)}); element?.scrollIntoView({ block: ${JSON.stringify(block)}, behavior: "instant" }); return !!element; })()`
          : `(scrollTo({ left: ${Number(x)}, top: ${Number(y)}, behavior: "instant" }), true)`,
      );
      if (!found) throw new Error(`nothing matches ${selector}`);
      say(`scroll ${selector ?? `to ${x},${y}`}`);
    },
    async eval(step) {
      const { js, expect } = step;
      const value = await valueOf(js);
      say(`eval ${labelOf(step)}: ${JSON.stringify(value) ?? "undefined"}`);
      if (expect !== undefined && JSON.stringify(value) !== JSON.stringify(expect)) throw new Error(`expected ${JSON.stringify(expect)}`);
    },
    async shot(step) {
      await shoot(step, step.file);
    },
    async click(step) {
      const point = await pointed(step);
      if (state.touch) {
        await finger("touchStart", point);
        await finger("touchEnd");
      } else {
        const held = keyboard.heldOf(step.modifiers);
        await mouse("mouseMoved", point);
        await mouse("mousePressed", point, { button: "left", buttons: 1, clickCount: 1, modifiers: held });
        await mouse("mouseReleased", point, { button: "left", buttons: 0, clickCount: 1, modifiers: held });
      }
      say(`${state.touch ? "tap" : "click"} ${labelOf(step)}`);
    },
    async dblclick(step) {
      const point = await pointed(step);
      if (!state.touch) await mouse("mouseMoved", point);
      for (const count of [1, 2]) {
        if (state.touch) {
          await finger("touchStart", point);
          await finger("touchEnd");
        } else {
          await mouse("mousePressed", point, { button: "left", buttons: 1, clickCount: count });
          await mouse("mouseReleased", point, { button: "left", buttons: 0, clickCount: count });
        }
      }
      say(`${state.touch ? "double tap" : "double click"} ${labelOf(step)}`);
    },
    async move(step) {
      await mouse("mouseMoved", await pointed(step), { buttons: 0 });
      say(`move ${labelOf(step)}`);
    },
    async drag(step) {
      const { from, to, shotBeforeRelease, hold = false, modifiers } = step;
      const moves = step.steps ?? 12;
      const [fx, fy] = await pointOf(from);
      const [tx, ty] = await pointOf(to);
      const held = keyboard.heldOf(modifiers);
      if (state.touch) await finger("touchStart", [fx, fy]);
      else {
        await mouse("mouseMoved", [fx, fy], { modifiers: held });
        await mouse("mousePressed", [fx, fy], { button: "left", buttons: 1, clickCount: 1, modifiers: held });
      }
      for (let move = 1; move <= moves; move += 1) {
        const point = [fx + ((tx - fx) * move) / moves, fy + ((ty - fy) * move) / moves];
        if (state.touch) await finger("touchMove", point);
        else await mouse("mouseMoved", point, { button: "left", buttons: 1, modifiers: held });
        await wait(16);
      }
      if (shotBeforeRelease) await shoot({}, shotBeforeRelease);
      if (!hold) {
        if (state.touch) await finger("touchEnd");
        else await mouse("mouseReleased", [tx, ty], { button: "left", buttons: 0, clickCount: 1, modifiers: held });
      }
      say(`drag ${labelOf(step)}${hold ? ", held" : ""}`);
    },
    async key({ key, modifiers }) {
      await press(key, modifiers);
      say(`key ${key}`);
    },
    async type({ text, paste = false }) {
      if (paste) await page.send("Input.insertText", { text });
      else
        for (const char of text) {
          if (char === "\n") await press("Enter");
          else if (/^[\x20-\x7e]$/.test(char)) await press(char);
          else await page.send("Input.insertText", { text: char });
        }
      say(`type ${JSON.stringify(text)}`);
    },
    async wheel(step) {
      await mouse("mouseWheel", await pointed(step), { deltaX: step.dx ?? 0, deltaY: step.dy ?? 0, modifiers: keyboard.heldOf(step.modifiers) });
      say(`wheel ${labelOf(step)} by ${step.dx ?? 0},${step.dy ?? 0}`);
    },
  };

  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Log.enable");
  // A page with no window around it is never told it has the focus, as a reader's page in front of them has.
  await page.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await metrics();
  for (const step of steps) {
    const run = act[step.do];
    try {
      if (!run) throw new Error(`there is no such step (${Object.keys(act).join(", ")})`);
      await run(step);
      // A wait's ms is the wait itself, and a waitFor's the longest it waits.
      if (step.do !== "wait" && step.do !== "waitFor") await wait(step.ms ?? AFTER[step.do] ?? 0);
    } catch (error) {
      say(`failed: ${[step.do, labelOf(step)].filter(Boolean).join(" ")}: ${error.message}`);
      return { failed: true, errors };
    }
  }
  return { failed: false, errors };
}

// Whoever stops reading, as `| head` does, has read what they wanted: the rest of what is said is let go, and the run does all it was asked.
for (const stream of [process.stdout, process.stderr])
  stream.on("error", (error) => {
    if (error.code !== "EPIPE") throw error;
  });
const asked = stepsOf(process.argv.slice(2));
// No Chrome has been started yet, and the help is written whole before the tool ends, which process.exit would not wait for.
if (asked.help) process.stdout.write(`${USAGE}\n`);
else if (asked.problem) {
  process.stderr.write(`${asked.problem}\n\n${USAGE}\n`);
  process.exitCode = 2;
} else
  try {
    const { failed, errors } = await headlessChrome((page) => look(page, asked.steps, asked));
    if (errors > 0) say(`${errors} error${errors === 1 ? "" : "s"} in the page`);
    process.exitCode = failed || errors > 0 ? 1 : 0;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
