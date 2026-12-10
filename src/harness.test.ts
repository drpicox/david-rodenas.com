import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const HOOKS = join(ROOT, ".claude/hooks");
const GIT_HOOKS = join(ROOT, ".githooks");
/** Git's own hooks that check: before a commit, before a merge makes its commit — `git merge` runs no hook before a commit — and before a push. */
const GIT_HOOKS_RUN = ["pre-commit", "pre-merge-commit", "pre-push"];

/** Each file the hooks load from the source, as they name it: from the hook, `.ts` and all. */
function loadedByTheHooks(): string[] {
  return readdirSync(HOOKS)
    .filter((name) => name.endsWith(".mjs"))
    .flatMap((name) => [...readFileSync(join(HOOKS, name), "utf8").matchAll(/["'](\.\.\/\.\.\/src\/[^"']+\.ts)["']/g)].map((found) => resolve(HOOKS, found[1] ?? "")));
}

/** Loads each file it is given, in a plain node of its own as a hook is, and says which could not be loaded, and why. */
const LOAD = `
import { pathToFileURL } from "node:url";
const failed = [];
for (const file of process.argv.slice(1)) await import(pathToFileURL(file).href).catch((error) => failed.push(file + ": " + (error.code ?? error.message)));
process.stdout.write(JSON.stringify(failed));
`;

/** The files of the repository a command runs, named from its top: after `$CLAUDE_PROJECT_DIR/`, or as a path into `.claude/`. Comments name none. */
const filesRunBy = (command: string) =>
  command
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("#"))
    .flatMap((line) => [...line.matchAll(/(?:\$CLAUDE_PROJECT_DIR\/|^|\s)(\.claude\/[\w./-]+)/g)].map((found) => found[1] ?? ""));

/** What Claude Code runs at each of its hooks, as `.claude/settings.json` says. */
function claudeCommands(): string[] {
  const settings = JSON.parse(readFileSync(join(ROOT, ".claude/settings.json"), "utf8")) as { hooks: Record<string, { hooks: { command: string }[] }[]> };
  return Object.values(settings.hooks).flatMap((entries) => entries.flatMap((entry) => entry.hooks.map((hook) => hook.command)));
}

/** The environment of a shell outside Claude Code, or inside it when it says so, with none of git's own variables: a check runs these tests inside git's hook. */
function shellOf(claudeCode: string | undefined): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name !== "CLAUDECODE" && !name.startsWith("GIT_")));
  return claudeCode === undefined ? env : { ...env, CLAUDECODE: claudeCode };
}

/**
 * A repository of its own, outside this one, whose hooks before a commit
 * write down what `committingOf` reads there, a line of JSON each time, as
 * the check before a commit reads it; and git in it, as an agent asks it.
 */
