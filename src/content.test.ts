import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { describe, expect, it } from "vitest";
import { allFeatures } from "./features/allFeatures";
import { evaluateBlueprint } from "./platform/blueprint/run/evaluateBlueprint";
import { examplesOf } from "./platform/blueprint/text/examplesOf";
import { parseBlueprint } from "./platform/blueprint/text/parseBlueprint";
import { printBlueprint } from "./platform/blueprint/text/printBlueprint";
import { tidyBlueprint } from "./platform/blueprint/layout/tidyBlueprint";
import { unreadSaid } from "./platform/blueprint/text/unreadSaid";
import { Site } from "./platform/content/Site";
import { unescapeHtml } from "./platform/markdown/unescapeHtml";
import { renderMain } from "./platform/page/renderMain";
import { blueprintKitOf } from "./platform/plugin/blueprintKitOf";
import { stillsOf } from "./platform/plugin/stillsOf";
import { pageAppsOf } from "./platform/workbench/browser/pageAppsOf";

const CONTENT = new URL("../content", import.meta.url).pathname;
const DECISIONS = new URL("../DECISIONS.md", import.meta.url).pathname;

function sourcesIn(directory: string): { file: string; markdown: string }[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourcesIn(path);
    return entry.name.endsWith(".md") ? [{ file: relative(CONTENT, path), markdown: readFileSync(path, "utf8") }] : [];
  });
}

const sources = sourcesIn(CONTENT);
const site = new Site(sources);
const directories = site.pages.filter((page) => site.childrenOf(page.route).length > 0);

/**
 * Claims about the site as written, not about the code: the order a reader
 * meets things in is the author's, so it must be one the author chose, and a
 * directory's page is where a stranger learns what is in it.
 */
describe("the content", () => {
  it("never leaves two pages in a directory to the alphabet: every order is chosen", () => {
    const ties = directories.flatMap((directory) => {
      const orders = site.childrenOf(directory.route).map((child) => `${child.order}`);
      return orders.filter((order, i) => orders.indexOf(order) !== i).map((order) => `${directory.route} order ${order}`);
    });
    expect(ties).toEqual([]);
  });

  it("has no link that leads nowhere", () => {
    const links = sources.filter(({ markdown }) => /^link:/m.test(markdown)).map(({ file }) => file);
    expect(site.links).toHaveLength(links.length);
  });

  it("names every page of a directory on the directory's own page, so it can be read without ls", () => {
    const unnamed = directories.flatMap((directory) =>
      directory.parent === null ? [] : site.childrenOf(directory.route).filter((child) => !directory.body.includes(`](${child.route})`)).map((child) => `${directory.route} → ${child.route}`),
    );
    expect(unnamed).toEqual([]);
  });

  /**
   * The header prints the root, in the author's order, so a directory there is
   * a word every reader meets on every page: DECISIONS.md says a new one needs
   * a reason written there, as a dependency does, and writes each with its
   * place, `book/` 10 to `talks/` 70. A directory it names only as gone, as
   * `kata/` went to `teaching/` and `work/` came out the same day it went up,
   * has no place written, so put back it is refused, not taken as decided.
   */
  it("names every directory at the top of the site in DECISIONS.md with its place in the header, where the reason for it is written", () => {
    const decided = readFileSync(DECISIONS, "utf8");
    const top = readdirSync(CONTENT, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => ({ name: entry.name, order: site.at(`/${entry.name}/`)?.order }));
    const placed = ({ name, order }: { name: string; order: number | undefined }) => new RegExp(`\`${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/\`\\**,?\\s+${order}\\b`).test(decided);
    expect(top.length).toBeGreaterThan(1);
    expect(top.filter((directory) => !placed(directory)).map(({ name, order }) => `${name}/, ${order}`)).toEqual([]);
  });
});

/**
 * The founding rule: the content is in the HTML. A figure made of data is
 * content, and a page names the place where one stands; the build fills each
 * place with its still, reading the data from where the browser will fetch it,
 * and a still that fails leaves its place empty without failing the build.
 * So it is said here, of every page as written.
 */
/**
 * Drawing every still of every page is the build's own work, and it grows with the site: a tangle of the source,
 * a picture of it at a commit, a year of hours. Under the coverage the deploy counts, on a machine not this one,
 * it took longer than a test is given by default, and failed a deploy for being slow rather than wrong; running
 * every blueprint a page writes is work of the same kind, and has the same time. Here the stills take nine tenths
 * of a second alone, the pictures of this site's own source most of it, and the blueprints seven tenths, the ones
 * about the source most of that; and up to five and a half and four and a third when three checks run at once,
 * as they do when agents commit together. Each still and each blueprint is to be asked for: none can be left out.
 */
const STILLS = 60_000;

