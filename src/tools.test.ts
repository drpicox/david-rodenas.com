import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const TOOLS = join(ROOT, "tools");
const HEADLESS_CHROME = join(TOOLS, "headlessChrome.mjs");

/** A file's lines of code, without its comments, which may name anything. */
const codeOf = (text: string) =>
  text
    .split("\n")
    .filter((line) => !/^\s*(\/\/|\/\*|\*)/.test(line))
    .map((line) => line.replace(/\s\/\/\s.*$/, ""))
    .join("\n");
/** What only a program that starts Chrome names: a switch Chrome is started with, the program itself, or a library that starts it. */
const STARTS_CHROME = /--headless|--remote-debugging|--user-data-dir|Google Chrome|google-chrome|chromium|puppeteer|playwright/i;
/** What only a program that drives Chrome names: a method of its DevTools protocol. */
const DRIVES_CHROME = /["'`](?:Browser|Emulation|Input|Page|Runtime|Target)\.[a-z]\w*["'`]/;

/** Starts Chrome as the tools do, with nothing to do in it: what went wrong said on stderr, and an exit of 1. */
const START_CHROME = `
import { pathToFileURL } from "node:url";
const { headlessChrome } = await import(pathToFileURL(process.argv[1]).href);
await headlessChrome(async () => {}).then(() => process.exit(0), (error) => { process.stderr.write(error.message); process.exit(1); });
`;

/**
 * The tools a person or an agent runs, outside the site: the claims they
 * make about the machine they run on, since what they leave behind is left
 * on it.
 */
describe("the tools", () => {
  // On a Mac, a Chrome that is killed leaves a copy of itself that stays until the Mac restarts: 86 of them, 205 GB as the disk counted, on 8 December 2026.
  it("start Chrome only through headlessChrome.mjs, which passes it the switch that keeps it from copying itself and closes it by asking it to", () => {
    const tools = readdirSync(TOOLS, { recursive: true })
      .map(String)
      .filter((name) => /\.[cm]?[jt]s$/.test(name));
    const code = new Map(tools.map((name) => [name, codeOf(readFileSync(join(TOOLS, name), "utf8"))]));
    const driving = tools.filter((name) => name !== "headlessChrome.mjs" && DRIVES_CHROME.test(code.get(name) ?? ""));
    expect(tools.filter((name) => STARTS_CHROME.test(code.get(name) ?? ""))).toEqual(["headlessChrome.mjs"]);
    expect(driving).toEqual(expect.arrayContaining(["look.mjs", "shoot-projects.mjs"]));
    expect(driving.filter((name) => !/from\s+["']\.\/headlessChrome\.mjs["']/.test(code.get(name) ?? ""))).toEqual([]);
    expect(code.get("headlessChrome.mjs")).toContain('"--disable-features=MacAppCodeSignClone"');
    expect(code.get("headlessChrome.mjs")).toContain('"Browser.close"');
  });

  it("leave no Chrome profile behind, and say why, when Chrome cannot be started or ends before it answers", () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-chrome-"));
    try {
      const temporary = join(dir, "tmp");
      mkdirSync(temporary);
      const ending = join(dir, "ending-chrome");
      writeFileSync(ending, "#!/bin/sh\necho 'no display to open' >&2\nexit 3\n", { mode: 0o755 });
      const start = (chrome: string) => spawnSync(process.execPath, ["--input-type=module", "-e", START_CHROME, HEADLESS_CHROME], { env: { ...process.env, CHROME: chrome, TMPDIR: temporary }, encoding: "utf8" });
      const missing = start(join(dir, "no-chrome-here"));
      expect({ status: missing.status, said: missing.stderr }).toEqual({ status: 1, said: expect.stringContaining(join(dir, "no-chrome-here")) });
      const ended = start(ending);
      expect({ status: ended.status, said: ended.stderr }).toEqual({ status: 1, said: expect.stringContaining("no display to open") });
      expect(readdirSync(temporary)).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
