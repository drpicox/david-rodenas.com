import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const HOOKS = join(ROOT, ".claude/hooks");
const GIT_HOOKS = join(ROOT, ".githooks");
/** Git's own hooks that check: before a commit, before a merge makes its commit — `git merge` runs no hook before a commit — and before a push. */
const GIT_HOOKS_RUN = ["pre-commit", "pre-merge-commit", "pre-push"];
/**
 * The time a test is given that makes commits as an agent makes them, git
 * and the hooks it runs each a program of its own, some sixty of them: a
 * second and a half alone, and two and a half when three checks run at once,
 * as they do when agents commit together, where every one of them waits its
 * turn to start, which a test that starts none never does. Nothing in it can
 * be left out: what it holds is what git hands the hook, each way a commit
 * is asked for.
 */
const COMMITTING = 30_000;

/** Each file the hooks load from the source, as they name it: from the hook, `.ts` and all. */
function loadedByTheHooks(): string[] {
  return readdirSync(HOOKS)
    .filter((name) => name.endsWith(".mjs"))
    .flatMap((name) => [...readFileSync(join(HOOKS, name), "utf8").matchAll(/["'](\.\.\/\.\.\/src\/[^"']+\.ts)["']/g)].map((found) => resolve(HOOKS, found[1] ?? "")));
}

/** The files beside it each hook imports, statically or not, as it names them: `./x.mjs`. */
function importsBeside(): { hook: string; file: string }[] {
  return readdirSync(HOOKS)
    .filter((name) => name.endsWith(".mjs"))
    .flatMap((hook) => [...readFileSync(join(HOOKS, hook), "utf8").matchAll(/(?:from\s*|import\(\s*)["'](\.\/[^"']+)["']/g)].map((found) => ({ hook, file: found[1] ?? "" })));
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

/** A hook of Claude Code: at which of its events, after which tool and which use of it, what it runs, and how. */
interface ClaudeHook {
  readonly event: string;
  readonly matcher?: string;
  readonly if?: string;
  readonly command: string;
  readonly asyncRewake?: boolean;
  readonly timeout?: number;
}

/** Every hook of Claude Code, as `.claude/settings.json` says. */
function claudeHooks(): ClaudeHook[] {
  const settings = JSON.parse(readFileSync(join(ROOT, ".claude/settings.json"), "utf8")) as { hooks: Record<string, { matcher?: string; hooks: Omit<ClaudeHook, "event" | "matcher">[] }[]> };
  return Object.entries(settings.hooks).flatMap(([event, entries]) => entries.flatMap((entry) => entry.hooks.map((hook) => ({ event, matcher: entry.matcher, ...hook }))));
}

/** What Claude Code runs at each of its hooks. */
const claudeCommands = () => claudeHooks().map((hook) => hook.command);

/** The jobs of a workflow, each with the lines that make it but its comments, read by their indent, as GitHub reads them. */
function jobsOf(workflow: string): Record<string, string> {
  const jobs: Record<string, string[]> = {};
  let inJobs = false;
  let job: string[] | undefined;
  for (const line of workflow.split("\n").filter((line) => !line.trimStart().startsWith("#"))) {
    if (/^\S/.test(line)) {
      inJobs = line.startsWith("jobs:");
      job = undefined;
      continue;
    }
    const named = inJobs ? /^ {2}([\w-]+):\s*$/.exec(line)?.[1] : undefined;
    if (named) jobs[named] = job = [];
    else job?.push(line);
  }
  return Object.fromEntries(Object.entries(jobs).map(([name, lines]) => [name, lines.join("\n")]));
}

/** The environment of a shell outside Claude Code, or inside it when it says so, with none of git's own variables: a check runs these tests inside git's hook. */
function shellOf(claudeCode: string | undefined): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name !== "CLAUDECODE" && !name.startsWith("GIT_")));
  return claudeCode === undefined ? env : { ...env, CLAUDECODE: claudeCode };
}