describe("the content, in the HTML", () => {
  const PLACE = /<div class="app" data-app="([a-z0-9-]+)"(?: data-dials="([a-z0-9 -]+)")?(?: data-source="([^"]*)")?><\/div>/g;
  const PUBLIC = new URL("../public", import.meta.url).pathname;
  const read = (path: string) => readFileSync(join(PUBLIC, path), "utf8");
  const stills = stillsOf(allFeatures);
  /** The programs the browser runs in a page's places, put together as main.ts puts them: the features', and the blueprint's workbench. */
  const programs = new Set(Object.keys(pageAppsOf(allFeatures, () => false)));
  const places = site.pages.flatMap((page) =>
    [...renderMain(site, page).matchAll(PLACE)].map(([, name = "", dials, source]) => ({ route: page.route, name, dials: dials ? dials.split(" ") : [], source: source === undefined ? undefined : unescapeHtml(source) })),
  );

  /**
   * The build draws a still in a place, but a page reached by a link, without
   * a load, is written again in the browser from its markdown, as `renderMain`
   * writes it here, and each place in it stands empty until its program draws
   * there: a still with no program behind it is seen only by whoever loaded
   * that very page, and every other reader finds the place blank. So every
   * place needs its program, whatever still it has.
   */
  it("gives every place a page names a program that runs there in the browser, since a page reached without a load holds no still", () => {
    const blank = places.filter(({ name }) => !programs.has(name)).map(({ route, name }) => `${route} ::${name}${stills[name] ? ", which only its still fills" : ""}`);
    expect(blank).toEqual([]);
  });

  const kit = blueprintKitOf(allFeatures);
  // Every example of every blueprint a page writes, and where it is written: what is said of the blueprints below is said of each.
  const blueprints = places
    .filter(({ name }) => name === "blueprint")
    .flatMap(({ route, source = "" }) => examplesOf(source).map((example) => ({ route, where: `${route} ${example.title}`.trim(), text: example.text })));

  it("reads the blueprints of every page with a ```::blueprint fence, so that nothing said of them holds for want of any", () => {
    const fenced = sources.filter(({ markdown }) => /^```::blueprint/m.test(markdown)).length;
    expect(fenced).toBeGreaterThan(0);
    expect(new Set(blueprints.map(({ route }) => route)).size).toBe(fenced);
  });

  // A blueprint is written in a page as text, and nothing but this would notice a kind renamed, a column gone, or a step that now fails.
  it("runs every blueprint a page writes, as the build does, every line read and every node answering", { timeout: STILLS }, () => {
    const troubled = blueprints.flatMap(({ where, text }) => {
      const { blueprint, problems } = parseBlueprint(text, kit);
      const results = evaluateBlueprint(blueprint, kit, { read });
      return [
        ...problems.map((problem) => `${where} line ${problem.line}: ${unreadSaid(problem.unread)}`),
        ...[...results].filter(([, result]) => result.state !== "done").map(([id, result]) => `${where} ${id}: ${result.state === "failed" ? result.message : result.state}`),
      ];
    });
    expect(troubled).toEqual([]);
  });

  /**
   * A blueprint a reader opens is written out again as text, and read again,
   * wherever it goes: the text a bench shows, applied as it stands; the link
   * that shares it; the reader's own version, which a bench keeps between
   * visits. Each has to open as the blueprint it was, or what the reader
   * shares, or comes back to, is another blueprint than the one they made.
   */
  it("reads every blueprint a page writes back as itself once a bench has written it out: as the text it shows, and as a link and the reader's own version keep it, every node where it stood", () => {
    const changed = blueprints.flatMap(({ where, text }) => {
      const opened = tidyBlueprint(parseBlueprint(text, kit).blueprint, kit);
      const shown = parseBlueprint(printBlueprint(opened, kit, { positions: false, names: "all" }), kit);
      const kept = parseBlueprint(printBlueprint(opened, kit, { names: "kept" }), kit);
      return [
        ...(shown.problems.length === 0 && isDeepStrictEqual(tidyBlueprint(shown.blueprint, kit), opened) ? [] : [`${where}, as the text a bench shows`]),
        ...(kept.problems.length === 0 && kept.placed && isDeepStrictEqual(kept.blueprint, opened) ? [] : [`${where}, as a link keeps it`]),
      ];
    });
    expect(changed).toEqual([]);
  });

  it("fills, on every page, every place that has a still, as the build does, and no still fails or draws nothing", { timeout: STILLS }, () => {
    const failed = places.flatMap(({ route, name, dials, source }) => {
      const still = stills[name];
      if (!still) return [];
      try {
        return still(read, dials, source).trim() ? [] : [`${route} ::${name}: nothing drawn`];
      } catch (error) {
        return [`${route} ::${name}: ${error instanceof Error ? error.message : String(error)}`];
      }
    });
    expect(failed).toEqual([]);
    expect(places.length).toBeGreaterThan(10);
  });
});

