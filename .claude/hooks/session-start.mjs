import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { portHolderSaid } from "../../src/features/architecture/portHolderSaid.ts";
import { workingTreeSaid } from "../../src/features/architecture/workingTreeSaid.ts";
import { gitIn } from "./gitIn.mjs";
import { notesOf } from "./notesOf.mjs";
import { placesOf } from "./placesOf.mjs";
import { rememberedOf } from "./rememberedOf.mjs";
import { rootOf } from "./rootOf.mjs";
import { whyOf } from "./whyOf.mjs";
import { workingTreeOf } from "./workingTreeOf.mjs";

/** The port this repository's dev server is kept on: another project's sat on vite's own, 5173. */
const PORT = 5180;
/** Where git finds this repository's own hooks, named from the top of a checkout, so a worktree runs its own. */
const HOOKS = ".githooks";

/**
 * A Claude Code hook, when a session starts, resumes, is cleared or is
 * compacted. Git's own hooks are made this repository's: core.hooksPath is set
 * to .githooks in the repository's own config where nothing sets it, so the
 * checks before a commit and a push run — for an agent of Claude Code only,
 * since they look for CLAUDECODE=1 — and one set to anything else is left
 * alone, and said; so is a checkout with no .githooks of its own. The notes
 * the hook after an edit reads are set to be
 * written again, when they are older than HEAD. And the agent is told, in two
 * lines, who holds the port the dev server is kept on, and how the working
 * tree stands, from what the checks remember: it runs none, since a check
 * takes a while. Whatever goes wrong is said in its line, or not at all: a
 * session is never kept from starting.
 */

/**
 * Sets core.hooksPath where nothing sets it; says so only when the checks do
 * not run: something else sets it, or the checkout has no hooks of its own —
 * git finds them from the top of each checkout, and a checkout of a commit
 * older than the hooks has none.
 */
function hooksSaid(root) {
  const git = gitIn(root);
  let set = "";
  try {
    set = git("config", "--get", "core.hooksPath");
  } catch {
    // Not set: git answers so by failing.
  }
  if (!set) git("config", "--local", "core.hooksPath", HOOKS);
  if (set && set !== HOOKS) return `core.hooksPath is ${set}, so the checks before a commit and a push, in ${HOOKS}, do not run here.`;
  return existsSync(join(root, HOOKS)) ? "" : `This checkout has no ${HOOKS}, being of a commit older than the checks: a commit, a merge or a push made from it is not checked.`;
}

/** The program listening on the port, from lsof and ps: its process, its command and the folder it runs in; none, when nothing listens. */
function holderOf(port) {
  const ask = (command, args) => execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  let listening;
  try {
    listening = ask("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-Fp"]);
  } catch (error) {
    // lsof says nothing listens by ending in failure, with nothing said.
    if (error.status === 1 && !error.stdout) return null;
    throw error;
  }
  const pid = Number(/^p(\d+)$/m.exec(listening)?.[1]);
  if (!pid) return null;
  const command = ask("ps", ["-o", "command=", "-p", String(pid)]).trim();
  const cwd = /^n(.+)$/m.exec(ask("lsof", ["-a", "-p", String(pid), "-d", "cwd", "-Fn"]))?.[1];
  return { pid, command, cwd: cwd && realpathSync(cwd) };
}

/** Every checkout of the repository, as git lists them, where each really is: a worktree an agent left may be gone. */
function checkoutsOf(root) {
  return gitIn(root)("worktree", "list", "--porcelain")
    .split("\n")
    .filter((line) => line.startsWith("worktree "))
    .flatMap((line) => {
      try {
        return [realpathSync(line.slice("worktree ".length))];
      } catch {
        return [];
      }
    });
}

/** HEAD: the commit, what it holds, and the commit before it — none for the first; or nothing, before the first commit. */
function headOf(root) {
  const git = gitIn(root);
  try {
    const [commit, tree] = git("rev-parse", "HEAD", "HEAD^{tree}").split("\n");
    let parent = "";
    try {
      parent = git("rev-parse", "--verify", "HEAD^1");
    } catch {}
    return { commit, tree, parent };
  } catch {
    return undefined;
  }
}

/** How the working tree stands, from what the checks remember. */
function treeSaid(root) {
  const { green, red } = rememberedOf(placesOf(root));
  return workingTreeSaid({ tree: workingTreeOf(root), head: headOf(root), green, red });
}

/** A line, or what kept it from being said. */
function lineOf(say, failed) {
  try {
    return say();
  } catch (error) {
    return `${failed}: ${whyOf(error).split("\n")[0]}`;
  }
}

try {
  const root = rootOf(JSON.parse(readFileSync(0, "utf8") || "{}"));
  if (root) {
    const lines = [
      lineOf(() => hooksSaid(root), "core.hooksPath could not be set, so the checks before a commit and a push may not run"),
      lineOf(() => portHolderSaid(PORT, holderOf(PORT), root, checkoutsOf(root)), `Who holds port ${PORT} could not be asked`),
      lineOf(() => treeSaid(root), "How the working tree stands could not be read"),
    ];
    try {
      notesOf(root);
    } catch {
      // The hook after an edit asks again, and says what it finds.
    }
    process.stdout.write(`${lines.filter(Boolean).join("\n")}\n`);
  }
} catch {
  // Silent, as above.
}