function repositoryReadingCommits(dir: string) {
  const repo = join(dir, "repo");
  const hooks = join(dir, "hooks");
  const read = join(dir, "read.jsonl");
  mkdirSync(repo);
  mkdirSync(hooks);
  writeFileSync(join(hooks, "read.mjs"), `import { appendFileSync } from "node:fs";\nimport { committingOf } from ${JSON.stringify(pathToFileURL(join(HOOKS, "committingOf.mjs")).href)};\nappendFileSync(${JSON.stringify(read)}, JSON.stringify(committingOf()) + "\\n");\n`);
  for (const hook of ["pre-commit", "pre-merge-commit"]) writeFileSync(join(hooks, hook), `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(join(hooks, "read.mjs"))}\n`, { mode: 0o755 });
  const git = (...args: string[]) => execFileSync("git", args, { cwd: repo, env: shellOf(undefined), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  git("init", "-q", "-b", "main");
  for (const [name, value] of [["user.name", "Harness"], ["user.email", "harness@example.invalid"], ["commit.gpgsign", "false"]] as const) git("config", name, value);
  const write = (file: string, text: string) => writeFileSync(join(repo, file), text);
  write("a.txt", "a\n");
  write("b.txt", "b\n");
  git("add", "-A");
  git("commit", "-q", "-m", "first");
  // The first commit is made on nothing, and is not what is asked here: the hooks read from the second on.
  git("config", "core.hooksPath", hooks);
  /** What the hook read for the last commit, beside what git made: the checkout, its tree, and the commit it was made on. */
  const lastRead = () => JSON.parse(readFileSync(read, "utf8").trim().split("\n").at(-1) ?? "null") as unknown;
  const made = () => ({ root: realpathSync(repo), on: git("rev-parse", "HEAD^1"), tree: git("rev-parse", "HEAD^{tree}") });
  return { git, write, lastRead, made };
}

/**
 * The hooks in `.claude/hooks` run in plain node, with nothing to build them.
 * Node strips the types from a file of the source, but does not find files as
 * the compiler does: it follows an import only to a file named whole, `.ts`
 * and all, which the source never names so; and of an import that names only
 * types inside its braces, `import { type A } from "./a"`, it keeps the
 * import of the file, where `import type` goes whole. A hook that cannot load
 * a file says nothing — the way the note after an edit once fell silent
 * unseen — so the claim is tested the way it is meant: plain node loads them.
 */
describe("the agent's harness", () => {
  it("loads from the source only files that plain node can load", () => {
    const loaded = loadedByTheHooks();
    const failed: unknown = JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", LOAD, ...loaded], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
    expect(loaded.length).toBeGreaterThan(0);
    expect(failed).toEqual([]);
  });

  // A hook whose file is not there fails, and Claude Code lets a failed hook go by: the check it was would be gone unseen.
  it("runs, at every hook of Claude Code, a file that is there", () => {
    const commands = claudeCommands().map((command) => ({ command, files: filesRunBy(command) }));
    expect(commands.length).toBeGreaterThan(0);
    expect(commands.filter(({ files }) => files.length === 0).map(({ command }) => command)).toEqual([]);
    expect(commands.flatMap(({ files }) => files).filter((file) => !existsSync(join(ROOT, file)))).toEqual([]);
  });

  // Git runs a hook only if it may run it as a program, and passes over one it may not: the check before a commit would not be made.
  it("has git's own hooks before a commit, a merge's commit and a push, each a program that hands over to a file that is there", () => {
    expect(readdirSync(GIT_HOOKS).sort()).toEqual(GIT_HOOKS_RUN);
    for (const hook of GIT_HOOKS_RUN) {
      const path = join(GIT_HOOKS, hook);
      expect(statSync(path).mode & 0o111, `${hook} may be run as a program`).not.toBe(0);
      const files = filesRunBy(readFileSync(path, "utf8"));
      expect(files, `${hook} hands over to a file`).not.toEqual([]);
      expect(files.filter((file) => !existsSync(join(ROOT, file)))).toEqual([]);
    }
  });

  // The check is only as right as what it reads: the index git hands its hook, and HEAD's parent for an amend, which git does not tell it of.
  it("reads, before a commit, the tree git then commits and the commit git makes it on, whichever way the commit is asked for", () => {
    const dir = mkdtempSync(join(tmpdir(), "harness-commit-"));
    try {
      const { git, write, lastRead, made } = repositoryReadingCommits(dir);
      write("a.txt", "a, staged\n");
      git("add", "a.txt");
      git("commit", "-q", "-m", "staged");
      expect(lastRead(), "a commit of what is staged").toEqual(made());
      write("a.txt", "a, not staged\n");
      git("commit", "-q", "-a", "-m", "all");
      expect(lastRead(), "commit -a, which stages as it commits").toEqual(made());
      write("a.txt", "a, named\n");
      write("b.txt", "b, staged but not named\n");
      git("add", "b.txt");
      git("commit", "-q", "-m", "named", "--", "a.txt");
      expect(lastRead(), "commit <paths>, with other work staged").toEqual(made());
      write("a.txt", "a, amended\n");
      git("commit", "-q", "-a", "--amend", "-m", "amended");
      expect(lastRead(), "an amend, made on the commit before the one it replaces").toEqual(made());
      git("switch", "-q", "-c", "topic", "HEAD^1");
      write("c.txt", "c, on a branch\n");
      git("add", "c.txt");
      git("commit", "-q", "-m", "topic");
      git("switch", "-q", "main");
      git("merge", "-q", "--no-ff", "-m", "merged", "topic");
      expect(lastRead(), "a merge, which runs the hook before a merge commit and none before a commit").toEqual(made());
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // David's own commits and pushes, from his terminal or any other program, are his: the checks are for an agent of Claude Code, which sets CLAUDECODE=1.
  it("does nothing at a commit or a push made outside Claude Code, and refuses one inside it whose check cannot even start", () => {
    const elsewhere = mkdtempSync(join(tmpdir(), "harness-"));
    const pushed = `refs/heads/main ${"1".repeat(40)} refs/heads/main ${"0".repeat(40)}\n`;
    const run = (hook: string, claudeCode: string | undefined) => spawnSync(join(GIT_HOOKS, hook), ["origin", "https://example.invalid/site.git"], { cwd: elsewhere, env: shellOf(claudeCode), input: pushed, encoding: "utf8" });
    try {
      for (const hook of GIT_HOOKS_RUN) {
        for (const outside of [undefined, "", "0"]) {
          const { status, stdout, stderr } = run(hook, outside);
          expect({ hook, outside, status, said: `${stdout}${stderr}` }).toEqual({ hook, outside, status: 0, said: "" });
        }
        expect(run(hook, "1").status, `${hook}, inside Claude Code, where its check is not there`).not.toBe(0);
      }
    } finally {
      rmSync(elsewhere, { recursive: true, force: true });
    }
  });
});
