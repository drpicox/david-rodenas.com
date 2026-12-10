import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, realpathSync, renameSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkPlanOf } from "../../src/features/architecture/checkPlanOf.ts";
import { greenTreesOf } from "../../src/features/architecture/greenTreesOf.ts";
import { jsonOf, textOf, writeWhole } from "./files.mjs";
import { gitIn, whyOf, withoutGit } from "./git.mjs";

/**
 * How long each step may take, in seconds, before it counts as red. The type
 * check and the history run at once, then the tests: together they stay
 * inside the five minutes the hook at the end of a turn is given, since a
 * hook given up on lets the turn end, so a check out of time has to say so
 * itself.
 */
const LIMITS = { copy: 60, typecheck: 90, history: 60, tests: 180 };
/** A step's output without the colours a terminal would show it in. */
const plain = (text) => text.replace(/\x1b\[[0-9;]*m/g, "");
/** The first lines of an output that say what went wrong — a stack's frames never do — or else its last lines. */
const linesOf = (text, saying, count) =>
  text
    .split("\n")
    .filter((line) => saying.test(line) && !/^\s+at /.test(line))
    .slice(0, count)
    .join("\n") || text.trim().split("\n").slice(-count).join("\n");

/**
 * Where the check keeps what it knows. The trees found green and the last
 * red go beside the repository every checkout shares, since a tree is the
 * same tree in whichever it is checked out; the history and the notes, which
 * are of one checkout's work, go in that checkout's own part of `.git`.
 */
export function placesOf(root) {
  const [gitDir, shared, history, notes] = gitIn(root)("rev-parse", "--path-format=absolute", "--git-dir", "--git-common-dir", "--git-path", "claude-history.json", "--git-path", "claude-notes.json").split("\n");
  return { gitDir, history, notes, green: join(shared, "claude-green"), red: join(shared, "claude-red.json") };
}

/** What the checks remember: the trees found green, each on the commit it was checked on, and the last tree found red, with the commit it was checked on and what was red. */
export function rememberedOf(places) {
  const red = jsonOf(places.red);
  return { green: greenTreesOf(textOf(places.green)), red: ["on", "tree", "red"].every((key) => typeof red?.[key] === "string") ? red : undefined };
}

/**
 * The tree of the working tree: what `git add -A` would commit, everything
 * not ignored in it, hashed by git through an index of its own — a copy of
 * the checkout's, so only what changed is read again — and the real index
 * left as it was, though a commit under way holds it. Git reads the files and
 * leaves a folder that is another checkout alone, where reading every
 * untracked path as a file once crashed the check. What git cannot add — a
 * repository inside with no commit yet — it says why, and so does this.
 */
export function workingTreeOf(root) {
  const git = gitIn(root);
  const [real, index] = git("rev-parse", "--path-format=absolute", "--git-path", "index", "--git-path", `claude-index.${process.pid}-${Date.now()}`).split("\n");
  try {
    if (existsSync(real)) copyFileSync(real, index);
    const env = { ...withoutGit(), GIT_INDEX_FILE: index };
    gitIn(root, env)("add", "-A");
    return gitIn(root, env)("write-tree");
  } finally {
    rmSync(index, { force: true });
  }
}

/** The working tree's tree, or none when it cannot be read: a tree is then checked in a copy, which needs nothing of the folder. */
function workingTreeOrNone(root) {
  try {
    return workingTreeOf(root);
  } catch {
    return null;
  }
}

/** The node_modules the checkout's tools come from: its own, or, for a worktree inside the project that has none, the first above it, as node itself would find it. */
function nodeModulesOf(root) {
  for (let dir = root; dirname(dir) !== dir; dir = dirname(dir)) if (existsSync(join(dir, "node_modules", ".bin"))) return realpathSync(join(dir, "node_modules"));
  return join(root, "node_modules");
}

/**
 * A copy of a tree alone, in a folder of its own outside the checkout, with
 * the checkout's node_modules linked into it: the files a commit or a push
 * would make, and nothing else the folder holds. Git writes it from an index
 * of the copy's own, a fifth of a second for the whole site.
 */
function copyOf(root, tree) {
  const dir = mkdtempSync(join(tmpdir(), "claude-check-"));
  try {
    const copy = join(dir, "tree");
    const git = gitIn(root, { ...withoutGit(), GIT_INDEX_FILE: join(dir, "index") }, LIMITS.copy);
    git("read-tree", tree);
    git("checkout-index", "--all", `--prefix=${copy}/`);
    symlinkSync(nodeModulesOf(root), join(copy, "node_modules"), "dir");
    return { dir, copy };
  } catch (error) {
    removed(dir);
    throw error;
  }
}

/**
 * A copy taken away: the link to node_modules unlinked first, so that
 * removing the rest can never reach into what it links to. Only unlinked:
 * asked to remove a link to a folder, node follows it, and refuses.
 */
function removed(dir) {
  try {
    unlinkSync(join(dir, "tree", "node_modules"));
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  rmSync(dir, { recursive: true, force: true });
}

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
function step(dir, command, args, seconds, env) {
  return new Promise((done) => {
    let output = "";
    let late = false;
    let timer;
    const child = spawn(command, args, { cwd: dir, env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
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

/** What the step that writes the history left red: the history, which keeps the tests from running, or only the notes written after it. */
function historyRedOf(written, historyWritten, made) {
  const asked = `node tools/architecture-history.mjs --out <file> --notes <file> --on ${made.on.slice(0, 7)} --with-tree ${made.tree.slice(0, 7)}`;
  if (written.ok) return "";
  if (!historyWritten && written.late) return `The history did not finish in ${LIMITS.history} s, so the tests did not run: it counts as red.`;
  if (!historyWritten) return `The history could not be written, so the tests did not run (${asked} says why):\n${linesOf(written.output, /error/i, 6)}`;
  if (written.late) return `The history was written, but the notes the hook after an edit reads did not finish in ${LIMITS.history} s: they count as red.`;
  return `The history was written, but the notes the hook after an edit reads could not be (${asked} says why):\n${linesOf(written.output, /error|could not/i, 6)}`;
}

/**
 * The type check and the history at once, then the tests, which read the
 * history, all in one folder — the checkout, or a copy of the tree: what is
 * red, in a few lines each, or nothing. The history is the one the deploy
 * will write once the tree is committed on the commit it is made on: every
 * commit up to that one, and the tree as one more, read from git, so it is
 * the same in a copy, written into `.git` and
 * never into what is committed, under a name of this run's while the tests
 * read it, and then in the place of the last. A history from before a file
 * moved does not know its new path, and cannot see what it changes with.
 * Beside it, the notes the hook after an edit reads. A history that could not
 * be written is red: the tests would read an old one and judge by it. Notes
 * that could not be written are red too, on their own: the history is
 * written before them, whole, so the tests still run.
 */
async function redOfChecks(dir, root, made, places) {
  const bin = (name) => join(nodeModulesOf(root), ".bin", name);
  const env = withoutGit();
  const history = places.history.replace(/\.json$/, `.${process.pid}-${Date.now()}.json`);
  try {
    const [typecheck, written] = await Promise.all([
      step(dir, bin("tsc"), ["-b", "--noEmit"], LIMITS.typecheck, env),
      step(dir, process.execPath, ["tools/architecture-history.mjs", "--out", history, "--notes", places.notes, "--on", made.on, "--with-tree", made.tree], LIMITS.history, { ...env, GIT_DIR: places.gitDir }),
    ]);
    const historyWritten = existsSync(history);
    const tests = historyWritten ? await step(dir, bin("vitest"), ["run", "--silent"], LIMITS.tests, { ...env, ARCHITECTURE_HISTORY: history }) : null;
    if (historyWritten) renameSync(history, places.history);
    return (
      [
        typecheck.ok ? "" : typecheck.late ? `The type check did not finish in ${LIMITS.typecheck} s, and counts as red.` : `The type check is red:\n${typecheck.output.trim().split("\n").slice(0, 8).join("\n")}`,
        historyRedOf(written, historyWritten, made),
        !tests || tests.ok ? "" : tests.late ? `The tests did not finish in ${LIMITS.tests} s, and count as red.` : `The tests are red:\n${linesOf(tests.output, /×|FAIL|held, /, 12)}`,
      ]
        .filter(Boolean)
        .join("\n\n") || null
    );
  } finally {
    rmSync(history, { force: true });
  }
}

/** Checks made in a copy of a tree alone, the copy taken away after, whatever they found. */
async function inACopy(root, tree, check) {
  const { dir, copy } = copyOf(root, tree);
  try {
    return await check(copy);
  } finally {
    removed(dir);
  }
}

/**
 * Whether a tree made on a commit — the one a commit or a push is about to
 * make, on the commit before it, or the working tree's at the end of a turn,
 * on HEAD — passes the type check and the tests, the history's checks read
 * against the history as it will be once that tree is committed on that
 * commit: nothing when it does, and what is red when it does not; and where it
 * was checked (`checkPlanOf`). Checks handed in are made instead: given the
 * folder to read, they say what is red there, or nothing. Where the tree
 * stands, the checks read the folder for seconds, and anything may write to
 * it meanwhile — another agent, or this one, when its commit outlasts the time
 * it gave it and goes on in the background — so what they found is the
 * tree's only if the folder still holds it once they are done; if not, the
 * tree is checked again in a copy of itself, and only that counts. A tree
 * found green is remembered in `.git`, with the commit it was checked on, so
 * asking again of the same tree on the same commit costs nothing: a commit of
 * what the end of a turn found green, an amend of the message, a push of what
 * was committed. The last red is remembered too, for a session that starts to
 * be told. A check that cannot be made at all is red too, with why: a check
 * that fails must never be one that lets a commit through.
 */
export async function checkTree(root, made, checks = undefined) {
  let place = "in place";
  try {
    const places = placesOf(root);
    const check = checks ?? ((folder) => redOfChecks(folder, root, made, places));
    place = checkPlanOf(made, workingTreeOrNone(root), rememberedOf(places).green);
    if (place === "known green") return { place, red: null };
    let red = place === "in place" ? await check(root) : null;
    if (place === "in place" && workingTreeOrNone(root) !== made.tree) place = "again in a copy";
    if (place !== "in place") red = await inACopy(root, made.tree, check);
    if (red) writeWhole(places.red, `${JSON.stringify({ on: made.on, tree: made.tree, red })}\n`);
    else writeWhole(places.green, rememberedOf(places).green.with(made.on, made.tree));
    return { place, red };
  } catch (error) {
    return { place, red: `The check could not be made, and counts as red: ${whyOf(error)}` };
  }
}
