import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { inACopyOfTheWorkingTree } from "./inACopyOfTheWorkingTree.mjs";

/**
 * Breaks, on purpose, the lines a push changed, one small change at a time —
 * `===` into `!==`, `&&` into `||`, `true` into `false` — and runs the tests
 * that import each file, to see whether one fails. A line no test notices
 * breaking is a line no test checks, however much of it the tests run: code
 * coverage says a line was run, and this says whether running it was checked.
 * It prints, in markdown, what no test caught, for the summary of the deploy's
 * run; it is there to be read, not to pass.
 *
 *   node tools/mutate.mjs [sha before] [--only <files>] [--most <n>]
 *
 * From the commit given; without one, what is not committed yet, new files
 * whole, or else the last commit. A word that names no commit is said, and
 * nothing run, unless the deploy handed it: there, a push that made a branch
 * or wrote over the history starts from a commit this clone does not hold,
 * and the last commit's lines will do. `--help` says what the flags do: a step
 * that changed thirty files for the sake of two can break those two alone,
 * and as many times as it likes. The changes are made, and the tests run, in
 * a copy of the working tree, never in the folder: there the dev server
 * would serve each change, an edit made meanwhile would be written over, and
 * a run stopped halfway — it takes minutes — would leave behind a change that,
 * being one no test catches, no check would refuse. The copy goes when the
 * tool does, however it ends; each file in it is put back as it was after
 * each change.
 *
 * A change can make the tests loop for ever — `>=` into `<` in the condition
 * of a loop, a step by one the other way — and a run that never ends would
 * take all the time the deploy's reports are given, every other change left
 * untried; before the reports had a job and a limit of their own, one held
 * the deploy itself for hours, until the runner gave up on it.
 * So each run has as long as a whole run of the tests could take, and one
 * that takes longer is stopped, its workers with it, and counted as caught:
 * the tests did not pass.
 */
/** How many small changes a run makes in all, unless asked for more or fewer: as many as the deploy's reports have time for, however many files a push changed. One for each file at least, as it once made, had no bound past thirty files. */
const MOST = 30;
const HANG = 180_000;
const USAGE = `Usage:
  node tools/mutate.mjs [sha] [--only <files>] [--most <n>]

Breaks the lines changed since a commit one small change at a time, in a copy
of the working tree, runs the tests that import each file, and says in markdown
which changes no test caught. It takes minutes: run it in the background.

  sha             the commit the changes are counted from; without one, what is
                  not committed yet, new files whole, or else the last commit;
                  a word that names no commit is said, and nothing run
  --only <files>  break these files alone, comma-separated, each by its path, or
                  the end of it, or a folder's, whole names between slashes:
                  --only parseBlueprint.ts,platform/workbench
  --most <n>      make at most n small changes in all (${MOST}), shared out one at a
                  time to each file in turn, so that a file with few leaves the
                  rest to those with more; it says when there were more to make
  --help          this`;
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 });

