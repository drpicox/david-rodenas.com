import { execFileSync, spawn } from "node:child_process";
import { readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

/**
 * A Claude Code hook, after Write, Edit or MultiEdit. When the file is one of
 * the source, the agent is told what the history knows of it: how often it has
 * changed, what it usually changes with — and, where no arrow joins the two,
 * whether a test holds what they agree on — what needs it, and the tests that
 * import it. The panel beside the picture, said at the moment it matters, and
 * once to each agent of a session: the agent still has it the second time,
 * unless its conversation was compacted meanwhile.
 *
 * It reads the notes the check writes beside the history into .git, in plain
 * node, with nothing to start, so it takes a moment and not seconds. Notes
 * older than HEAD are written again in the background; meanwhile, and of a
 * file they do not know yet, the agent is told the rules every file keeps,
 * and whether a test imports it yet — and, when writing them again failed,
 * what the history tool said, once to each agent for each file, since that
 * is news even of a file it heard the rules of. What it decides is decided in
 * src/features/architecture and tested there: here, only what it reads and
 * writes. Whatever goes wrong, it says nothing at all — a note that cannot be
 * written is no reason to trouble an edit, still less with a stack trace.
 */
process.on("uncaughtException", () => process.exit(0));
process.on("unhandledRejection", () => process.exit(0));

/** Where a path really is, through any link — or, for a file not there, its folder. */
function real(path) {
  try {
    return realpathSync(path);
  } catch {
    return join(realpathSync(dirname(path)), basename(path));
  }
}

const mtimeOf = (file) => statSync(file, { throwIfNoEntry: false })?.mtimeMs;

/** A file's text, or none, for a file that is not there or not named. */
function textOf(file) {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return "";
  }
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
}

/** A file written whole: under a name of this run's first, then put in the old one's place. */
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
 * Whether a test imports the file directly, as the ratchet counts it: read by
 * the compiler, and only in the tests that name it at all, since loading the
 * compiler is most of what this costs.
 */
async function testedOf(src, path) {
  const files = readdirSync(src, { recursive: true }).filter((file) => file.endsWith(".ts") && !file.endsWith(".d.ts"));
  const naming = files
    .filter((file) => file.endsWith(".test.ts"))
    .map((file) => ({ path: file, text: readFileSync(join(src, file), "utf8") }))
    .filter(({ text }) => text.includes(basename(path, ".ts")));
  if (naming.length === 0) return false;
  const [{ sourceFileOf }, { importsOf }, { resolvedImport }] = await Promise.all([
    import("../../src/features/architecture/sourceFileOf.ts"),
    import("../../src/features/architecture/importsOf.ts"),
    import("../../src/features/architecture/resolvedImport.ts"),
  ]);
  const known = new Set(files);
  return naming.some((test) => importsOf(sourceFileOf(test.text)).some(({ specifier }) => resolvedImport(test.path, specifier, known) === path));
}

try {
  const input = JSON.parse(readFileSync(0, "utf8") || "{}");
  const [{ sourcePathOf }, { notesPlanOf }, { rulesNoteOf }, { onceToEachAgent }, { compactionsIn }] = await Promise.all([
    import("../../src/features/architecture/sourcePathOf.ts"),
    import("../../src/features/architecture/notesPlanOf.ts"),
    import("../../src/features/architecture/rulesNoteOf.ts"),
    import("../../src/features/architecture/onceToEachAgent.ts"),
    import("../../src/features/architecture/compactionsIn.ts"),
  ]);
  const root = real(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
  const path = sourcePathOf(root, input.tool_input?.file_path ?? "", real);
  if (path) {
    const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const named = ["claude-notes.json", "claude-history.json", "claude-notes.refresh", "claude-notes.failed", "claude-said.json", "logs/HEAD"];
    const [notes, history, started, failed, said, moved] = git("rev-parse", ...named.flatMap((name) => ["--git-path", name]))
      .trim()
      .split("\n")
      .map((found) => resolve(root, found));
    const now = Date.now();
    // When HEAD last moved is when its log was last written; a repository that keeps none has the time of its last commit.
    const headMovedAt = mtimeOf(moved) ?? Number(git("log", "-1", "--format=%ct")) * 1_000;
    const plan = notesPlanOf({ writtenAt: mtimeOf(notes), headMovedAt, refreshStartedAt: mtimeOf(started), refreshFailedAt: mtimeOf(failed), now });
    // What the last try said, read before another starts over it.
    const failure = plan.failed ? textOf(failed).trim().split("\n")[0] : "";
    if (plan.refresh) {
      writeFileSync(started, `${now}\n`);
      spawn(process.execPath, [".claude/hooks/refresh-notes.mjs", history, notes, failed], { cwd: root, detached: true, stdio: "ignore" })
        .on("error", () => {})
        .unref();
    }
    const known = plan.read ? readJson(notes)?.[path] : undefined;
    const kind = typeof known === "string" ? "history" : plan.failed ? "failed" : "rules";
    // A subagent's hook is handed its session's transcript and not its own, so only the main agent's compactions can be seen.
    const listener = { session: input.session_id, agent: input.agent_id, compactions: input.agent_id ? 0 : compactionsIn(textOf(input.transcript_path)) };
    const { say, said: remembered } = onceToEachAgent(readJson(said), listener, `${kind} ${path}`);
    if (say) {
      const why = plan.read ? "new" : plan.failed ? { failed: failure } : "stale";
      const note = typeof known === "string" ? known : rulesNoteOf(path, await testedOf(join(root, "src"), path), why);
      writeWhole(said, `${JSON.stringify(remembered)}\n`);
      process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: note } }));
    }
  }
} catch {
  // Silent, as above.
}
