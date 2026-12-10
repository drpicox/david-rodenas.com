import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const TOOLS = join(ROOT, "tools");
const HEADLESS_CHROME = join(TOOLS, "headlessChrome.mjs");
const IN_A_COPY = join(TOOLS, "inACopyOfTheWorkingTree.mjs");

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

/** The environment with none of git's own variables: these tests run inside git's hook before a commit, and a git started under them would act on the commit being made. */
const withoutGit = (): NodeJS.ProcessEnv => Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));

/** Starts Chrome as the tools do, with nothing to do in it: what went wrong said on stderr, and an exit of 1. */
const START_CHROME = `
import { pathToFileURL } from "node:url";
const { headlessChrome } = await import(pathToFileURL(process.argv[1]).href);
await headlessChrome(async () => {}).then(() => process.exit(0), (error) => { process.stderr.write(error.message); process.exit(1); });
`;

/** Makes a copy of a working tree and says where, then waits there until it is stopped, or, once its input is closed, ends itself with process.exit. */
const WAIT_IN_A_COPY = `
import { pathToFileURL } from "node:url";
const { inACopyOfTheWorkingTree } = await import(pathToFileURL(process.argv[1]).href);
await inACopyOfTheWorkingTree(process.argv[2], async (copy) => {
  process.stdout.write(copy + "\\n");
  process.stdin.on("end", () => process.exit(7)).resume();
  await new Promise(() => setInterval(() => {}, 1000));
});
`;

type InACopy = <T>(root: string, use: (copy: string) => Promise<T>) => Promise<T>;
const inACopyOf = async () => ((await import(pathToFileURL(IN_A_COPY).href)) as { inACopyOfTheWorkingTree: InACopy }).inACopyOfTheWorkingTree;

/**
 * A repository of its own, with work of every kind in its folder: a change
 * not staged, one staged, a file deleted, a file git does not know yet, one
 * it ignores, and node_modules, ignored, with something in it.
 */
function repositoryWithWork(dir: string) {
  const repo = join(dir, "repo");
  const write = (file: string, text: string) => {
    mkdirSync(dirname(join(repo, file)), { recursive: true });
    writeFileSync(join(repo, file), text);
  };
  mkdirSync(repo);
  const git = (...args: string[]) => execFileSync("git", args, { cwd: repo, env: withoutGit(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  git("init", "-q", "-b", "main");
  for (const [name, value] of [["user.name", "Tools"], ["user.email", "tools@example.invalid"], ["commit.gpgsign", "false"]] as const) git("config", name, value);
  write(".gitignore", "node_modules\n*.log\n");
  for (const file of ["changed.txt", "staged.txt", "deleted.txt", "src/kept.ts"]) write(file, "as committed\n");
  git("add", "-A");
  git("commit", "-q", "-m", "first");
  write("changed.txt", "changed, not staged\n");
  write("staged.txt", "changed, staged\n");
  git("add", "staged.txt");
  unlinkSync(join(repo, "deleted.txt"));
  write("src/new.ts", "not known to git yet\n");
  write("noise.log", "ignored\n");
  write("node_modules/tool/index.js", "export {};\n");
  mkdirSync(join(repo, "node_modules/.bin"));
  return { repo: realpathSync(repo), git };
}

/** The files under a folder, by their paths from it, node_modules left out. */
const filesUnder = (dir: string) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
    .filter((file) => !file.startsWith("node_modules"))
    .sort();

/** A node of its own running a script: the first line it says, once said, and how it ends. */
function running(script: string, args: string[]) {
  const child = spawn(process.execPath, ["--input-type=module", "-e", script, ...args], { env: withoutGit(), stdio: ["pipe", "pipe", "pipe"] });
  let said = "";
  let complained = "";
  child.stderr.on("data", (chunk) => (complained += chunk));
  const ended = new Promise<number | null>((resolve) => child.once("exit", (code) => resolve(code)));
  const firstLine = new Promise<string>((resolve, reject) => {
    child.stdout.on("data", (chunk) => {
      said += chunk;
      if (said.includes("\n")) resolve(said.slice(0, said.indexOf("\n")));
    });
    void ended.then(() => reject(new Error(`It ended before saying where: ${complained}`)));
  });
  return { child, firstLine, ended };
}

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

  it("copy the working tree as git add -A would commit it, outside the checkout and with its node_modules, and take the copy away after, leaving the checkout as it was", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-copy-"));
    try {
      const { repo, git } = repositoryWithWork(dir);
      const status = git("status", "--porcelain");
      let copied = "";
      const seen = await (await inACopyOf())(repo, async (copy) => {
        copied = copy;
        return {
          files: filesUnder(copy),
          changed: readFileSync(join(copy, "changed.txt"), "utf8"),
          staged: readFileSync(join(copy, "staged.txt"), "utf8"),
          nodeModules: realpathSync(join(copy, "node_modules")),
        };
      });
      expect(seen).toEqual({
        files: [".gitignore", "changed.txt", "src/kept.ts", "src/new.ts", "staged.txt"],
        changed: "changed, not staged\n",
        staged: "changed, staged\n",
        nodeModules: join(repo, "node_modules"),
      });
      expect(relative(repo, copied).startsWith(".."), "the copy is outside the checkout").toBe(true);
      expect(existsSync(copied), "the copy, once done").toBe(false);
      expect(existsSync(join(repo, "node_modules/tool/index.js")), "the node_modules it linked").toBe(true);
      expect(git("status", "--porcelain")).toBe(status);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // A run of the mutation tool stopped halfway could leave, in the source, a change made on purpose that no test catches: node, stopped by a signal, runs nothing on its way out.
  it("take the copy of the working tree away when they end, by exiting or stopped by SIGINT, SIGTERM or SIGHUP", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-copy-"));
    try {
      const { repo } = repositoryWithWork(dir);
      for (const [how, status] of [["SIGINT", 130], ["SIGTERM", 143], ["SIGHUP", 129], ["exit", 7]] as const) {
        const { child, firstLine, ended } = running(WAIT_IN_A_COPY, [IN_A_COPY, repo]);
        const copy = await firstLine;
        expect(existsSync(join(copy, "changed.txt")), `the copy, before ${how}`).toBe(true);
        if (how === "exit") child.stdin.end();
        else child.kill(how);
        expect({ how, status: await ended, left: existsSync(copy) }).toEqual({ how, status, left: false });
      }
      expect(existsSync(join(repo, "node_modules/tool/index.js")), "the node_modules the copies linked").toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
