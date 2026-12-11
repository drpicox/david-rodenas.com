import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { boxCycles } from "./features/architecture/boxCycles";
import { COMPOSITION } from "./features/architecture/COMPOSITION";
import { type Reading, readGraph } from "./features/architecture/readGraph";
import { readHistory } from "./features/architecture/readHistory";
import { readSources } from "./features/architecture/readSources";
import { shapeFilesOf } from "./features/architecture/shapeFilesOf";
import { type Shape, shapeOf } from "./features/architecture/shapeOf";
import { shapeWorseSaid } from "./features/architecture/shapeWorseSaid";
import { snapshotOf } from "./features/architecture/snapshotOf";
import { stronglyConnectedOf } from "./features/architecture/stronglyConnectedOf";
import { unheldCouplingsOf } from "./features/architecture/unheldCouplingsOf";
import { valueExportsOf } from "./features/architecture/valueExportsOf";

const SRC = new URL(".", import.meta.url).pathname.replace(/\/$/, "");
const ROOT = dirname(SRC);

/** The source as the compiler reads it: the same graph the architecture page draws. */
const every = readSources(SRC);
/** What the compiler found in each text as it read the graph, kept to be asked again: reading every file a second time took most of a test's time. */
const readings = new Map<string, Reading>();
const graph = readGraph(every, readings);
const textOf = new Map(every.map((source) => [source.path, source.text]));
const sources = every.filter((source) => !source.path.endsWith(".test.ts")).map((source) => source.path);
/** The shipped source only: a test may reach wherever it has to, and its arrows are not the architecture's. */
const shipped = { modules: graph.modules.filter((module) => !module.test), dependencies: graph.dependencies.filter((dependency) => !dependency.from.endsWith(".test.ts")) };
const importsOf = (file: string) => graph.dependencies.filter((dependency) => dependency.from === file).map((dependency) => dependency.to);
/** The history the deploy writes; or, asked by name, one written just now, which a check before a commit wants. Read when asked, since reading it costs. */
const historyRead = () => readHistory(readFileSync(process.env["ARCHITECTURE_HISTORY"] ?? join(ROOT, "public/data/architecture.json"), "utf8"));

/**
 * The file with its comments and its strings taken out, so that a page which
 * writes `document.documentElement` into a `<script>` it is generating, or a
 * comment that happens to say the word, is not mistaken for code that touches
 * the DOM. One pass, in order, because three passes with three patterns get
 * the nesting wrong — a double-quoted attribute inside a single-quoted string
 * was enough to break it.
 */
function code(text: string): string {
  let kept = "";
  let closing = "";
  for (let at = 0; at < text.length; at += 1) {
    const here = text[at] ?? "";
    const next = text[at + 1] ?? "";
    if (closing) {
      if (here === "\\" && closing !== "*/" && closing !== "\n") at += 1;
      else if (text.startsWith(closing, at)) {
        at += closing.length - 1;
        closing = "";
      }
      continue;
    }
    if (here === "/" && next === "*") closing = "*/";
    else if (here === "/" && next === "/") closing = "\n";
    else if (here === '"' || here === "'" || here === "`") closing = here;
    else kept += here;
  }
  return kept;
}

/**
 * These are claims about the site, not about taste. Each one, broken, breaks
 * something a reader would notice — a build that crashes in node, a frame that
 * cannot be read without knowing the features, a feature nobody installs.
 */
