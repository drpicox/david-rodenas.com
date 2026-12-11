import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

/**
 * Reads the source at every commit that changed it and writes the history the
 * architecture page plays: `public/data/architecture.json`.
 *
 *   npm run coverage && node tools/architecture-history.mjs
 *   node tools/architecture-history.mjs --out <file> [--on <commit>] [--with-working-tree | --with-tree <sha>] [--notes <file>]
 *
 * With --out, the history alone goes to that file and public/data is left as
 * it is: for a check that wants the history as it now is without touching
 * what is committed. With --on, the history is the one up to that commit, as
 * the deploy reads it there, where it is HEAD's without. With
 * --with-working-tree, what is not committed yet comes after that commit, as
 * one more: the files as they are, the moves git sees against the commit.
 * With --with-tree, the one more is a tree git holds — the one a commit or a
 * push is about to make — read from git, so the tool may run in a copy of it,
 * given the repository as GIT_DIR. A check before a commit then reads the
 * history as the deploy will, once the commit is made on the commit it is
 * made on — HEAD's parent, for an amend, which replaces HEAD; the first
 * parent, for a commit being pushed — whatever else the folder holds. With
 * --notes, beside the history, what the agent is told after it edits each
 * file of the source that is not a test, by its path in `src/`: the hook
 * after an edit reads it in plain node, with nothing to start.
 *
 * With the coverage counted first, it also writes `public/data/coverage.json`:
 * how many of each file's lines the tests run, at the last commit.
 *
 * It runs before the build and not inside it, because the history is every
 * commit and a build needs only one: the deploy checks out all of them and runs
 * it on every push, so the page is always the commit being published. Here it
 * is for seeing the page as it will be. The graph is read with the same code the
 * architecture test uses, loaded through vite so this tool needs nothing else —
 * and without the site's own config, which loads every feature: slower, and
 * broken whenever any of them is. That code is the one beside the tool, not
 * the folder's it is run in: the two are one wherever the hooks and the deploy
 * run it, and a test can run it in a repository of its own, as the hook after
 * an edit runs it in the checkout.
 *
 * The history is the main line's, each commit against the one before it on
 * that line: a branch's commits arrive with the merge that brought them. Taken
 * in the order of their dates instead, a branch's commits and the main line's
 * took turns, and each looked as if it had deleted the files of the other.
 */
const option = (name) => {
  const at = process.argv.indexOf(name);
  return at >= 0 ? process.argv[at + 1] : undefined;
};
const ASKED = option("--out");
const OUT = ASKED ?? "public/data/architecture.json";
const NOTES = option("--notes");
const WORKING = process.argv.includes("--with-working-tree");
const TREE = option("--with-tree");
/** The commit the history goes up to, and what is not committed yet comes after. */
const ON = option("--on") ?? "HEAD";
/** What the ratchet holds, read at every commit too, so the page can show how it went. */
const RATCHET = "src/architecture.ratchet.json";
const COVERAGE = "public/data/coverage.json";
const SUMMARY = "coverage/coverage-summary.json";
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28 });

/** Every blob asked for at once, through one `git cat-file --batch`, which is what makes a hundred snapshots quick. */
function readBlobs(shas) {
  return new Promise((resolve, reject) => {
    const cat = spawn("git", ["cat-file", "--batch"]);
    const chunks = [];
    cat.stdout.on("data", (chunk) => chunks.push(chunk));
    cat.on("error", reject);
    cat.on("close", () => {
      const all = Buffer.concat(chunks);
      const texts = new Map();
      let at = 0;
      while (at < all.length) {
        const end = all.indexOf(10, at);
        const [sha, , size] = all.subarray(at, end).toString().split(" ");
        const length = Number(size);
        texts.set(sha, all.subarray(end + 1, end + 1 + length).toString("utf8"));
        at = end + 1 + length + 1;
      }
      resolve(texts);
    });
    cat.stdin.end(`${shas.join("\n")}\n`);
  });
}

/**
 * What a line of git's `--name-status` says was done to a file under `src/`,
 * added to what was gathered before it: the file renamed, as `[before, after]`,
 * and the file edited or moved, by its path after — both relative to `src/`.
 */
function gather(moves, line) {
  const [status = "", from = "", to = from] = line.split("\t");
  if (!to.startsWith("src/")) return;
  if (status.startsWith("R") && from.startsWith("src/")) moves.renamed.push([from.slice(4), to.slice(4)]);
  if (/^[MRT]/.test(status)) moves.touched.push(to.slice(4));
}

