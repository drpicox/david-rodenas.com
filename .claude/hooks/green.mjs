import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

/**
 * How long each step may take, in seconds, before it counts as red. Together
 * they stay inside the five minutes a hook is given: a hook given up on lets
 * the commit through, so a check out of time has to say so itself.
 */
const LIMITS = { typecheck: 90, history: 60, tests: 180 };
/** A step's output without the colours a terminal would show it in. */
const plain = (text) => text.replace(/\x1b\[[0-9;]*m/g, "");
/** The first lines of an output that say what went wrong — a stack's frames never do — or else its last lines. */
const linesOf = (text, saying, count) =>
  text
    .split("\n")
    .filter((line) => saying.test(line) && !/^\s+at /.test(line))
    .slice(0, count)
    .join("\n") || text.trim().split("\n").slice(-count).join("\n");

/** Why something could not be done, in the words of what refused: git says it after the command it failed, and a stack's frames never do. */
const whyOf = (error) =>
  (error instanceof Error ? error.message : String(error))
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("at "))
    .slice(0, 4)
    .join("\n");

/** The groups of the steps under way. */
const underway = new Set();
let watching = false;

/**
 * Steps that end with the check, if the check is ended first: Claude Code
 * stops a hook out of its time, and so may a person, and a step in a group of
 * its own would never hear of it — the tests would run on with no limit at
 * all. Watched for from the first step on, and only then.
 */
function endingWithTheCheck(group) {
  underway.add(group);
  if (watching) return;
  watching = true;
  const stopAll = () => {
    for (const each of underway) {
      try {
        process.kill(-each, "SIGKILL");
      } catch {}
    }
  };
  process.once("exit", stopAll);
  for (const [signal, code] of [["SIGTERM", 143], ["SIGINT", 130], ["SIGHUP", 129]]) process.once(signal, () => process.exit(code));
}

/**
 * One step of the check, as a group of processes of its own, so that a step
 * out of time is stopped whole — the workers of the tests with it — and the
 * check goes on to say so. Never rejects: what went wrong is in what it gives.
 */
