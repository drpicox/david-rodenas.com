import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { readHistory } from "./features/architecture/readHistory";
import { SWEEP } from "./features/architecture/SWEEP";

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

/**
 * The time a test is given that runs a tool as a person runs it, a program of
 * its own: node started, and what the tool loads and starts, Vite and the
 * compiler for the mutation tool, a Chrome of the test's own for the tools
 * that drive one, a copy of a working tree; some of it waited for on
 * purpose, a Chrome slow to start. Up to four seconds alone, and up to
 * thirteen when three checks run at once, as they do when agents commit
 * together, where every program waits its turn to start. A tool is what it
 * does run as a program: none of it can be left out. And a tool that does
 * not end, where it should, is waited for five seconds before it is said to
 * be still running, which the five a test is given by default would cut
 * short, saying only that the test ran out of its time.
 */
const PROGRAMS = 30_000;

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

/** Files a sweep moves: one more than the history needs, in one commit, to read it as a sweep. */
const SWEPT = Array.from({ length: SWEEP + 1 }, (_, at) => `f${at}`);
/** How a file the sweep moves, so many folders deeper than the root of its box, imports what stands there. */
const importOfBase = (deeper: number) => `import { base } from "${deeper === 0 ? "./" : "../".repeat(deeper)}base";`;

/**
 * A repository of its own whose source is moved as the folder sweeps moved
 * theirs: the files of a box written beside what they need at its root, the
 * first of them edited, then moved a folder deeper in one commit, the file
 * that needs the first following them; and a folder deeper again, staged,
 * in the tree a commit is about to make. Each move rewrites a file's import
 * and nothing else, as the sweeps rewrote theirs, so that git sees it moved
 * only by how much of it stayed the same, two parts in three, as alike as
 * the least alike of the sweeps' files, and not by its being the same to
 * the byte, which 153 of their 190 were not. With it, the commit that moved
 * them first, as the history names a commit, and that tree.
 */