/** Everything a `--name-status` listing of one change says was done under `src/`. */
function movesOf(listing) {
  const moves = { renamed: [], touched: [] };
  for (const line of listing.split("\n")) gather(moves, line);
  return moves;
}

/**
 * For each commit, what git saw it do under `src/`, against the commit before
 * it on the main line: the files it renamed, as `[before, after]`, and every
 * file it edited or moved, by its path after it — both relative to `src/`.
 */
function touchesByCommit() {
  const touches = new Map();
  let current = null;
  for (const line of git("log", "--first-parent", "--diff-merges=first-parent", "-M", "--name-status", "--format=@%H", ON, "--", "src").split("\n")) {
    if (line.startsWith("@")) {
      current = { renamed: [], touched: [] };
      touches.set(line.slice(1), current);
    } else if (current) gather(current, line);
  }
  return touches;
}

/** One commit's tree under `src/`, as git lists it: `{ path, blob }`, in git's order. */
function listedAt(sha) {
  return git("ls-tree", "-r", sha, "--", "src")
    .trim()
    .split("\n")
    .map((line) => {
      const [meta, path] = line.split("\t");
      return { blob: meta.split(" ")[2], path };
    });
}

/**
 * Every commit's tree under `src/`, built forwards from what each one changed
 * against the one before it on the main line — one `git log` for all of them,
 * where asking git for each tree was one process a commit. Built this way, the
 * last must be what git lists at the commit the history goes up to; should it
 * ever not be, each tree is asked for, as it was before, which is slower and
 * cannot be wrong.
 */
function treesOf(commits) {
  const trees = new Map();
  const tree = new Map();
  let current = null;
  // In git's order, which is the order of the whole paths: a folder sorts as its name and a slash.
  const keep = () => {
    if (current) trees.set(current, [...tree.keys()].sort().map((path) => ({ blob: tree.get(path), path })));
  };
  const log = git("log", "--reverse", "--first-parent", "--diff-merges=first-parent", "--raw", "--no-renames", "--no-abbrev", "--root", "--no-color", "--format=@%H", ON, "--", "src");
  for (const line of log.split("\n")) {
    if (line.startsWith("@")) {
      keep();
      current = line.slice(1);
      continue;
    }
    const change = /^:\d+ \d+ [0-9a-f]+ ([0-9a-f]+) ([A-Z])\d*\t(.+)$/.exec(line);
    if (!change) continue;
    const [, blob, status, path] = change;
    if (status === "D") tree.delete(path);
    else tree.set(path, blob);
  }
  keep();
  const every = commits.every(({ sha }) => trees.has(sha));
  const atTheEnd = commits.length === 0 || JSON.stringify(trees.get(commits.at(-1).sha)) === JSON.stringify(listedAt(ON));
  if (every && atTheEnd) return commits.map(({ sha }) => trees.get(sha));
  console.warn(`the trees built from git log are not what git lists at ${ON}: asking git for each one instead`);
  return commits.map(({ sha }) => listedAt(sha));
}

/** A file written whole or not at all: under a name of this run's first, then put in the old one's place, so that whoever reads it meanwhile reads the old one whole. */
function writeWhole(file, text) {
  const part = `${file}.${process.pid}.part`;
  try {
    writeFileSync(part, text);
    renameSync(part, file);
  } finally {
    rmSync(part, { force: true });
  }
}