function step(root, command, args, seconds, env = process.env) {
  return new Promise((done) => {
    let output = "";
    let late = false;
    let timer;
    const child = spawn(command, args, { cwd: root, env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    if (child.pid) endingWithTheCheck(child.pid);
    // A step stopped for its time may leave workers behind it, until they are killed: its group is ended with the check.
    const end = (result) => {
      clearTimeout(timer);
      if (!late) underway.delete(child.pid);
      done(result);
    };
    const stop = (signal) => {
      try {
        process.kill(-child.pid, signal);
      } catch {}
    };
    timer = setTimeout(() => {
      late = true;
      stop("SIGTERM");
      setTimeout(() => stop("SIGKILL"), 5_000).unref();
    }, seconds * 1_000);
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    // A command that cannot start says so with an error, and may close after it: the promise keeps the first.
    child.once("error", (error) => end({ ok: false, late, output: error.message }));
    child.once("close", (status) => end({ ok: status === 0 && !late, late, output: plain(output) }));
  });
}

/** A file written whole: under a name of this run's first, then put in the old one's place, so a check running beside this one never reads half of it. */
function writeWhole(file, text) {
  const part = `${file}.${process.pid}.part`;
  try {
    writeFileSync(part, text);
    renameSync(part, file);
  } finally {
    rmSync(part, { force: true });
  }
}

/**
 * The state of the files: the tree `git add -A` would commit, everything not
 * ignored in it, hashed by git through an index of its own — a copy of the
 * real one, so only what changed is read again — and the real index left as
 * it was. Git reads the files and leaves a folder that is another checkout
 * alone, where reading every untracked path as a file once crashed the check.
 * What git cannot add — a repository inside with no commit yet — it says why,
 * and the check passes that on.
 */
function stateOf(root, gitPath, run) {
  const [real, index] = [gitPath("index"), gitPath(`claude-index.${run}`)];
  try {
    if (existsSync(real)) copyFileSync(real, index);
    const env = { ...process.env, GIT_INDEX_FILE: index };
    execFileSync("git", ["add", "-A"], { cwd: root, env, stdio: ["ignore", "ignore", "pipe"] });
    return execFileSync("git", ["write-tree"], { cwd: root, env, encoding: "utf8" }).trim();
  } finally {
    rmSync(index, { force: true });
  }
}

/** What the step that writes the history left red: the history, which keeps the tests from running, or only the notes written after it. */
function historyRedOf(written, historyWritten) {
  if (written.ok) return "";
  if (!historyWritten && written.late) return `The history did not finish in ${LIMITS.history} s, so the tests did not run: it counts as red.`;
  if (!historyWritten) return `The history could not be written, so the tests did not run (node tools/architecture-history.mjs --out <file> --with-working-tree says why):\n${linesOf(written.output, /error/i, 6)}`;
  if (written.late) return `The history was written, but the notes the hook after an edit reads did not finish in ${LIMITS.history} s: they count as red.`;
  return `The history was written, but the notes the hook after an edit reads could not be (node tools/architecture-history.mjs --out <file> --notes <file> --with-working-tree says why):\n${linesOf(written.output, /error|could not/i, 6)}`;
}

/**
 * The type check and the history at once, then the tests, which read the
 * history: what is red, in a few lines each, or nothing. The history is the
 * one the deploy will write once what is not committed yet is: every commit,
 * and the working tree as one more, written into .git and never into what is
 * committed, under a name of this run's while the tests read it, and then in
 * the place of the last. A history from before a file moved does not know its
 * new path, and cannot see what it changes with. Beside it, the notes the hook
 * after an edit reads. A history that could not be written is red: the tests
 * would read an old one and judge by it. Notes that could not be written are
 * red too, on their own: the history is written before them, whole, so the
 * tests still run.
 */
async function redOfChecks(root, gitPath, run) {
  const bin = (name) => join(root, "node_modules", ".bin", name);
  const history = gitPath(`claude-history.${run}.json`);
  try {
    const [typecheck, written] = await Promise.all([
      step(root, bin("tsc"), ["-b", "--noEmit"], LIMITS.typecheck),
      step(root, process.execPath, ["tools/architecture-history.mjs", "--out", history, "--notes", gitPath("claude-notes.json"), "--with-working-tree"], LIMITS.history),
    ]);
    const historyWritten = existsSync(history);
    const tests = historyWritten ? await step(root, bin("vitest"), ["run", "--silent"], LIMITS.tests, { ...process.env, ARCHITECTURE_HISTORY: history }) : null;
    if (historyWritten) renameSync(history, gitPath("claude-history.json"));
    return (
      [
        typecheck.ok ? "" : typecheck.late ? `The type check did not finish in ${LIMITS.typecheck} s, and counts as red.` : `The type check is red:\n${typecheck.output.trim().split("\n").slice(0, 8).join("\n")}`,
        historyRedOf(written, historyWritten),
        !tests || tests.ok ? "" : tests.late ? `The tests did not finish in ${LIMITS.tests} s, and count as red.` : `The tests are red:\n${linesOf(tests.output, /×|FAIL|held, /, 12)}`,
      ]
        .filter(Boolean)
        .join("\n\n") || null
    );
  } finally {
    rmSync(history, { force: true });
  }
}

/**
 * Whether the source, as it stands in the working tree, passes the type check
 * and the tests, the history's checks read against the history as it now is:
 * nothing when it does, and what is red when it does not. A state of the files
 * once found green is remembered inside .git, so asking again of the same
 * state costs nothing — the hook before a commit and the one before the end of
 * a turn ask the same question, often of the same files. A check that cannot
 * be made at all is red too, with why: a check that fails must never be one
 * that lets the commit through.
 */
export async function redOf(root) {
  try {
    const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 });
    const gitPath = (name) => resolve(root, git("rev-parse", "--git-path", name).trim());
    const run = `${process.pid}-${Date.now()}`;
    const state = stateOf(root, gitPath, run);
    const green = gitPath("claude-green");
    if (existsSync(green) && readFileSync(green, "utf8") === state) return { state, red: null };
    const red = await redOfChecks(root, gitPath, run);
    if (red) rmSync(green, { force: true });
    else writeWhole(green, state);
    return { state, red };
  } catch (error) {
    return { state: null, red: `The check could not be made, and counts as red: ${whyOf(error)}` };
  }
}
