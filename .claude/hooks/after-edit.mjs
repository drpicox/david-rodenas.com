import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, join } from "node:path";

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
 * is news even of a file it heard the rules of. The checkout is the one that
 * holds the file, when it is one of the project's, and else the one the agent
 * works in, so a worktree's file is its own, even edited by its path from
 * another checkout, as a subagent kept in the session's folder edits it. What
 * it decides is decided
 * in src/features/architecture and tested there: here, only what it reads and
 * writes. Whatever goes wrong, it says nothing at all — a note that cannot be
 * written is no reason to trouble an edit, still less with a stack trace.
 *
 * When the file is a page of the site, under content/, the agent is told
 * instead, once, the rule that outranks the others: nothing goes on a page
 * that is not verified in SOURCES.local.md, said where that file is, even
 * from a worktree, where it never is; and to ask the claims reviewer before
 * committing, or, to a subagent, which cannot start it, what to do instead
 * (contentNoteOf).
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
  const [{ sourcePathOf }, { contentNoteOf }, { rulesNoteOf }, { onceToEachAgent }, { compactionsIn }, { rootOf }, { notesOf }, { gitIn }, { jsonOf }, { textOf }, { writeWhole }] = await Promise.all([
    import("../../src/features/architecture/sourcePathOf.ts"),
    import("../../src/features/architecture/contentNoteOf.ts"),
    import("../../src/features/architecture/rulesNoteOf.ts"),
    import("../../src/features/architecture/onceToEachAgent.ts"),
    import("../../src/features/architecture/compactionsIn.ts"),
    import("./rootOf.mjs"),
    import("./notesOf.mjs"),
    import("./gitIn.mjs"),
    import("./jsonOf.mjs"),
    import("./textOf.mjs"),
    import("./writeWhole.mjs"),
  ]);
  // A subagent's hook is handed its session's transcript and not its own, so only the main agent's compactions can be seen.
  const listener = () => ({ session: input.session_id, agent: input.agent_id, compactions: input.agent_id ? 0 : compactionsIn(textOf(input.transcript_path)) });
  /** The note said, the first time this agent hears it, and remembered beside what it was told before. */
  const tell = async (said, key, noteOf) => {
    const { say, said: remembered } = onceToEachAgent(jsonOf(said), listener(), key);
    if (!say) return;
    const note = await noteOf();
    writeWhole(said, `${JSON.stringify(remembered)}\n`);
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: note } }));
  };
  const root = rootOf(input);
  const file = input.tool_input?.file_path ?? "";
  const path = root && sourcePathOf(root, file, real);
  if (path) {
    const { plan, notes, said, failure } = notesOf(root);
    const known = plan.read ? jsonOf(notes)?.[path] : undefined;
    const kind = typeof known === "string" ? "history" : plan.failed ? "failed" : "rules";
    const why = plan.read ? "new" : plan.failed ? { failed: failure } : "stale";
    await tell(said, `${kind} ${path}`, async () => (typeof known === "string" ? known : rulesNoteOf(path, await testedOf(join(root, "src"), path), why)));
  } else if (root) {
    const [repository, said] = gitIn(root)("rev-parse", "--path-format=absolute", "--git-common-dir", "--git-path", "claude-said.json").split("\n");
    const note = contentNoteOf({ root, repository, file, subagent: Boolean(input.agent_id) }, { real, exists: existsSync });
    if (note) await tell(said, "content", () => note);
  }
} catch {
  // Silent, as above.
}