function repositorySwept(dir: string) {
  const repo = join(dir, "repo");
  const git = (...args: string[]) => execFileSync("git", args, { cwd: repo, env: withoutGit(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const write = (file: string, text: string) => {
    mkdirSync(dirname(join(repo, file)), { recursive: true });
    writeFileSync(join(repo, file), text);
  };
  const needing = (folder: string) => write("src/main.ts", `import { f0 } from "./${folder}/f0";\nexport const main = f0;\n`);
  /** Every file of the sweep moved by git from `from`, so many folders deeper than the root of the box, into `to`, a folder deeper, and its import rewritten to follow it. */
  const sweep = (from: string, to: string, deeper: number) => {
    mkdirSync(join(repo, "src", to));
    git("mv", ...SWEPT.map((name) => `src/${from}/${name}.ts`), `src/${to}`);
    for (const name of SWEPT) {
      const file = join(repo, "src", to, `${name}.ts`);
      writeFileSync(file, readFileSync(file, "utf8").replace(importOfBase(deeper), importOfBase(deeper + 1)));
    }
    needing(to);
  };
  mkdirSync(repo);
  git("init", "-q", "-b", "main");
  for (const [name, value] of [["user.name", "Tools"], ["user.email", "tools@example.invalid"], ["commit.gpgsign", "false"]] as const) git("config", name, value);
  write("src/box/base.ts", "export const base = 1;\n");
  for (const name of SWEPT) write(`src/box/${name}.ts`, `${importOfBase(0)}\n\n/** ${name}: one of the files a sweep moves. */\nexport const ${name} = base + 1;\n`);
  needing("box");
  git("add", "-A");
  git("commit", "-q", "-m", "written");
  write("src/box/f0.ts", readFileSync(join(repo, "src/box/f0.ts"), "utf8").replace("base + 1", "base + 2"));
  git("commit", "-q", "-am", "edited");
  sweep("box", "box/swept", 0);
  git("commit", "-q", "-am", "moved");
  const moved = git("rev-parse", "HEAD").slice(0, 7);
  sweep("box/swept", "box/swept/again", 1);
  git("add", "-A");
  return { repo, moved, tree: git("write-tree").trim() };
}

/** The files under a folder, by their paths from it, node_modules left out. */
const filesUnder = (dir: string) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
    .filter((file) => !file.startsWith("node_modules"))
    .sort();

/**
 * A node of its own, run with the arguments given, in the folder given or
 * here: the first line it says, once said, what it has said and complained
 * of, and how it ends, once its output is all in.
 */
function running(args: string[], env: NodeJS.ProcessEnv = withoutGit(), cwd?: string) {
  const child = spawn(process.execPath, args, { env, cwd, stdio: ["pipe", "pipe", "pipe"] });
  const heard = { said: "", complained: "" };
  child.stderr.on("data", (chunk) => (heard.complained += chunk));
  const ended = new Promise<number | null>((resolve) => child.once("close", (code) => resolve(code)));
  const firstLine = new Promise<string>((resolve, reject) => {
    child.stdout.on("data", (chunk) => {
      heard.said += chunk;
      if (heard.said.includes("\n")) resolve(heard.said.slice(0, heard.said.indexOf("\n")));
    });
    void ended.then(() => reject(new Error(`It ended before saying a line: ${heard.complained}`)));
  });
  // Not every run is waited on for its first line, and one that says none must not count as an error no one caught.
  firstLine.catch(() => {});
  return { child, firstLine, ended, heard };
}

/** A node of its own running a script, with the arguments given. */
const runningScript = (script: string, args: string[], env?: NodeJS.ProcessEnv) => running(["--input-type=module", "-e", script, ...args], env);

/** Waits until something is so, looking every few milliseconds, or fails saying what it waited for. */
async function until(what: string, isSo: () => boolean, ms = 10_000) {
  const end = Date.now() + ms;
  while (!isSo()) {
    if (Date.now() > end) throw new Error(`Not so after ${ms} ms: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

/**
 * A Chrome of the tests' own, started as Chrome is, so that what the tools do
 * with one can be seen without one: it answers the DevTools protocol on a
 * socket of its own, as Chrome does, `FAKE_CHROME_LATE` ms after it starts
 * if that is given, and closes when it is asked to, or when it is sent a
 * signal, as Chrome does. What it is asked and sent is written down in
 * `FAKE_CHROME_LOG`, a line each, and what `FAKE_CHROME_TELL` is asked with
 * on the line after it. It never answers `FAKE_CHROME_SILENT`, and
 * answers `FAKE_CHROME_HOLD` only once it is asked to close, last of all,
 * before it closes its socket and goes; with `FAKE_CHROME=unreachable` it
 * says its socket is where there is none; and with `FAKE_CHROME_HELPER` it
 * starts a helper that outlives it holding on to its stderr, as Chrome's
 * crash handler has been seen to. A test that fails may leave either
 * running: each goes by itself in time.
 */
const FAKE_CHROME = String.raw`
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { appendFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
const note = (line) => appendFileSync(process.env.FAKE_CHROME_LOG, line + "\n");
const profile = process.argv.find((arg) => arg.startsWith("--user-data-dir=")).slice("--user-data-dir=".length);
const listening = (port) => writeFileSync(join(profile, "DevToolsActivePort"), port + "\n/devtools/browser/fake\n");
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => (note(signal), process.exit(0)));
setTimeout(() => process.exit(9), 30000);
note("started " + process.pid);
if (process.env.FAKE_CHROME_HELPER) note("helper " + spawn("sleep", ["30"], { detached: true, stdio: ["ignore", "ignore", "inherit"] }).pid);
const ANSWERS = { "Target.getTargets": { targetInfos: [{ type: "page", targetId: "tab" }] }, "Target.attachToTarget": { sessionId: "tab" }, "Runtime.evaluate": { result: { type: "undefined" } } };
const server = createServer();
server.on("upgrade", (request, socket) => {
  const accept = createHash("sha1").update(request.headers["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + accept + "\r\n\r\n");
  socket.on("error", () => {});
  const send = (message) => {
    const data = Buffer.from(JSON.stringify(message));
    socket.write(Buffer.concat([Buffer.from(data.length < 126 ? [0x81, data.length] : [0x81, 126, data.length >> 8, data.length & 255]), data]));
  };
  const answer = ({ id, method, sessionId }) => send({ id, result: ANSWERS[method] ?? {}, ...(sessionId && { sessionId }) });
  const kept = [];
  let unread = Buffer.alloc(0);
  // Each frame a client sends is masked; none sent here is longer than 64 KB.
  socket.on("data", (chunk) => {
    unread = Buffer.concat([unread, chunk]);
    for (;;) {
      const at = (unread[1] & 127) === 126 ? 4 : 2;
      if (unread.length < at + 4) return;
      const length = at === 4 ? unread.readUInt16BE(2) : unread[1] & 127;
      if (unread.length < at + 4 + length) return;
      const mask = unread.subarray(at, at + 4);
      const text = Buffer.from(unread.subarray(at + 4, at + 4 + length).map((byte, i) => byte ^ mask[i % 4])).toString();
      const opcode = unread[0] & 15;
      unread = unread.subarray(at + 4 + length);
      if (opcode === 8) return void socket.end();
      if (opcode !== 1) continue;
      const asked = JSON.parse(text);
      note(asked.method);
      if (asked.method === process.env.FAKE_CHROME_TELL) note(JSON.stringify(asked.params));
      if (asked.method === process.env.FAKE_CHROME_SILENT) continue;
      if (asked.method === process.env.FAKE_CHROME_HOLD) kept.push(asked);
      else if (asked.method !== "Browser.close") answer(asked);
      else {
        for (const one of kept) answer(one);
        answer(asked);
        socket.end();
        setTimeout(() => process.exit(0), 100);
      }
    }
  });
});
server.listen(0, "127.0.0.1", () => {
  if (process.env.FAKE_CHROME === "unreachable") return listening(1);
  setTimeout(() => listening(server.address().port), Number(process.env.FAKE_CHROME_LATE ?? 0));
});
`;

/** How a Chrome came to an end: asked to close, over the protocol, or sent a signal. A Chrome killed outright cannot write that down: the tools say it. */
const isAnEnd = (line: string) => line === "Browser.close" || line.startsWith("SIG");

/**
 * The fake Chrome, set up in a folder of a test's own: the environment a tool
 * is run in to start it, with a temporary folder of its own; what Chrome was
 * asked and sent since the last run; what was left in the temporary folder;
 * and every fake Chrome started, stopped, for a test that failed halfway.
 */
function fakeChromeIn(dir: string) {
  const temporary = join(dir, "tmp");
  mkdirSync(temporary);
  writeFileSync(join(dir, "fake-chrome.mjs"), FAKE_CHROME);
  const program = join(dir, "chrome");
  writeFileSync(program, `#!/bin/sh\nexec "${process.execPath}" "${join(dir, "fake-chrome.mjs")}" "$@"\n`, { mode: 0o755 });
  let runs = 0;
  let log = "";
  const lines = (file: string) => (existsSync(file) ? readFileSync(file, "utf8").trim().split("\n") : []);
  return {
    /** The environment of a new run, its Chrome writing what it is asked in a log of its own. */
    env(more: Record<string, string> = {}): NodeJS.ProcessEnv {
      runs += 1;
      log = join(dir, `chrome-${runs}.log`);
      return { ...withoutGit(), CHROME: program, TMPDIR: temporary, FAKE_CHROME_LOG: log, ...more };
    },
    chromeWas: () => lines(log),
    leftBehind: () => readdirSync(temporary),
    stopAll() {
      const logs = readdirSync(dir).filter((name) => /^chrome-\d+\.log$/.test(name));
      for (const line of logs.flatMap((name) => lines(join(dir, name)))) {
        const pid = Number(/^(?:started|helper) (\d+)$/.exec(line)?.[1]);
        try {
          if (pid) process.kill(pid, "SIGKILL");
        } catch {}
      }
    },
  };
}

/**
 * Starts Chrome as the tools do, and uses it as it is told to, saying what
 * came of it: an error no one catches, thrown or refused; a command, and what
 * it was answered, with the time limit given, alone or once it has said it is
 * in use, waiting then until it is stopped; or ending the process while
 * Chrome is open.
 */
const USE_CHROME = `
import { pathToFileURL } from "node:url";
const { headlessChrome } = await import(pathToFileURL(process.argv[1]).href);
const [how, within] = process.argv.slice(2);
const forever = () => new Promise(() => {});
const later = (does) => setTimeout(does, 20);
const uses = {
  throws: async () => { later(() => { throw new Error("thrown, and no one caught it"); }); await forever(); },
  refuses: async () => { later(() => void Promise.reject(new Error("refused, and no one caught it"))); await forever(); },
  exits: async (page) => { await page.send("Page.enable"); process.exit(5); },
  asks: (page) => page.send("Runtime.evaluate", { expression: "1" }).then(() => "answered", (error) => error.message),
  asksAndWaits: async (page) => {
    process.stdout.write("in use\\n");
    process.stdout.write((await uses.asks(page)) + "\\n");
    await forever();
  },
};
// It ends as the tools do, with nothing left to do, rather than with process.exit, which would not wait for anything still holding it.
await headlessChrome(uses[how], within ? { answerWithin: Number(within) } : undefined).then(
  (said) => { process.stdout.write(String(said ?? "") + "\\n"); },
  (error) => { process.stderr.write(error.message); process.exitCode = 1; },
);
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

  // An error no one caught ends node at once, and a tool piped into `head` meets one as soon as head has read enough.
  it("close Chrome by asking it, and take its profile away, when they end on an error no one caught", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-chrome-"));
    const chrome = fakeChromeIn(dir);
    try {
      for (const [how, error] of [["throws", "thrown, and no one caught it"], ["refuses", "refused, and no one caught it"]] as const) {
        const run = runningScript(USE_CHROME, [HEADLESS_CHROME, how], chrome.env());
        const status = await run.ended;
        expect({ how, status, said: run.heard.complained, ended: chrome.chromeWas().filter(isAnEnd), left: chrome.leftBehind() }).toEqual({ how, status: 1, said: expect.stringContaining(error), ended: ["Browser.close"], left: [] });
        expect(run.heard.complained).not.toContain("killed");
      }
    } finally {
      chrome.stopAll();
      rmSync(dir, { recursive: true, force: true });
    }
  }, PROGRAMS);

  it("close Chrome by asking it when they are stopped, even while it is still starting, and go no further", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-chrome-"));
    const chrome = fakeChromeIn(dir);
    const used = ["Target.getTargets", "Target.attachToTarget", "Runtime.evaluate"];
    const runs: { signal: NodeJS.Signals; status: number; when: string; chrome: Record<string, string>; said: string; asked: string[] }[] = [
      { signal: "SIGTERM", status: 143, when: "while Chrome starts", chrome: { FAKE_CHROME_LATE: "400" }, said: "", asked: ["Browser.close"] },
      { signal: "SIGHUP", status: 129, when: "while Chrome starts", chrome: { FAKE_CHROME_LATE: "400" }, said: "", asked: ["Browser.close"] },
      { signal: "SIGINT", status: 130, when: "while a command waits for an answer that comes after", chrome: { FAKE_CHROME_HOLD: "Runtime.evaluate" }, said: "in use\n", asked: [...used, "Browser.close"] },
      { signal: "SIGINT", status: 130, when: "while a command waits for an answer that never comes", chrome: { FAKE_CHROME_SILENT: "Runtime.evaluate" }, said: "in use\n", asked: [...used, "Browser.close"] },
    ];
    try {
      for (const { signal, status, when, chrome: how, said, asked } of runs) {
        const run = runningScript(USE_CHROME, [HEADLESS_CHROME, "asksAndWaits"], chrome.env(how));
        if (said) await until("a command waiting", () => chrome.chromeWas().includes("Runtime.evaluate"));
        else await until("Chrome started", () => chrome.chromeWas().some((line) => line.startsWith("started")));
        run.child.kill(signal);
        const ended = await run.ended;
        const was = chrome.chromeWas().filter((line) => !line.startsWith("started"));
        expect({ when, status: ended, said: run.heard.said, asked: was, left: chrome.leftBehind() }).toEqual({ when, status, said, asked, left: [] });
        expect(run.heard.complained).not.toContain("killed");
      }
    } finally {
      chrome.stopAll();
      rmSync(dir, { recursive: true, force: true });
    }
  }, PROGRAMS);

  it("tell Chrome to stop, and take its profile away, when it cannot be asked: its socket out of reach, or the process ended while it is open", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-chrome-"));
    const chrome = fakeChromeIn(dir);
    try {
      const unreachable = runningScript(START_CHROME, [HEADLESS_CHROME], chrome.env({ FAKE_CHROME: "unreachable" }));
      expect({ status: await unreachable.ended, said: unreachable.heard.complained, ended: chrome.chromeWas().filter(isAnEnd), left: chrome.leftBehind() }).toEqual({ status: 1, said: expect.stringContaining("could not be reached"), ended: ["SIGTERM"], left: [] });
      const exits = runningScript(USE_CHROME, [HEADLESS_CHROME, "exits"], chrome.env());
      expect({ status: await exits.ended, said: exits.heard.complained, ended: chrome.chromeWas().filter(isAnEnd), left: chrome.leftBehind() }).toEqual({ status: 5, said: expect.stringContaining("told to stop"), ended: ["SIGTERM"], left: [] });
      expect(unreachable.heard.complained + exits.heard.complained).not.toContain("killed");
    } finally {
      chrome.stopAll();
      rmSync(dir, { recursive: true, force: true });
    }
  }, PROGRAMS);

  // A page that never answers, or a promise in it that never settles, would otherwise hold the tool, and Chrome with it, for ever.
  it("refuse a command Chrome does not answer in time, and close it by asking all the same", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-chrome-"));
    const chrome = fakeChromeIn(dir);
    try {
      const run = runningScript(USE_CHROME, [HEADLESS_CHROME, "asks", "300"], chrome.env({ FAKE_CHROME_SILENT: "Runtime.evaluate" }));
      expect({ status: await run.ended, said: run.heard.said, ended: chrome.chromeWas().filter(isAnEnd), left: chrome.leftBehind() }).toEqual({ status: 0, said: "Runtime.evaluate: Chrome did not answer in 0.3 s\n", ended: ["Browser.close"], left: [] });
    } finally {
      chrome.stopAll();
      rmSync(dir, { recursive: true, force: true });
    }
  }, PROGRAMS);

  // Chrome's crash handler has been seen to outlive it by minutes, holding on to the pipe Chrome said things on, and the tool with it.
  it("end once Chrome has gone, though a helper of Chrome's still holds on to what it said", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-chrome-"));
    const chrome = fakeChromeIn(dir);
    try {
      const run = runningScript(USE_CHROME, [HEADLESS_CHROME, "asks"], chrome.env({ FAKE_CHROME_HELPER: "yes" }));
      const status = await Promise.race([run.ended, new Promise((resolve) => setTimeout(() => resolve("still running 5 s later"), 5_000))]);
      expect({ status, said: run.heard.said, ended: chrome.chromeWas().filter(isAnEnd), left: chrome.leftBehind() }).toEqual({ status: 0, said: "answered\n", ended: ["Browser.close"], left: [] });
    } finally {
      chrome.stopAll();
      rmSync(dir, { recursive: true, force: true });
    }
  }, PROGRAMS);

  it("go on, and close Chrome by asking it, when what they say is no longer read", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-chrome-"));
    const chrome = fakeChromeIn(dir);
    try {
      const steps = join(dir, "steps.json");
      writeFileSync(steps, JSON.stringify([{ do: "go", url: "/", ms: 0 }, { do: "wait", ms: 50 }, { do: "eval", js: "1" }, { do: "wait", ms: 50 }, { do: "eval", js: "2" }]));
      const run = running([join(TOOLS, "look.mjs"), steps], chrome.env());
      expect(await run.firstLine).toMatch(/^go /);
      run.child.stdout.destroy();
      const status = await run.ended;
      const asked = chrome.chromeWas().filter((line) => line === "Runtime.evaluate" || isAnEnd(line));
      expect({ status, complained: run.heard.complained, asked, left: chrome.leftBehind() }).toEqual({ status: 0, complained: "", asked: ["Runtime.evaluate", "Runtime.evaluate", "Browser.close"], left: [] });
    } finally {
      chrome.stopAll();
      rmSync(dir, { recursive: true, force: true });
    }
  }, PROGRAMS);

  it("photograph the projects on a light screen unless told dark, not on whichever screen Chrome would have", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-chrome-"));
    const chrome = fakeChromeIn(dir);
    try {
      const askedFor: string[][] = [];
      for (const theme of [{}, { THEME: "dark" }] as Record<string, string>[]) {
        const run = running([join(TOOLS, "shoot-projects.mjs"), "letters"], chrome.env({ FAKE_CHROME_TELL: "Emulation.setEmulatedMedia", ...theme }), dir);
        expect(await run.ended).toBe(0);
        askedFor.push(chrome.chromeWas().filter((line) => line.startsWith("{")));
      }
      const screen = (value: string) => JSON.stringify({ features: [{ name: "prefers-color-scheme", value }] });
      expect(askedFor).toEqual([[screen("light")], [screen("dark")]]);
    } finally {
      chrome.stopAll();
      rmSync(dir, { recursive: true, force: true });
    }
  }, PROGRAMS);

  it("copy the working tree as git add -A would commit it, outside the checkout and with its node_modules, and take the copy away after, leaving the checkout as it was", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-copy-"));
    try {
      const { repo, git } = repositoryWithWork(dir);
      const status = git("status", "--porcelain");
      let copied = "";
      const seen = await (await inACopyOf())(repo, async (copy) => {
        // Where the copy really is: the temporary folder is reached through a link on a Mac, /var to /private/var, and the checkout's path is already resolved.
        copied = realpathSync(copy);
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

  // The mutation tool took the first word that is not a flag for the commit to count from, --help among them, and its help was a run of minutes over the last commit.
  it("answer the mutation tool's help, or what is wrong with its command line, at once, breaking nothing", async () => {
    const help = running([join(TOOLS, "mutate.mjs"), "--help"], withoutGit(), ROOT);
    expect(await help.ended).toBe(0);
    expect(help.heard.said).toMatch(/^Usage:\n {2}node tools\/mutate\.mjs \[sha\] \[--only <files>\] \[--most <n>\] \[--within <minutes>\]\n/);
    const wrong = running([join(TOOLS, "mutate.mjs"), "--most", "lots"], withoutGit(), ROOT);
    expect(await wrong.ended).toBe(2);
    expect({ said: wrong.heard.said, complained: wrong.heard.complained.split("\n")[0] }).toEqual({ said: "", complained: "--most needs a whole number of changes, one or more, not lots." });
  }, PROGRAMS);

  // A word that is no commit was taken for one all the same, and the last commit's lines broken in place of those asked for: --only a.ts b.ts broke neither, and said nothing of it.
  it("refuse a word that names no commit, at once, rather than break the last commit's lines, and say how files to break are named", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-mutate-"));
    try {
      const { repo, git } = repositoryWithWork(dir);
      git("commit", "-q", "-am", "second");
      for (const [args, problem] of [
        [["--only", "a.ts", "b.ts"], "There is no commit b.ts to count the changes from: to break files alone, name them after --only, comma-separated, as --only a.ts,b.ts."],
        [["main~5"], "There is no commit main~5 to count the changes from."],
      ] as const) {
        const run = running([join(TOOLS, "mutate.mjs"), ...args], withoutGit(), repo);
        expect({ args, ended: await run.ended, said: run.heard.said, complained: run.heard.complained.split("\n")[0] }).toEqual({ args, ended: 2, said: "", complained: problem });
      }
      // A word that names a commit is taken; and, as the deploy may hand it, so is a whole name the clone does not hold, the last commit's lines broken in its place, as the report says. A file whose lines did not change is broken nowhere, so no test is started.
      for (const [word, said] of [
        ["main~1", ["### Broken on purpose: the lines main~1..HEAD changed in `nothing.ts`", ""]],
        [
          "3f3f2b8c9d0e1f2a3b4c5d6e7f8091a2b3c4d5e6",
          ["### Broken on purpose: the lines HEAD~1..HEAD changed in `nothing.ts`", "", "The commit the lines were to be counted from, `3f3f2b8`, is not in this clone, as one a push wrote over is not: these are the last commit's lines.", ""],
        ],
      ] as const) {
        const run = running([join(TOOLS, "mutate.mjs"), word, "--only", "nothing.ts"], withoutGit(), repo);
        expect({ word, ended: await run.ended, said: run.heard.said.split("\n").slice(0, said.length), complained: run.heard.complained }).toEqual({ word, ended: 0, said, complained: "" });
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, PROGRAMS);

  // No test ran the tool past its command line, so what it hands the plan and the report, and what it makes of their answers, could part from them unseen: a name changed in the plan alone ended the tool on an error.
  it("break the lines asked for one small change at a time, in a copy, and say in markdown which no test caught, leaving the checkout as it was", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-mutate-"));
    try {
      const { repo, git } = repositoryWithWork(dir);
      // A file git knows, changed, and one it does not know yet, every line of it new.
      const kept = "export const same = (a: number, b: number) => a === b || b === 0;\n";
      const added = "export const yes = true;\n";
      writeFileSync(join(repo, "src/kept.ts"), kept);
      writeFileSync(join(repo, "src/new.ts"), added);
      // A vitest of the test's own, which passes whatever it is handed, so that no change is caught, and writes down the file it is handed and the source as it finds it.
      const seen = join(dir, "seen.txt");
      writeFileSync(join(repo, "node_modules/.bin/vitest"), `#!/bin/sh\n{ echo "$2"; cat src/kept.ts src/new.ts; } >> "${seen}"\nexit 0\n`, { mode: 0o755 });
      const status = git("status", "--porcelain");
      const run = running([join(TOOLS, "mutate.mjs"), "--only", "kept.ts,new.ts,nothing.ts", "--most", "2"], withoutGit(), repo);
      expect({ ended: await run.ended, complained: run.heard.complained }).toEqual({ ended: 0, complained: "" });
      expect(run.heard.said.split("\n")).toEqual([
        "### Broken on purpose: the lines not committed yet changed in `kept.ts`, `new.ts` and `nothing.ts`",
        "",
        "`nothing.ts` named no file of the source whose lines changed, tests aside.",
        "",
        "Those lines offer 4 small changes in 2 files; 2 were made, shared out among them, and `--most 4` makes every one.",
        "",
        "0 of 2 small changes to those lines made a test fail. These did not:",
        "",
        "| file | line | change | |",
        "| --- | ---: | --- | --- |",
        "| `src/kept.ts` | 1 | `===` → `!==` | no test failed |",
        "| `src/new.ts` | 1 | `true` → `false` | no test failed |",
        "",
      ]);
      // One change at a time, the file broken before it put back as it was.
      const handed = `src/kept.ts\n${kept.replace("===", "!==")}${added}src/new.ts\n${kept}${added.replace("true", "false")}`;
      expect(readFileSync(seen, "utf8")).toBe(handed);
      // Given fewer minutes than a run of the tests may take, it begins none, and its report says so.
      const hurried = running([join(TOOLS, "mutate.mjs"), "--only", "kept.ts,new.ts", "--most", "2", "--within", "1"], withoutGit(), repo);
      expect({ ended: await hurried.ended, complained: hurried.heard.complained }).toEqual({ ended: 0, complained: "" });
      expect(hurried.heard.said.split("\n")).toEqual([
        "### Broken on purpose: the lines not committed yet changed in `kept.ts` and `new.ts`",
        "",
        "Those lines offer 4 small changes in 2 files; 2 were to be made, shared out among them, and `--most 4` makes every one.",
        "",
        "2 of the 2 small changes to be made were left unmade, for want of time: what `--within` gave left too little for another run of the tests, which may take 3 minutes.",
        "",
      ]);
      expect(readFileSync(seen, "utf8"), "the tests, never started").toBe(handed);
      // Given more minutes than a run may take, it makes them all, as it does given none.
      const timely = running([join(TOOLS, "mutate.mjs"), "--only", "kept.ts,new.ts,nothing.ts", "--most", "2", "--within", "4"], withoutGit(), repo);
      expect({ ended: await timely.ended, said: timely.heard.said, seen: readFileSync(seen, "utf8") }).toEqual({ ended: 0, said: run.heard.said, seen: `${handed}${handed}` });
      expect(readFileSync(join(repo, "src/kept.ts"), "utf8")).toBe(kept);
      expect(git("status", "--porcelain")).toBe(status);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, PROGRAMS);

  // The folder sweeps were proved by the history keeping each file's number through its move, which only git's following of renames gives it, and, where the move rewrote a file's imports, only its following of a file by how much of it stayed the same: read without the one, each file moved was one taken away and another written, 190 of each; read following only a file the same to the byte, 153 of each; and no check said so.
  it("write the history so that a file git sees moved, its import rewritten by the move, in the commits, in the tree a commit is about to make and in the files as they are, keeps its number and its past, and a move of more than thirty files at once, a sweep, adds nothing to how often it changed", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-history-"));
    try {
      const { repo, moved, tree } = repositorySwept(dir);
      const ways = [
        // As the check before a commit runs it, in a folder holding the code that reads the source, the repository handed to it as GIT_DIR.
        { as: "as the check before a commit runs it", asked: ["--with-tree", tree], env: { ...withoutGit(), GIT_DIR: join(repo, ".git") }, cwd: ROOT },
        // As the hook after an edit runs it, in the folder whose files it reads: the notes an agent is told between commits.
        { as: "as the hook after an edit runs it", asked: ["--with-working-tree"], env: withoutGit(), cwd: repo },
      ];
      const swept = (name: string) => `box/swept/again/${name}.ts`;
      const upTo = `in the history to ${moved} and what is not committed yet.`;
      for (const [at, { as, asked, env, cwd }] of ways.entries()) {
        const [history, notes] = [join(dir, `history-${at}.json`), join(dir, `notes-${at}.json`)];
        const ran = running([join(TOOLS, "architecture-history.mjs"), "--out", history, "--notes", notes, ...asked], env, cwd);
        expect({ as, ended: await ran.ended, complained: ran.heard.complained }).toEqual({ as, ended: 0, complained: "" });
        const read = readHistory(readFileSync(history, "utf8"));
        expect(read.history.commits.map(({ subject }) => subject), as).toEqual(["written", "edited", "moved", "not committed yet"]);
        // Every file lives from the first commit to the last, where it stands now: none taken away, and none written since.
        expect(read.lives.map(({ path }) => path).sort(), as).toEqual(["box/base.ts", "main.ts", ...SWEPT.map(swept)].sort());
        expect(read.lives.filter(({ born, went }) => born !== 0 || went !== undefined), as).toEqual([]);
        expect(read.lives.find(({ path }) => path === swept("f0"))?.changed, `${as}: edited, then moved twice`).toEqual([1, 2, 3]);
        const told = JSON.parse(readFileSync(notes, "utf8")) as Record<string, string>;
        expect(told[swept("f0")], as).toContain(`${swept("f0")} changed 1 time since it was written, not counting 2 sweeps of more than ${SWEEP} files at once, ${upTo}`);
        expect(told[swept("f1")], as).toContain(`${swept("f1")} changed 0 times since it was written, not counting 2 sweeps of more than ${SWEEP} files at once, ${upTo}`);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, PROGRAMS);

  // A run of the mutation tool stopped halfway could leave, in the source, a change made on purpose that no test catches: node, stopped by a signal, runs nothing on its way out.
  it("take the copy of the working tree away when they end, by exiting or stopped by SIGINT, SIGTERM or SIGHUP", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tools-copy-"));
    try {
      const { repo } = repositoryWithWork(dir);
      for (const [how, status] of [["SIGINT", 130], ["SIGTERM", 143], ["SIGHUP", 129], ["exit", 7]] as const) {
        const { child, firstLine, ended } = runningScript(WAIT_IN_A_COPY, [IN_A_COPY, repo]);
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