/** What the push changed, as git's hunks say it: for each file, the lines it gained or changed. */
function changedLines(range) {
  const changed = new Map();
  let file = null;
  for (const line of git("diff", "-U0", range, "--", "src").split("\n")) {
    if (line.startsWith("+++ ")) {
      file = line.startsWith("+++ b/") ? line.slice(6) : null;
      continue;
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (!hunk || !file) continue;
    const [start, count] = [Number(hunk[1]), hunk[2] === undefined ? 1 : Number(hunk[2])];
    const lines = changed.get(file) ?? new Set();
    for (let at = start; at < start + count; at += 1) lines.add(at);
    changed.set(file, lines);
  }
  return changed;
}

/** What git says of the checkout: whether a word names a commit it holds, asked quietly, and whether the source has changes not committed yet. */
const checkout = {
  isCommit(word) {
    try {
      execFileSync("git", ["rev-parse", "--verify", "--quiet", `${word}^{commit}`], { stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  },
  uncommitted: () => git("status", "--porcelain", "--", "src").trim() !== "",
};

/** Files not committed yet, which git diff does not see: every line of them is new. */
function untracked() {
  return git("ls-files", "--others", "--exclude-standard", "--", "src")
    .split("\n")
    .filter(Boolean)
    .map((file) => [file, new Set(readFileSync(file, "utf8").split("\n").map((_, index) => index + 1))]);
}

/** The group of processes of the run under way, if one is. */
let running = null;
// A group of its own is not stopped with the tool, so it is stopped here, before the copy it runs in is taken away.
process.on("exit", () => {
  try {
    if (running) process.kill(-running, "SIGKILL");
  } catch {}
});

/** The tests that import a file of the copy, run once, in a group of processes of their own, so that a run that hangs can be stopped whole. */
function relatedRun(copy, file) {
  return new Promise((resolve, reject) => {
    const child = spawn(join(copy, "node_modules", ".bin", "vitest"), ["related", file, "--run", "--passWithNoTests", "--silent"], { cwd: copy, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    running = child.pid;
    let output = "";
    let settled = false;
    const end = (settle) => {
      if (settled) return;
      settled = true;
      running = null;
      clearTimeout(timer);
      settle();
    };
    // Tests that cannot even start say nothing of the change: the whole run fails.
    child.once("error", (error) => end(() => reject(error)));
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    const timer = setTimeout(() => {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {}
      end(() => resolve({ status: null, output, hung: true }));
    }, HANG);
    child.on("close", (status) => end(() => resolve({ status, output, hung: false })));
  });
}

/** Breaks what was asked for, in a copy of the working tree, and says in markdown which changes no test caught. */
async function broken(asked, { mutationPlanOf, mutantsOf }) {
  const { range } = asked;
  const { plan, tried } = await inACopyOfTheWorkingTree(process.cwd(), async (copy) => {
    const files = [...changedLines(range), ...(range === "HEAD" ? untracked() : [])].filter(([file]) => file.endsWith(".ts") && !/\.(test|d)\.ts$/.test(file) && existsSync(join(copy, file)));
    const plan = mutationPlanOf(
      files.map(([file, lines]) => ({ file, changes: mutantsOf(readFileSync(join(copy, file), "utf8"), lines) })),
      asked,
    );
    const tried = [];
    for (const { file, changes } of plan.tried) {
      const original = readFileSync(join(copy, file), "utf8");
      for (const mutant of changes) {
        writeFileSync(join(copy, file), mutant.text);
        let run;
        try {
          run = await relatedRun(copy, file);
        } finally {
          writeFileSync(join(copy, file), original);
        }
        const none = /No test files found/.test(run.output);
        tried.push({ file, line: mutant.line, from: mutant.from, to: mutant.to, caught: (run.hung || run.status !== 0) && !none, none, hung: run.hung });
      }
    }
    return { plan, tried };
  });
  const missed = tried.filter(({ caught }) => !caught);
  const code = (text) => `\`${text.replaceAll("|", "\\|")}\``;
  const listed = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
  const named = asked.only.length > 0 ? ` in ${listed(asked.only.map(code))}` : "";
  const lines = [`### Broken on purpose: the lines ${range === "HEAD" ? "not committed yet" : range} changed${named}`, ""];
  if (asked.notInClone) lines.push(`The commit the lines were to be counted from, ${code(asked.notInClone.slice(0, 7))}, is not in this clone, as one a push wrote over is not: these are the last commit's lines.`, "");
  // A name that named nothing would otherwise read as a file with nothing on its lines to break.
  if (plan.unnamed.length > 0) lines.push(`${listed(plan.unnamed.map(code))} named no file of the source whose lines changed, tests aside.`, "");
  if (tried.length === 0) lines.push("Nothing on those lines to break.");
  else {
    if (tried.length < plan.offered) lines.push(`Those lines offer ${plan.offered} small changes; ${tried.length} were made, shared out among the files, and \`--most ${plan.offered}\` makes every one.`, "");
    const hung = tried.filter((one) => one.hung).length;
    const stopped = hung > 0 ? ` (${hung} by making the tests run on past ${HANG / 60_000} minutes, and were stopped)` : "";
    lines.push(`${tried.length - missed.length} of ${tried.length} small changes to those lines made a test fail${stopped}.${missed.length > 0 ? " These did not:" : ""}`);
    // The same change on the same line, more than once, is one row, counted.
    const rows = new Map();
    for (const { file, line, from, to, none } of missed) {
      const key = `| ${code(file)} | ${line} | ${code(from)} → ${code(to)} | ${none ? "no test imports it" : "no test failed"}`;
      rows.set(key, (rows.get(key) ?? 0) + 1);
    }
    if (missed.length > 0) lines.push("", "| file | line | change | |", "| --- | ---: | --- | --- |", ...[...rows].map(([row, times]) => `${row}${times > 1 ? `, ${times} times` : ""} |`));
  }
  return `${lines.join("\n")}\n`;
}

// Through vite, which reads the source as it is, but without the site's own config, which loads every feature: slower, broken whenever any of them is, and, ended before the dependencies it scans meanwhile are read, a page of errors on the way out.
// The tool's own source, wherever it is run: the lines it breaks are those of the checkout it is run in.
const vite = await createServer({ configFile: false, root: fileURLToPath(new URL("..", import.meta.url)), optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "warn" });
try {
  const [{ mutationAskedOf }, { mutationPlanOf }, { mutantsOf }] = await Promise.all([
    vite.ssrLoadModule("/src/features/architecture/mutationAskedOf.ts"),
    vite.ssrLoadModule("/src/features/architecture/mutationPlanOf.ts"),
    vite.ssrLoadModule("/src/features/architecture/mutantsOf.ts"),
  ]);
  const asked = mutationAskedOf(process.argv.slice(2), MOST, checkout);
  if (asked.help) process.stdout.write(`${USAGE}\n`);
  else if (asked.problem) {
    process.stderr.write(`${asked.problem}\n\n${USAGE}\n`);
    process.exitCode = 2;
  } else process.stdout.write(await broken(asked, { mutationPlanOf, mutantsOf }));
} finally {
  await vite.close();
}