// Nothing to serve and nothing to bundle: only modules to load, so nothing is written into the dev server's cache either.
const vite = await createServer({ configFile: false, root: fileURLToPath(new URL("..", import.meta.url)), optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "warn" });
try {
  const { readGraph } = await vite.ssrLoadModule("/src/features/architecture/readGraph.ts");
  const { encodeHistory } = await vite.ssrLoadModule("/src/features/architecture/encodeHistory.ts");

  const commits = git("log", "--reverse", "--first-parent", "--format=%H%x09%ad%x09%s", "--date=iso-strict", ON, "--", "src")
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [sha, date, subject] = line.split("\t");
      return { sha, date, subject };
    });
  const touches = touchesByCommit();

  const listed = treesOf(commits);
  // The tree asked for comes after the commits, so that its texts are read with theirs.
  if (TREE) listed.push(listedAt(TREE));
  const trees = listed.map((tree) => tree.filter(({ path }) => path.endsWith(".ts") && !path.endsWith(".d.ts")));
  const ratchets = listed.map((tree) => tree.find(({ path }) => path === RATCHET)?.blob);
  const texts = await readBlobs([...new Set([...trees.flatMap((tree) => tree.map(({ blob }) => blob)), ...ratchets.filter(Boolean)])]);
  // A ratchet that cannot be read at some commit is as if there were none there.
  const ratchetAt = (index) => {
    try {
      return ratchets[index] ? JSON.parse(texts.get(ratchets[index]) ?? "") : undefined;
    } catch {
      return undefined;
    }
  };

  // Each text is read once, whichever commits it stands in: most files stand unchanged in most commits.
  const readings = new Map();
  const played = commits.map((commit, index) => ({
    commit: { sha: commit.sha.slice(0, 7), date: commit.date, subject: commit.subject },
    graph: readGraph(
      trees[index].map(({ blob, path }) => ({ path: path.slice(4), text: texts.get(blob) ?? "" })),
      readings,
    ),
    renamed: touches.get(commit.sha)?.renamed ?? [],
    touched: touches.get(commit.sha)?.touched ?? [],
    ratchet: ratchetAt(index),
  }));

  // What is not committed yet, as one more commit: a tree git holds, or the files as they are.
  const notYet = { sha: "working", date: new Date().toISOString(), subject: "not committed yet" };
  if (TREE) {
    const at = trees.length - 1;
    played.push({
      commit: notYet,
      graph: readGraph(
        trees[at].map(({ blob, path }) => ({ path: path.slice(4), text: texts.get(blob) ?? "" })),
        readings,
      ),
      ...movesOf(git("diff-tree", "-r", "-M", "--name-status", ON, TREE, "--", "src")),
      ...(ratchetAt(at) ? { ratchet: ratchetAt(at) } : {}),
    });
  } else if (WORKING) {
    const { renamed, touched } = movesOf(git("diff", ON, "-M", "--name-status", "--", "src"));
    const files = git("ls-files", "--cached", "--others", "--exclude-standard", "--", "src")
      .split("\n")
      .filter((path) => path.endsWith(".ts") && !path.endsWith(".d.ts") && existsSync(path));
    let ratchet;
    try {
      ratchet = JSON.parse(readFileSync(RATCHET, "utf8"));
    } catch {}
    played.push({
      commit: notYet,
      graph: readGraph(
        files.map((path) => ({ path: path.slice(4), text: readFileSync(path, "utf8") })),
        readings,
      ),
      renamed,
      touched,
      ...(ratchet ? { ratchet } : {}),
    });
  }

  const history = encodeHistory(played);
  const text = JSON.stringify(history);
  writeWhole(OUT, `${text}\n`);

  // The history is written, and stands, whatever becomes of the notes: a check reads it, and says on its own that they could not be.
  if (NOTES) {
    try {
      const { readHistory } = await vite.ssrLoadModule("/src/features/architecture/readHistory.ts");
      const { editNoteOf } = await vite.ssrLoadModule("/src/features/architecture/editNoteOf.ts");
      const noteOf = editNoteOf(readHistory(text));
      const notes = Object.fromEntries(
        played
          .at(-1)
          .graph.modules.filter((module) => !module.test)
          .map((module) => [module.path, noteOf(module.path)])
          .filter(([, note]) => note),
      );
      writeWhole(NOTES, `${JSON.stringify(notes)}\n`);
      console.log(`${NOTES}: a note for each of ${Object.keys(notes).length} files`);
    } catch (error) {
      console.error(`${NOTES} could not be written: ${error instanceof Error ? (error.stack ?? error.message) : error}`);
      process.exitCode = 1;
    }
  }

  // The lines the tests run, if `npm run coverage` has counted them: only for the last commit, which is the one they ran on.
  if (ASKED) console.log("the history only, written where asked");
  else if (existsSync(SUMMARY)) {
    const { coverageOf } = await vite.ssrLoadModule("/src/features/architecture/coverageOf.ts");
    const coverage = coverageOf(JSON.parse(readFileSync(SUMMARY, "utf8")), resolve("src"), played.at(-1).commit.sha);
    writeWhole(COVERAGE, `${JSON.stringify(coverage)}\n`);
    console.log(`${COVERAGE}: ${Object.keys(coverage.lines).length} files`);
  } else console.log(`no ${SUMMARY}: run npm run coverage first to put the lines the tests run on the page`);
  const last = played.at(-1).graph;
  console.log(`${OUT}: ${commits.length} commits, ${last.modules.length} modules and ${last.dependencies.length} arrows at the end, ${(text.length / 1024).toFixed(0)} KB`);
} finally {
  await vite.close();
}