/** A repository of its own, outside this one, with a first commit, where it really is; and git in it, as an agent asks it, and a file written in it. */
function scratchRepository(dir: string) {
  const repo = join(dir, "repo");
  mkdirSync(repo);
  const git = (...args: string[]) => execFileSync("git", args, { cwd: repo, env: shellOf(undefined), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  git("init", "-q", "-b", "main");
  for (const [name, value] of [["user.name", "Harness"], ["user.email", "harness@example.invalid"], ["commit.gpgsign", "false"]] as const) git("config", name, value);
  const write = (file: string, text: string) => writeFileSync(join(repo, file), text);
  write("a.txt", "a\n");
  write("b.txt", "b\n");
  git("add", "-A");
  git("commit", "-q", "-m", "first");
  return { repo: realpathSync(repo), git, write };
}

/**
 * A scratch repository whose hooks before a commit write down what
 * `committingOf` reads there, a line of JSON each time, as the check before a
 * commit reads it.
 */
function repositoryReadingCommits(dir: string) {
  const { repo, git, write } = scratchRepository(dir);
  const hooks = join(dir, "hooks");
  const read = join(dir, "read.jsonl");
  mkdirSync(hooks);
  writeFileSync(join(hooks, "read.mjs"), `import { appendFileSync } from "node:fs";\nimport { committingOf } from ${JSON.stringify(pathToFileURL(join(HOOKS, "committingOf.mjs")).href)};\nappendFileSync(${JSON.stringify(read)}, JSON.stringify(committingOf()) + "\\n");\n`);
  for (const hook of ["pre-commit", "pre-merge-commit"]) writeFileSync(join(hooks, hook), `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(join(hooks, "read.mjs"))}\n`, { mode: 0o755 });
  // The first commit is made on nothing, and is not what is asked here: the hooks read from the second on.
  git("config", "core.hooksPath", hooks);
  /** What the hook read for the last commit, beside what git made: the checkout, its tree, and the commit it was made on. */
  const lastRead = () => JSON.parse(readFileSync(read, "utf8").trim().split("\n").at(-1) ?? "null") as unknown;
  const made = () => ({ root: repo, on: git("rev-parse", "HEAD^1"), tree: git("rev-parse", "HEAD^{tree}") });
  return { git, write, lastRead, made };
}

/** What the check of a tree on a commit found, and where; with the checks it puts the tree through handed in, each given the folder to read, to say what is red there, or nothing. */
type CheckTree = (root: string, made: { on: string; tree: string }, checks?: (folder: string) => Promise<string | null>) => Promise<{ place: string; red: string | null }>;
/** The check, as the hooks load it. */
const checkTreeOf = async () => ((await import(pathToFileURL(join(HOOKS, "checkTree.mjs")).href)) as { checkTree: CheckTree }).checkTree;

/**
 * Checks that say a tree is red where its a.txt says so, and that, the first
 * time, see the folder written under them, as by an agent that goes on
 * editing while its commit is checked: what each read, and where.
 */
function checksWritingMeanwhile(root: string, write: (file: string, text: string) => void, meanwhile: string | null) {
  const read: string[] = [];
  const checks = async (folder: string) => {
    if (read.length === 0 && meanwhile !== null) write("a.txt", meanwhile);
    const text = readFileSync(join(folder, "a.txt"), "utf8").trim();
    read.push(`${folder === root ? "the folder" : "a copy"}: ${text}`);
    return text.startsWith("red") ? `a.txt says ${text}` : null;
  };
  return { checks, read };
}

/**
 * What the hook after an edit tells an agent, run as Claude Code runs it, in
 * a session of its own, outside any project, for an edit to the file given:
 * the note, or nothing. It must end well and say nothing on its error output.
 */
function afterEdit({ cwd, agent, file }: { cwd: string; agent?: string; file: string }): string {
  const env = Object.fromEntries(Object.entries(shellOf(undefined)).filter(([name]) => name !== "CLAUDE_PROJECT_DIR"));
  const input = JSON.stringify({ cwd, session_id: "harness", agent_id: agent, tool_name: "Edit", tool_input: { file_path: file } });
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(HOOKS, "after-edit.mjs")], { cwd, env, input, encoding: "utf8" });
  expect({ status, stderr }).toEqual({ status: 0, stderr: "" });
  return stdout ? (JSON.parse(stdout) as { hookSpecificOutput: { additionalContext: string } }).hookSpecificOutput.additionalContext : "";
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

  // A hook that cannot load what it imports fails, or, as the hook after an edit, says nothing: either way, unseen.
  it("imports, in every hook, files beside it that are there", () => {
    const imports = importsBeside();
    expect(imports.length).toBeGreaterThan(0);
    expect(imports.filter(({ file }) => !existsSync(join(HOOKS, file)))).toEqual([]);
  });

  it("ends quietly at every hook of Claude Code where there is nothing to check, having loaded all it imports", () => {
    const nowhere = mkdtempSync(join(tmpdir(), "harness-"));
    const env = Object.fromEntries(Object.entries(shellOf(undefined)).filter(([name]) => name !== "CLAUDE_PROJECT_DIR"));
    try {
      const ran = claudeCommands()
        .flatMap(filesRunBy)
        .map((file) => ({ file, ...spawnSync(process.execPath, [join(ROOT, file)], { cwd: nowhere, env, input: JSON.stringify({ cwd: nowhere, session_id: "harness" }), encoding: "utf8" }) }));
      expect(ran.map(({ file, status, stderr }) => ({ file, status, stderr }))).toEqual(ran.map(({ file }) => ({ file, status: 0, stderr: "" })));
    } finally {
      rmSync(nowhere, { recursive: true, force: true });
    }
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
  it("reads, before a commit, the tree git then commits and the commit git makes it on, whichever way the commit is asked for", { timeout: COMMITTING }, () => {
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

  it("counts a check made where the tree stands when the folder held the tree throughout", async () => {
    const dir = mkdtempSync(join(tmpdir(), "harness-check-"));
    try {
      const { repo, git, write } = scratchRepository(dir);
      write("a.txt", "red\n");
      git("add", "-A");
      const { checks, read } = checksWritingMeanwhile(repo, write, null);
      expect(await (await checkTreeOf())(repo, { on: git("rev-parse", "HEAD"), tree: git("write-tree") }, checks)).toEqual({ place: "in place", red: "a.txt says red" });
      expect(read).toEqual(["the folder: red"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // What is found where the tree stands is the folder's, read for seconds: a commit that outlasts the time an agent gave it goes on in the background, and the agent goes on editing.
  it("checks a tree again in a copy of itself when the folder changed while it was checked where it stands, and only what the copy says counts, and is remembered", async () => {
    const dir = mkdtempSync(join(tmpdir(), "harness-check-"));
    try {
      const { repo, git, write } = scratchRepository(dir);
      const checkTree = await checkTreeOf();
      const on = git("rev-parse", "HEAD");
      write("a.txt", "red\n");
      git("add", "-A");
      const redTree = git("write-tree");
      const mended = checksWritingMeanwhile(repo, write, "green, mended meanwhile\n");
      expect(await checkTree(repo, { on, tree: redTree }, mended.checks), "a red tree, the folder mended under its check").toEqual({ place: "again in a copy", red: "a.txt says red" });
      expect(mended.read).toEqual(["the folder: green, mended meanwhile", "a copy: red"]);
      expect((await checkTree(repo, { on, tree: redTree }, checksWritingMeanwhile(repo, write, null).checks)).place, "asked again of the red tree").not.toBe("known green");
      write("a.txt", "green\n");
      git("add", "-A");
      const greenTree = git("write-tree");
      const broken = checksWritingMeanwhile(repo, write, "red, broken meanwhile\n");
      expect(await checkTree(repo, { on, tree: greenTree }, broken.checks), "a green tree, the folder broken under its check").toEqual({ place: "again in a copy", red: null });
      expect(broken.read).toEqual(["the folder: red, broken meanwhile", "a copy: green"]);
      expect((await checkTree(repo, { on, tree: greenTree }, checksWritingMeanwhile(repo, write, null).checks)).place, "asked again of the green tree").toBe("known green");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // David's own commits and pushes, from his terminal or any other program, are his: the checks are for an agent of Claude Code, which sets CLAUDECODE=1.
  it("does nothing at a commit or a push made outside Claude Code, and refuses one inside it whose check cannot even start", () => {
    // A folder that is no repository, where git's hooks find the files they hand over to, as at the top of a checkout: no check can start there.
    const elsewhere = mkdtempSync(join(tmpdir(), "harness-"));
    symlinkSync(join(ROOT, ".claude"), join(elsewhere, ".claude"), "dir");
    const pushed = `refs/heads/main ${"1".repeat(40)} refs/heads/main ${"0".repeat(40)}\n`;
    const run = (hook: string, claudeCode: string | undefined) => spawnSync(join(GIT_HOOKS, hook), ["origin", "https://example.invalid/site.git"], { cwd: elsewhere, env: shellOf(claudeCode), input: pushed, encoding: "utf8" });
    try {
      for (const hook of GIT_HOOKS_RUN) {
        for (const outside of [undefined, "", "0"]) {
          const { status, stdout, stderr } = run(hook, outside);
          expect({ hook, outside, status, said: `${stdout}${stderr}` }).toEqual({ hook, outside, status: 0, said: "" });
        }
        const inside = run(hook, "1");
        expect(inside.status, `${hook}, inside Claude Code, where its check cannot start`).not.toBe(0);
        expect(inside.stderr, `${hook} says why, and does not crash`).toMatch(/^Not (committed|pushed): /);
      }
    } finally {
      // The link first, alone, so that taking the folder away can never reach into the hooks it links to.
      unlinkSync(join(elsewhere, ".claude"));
      rmSync(elsewhere, { recursive: true, force: true });
    }
  });

  // Nothing goes on a page that is not verified in SOURCES.local.md, and an agent working in a worktree has no copy of it beside it: the note says where it is.
  it("tells each agent that edits a page of the site, once, to read SOURCES.local.md first, where it is, and to ask the claims reviewer before committing, or, a subagent, which cannot, what to do instead", () => {
    const dir = mkdtempSync(join(tmpdir(), "harness-"));
    try {
      const { repo, write } = scratchRepository(dir);
      mkdirSync(join(repo, "content"));
      write("content/page.md", "# A page\n");
      write("SOURCES.local.md", "# Where the material is\n");
      const edited = (file: string, agent?: string) => afterEdit({ cwd: repo, agent, file: join(repo, file) });
      expect(edited("a.txt"), "said of a page of the site only").toBe("");
      const note = edited("content/page.md");
      expect(note).toMatch(/^content\/page\.md is a page of the site, and nothing goes on one that is not verified in SOURCES\.local\.md: read it first, at /);
      expect(note).toContain(`${join(repo, "SOURCES.local.md")} — its rule, and what must never be claimed`);
      expect(note).toContain("ask the claims reviewer (the claims-reviewer agent)");
      expect(edited("content/page.md"), "said once to an agent").toBe("");
      const toASubagent = edited("content/page.md", "a-subagent");
      expect(toASubagent, "said to each agent of the session").toMatch(/^content\/page\.md is a page of the site, and nothing goes on one that is not verified in SOURCES\.local\.md: read it first, at /);
      expect(toASubagent, "a subagent cannot start the reviewer, and is told what to do instead").toContain("You are a subagent, and cannot start another: the agent that started you asks the claims reviewer.");
      expect(toASubagent).not.toContain("ask the claims reviewer (the claims-reviewer agent)");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // A subagent is kept in the session's folder, and works in a worktree by the paths of its files: the page it edits is the worktree's, and the sources stay with the repository.
  it("tells an agent that edits a page of a worktree from another checkout, by its path, that it is a page, and where the sources are", () => {
    const dir = mkdtempSync(join(tmpdir(), "harness-"));
    try {
      const { repo, git, write } = scratchRepository(dir);
      write("SOURCES.local.md", "# Where the material is\n");
      git("worktree", "add", "-q", "-b", "apart", join(dir, "apart"));
      const apart = realpathSync(join(dir, "apart"));
      mkdirSync(join(apart, "content"));
      writeFileSync(join(apart, "content/page.md"), "# A page\n");
      const note = afterEdit({ cwd: repo, agent: "a-subagent", file: join(apart, "content/page.md") });
      expect(note).toMatch(/^content\/page\.md is a page of the site, and nothing goes on one that is not verified in SOURCES\.local\.md: read it first, at /);
      expect(note).toContain(`${join(repo, "SOURCES.local.md")} — its rule, and what must never be claimed`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Claude Code holds a subagent to the tools it is given, where a prompt only asks: a reviewer given none that write cannot change what it reviews.
  it("has the claims reviewer the note names, given tools to read and none to change anything", () => {
    const reviewer = readFileSync(join(ROOT, ".claude/agents/claims-reviewer.md"), "utf8");
    const front = /^---\n([\s\S]*?)\n---\n/.exec(reviewer)?.[1] ?? "";
    expect(/^name: (.+)$/m.exec(front)?.[1]).toBe("claims-reviewer");
    expect(/^tools: (.+)$/m.exec(front)?.[1]?.split(/,\s*/).sort()).toEqual(["Glob", "Grep", "Read"]);
  });

  // Claude Code stops a hook that may wake the agent once its time is up, and says nothing of it: the deploy would be watched no more, unseen.
  it("watches the deploy after a git command, in the background, where it may wake the agent, for longer than the fifteen minutes it gives a deploy", () => {
    const watching = claudeHooks().filter((hook) => hook.command.includes(".claude/hooks/after-push.mjs"));
    expect(watching.map(({ event, matcher, asyncRewake }) => ({ event, matcher, asyncRewake }))).toEqual([{ event: "PostToolUse", matcher: "Bash", asyncRewake: true }]);
    expect(watching[0]?.if).toBe("Bash(git *)");
    expect((watching[0]?.timeout ?? 0) * 1_000).toBeGreaterThan(16 * 60_000);
  });

  it("ends at once, and quietly, after a git command that sent nothing to main", () => {
    const after = (command: string, said: string) => spawnSync(process.execPath, [join(HOOKS, "after-push.mjs")], { cwd: ROOT, env: shellOf(undefined), input: JSON.stringify({ cwd: ROOT, session_id: "harness", tool_name: "Bash", tool_input: { command }, tool_response: { stdout: "", stderr: said } }), encoding: "utf8", timeout: 10_000 });
    for (const [command, said] of [
      ["git status", "On branch main"],
      ["git push origin HEAD:topic", "To https://github.com/drpicox/david-rodenas.com.git\n   27adc52..384e269  HEAD -> topic"],
      ["git push --dry-run origin HEAD:main", "To https://github.com/drpicox/david-rodenas.com.git\n   27adc52..384e269  HEAD -> main"],
    ] as const) {
      const { status, stdout, stderr } = after(command, said);
      expect({ command, status, said: `${stdout}${stderr}` }).toEqual({ command, status: 0, said: "" });
    }
  });

  // The hook after a push asks GitHub for the check of the job that publishes the site, which GitHub names after it: no import says which job that is.
  it("watches the job of the deploy that publishes the site, which runs none of the reports and has a limit of time; the reports come after it, and a later push's stop them", () => {
    const jobs = jobsOf(readFileSync(join(ROOT, ".github/workflows/deploy.yml"), "utf8"));
    const watched = /const JOB = "([\w-]+)"/.exec(readFileSync(join(HOOKS, "after-push.mjs"), "utf8"))?.[1];
    expect(Object.keys(jobs).filter((job) => jobs[job]?.includes("Replace it with the build"))).toEqual([watched]);
    const deploy = jobs[watched ?? ""] ?? "";
    expect(deploy).toMatch(/^ {4}timeout-minutes: \d+$/m);
    expect(deploy).not.toMatch(/shape-report|unrun|mutate/);
    const reports = Object.values(jobs).filter((job) => job.includes("tools/mutate.mjs"));
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatch(new RegExp(`^ {4}needs: ${watched}$`, "m"));
    expect(reports[0]).toMatch(/^ {4}timeout-minutes: \d+$/m);
    expect(reports[0]).toMatch(/^ {6}cancel-in-progress: true$/m);
    for (const report of ["shape-report", "unrun"]) expect(reports[0]).toContain(`tools/${report}.mjs`);
  });

  // The mutation tool writes its report once every change is made, and a step cut off by its limit writes nothing: the deploy's summary lost it whole.
  it("gives the mutation tool fewer minutes than its step has, so that it begins no change that could end past them, and its report is written", () => {
    const reports = Object.values(jobsOf(readFileSync(join(ROOT, ".github/workflows/deploy.yml"), "utf8"))).find((job) => job.includes("tools/mutate.mjs")) ?? "";
    const step = /^ {8}timeout-minutes: (\d+)\n {8}run: node tools\/mutate\.mjs [^\n]*--within (\d+)/m.exec(reports);
    expect(step, "the step that runs the tool, with a limit of its own and the minutes it gives the tool").not.toBeNull();
    expect(Number(step?.[2])).toBeLessThan(Number(step?.[1]));
  });
});