describe("the shape of the source", () => {
  // The browser entry is a browser file by definition; it is the page's first line of script.
  // This file names the globals to look for, so it cannot be one of the files looked at.
  const BROWSER = /(^|\/)browser\//;
  const EXEMPT = ["main.ts", "architecture.test.ts"];
  const GLOBALS = /\b(document|window|localStorage|sessionStorage|navigator)\b/;

  it("keeps the DOM inside folders named browser/", () => {
    const trespassing = sources
      .filter((file) => !BROWSER.test(file) && !EXEMPT.includes(file))
      .filter((file) => GLOBALS.test(code(textOf.get(file) ?? "")));
    expect(trespassing).toEqual([]);
  });

  it("never lets the frame import a feature", () => {
    const wrongWay = sources.filter((file) => file.startsWith("platform/")).filter((file) => importsOf(file).some((target) => target.startsWith("features/")));
    expect(wrongWay).toEqual([]);
  });

  // This is the one that would actually crash: the build renders every page in node.
  it("keeps the whole build-time renderer clear of the browser", () => {
    const seen = new Set<string>();
    const queue = ["platform/page/renderDocument.ts"];
    while (queue.length > 0) {
      const file = queue.pop();
      if (!file || seen.has(file)) continue;
      seen.add(file);
      queue.push(...importsOf(file));
    }
    const wouldCrash = [...seen].filter((file) => BROWSER.test(file) || GLOBALS.test(code(textOf.get(file) ?? "")));
    expect(wouldCrash).toEqual([]);
    expect(seen.size).toBeGreaterThan(5);
  });

  // The build loads the features for their stills, and a tool loads them for their sources.
  it("keeps every feature loadable in node: the browser's copy of the site is handed to a program, never imported", () => {
    const reaching = sources.filter((file) => file.startsWith("features/")).filter((file) => importsOf(file).includes("platform/browser/siteInBrowser.ts"));
    expect(reaching).toEqual([]);
  });

  // A circle between boxes cannot be drawn with its arrows pointing one way, and none of its boxes can be read without the others.
  it("has no boxes that need each other round in a circle", () => {
    expect(boxCycles(shipped)).toEqual([]);
  });

  // Nor files: none of a circle of files can be tested, or taken out, without the rest.
  it("has no files that need each other round in a circle", () => {
    const needs = new Map<string, string[]>();
    for (const { from, to } of shipped.dependencies) needs.set(from, [...(needs.get(from) ?? []), to]);
    const circles = stronglyConnectedOf(shipped.modules.map((module) => module.path), (file) => needs.get(file) ?? []).filter((circle) => circle.length > 1);
    expect(circles).toEqual([]);
  });

  // Deleting a feature's folder deletes the feature only if no other feature needs anything in it: what joins two features is for the composition to say.
  it("never lets a feature import another: only the composition knows more than one", () => {
    const featureOf = (file: string) => /^features\/([^/]+)\//.exec(file)?.[1];
    const crossing = sources.filter((file) => !COMPOSITION.includes(file)).flatMap((file) =>
      importsOf(file)
        .filter((target) => featureOf(file) !== undefined && featureOf(target) !== undefined && featureOf(target) !== featureOf(file))
        .map((target) => `${file} -> ${target}`),
    );
    expect(crossing).toEqual([]);
  });

  // Its types may travel with it: an interface beside the function it describes is one thing, not two.
  it("exports one value a file, and names the file after it", () => {
    const crowded = sources.map((file) => ({ file, values: valueExportsOf(textOf.get(file) ?? "") })).filter(({ values }) => values.length > 1);
    expect(crowded.map(({ file, values }) => `${file}: ${values.join(", ")}`)).toEqual([]);
  });

  it("installs every feature there is a folder for", () => {
    const folders = readdirSync(join(SRC, "features"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    const list = readFileSync(join(SRC, "features/allFeatures.ts"), "utf8");
    expect(folders.filter((folder) => !list.includes(`./${folder}/`))).toEqual([]);
    expect(folders.length).toBeGreaterThan(1);
  });

  it("draws every feature in the diagrams, so they stay true", () => {
    const folders = readdirSync(join(SRC, "features"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    const drawn = readFileSync(join(ROOT, "ARCHITECTURE.md"), "utf8");
    expect(folders.filter((folder) => !drawn.includes(folder))).toEqual([]);
  });
});

/**
 * A ratchet turns one way. The measures in `architecture.ratchet.json` are
 * where the source stands, and none may get worse; one that gets better is
 * written in, in the same commit, so that it cannot be lost again. It starts
 * where the source is, not at a line drawn by taste, and it asks nobody to
 * remember anything: whatever makes the shape worse is told so, by name.
 */
describe("the ratchet on the shape of the source", () => {
  const RATCHET = join(SRC, "architecture.ratchet.json");
  const held = JSON.parse(readFileSync(RATCHET, "utf8")) as Record<string, number>;
  const snapshot = snapshotOf(graph);
  const now = shapeOf(snapshot);
  const measures = Object.keys(now) as (keyof Shape)[];

  it("holds every measure of the shape, and nothing else", () => {
    expect(Object.keys(held).sort()).toEqual([...measures].sort());
  });

  // Each one that got worse is said with where it did, by name: whoever made it worse has no script to write to find the knot.
  it("lets no measure get worse than it holds", () => {
    const history = () => {
      try {
        return historyRead();
      } catch {
        return undefined;
      }
    };
    expect(shapeWorseSaid(held, snapshot, history), "the shape of the source got worse").toEqual([]);
  });

  it("names, of a measure that got worse, as many as it counts: the arrows against stability, the files no test imports, and the steps of the tallest chain", () => {
    const files = shapeFilesOf(snapshot);
    expect([files.againstStability.length, files.untested.length, files.tallestStack.length - 1]).toEqual([now.againstStability, now.untested, now.tallestStack]);
  });

  it("keeps every gain: a measure that got better is written into the ratchet", () => {
    const better = measures.filter((name) => now[name] < (held[name] ?? 0)).map((name) => `${name}: ${held[name]} held, ${now[name]} now — write ${now[name]} into src/architecture.ratchet.json`);
    expect(better, "a gain is kept by writing it into the ratchet").toEqual([]);
  });
});

/**
 * Two files that keep changing together with no arrow between them share
 * something the compiler cannot see: the page the build writes and the script
 * that reads it agree on its markup, and no import says so. Such a contract
 * is held when a test imports both sides, so that breaking it fails. What
 * changed together is read from the history the deploy writes at every push,
 * and reads again here once it is written; on a desk, from whatever
 * `node tools/architecture-history.mjs` wrote last.
 */
describe("the contracts no import states", () => {
  const history = historyRead();
  /** Pairs whose agreement the compiler already holds, each with why: two implementations of one interface change together when it grows. */
  const HELD_BY_THE_COMPILER = [
    // Both are a Program; they gained each thing a Program can do together, and the type says what a Program is.
    "features/technical-debt/technicalDebtProgram.ts ~ platform/program/aProgram.ts",
  ];

  it("are held by a test that imports both sides, wherever two files of different boxes changed together twice with nothing joining them", () => {
    const unheld = unheldCouplingsOf(history, graph, 2)
      .map(({ a, b }) => `${a} ~ ${b}`)
      .filter((pair) => !HELD_BY_THE_COMPILER.includes(pair));
    expect(unheld, "write a test that imports both, and says what they agree on").toEqual([]);
  });
});

/**
 * Each stylesheet stands beside the code that writes what it styles, and
 * src/styles.css lists them in the order of the cascade, as allFeatures.ts
 * lists the features. Code cannot import one of its own: vite.config.ts loads
 * every feature in node to draw its still, and Vite's loader of that file
 * stops at a stylesheet anywhere in what it loads, and with it dev, the
 * build, these tests and the hooks; code the config does not load could, and
 * would put its rules where the list's order does not reach.
 * And nothing else reads a stylesheet — the compiler, the graph and the
 * history read TypeScript, and the build drops an import it cannot place
 * with no more than a warning — so what the list promises is held here.
 */
describe("the stylesheets", () => {
  const LIST = "styles.css";
  const walk = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return walk(path);
      return entry.name.endsWith(".css") ? [relative(SRC, path)] : [];
    });
  const stylesheets = walk(SRC).sort();
  /** A stylesheet as the build reads it, without its comments, which name classes and imports too. */
  const cssOf = (sheet: string) => readFileSync(join(SRC, sheet), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  /** The folder of src/platform, or the feature, a file belongs to; the list belongs to neither. */
  const boxOf = (path: string) => /^(?:features|platform)\/[^/]+/.exec(path)?.[0] ?? path;
  /** The stylesheets a file imports, as the compiler found them reading the graph: a file it kept no reading of is said, rather than taken to import none. */
  const cssImportsOf = (path: string) => {
    const text = textOf.get(path);
    const reading = text === undefined ? undefined : readings.get(text);
    if (!reading) throw new Error(`the graph kept no reading of ${path}: what it imports is not known here`);
    return reading.imports.map(({ specifier }) => specifier).filter((specifier) => /\.css($|\?)/.test(specifier));
  };

  /**
   * What a stylesheet names, read as the build reads it: an import counts
   * only before the first rule, and one after it is dropped. What follows the
   * imports is the stylesheet's own.
   */
  function namedBy(sheet: string): { imports: string[]; late: string[]; own: string } {
    let rest = cssOf(sheet);
    const imports: string[] = [];
    const IMPORT = /^\s*@import\s+(?:url\(\s*)?["']([^"']+)["']\s*\)?[^;]*;/;
    for (let found = IMPORT.exec(rest); found; found = IMPORT.exec(rest)) {
      imports.push(found[1] ?? "");
      rest = rest.slice(found[0].length);
    }
    const late = [...rest.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g)].map((found) => found[1] ?? "");
    return { imports, late, own: rest.trim() };
  }

  /** Every stylesheet the build reaches from one, as often as it reaches it, what it is sent to and is not there, what it does not read, and what a box's stylesheet names of another box. */
  function reachedFrom(start: string): { reached: string[]; missing: string[]; late: string[]; across: string[] } {
    const reached: string[] = [];
    const missing: string[] = [];
    const late: string[] = [];
    const across: string[] = [];
    const visit = (sheet: string): void => {
      const named = namedBy(sheet);
      late.push(...named.late.map((specifier) => `${sheet}: ${specifier}`));
      for (const specifier of named.imports) {
        const target = join(dirname(sheet), specifier);
        if (sheet !== start && boxOf(target) !== boxOf(sheet)) across.push(`${sheet}: ${specifier}`);
        if (!existsSync(join(SRC, target))) {
          missing.push(`${sheet}: ${specifier}`);
          continue;
        }
        const again = reached.includes(target);
        reached.push(target);
        if (!again) visit(target);
      }
    };
    visit(start);
    return { reached, missing, late, across };
  }

  it("are imported by no code but main.ts, which imports their list and nothing else", () => {
    const importing = every.filter((source) => source.path !== "main.ts" && cssImportsOf(source.path).length > 0).map((source) => source.path);
    expect(importing, "no code imports a stylesheet: list it in src/styles.css, where the cascade needs it").toEqual([]);
    expect(cssImportsOf("main.ts"), "main.ts imports the list alone: a stylesheet it imported besides would stand where the list's order does not reach").toEqual([`./${LIST}`]);
  });

  it("are each reached from the list once, through imports the build reads, and none is forgotten", () => {
    const { reached, missing, late } = reachedFrom(LIST);
    const twice = reached.filter((sheet, at) => reached.indexOf(sheet) !== at);
    const forgotten = stylesheets.filter((sheet) => sheet !== LIST && !reached.includes(sheet));
    expect({ missing, late, twice, forgotten }, "list each stylesheet once, in src/styles.css or in the stylesheet of its own box, with its @import before any rule").toEqual({ missing: [], late: [], twice: [], forgotten: [] });
    expect(reached.length).toBeGreaterThan(5);
  });

  // Deleting a box deletes its stylesheets, and a stylesheet of another box it named would go with them.
  it("are named across boxes by the list alone: a box's stylesheet imports its own parts and nothing else", () => {
    expect(reachedFrom(LIST).across, "list the other box's stylesheet in src/styles.css instead").toEqual([]);
  });

  it("are listed in src/styles.css and never written there: a rule belongs beside what it styles", () => {
    expect(namedBy(LIST).own, "move the rule to a stylesheet beside the code that writes what it styles").toBe("");
  });

  /**
   * Deleting a feature deletes its stylesheets, so a rule in one of them is
   * to meet only what the feature writes: its own program, its own flag, or
   * an element carrying classes no other box's markup carries together. A
   * rule another box's markup needs — a textarea's, a board's, a file's —
   * stands in the frame, which offers it to whoever writes that markup, or
   * with the box that writes it. And a rule of the frame's that only one
   * feature's markup meets goes with that feature, or deleting the feature
   * would leave it behind, meeting nothing.
   *
   * What a box writes is read from its source, and it is a reading, not a
   * proof. Another box's classes are those it spells out in a class
   * attribute, each attribute a set, since a compound such as `.row.own`
   * asks for all of its classes on one element; classes it only puts
   * together from parts are not seen. The feature's own are every word its
   * strings hold, and every start of a name it finishes with a value
   * (`lc-role-${role}`), so that what it builds is not mistaken for another's.
   */
  describe("the rules of each box", () => {
    /** Rules whose classes other boxes write too, but which meet the feature's own markup alone where they stand, each with why. */
    const SCOPED_BY_WHERE_THEY_STAND = [
      // The page has one title, and only the headline types into it: the other carets, the next word's and a slide's, stand in none.
      "features/headline/headline.css: h1 .caret",
    ];

    /** A source without its comments, and the strings it holds, one pass, so that a quote inside a comment opens no string. */
    function readOf(text: string): { kept: string; strings: string[] } {
      let kept = "";
      const strings: string[] = [];
      for (let at = 0; at < text.length; at += 1) {
        const here = text[at] ?? "";
        const next = text[at + 1] ?? "";
        if (here === "/" && (next === "*" || next === "/")) {
          const end = next === "*" ? text.indexOf("*/", at + 2) + 1 : text.indexOf("\n", at) - 1;
          at = end < at ? text.length : end;
          continue;
        }
        if (here === '"' || here === "'" || here === "`") {
          let to = at + 1;
          while (to < text.length && text[to] !== here) to += text[to] === "\\" ? 2 : 1;
          strings.push(text.slice(at + 1, to));
          kept += text.slice(at, to + 1);
          at = to;
          continue;
        }
        kept += here;
      }
      return { kept, strings };
    }

    const literalsIn = (expression: string) => [...expression.matchAll(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)].map((found) => found[1] ?? found[2] ?? found[3] ?? "");
    /** The classes a class attribute spells out; what it puts in from a value is not known. */
    const spelled = (value: string) => new Set(value.replace(/\$\{[^}]*\}?/g, " ").split(/\s+/).filter((name) => /^-?[A-Za-z_][\w-]*$/.test(name)));

    const written = new Map<string, Set<string>[]>();
    const said = new Map<string, Set<string>>();
    for (const source of every.filter((source) => !source.path.endsWith(".test.ts") && !COMPOSITION.includes(source.path))) {
      const box = boxOf(source.path);
      const { kept, strings } = readOf(source.text);
      const sets = written.get(box) ?? [];
      for (const found of kept.matchAll(/\bclass(?:Name)?\s*[:=]\s*([^,}\n;]*)/g)) sets.push(...literalsIn(found[1] ?? "").map(spelled));
      for (const found of kept.matchAll(/class=\\?["']([^"'\\]*)/g)) sets.push(spelled(found[1] ?? ""));
      for (const found of kept.matchAll(/classList\.(add|toggle|replace)\(([^)]*)\)/g)) sets.push(...literalsIn(found[2] ?? "").slice(0, found[1] === "toggle" ? 1 : undefined).map(spelled));
      written.set(box, sets);
      const words = said.get(box) ?? new Set<string>();
      for (const string of strings) {
        for (const word of string.split(/[^\w-]+/)) words.add(word);
        for (const found of string.matchAll(/([\w-]+-)\$\{/g)) words.add(`${found[1]}…`);
      }
      said.set(box, words);
    }
    const says = (box: string, name: string) => {
      const words = said.get(box) ?? new Set<string>();
      return words.has(name) || [...words].some((word) => word.endsWith("-…") && name.startsWith(word.slice(0, -1)));
    };
    const writersOf = (compound: string[]) => [...written].filter(([, sets]) => sets.some((set) => compound.every((name) => set.has(name)))).map(([box]) => box);

    /** A rule's selectors, one by one, at-rules and the steps of a keyframes left out. */
    const selectorsIn = (css: string) =>
      [...css.matchAll(/([^{};]+)\{/g)]
        .map((found) => (found[1] ?? "").trim())
        .filter((head) => !head.startsWith("@") && !/^(?:from|to|[\d.]+%)(?:\s*,\s*(?:from|to|[\d.]+%))*$/.test(head))
        .flatMap((head) => head.split(/,(?![^()]*\))/).map((selector) => selector.trim()));
    /** The programs and flags a selector asks for, and the classes of each of its compounds; what :not() and :has() name is not what it matches. */
    function partsOf(selector: string): { programs: string[]; compounds: string[][] } {
      const programs = [...selector.matchAll(/\[data-(?:app|flags)~?="([^"]+)"\]/g)].map((found) => found[1] ?? "");
      let bare = selector.replace(/\[[^\]]*\]/g, "");
      for (let before = ""; before !== bare; ) [before, bare] = [bare, bare.replace(/:[\w-]+\([^()]*\)/g, "")];
      const compounds = bare
        .replace(/::?[\w-]+/g, "")
        .split(/[\s>+~]+/)
        .map((compound) => [...compound.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map((found) => found[1] ?? ""))
        .filter((compound) => compound.length > 0);
      return { programs, compounds };
    }
    const ownBy = (box: string, selector: string) => {
      const { programs, compounds } = partsOf(selector);
      return programs.some((name) => says(box, name)) || compounds.some((compound) => compound.every((name) => says(box, name)) && writersOf(compound).every((writer) => writer === box));
    };

    it("of a feature meet only what the feature writes, so that deleting it takes no other box's look with it", () => {
      const strays = stylesheets
        .filter((sheet) => sheet.startsWith("features/"))
        .flatMap((sheet) => selectorsIn(cssOf(sheet)).filter((selector) => !ownBy(boxOf(sheet), selector)).map((selector) => `${sheet}: ${selector}`))
        .filter((stray) => !SCOPED_BY_WHERE_THEY_STAND.includes(stray));
      expect([...new Set(strays)], "a rule another box's markup meets stands in the frame, or with the box that writes that markup").toEqual([]);
      expect(written.size).toBeGreaterThan(20);
    });

    /** The feature that alone writes a class the frame never so much as names, if one does. */
    const onlyFeatureWriting = (name: string) => {
      const writers = [...written].filter(([, sets]) => sets.some((set) => set.has(name))).map(([box]) => box);
      const frameNamesIt = [...said.keys()].some((box) => box.startsWith("platform/") && says(box, name));
      return writers.length === 1 && writers[0]?.startsWith("features/") && !frameNamesIt ? writers[0] : undefined;
    };

    it("of the frame meet what the frame writes, or what more than one feature does, so that deleting a feature leaves none of its rules behind", () => {
      const strays = stylesheets
        .filter((sheet) => sheet.startsWith("platform/"))
        .flatMap((sheet) =>
          selectorsIn(cssOf(sheet)).flatMap((selector) => {
            const features = [...new Set(partsOf(selector).compounds.flat().map(onlyFeatureWriting))].filter((feature) => feature !== undefined);
            return features.length > 0 ? [`${sheet}: ${selector} (${features.join(", ")})`] : [];
          }),
        );
      expect([...new Set(strays)], "move the rule to a stylesheet of the feature that alone writes what it meets, at the same place in the list").toEqual([]);
    });
  });
});
