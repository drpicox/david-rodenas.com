import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { headlessChrome } from "./headlessChrome.mjs";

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
                     element; --full after it, of the whole page
And:
  --console          every message the page logs, not only its errors
  SITE=              where a route is looked for (http://localhost:5180)

Steps in a file are a JSON array of {"do": …}: go {url, ms}, size {width, height, scale,
mobile}, theme {theme}, touch {on}, motion {reduce}, wait {ms}, waitFor {selector | js, ms},
scroll {selector, block | x, y}, eval {js, label, expect}, shot {file, selector, full},
click, dblclick and move {x, y | selector}, drag {from, to, steps, shotBeforeRelease, hold},
key {key, modifiers}, type {text, paste}, wheel {x, y | selector, dx, dy}. A point is [x, y]
or a selector; a step may wait after itself for ms. A step that fails ends the run.
Errors the page logs or throws are printed, and the run exits 1.`;

const SITE = (process.env.SITE ?? "http://localhost:5180").replace(/\/$/, "");
/** The keys a step may name that are not characters: the code a page sees, the number Chrome needs to act on them, and what they type. */
const KEYS = {
  Enter: { vk: 13, text: "\r" },
  Tab: { vk: 9 },
  Escape: { vk: 27 },
  Backspace: { vk: 8 },
  Delete: { vk: 46 },
  ArrowLeft: { vk: 37 },
  ArrowUp: { vk: 38 },
  ArrowRight: { vk: 39 },
  ArrowDown: { vk: 40 },
  Home: { vk: 36 },
  End: { vk: 35 },
  PageUp: { vk: 33 },
  PageDown: { vk: 34 },
  Space: { key: " ", vk: 32, text: " " },
  " ": { code: "Space", vk: 32, text: " " },
};
/** The protocol's bits for each key held down, by the names a reader knows them by. */
const MODIFIERS = { Alt: 1, Option: 1, Control: 2, Ctrl: 2, Meta: 4, Command: 4, Cmd: 4, Shift: 8 };

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** A promise that settles in time, or is refused saying why: its timer let go either way, so it never holds the tool open once all is done. */
function within(promise, ms, why) {
  let timer;
  const late = new Promise((_, reject) => (timer = setTimeout(() => reject(new Error(why)), ms)));
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}
const say = (line) => process.stdout.write(`${line}\n`);
const oneLine = (text) => text.replace(/\s+/g, " ").trim();

/** The usage, asked for, or said with what was wrong in a command line: no Chrome has been started yet. */
function usage(problem) {
  if (problem) process.stderr.write(`${problem}\n\n${USAGE}\n`);
  else process.stdout.write(`${USAGE}\n`);
  process.exit(problem ? 2 : 0);
}

/** The steps a command line asks for: a file of them, or the page and the flags, the ones that set the page up before it loads. */
function stepsOf(args) {
  const [first, ...flags] = args;
  if (!first || first === "--help" || first === "-h") usage();
  if (first.startsWith("--")) usage(`The page, or a file of steps, comes first: ${first} does not name one.`);
  const options = { everything: false };
  if (first === "-" || first.endsWith(".json")) {
    for (const flag of flags) flag === "--console" ? (options.everything = true) : usage(`${flag} does not go with steps from a file.`);
    return { steps: JSON.parse(readFileSync(first === "-" ? 0 : first, "utf8")), options };
  }
  const before = [];
  const after = [];
  const add = (step, setsUp = false) => {
    const steps = setsUp && after.length === 0 ? before : after;
    // --width and --height, side by side, are one size.
    if (step.do === "size" && steps.at(-1)?.do === "size") Object.assign(steps.at(-1), step);
    else steps.push(step);
  };
  for (let at = 0; at < flags.length; at += 1) {
    const flag = flags[at];
    const value = () => {
      at += 1;
      if (flags[at] === undefined) usage(`${flag} needs a value.`);
      return flags[at];
    };
    if (flag === "--width") add({ do: "size", width: Number(value()) }, true);
    else if (flag === "--height") add({ do: "size", height: Number(value()) }, true);
    else if (flag === "--scale") add({ do: "size", scale: Number(value()) }, true);
    else if (flag === "--theme") add({ do: "theme", theme: value() }, true);
    else if (flag === "--touch") add({ do: "touch" }, true);
    else if (flag === "--reduced-motion") add({ do: "motion", reduce: true }, true);
    else if (flag === "--wait") add({ do: "wait", ms: Number(value()) });
    else if (flag === "--wait-for") add({ do: "waitFor", selector: value() });
    else if (flag === "--scroll") add({ do: "scroll", selector: value() });
    else if (flag === "--click") add({ do: "click", selector: value() });
    else if (flag === "--key") add({ do: "key", key: value() });
    else if (flag === "--type") add({ do: "type", text: value() });
    else if (flag === "--eval") add({ do: "eval", js: value() });
    else if (flag === "--shot") add({ do: "shot", file: value() });
    else if (flag === "--of" || flag === "--full") {
      const shot = after.at(-1);
      if (shot?.do !== "shot") usage(`${flag} goes after a --shot.`);
      if (flag === "--of") shot.selector = value();
      else shot.full = true;
    } else if (flag === "--console") options.everything = true;
    else usage(`There is no flag ${flag}.`);
  }
  return { steps: [...before, { do: "go", url: first }, ...after], options };
}

/** What a value the page logged reads as. */
const textOf = (remote) => (remote.type === "string" ? remote.value : (remote.unserializableValue ?? remote.description ?? (remote.value === undefined ? remote.type : JSON.stringify(remote.value))));
/** Where in the page something happened, if it says. */
const placeOf = (frame) => (frame?.url ? ` (${frame.url}:${(frame.lineNumber ?? 0) + 1})` : "");

/** The key a step names, as Chrome is to press it. */
function keyOf(name) {
  const known = KEYS[name];
  if (known) return { key: known.key ?? name, code: known.code ?? name, vk: known.vk, text: known.text };
  if (/^F([1-9]|1[0-2])$/.test(name)) return { key: name, code: name, vk: 111 + Number(name.slice(1)) };
  if ([...name].length !== 1) throw new Error(`there is no key ${name}`);
  const upper = name.toUpperCase();
  if (/^[A-Z]$/.test(upper)) return { key: name, code: `Key${upper}`, vk: upper.charCodeAt(0), text: name };
  if (/^[0-9]$/.test(name)) return { key: name, code: `Digit${name}`, vk: name.charCodeAt(0), text: name };
  return { key: name, code: "", vk: 0, text: name };
}

/** The protocol's bits for the keys held: a number of them already, or their names. */
function bitsOf(held = 0) {
  if (typeof held === "number") return held;
  let bits = 0;
  for (const name of held) {
    if (!(name in MODIFIERS)) throw new Error(`there is no key ${name} to hold`);
    bits |= MODIFIERS[name];
  }
  return bits;
}

/** A chord, as Meta+z or Control+Shift+ArrowLeft: the key pressed, and the bits of the keys held with it. */
function chordOf(spec, modifiers) {
  const at = spec.length > 1 ? spec.lastIndexOf("+", spec.length - 2) : -1;
  return { name: spec.slice(at + 1), bits: bitsOf(at < 0 ? [] : spec.slice(0, at).split("+")) | bitsOf(modifiers) };
}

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

  /** Where a step points: at [x, y], or at the middle of the first element a selector matches, brought into view first if it is out of it. */
  const pointOf = async (target) => {
    if (Array.isArray(target)) return target;
    const point = await valueOf(`(() => {
      const element = document.querySelector(${JSON.stringify(target)});
      if (!element) return null;
      let box = element.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight || box.right < 0 || box.left > innerWidth) {
        element.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
        box = element.getBoundingClientRect();
      }
      return [box.left + box.width / 2, box.top + box.height / 2];
    })()`);
    if (!point) throw new Error(`nothing matches ${target}`);
    return point;
  };
  const pointed = (step) => pointOf(step.selector ?? [step.x, step.y]);

  const press = async (spec, modifiers) => {
    const { name, bits } = chordOf(spec, modifiers);
    const { key, code, vk, text } = keyOf(name);
    // Held with Alt, Control or Meta, a key is a shortcut and types nothing.
    const types = text && !(bits & 7);
    const base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers: bits };
    await page.send("Input.dispatchKeyEvent", { type: types ? "keyDown" : "rawKeyDown", ...base, ...(types && { text, unmodifiedText: text }) });
    await page.send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
  };

  /** A shot's clip: the element's box in the page, the whole page, or none for the window as it is. Only one that reaches out of the window is taken beyond it, which lays the page out again at its whole height. */
  const clipOf = async ({ selector, full }) => {
    if (full) {
      const { cssContentSize } = await page.send("Page.getLayoutMetrics");
      return { clip: { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 }, beyond: true };
    }
    if (!selector) return {};
    const box = await valueOf(`(() => {
      const element = document.querySelector(${JSON.stringify(selector)});
      if (!element) return null;
      const box = element.getBoundingClientRect();
      return { x: box.left + scrollX, y: box.top + scrollY, width: box.width, height: box.height, inView: box.top >= 0 && box.left >= 0 && box.bottom <= innerHeight && box.right <= innerWidth };
    })()`);
    if (!box) throw new Error(`nothing matches ${selector}`);
    const { inView, ...clip } = box;
    return { clip: { ...clip, scale: 1 }, beyond: !inView };
  };
  const shoot = async (step, file) => {
    const format = /\.jpe?g$/i.test(file) ? "jpeg" : "png";
    const { clip, beyond } = await clipOf(step);
    const { data } = await page.send("Page.captureScreenshot", { format, ...(format === "jpeg" && { quality: 85 }), ...(clip && { clip }), captureBeyondViewport: !!beyond });
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(data, "base64"));
    say(`shot ${file}${step.selector ? ` of ${step.selector}` : step.full ? " of the whole page" : ""}`);
  };

  const act = {
    async go({ url, ms = 1000 }) {
      const address = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `${SITE}${url.startsWith("/") ? "" : "/"}${url}`;
      let off = () => {};
      const loaded = new Promise((resolve) => (off = page.on("Page.loadEventFired", resolve)));
      try {
        const { errorText, loaderId } = await page.send("Page.navigate", { url: address });
        if (errorText) throw new Error(`${errorText}${address.startsWith(SITE) ? `: is the dev server running at ${SITE}? (npm run dev; SITE= if it is elsewhere)` : ""}`);
        // A move within the page, to an anchor, loads nothing.
        if (loaderId) await within(loaded, 30_000, "it did not finish loading in 30 s");
      } finally {
        off();
      }
      await wait(ms);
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
    async scroll({ selector, block = "start", x = 0, y = 0, ms = 300 }) {
      const found = await valueOf(
        selector
          ? `(() => { const element = document.querySelector(${JSON.stringify(selector)}); element?.scrollIntoView({ block: ${JSON.stringify(block)}, behavior: "instant" }); return !!element; })()`
          : `(scrollTo({ left: ${Number(x)}, top: ${Number(y)}, behavior: "instant" }), true)`,
      );
      if (!found) throw new Error(`nothing matches ${selector}`);
      await wait(ms);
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
        await mouse("mouseMoved", point);
        await mouse("mousePressed", point, { button: "left", buttons: 1, clickCount: 1, modifiers: bitsOf(step.modifiers) });
        await mouse("mouseReleased", point, { button: "left", buttons: 0, clickCount: 1, modifiers: bitsOf(step.modifiers) });
      }
      await wait(step.ms ?? 300);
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
      await wait(step.ms ?? 300);
      say(`${state.touch ? "double tap" : "double click"} ${labelOf(step)}`);
    },
    async move(step) {
      await mouse("mouseMoved", await pointed(step), { buttons: 0 });
      await wait(step.ms ?? 200);
      say(`move ${labelOf(step)}`);
    },
    async drag(step) {
      const { from, to, shotBeforeRelease, hold = false, modifiers, ms = 400 } = step;
      const moves = step.steps ?? 12;
      const [fx, fy] = await pointOf(from);
      const [tx, ty] = await pointOf(to);
      const bits = bitsOf(modifiers);
      if (state.touch) await finger("touchStart", [fx, fy]);
      else {
        await mouse("mouseMoved", [fx, fy], { modifiers: bits });
        await mouse("mousePressed", [fx, fy], { button: "left", buttons: 1, clickCount: 1, modifiers: bits });
      }
      for (let move = 1; move <= moves; move += 1) {
        const point = [fx + ((tx - fx) * move) / moves, fy + ((ty - fy) * move) / moves];
        if (state.touch) await finger("touchMove", point);
        else await mouse("mouseMoved", point, { button: "left", buttons: 1, modifiers: bits });
        await wait(16);
      }
      if (shotBeforeRelease) await shoot({}, shotBeforeRelease);
      if (!hold) {
        if (state.touch) await finger("touchEnd");
        else await mouse("mouseReleased", [tx, ty], { button: "left", buttons: 0, clickCount: 1, modifiers: bits });
      }
      await wait(ms);
      say(`drag ${labelOf(step)}${hold ? ", held" : ""}`);
    },
    async key({ key, modifiers, ms = 200 }) {
      await press(key, modifiers);
      await wait(ms);
      say(`key ${key}`);
    },
    async type({ text, paste = false, ms = 200 }) {
      if (paste) await page.send("Input.insertText", { text });
      else
        for (const char of text) {
          if (char === "\n") await press("Enter");
          else if (/^[\x20-\x7e]$/.test(char)) await press(char);
          else await page.send("Input.insertText", { text: char });
        }
      await wait(ms);
      say(`type ${JSON.stringify(text)}`);
    },
    async wheel(step) {
      await mouse("mouseWheel", await pointed(step), { deltaX: step.dx ?? 0, deltaY: step.dy ?? 0, modifiers: bitsOf(step.modifiers) });
      await wait(step.ms ?? 200);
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
const { steps, options } = stepsOf(process.argv.slice(2));
try {
  const { failed, errors } = await headlessChrome((page) => look(page, steps, options));
  if (errors > 0) say(`${errors} error${errors === 1 ? "" : "s"} in the page`);
  process.exitCode = failed || errors > 0 ? 1 : 0;
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
