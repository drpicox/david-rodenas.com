# david-rodenas.com — conventions

A static personal site with **no runtime dependencies**. Vite, TypeScript and
vitest are devDependencies; nothing ships to the browser that is not written
here.

## Why it is built this way

The site it replaces (2025) rendered everything in JavaScript at runtime, so
search engines saw an empty page. That is the one requirement that outranks
taste: **the content is in the HTML**. Everything below follows from it.

## Before writing any content

Read **`SOURCES.local.md`** first. It maps where the verified material lives
and, more importantly, lists what must never be claimed. Its companion
**`HISTORY.local.md`** records the ten versions of this site since 2013 — their
palettes, their type, their content, and what survived each rewrite — including
the stylesheet of the 2019 one, which is the design this site inherits. Both
are deliberately uncommitted, so neither will be in a fresh clone.

**Nothing goes on a page that is not verified there.** When a figure cannot be
traced, write the weaker sentence.

**Before committing a change under `content/`, ask the claims reviewer**
(`.claude/agents/claims-reviewer.md`), handing it the diff and where
`SOURCES.local.md` is: a subagent that can only read, and says what is not
traced there, what is on its list of what must never be claimed, what is
career-facing — which needs David's yes first — and any figure written by
hand on a page whose figures are generated. The first time an agent edits a
page, the hook after an edit says so, and where `SOURCES.local.md` is: a
worktree has none of its own.

## Commands

- `npm test` — vitest, all of it
- `npm run coverage` — the same, counting the lines each test runs, into
  `coverage/`; `node tools/architecture-history.mjs` then puts it on the
  architecture page
- `npm run dev` — dev server, on http://localhost:5180, where the tools look
  for it, and on no other port: one taken is said, not swapped for the next
  (`strictPort`). A second one of your own goes on 5181–5189:
  `npx vite --port 5181 --strictPort`
- `npm run build` — `npm run data`, typecheck, then a static build into `dist/`
- `git push` to main — the deploy (`.github/workflows/deploy.yml`): the tests
  with their coverage (thirty seconds a test there, where a desk gives five),
  the history and the architecture test, then the build, published as soon as
  they pass, in a few minutes and never more than thirty; then, in a job
  of its own, what `shape-report`, `unrun` and `mutate` say, into the summary
  of its run, to be read and never failing it, and stopped by the reports of
  a later push once that one is published. After an agent's push, a hook
  watches it, and wakes the agent when it fails or has not landed in fifteen
  minutes (see the agent's harness)
- `npm run data` — fetch any finished year of open data that `public/data/`
  does not hold yet, and the year still running into an uncommitted
  `running.json`; runs before every build, asks for a finished year only when
  the year has changed and for the running one once a day, and never fails
  (`--year 2024` asks again, `--only no2` picks one)
- `node tools/preview-planets.mjs [seeds...]` — grow worlds and write them to
  `tools/planets.png`, so a person can look at them
- `node tools/architecture-history.mjs` — read the source at every commit
  of the main line that changed it, and what each one changed, into
  `public/data/architecture.json`: the history the architecture page plays
  and the changes page reads. The deploy runs it, with `npm run coverage`, on
  every push, with the whole history checked out; run it here only to see the
  page in dev. Its output is not committed back by the deploy. `--out <file>`
  writes the history there instead, `--with-working-tree` adds what is not
  committed yet as one more commit, `--with-tree <sha>` adds a tree git holds
  instead (the one a commit is about to make: read from git, so it runs in a
  copy of that tree, given the repository as `GIT_DIR`), and `--notes <file>`
  writes beside it what the agent is told after it edits each file of the
  source. Each text is read
  once, however many commits hold it, and each file is written whole (under a
  name of its own, then renamed): a second or two for the whole history
- `node tools/shape-report.mjs [sha]` — how the shape of the source moved
  from a commit (or the one before the last) to the last, as markdown: the
  deploy writes it into the summary of its run. To be read; the ratchet is
  the test
- `node tools/unrun.mjs` — after `npm run coverage`, what no test runs,
  function by function and line by line, under the question each file asks:
  nothing uses it (it has no purpose: remove it, or move it into the test that
  needs it), only a browser runs it (it is hard to test here: test it in a
  page, or move what it decides out of the browser), or the site uses it and
  no test runs it (a behaviour no test states: write it, or remove the code).
  Coverage is not a target; a line no test runs is a question. The deploy
  writes it into the summary of its run
- `node tools/mutate.mjs [sha]` — breaks the lines changed since a commit (or
  not committed yet, or in the last commit) one small change at a time —
  `===` into `!==`, `&&` into `||`, `true` into `false` — runs the tests that
  import each file, and prints what no test caught. Coverage says a line was
  run; this says whether running it was checked. The deploy writes it into
  the summary of its run. It breaks a copy of the working tree, never the
  folder, and the copy goes however the run ends; it takes minutes, so run it
  in the background
- `node tools/shoot-projects.mjs [names...]` — photograph the programs
  running on their pages into `public/projects/shots/`, for the cards; needs
  `npm run dev` running (`SITE=` if it is not on 5180); `THEME=dark` takes
  the dark ones, `name-dark.jpg`, which a card titled `"card dark"` shows
- `node tools/write-favicon.mjs [seed]` — grow one still world into
  `public/favicon.png`, the icon a browser has before the script runs
- `node tools/look.mjs <route> [flags]` — look at a page as a reader does, in
  headless Chrome: at a size, in a theme, with touch, clicking, dragging,
  pressing keys, taking pictures (`--shot`) and reading values (`--eval`);
  an error the page logs or throws makes it fail. `--help` says the rest, and
  the `look` skill (`.claude/skills/look/`) when to look and how. Never the
  Chrome extension: its tab is hidden, so what moves there does not move,
  and a workbench never wakes

## Architecture

The top level says what this is: a frame, and the features standing in it.

- `src/platform/` — **the frame.** Everything that would still be here if
  every feature were deleted, and it never imports from `src/features/`.
  - `content/` — front matter, and `Site`: what is at an address, what a
    directory holds
  - `markdown/` — the small subset of markdown this site writes in, with
    ```flow, ```bars and ```math blocks drawn at build time
  - `command/` — what a command is, what running one asks of the page
    (`Outcome`), and that said as plain text: the contract the shell, the
    features, the programs and the flags agree on, kept apart from the shell
    so that the boxes everything needs need nothing that changes as often
  - `shell/` — the shell over a `Site`, and the commands that are about the
    site itself: `ls`, `cd`, `cat`, `find`, `grep`, `pwd`, `help`, `clear`;
    in `browser/`, the terminal: the prompt on the page, wired to it
  - `page/` — the whole HTML document, and the `<main>` inside it; in
    `browser/`, the move between pages, which writes a new `<main>` without a
    load
  - `browser/` — what everything in the browser shares: `el`, the programs on
    a page and the tools offered to an agent, and what moves
  - `agent/` — the tools that are about the site itself, `read` and `search`,
    as the shell's own commands are; what a tool is (`AgentTool`) and how
    every one answers is in `plugin/`, because a feature brings tools too
  - `data/` — open data kept a finished year at a time, and the year still
    running beside it: `YearlySource`, and the refresh that cannot lose what
    is already held
  - `charts/` — charts as plain SVG strings, drawn the same in node and the browser
  - `flags/` — trials a reader can switch on: `flags`, `?name=on`, and
    `data-flags` on the root (set before paint) for a stylesheet to look at.
    A feature adds one by declaring it; `trial: 0.5` puts it on for one
    reader in two, drawn once each and kept, until they choose for themselves
  - `analytics/` — the names GoatCounter events are counted under; the
    counting itself is `browser/countEvent`
  - `program/` — a demonstration as an input and an output: its still, its
    command, and (in `browser/`) its dials and its WebMCP tool, all from one
    `Program`
  - `testing/` — a test file run in the page the way Jest would run it, with
    its messages, for the examples that are about tests
  - `blueprint/` — a program drawn as boxes and wires, as Unreal draws them:
    `NodeKind` (typed inputs and outputs, a pure `run`), `PinType`, the
    `Blueprint` itself, its run (`evaluateBlueprint`, which keeps what did not
    change and waits for a file on its way), its text (`parseBlueprint`,
    `printBlueprint`), its tidying, its still, and the nodes every blueprint
    has: a dial, steps on tables, statistics, pictures (`paint/`). A feature
    brings the nodes about its own data, as `nodes` and `pinTypes`. Needs
    nothing but the escaping of markup, so everything can need it
  - `workbench/` — where a blueprint written in a page is worked on:
    `OpenBlueprint`, the one open, with its history, its runs and the
    reader's own version, which stands on no page; and in `browser/`, the
    canvas, the board, the menu, the text, which draw it. Mounted by
    `main.ts`, the one place that knows every feature's nodes — and, where a
    feature brings another bench behind a flag (`Feature.benches`), which
    bench a blueprint opens at
  - `browser/mountPlayer` — how anything that moves is played: only on screen,
    with a button to pause it, resting on its last frame, never for a reader
    who asked for less motion
- `src/features/` — **one folder each, and deleting the folder deletes the
  feature.** `world/`, `theme/`, `sky/`, `technical-debt/`,
  `developer-meetings/`, `headline/`, `air-quality/`, `weather/`, `sea/`, `barcelona-series/`, `next-word/`,
  `rocket/`, `packages/`, `fish-market/`, `lagoon/`, `maze/`, `first-network/`, `fibergochi/`, `portfolio/`, `architecture/`, `adventure/`, `post-tests/`, `thesis-results/`, `step-names/`, `bowling-kata/`, `tests-as-examples/`, `gherkin-genie/`, `small-steps/`, `guess-the-rule/`, `writings/`, `recipes/`, `lcars/`, `search/`. A feature owns everything about itself: its rules,
  its commands, its screen, its storage, its stylesheet.
- `src/main.ts` — the composition root, and the only file allowed to know
  about more than one feature at a time.
- `src/styles.css` — the list of the stylesheets, as `allFeatures.ts` is of
  the features: an `@import` each, in the order of the cascade, and no rule
  of its own. Each stylesheet stands beside the code that writes what it
  styles: a feature's in its folder, named after it
  (`features/search/search.css`), a part beside its part
  (`features/lcars/browser/QueryView.css`, which `lcars.css` names), the
  frame's in the box that writes the markup (`platform/page/page.css`,
  `platform/workbench/browser/workbench.css`). A rule the markup of more
  than one box meets is the frame's, which offers it to whoever writes that
  markup: a program's textarea (`platform/browser/fields.css`), a board of
  standings, a file and a test run (`platform/testing/testing.css`). A box
  whose rules had another's between them in the cascade stands in the list
  more than once. Deleting a feature is deleting its folder, its line in
  `allFeatures.ts` and its lines here, and takes no other box's look with
  it.
- `content/` — the site, in markdown. A file is a page is a URL.
- `public/data/` — the open data the features keep, one file a station, one
  line a year. Written by `npm run data`, never by hand.
- `tools/` — things a person runs to look at something

See **`ARCHITECTURE.md`** for the diagrams: what the modules are and how they
talk to each other.

## Rules

- **TDD, the whole cycle.** Red, green, refactor. The refactor is not optional.
- **One export per file, and the file is named after it.** A file that needs a
  second export usually wanted to be two files. It counts values — functions,
  classes, constants — and a value's own types may travel with it. Things that
  only make sense together are one value: `WORK_WEEK`, `englishWorld`,
  `headerWorld`. `architecture.test.ts` counts them.
- **No two boxes need each other round in a circle.** A box is a folder of
  `src/platform/` or a feature; a circle between boxes cannot be drawn with its
  arrows pointing one way. The graph is read by the compiler, in
  `features/architecture/`, and the same test checks it. Nor do two files.
- **No feature imports another.** Where two go together, the composition
  (`main.ts`, `features/allFeatures.ts`) hands one what the other offers, as
  `skyFeature(turning)` does; the feature says what it needs in its own words.
- **The ratchet.** `src/architecture.ratchet.json` holds where the shape of the
  source stands — box arrows against stability, the deepest core, the tallest
  stack, the files with something to run that no test imports. None may get
  worse; one that gets better is written in, in the same commit.
- **The agent's harness.** `.claude/settings.json` holds four Claude Code
  hooks, and `.githooks/` three of git's own. When a session starts
  (`.claude/hooks/session-start.mjs`), git is pointed at `.githooks`
  (`core.hooksPath`, in the repository's own config, where nothing sets it),
  the notes below are set to be written again if HEAD has moved past them, and
  the agent is told who holds port 5180 and whether the working tree is known
  green, known red or unchecked, from what the checks remember: it runs none.
  The first time each agent of a session edits a file of the source, and again
  once its conversation is compacted, it is told what the history knows of it
  — how often it changed, what it changes with and whether a test holds what
  they agree on, what needs it, the tests that import it — read in plain node
  from the notes the last check wrote into `.git/` (`after-edit.mjs`, a tenth
  of a second). Notes older than HEAD are written again in the background;
  meanwhile, and of a file the notes do not know yet, the agent is told the
  rules every file keeps and whether a test imports it yet. What the hooks
  decide is decided in `src/features/architecture/` and tested there, in files
  that need nothing of the source but types, so plain node loads them
  (`src/harness.test.ts` holds that, that every hook runs a file that is
  there, that git's hooks do nothing without `CLAUDECODE=1`, and that the
  check before a commit reads the tree git then commits and the commit git
  makes it on). A commit, a merge's commit or a push is refused while the tree
  it would make is red — git's own hooks (`before-commit.mjs`,
  `before-push.mjs`), however git is asked (`git -C`, `sh -c`, an alias), and
  a check that crashes refuses; a cherry-pick, a revert, a rebase or `git am`
  make commits no hook before a commit sees, and only the check before a push
  reads what they made; they act only for an agent of Claude Code, which sets
  `CLAUDECODE=1`, so David's own commits are left alone — and a turn cannot
  end while what it leaves uncommitted is red (`stop-when-green.mjs`). All ask
  `checkTree.mjs` of a tree on the commit it is made on, since the history's
  checks count what changed since that commit, and the same files can be green
  after one line of commits and red after another: the tree git is committing
  (`commit -a` and `commit <paths>` included; `committingOf.mjs`) on HEAD, or,
  for an amend, which git's command line says, on the commit before it; the
  commit each ref is pushed at, on its first parent; the working tree, at the
  end of a turn, on HEAD. It is checked where it stands when it is the working
  tree, else in a copy of itself with node_modules linked, so work left out
  can neither break nor mend it. Where it stands, the folder is read
  throughout the check, so one that changed meanwhile sends the tree to be
  checked again in a copy: leave the folder alone while a commit or a push
  runs. A commit or a push by an agent takes about twenty seconds, and up to
  five minutes with slow tests: give `git commit` and `git push` a Bash
  timeout of 300000, and wait for them, since a command that outlasts its
  timeout goes on in the background while the agent goes on. The type check
  and the history at once, then the tests, each with a time limit, the
  history's checks read against the history as the deploy will write it, up to
  that commit, the tree as one more; a step out of time, a history that could
  not be written, a check that could not be made, is red. A tree found green
  is remembered in `.git/` with the commit it was checked on (the last 300),
  so committing again what was checked, amending only the message, or pushing
  what was committed costs nothing; a revert, or an amend that changes the
  files, is checked again. Every hook checks the checkout the agent works in,
  so a worktree checks itself; a checkout of a commit older than the hooks has
  no `.githooks`, so nothing is checked from it, and the hook when a session
  starts says so. At the end of a turn the same red is held at most twice, and
  one prompt's turn at most three times, so holding it can never loop; when
  that lets a red turn end, the person is told, with what was red. After a
  git command that pushed to main (`after-push.mjs`, in the background), the
  deploy of what it pushed is watched: the site, which says when it last
  changed, every twenty seconds, and GitHub when that moves, or every four
  minutes; the agent is woken when the deploy failed, was cancelled with no
  later push to publish what it pushed, has not landed fifteen minutes after
  the push, or could not be watched, and is told on its next turn when it
  landed. While the session lasts, a deploy need not be watched by hand.
- **Chrome is started one way:** by `tools/headlessChrome.mjs`, with
  `--disable-features=MacAppCodeSignClone`, closed by asking it
  (`Browser.close`) however the run ends — done, stopped by a signal even
  while Chrome is starting, or failing on an error no one caught — told to
  stop with SIGTERM only when it cannot be asked, and killed only if it has
  not gone ten seconds later, which it says; its profile goes every time.
  On a Mac, every Chrome that is killed leaves a copy of itself that stays
  until the Mac restarts. `src/tools.test.ts` holds it of every tool, with a
  Chrome of its own that answers as Chrome does.
- **A contract no import states is held by a test.** Two files of different
  boxes that changed together twice with no arrow joining them need a test
  that imports both (`platform/page/browser/pageContract.test.ts` is the
  page's, `features/theme/browser/themeContract.test.ts` the theme's). Within
  a box, changing together is what makes it one; a pair whose agreement the
  compiler holds is listed in the test, with why. The history is
  `public/data/architecture.json`: the deploy checks it again once it has
  written it; here, `node tools/architecture-history.mjs` refreshes it.
- **A folder named `browser/` is the only place the DOM exists.** Everywhere
  else is plain node, and is tested there. This is what lets the same code
  render pages at build time and answer commands in the browser, and it is the
  one requirement that outranks the folder layout.
- `src/platform` must never import from `src/features`. The dependency only
  points one way.
- **A feature must load in node.** The build loads every feature for its
  stills and a tool loads them for their sources, so a feature never imports
  the browser's copy of the site: a program is handed it (`Surroundings`).
- **Only `main.ts` imports a stylesheet, and only the list.**
  `vite.config.ts` loads every feature in node, and Vite's loader of that
  file stops at a stylesheet anywhere in what it loads; dev, the build, the
  tests and the hooks stop with it. `architecture.test.ts` holds that, that
  every stylesheet is reached from `src/styles.css` once, that only the list
  names another box's, and that the list holds no rule.
- **A feature's stylesheet styles what the feature writes.** Each of its
  rules names the feature's own program, its own flag, or classes no other
  box's markup carries together; a rule another box's markup meets is the
  frame's, or the box's that writes that markup. And a rule of the frame's
  that only one feature's markup meets is that feature's, so that deleting
  it leaves nothing behind. `architecture.test.ts` reads both from the
  classes each box spells out in its source. Nothing else
  reads a stylesheet, so what one agrees on with the code it styles is held
  by a test that runs both, as the LCARS display's look is
  (`features/lcars/browser/skinContract.test.ts`).
- A test asserts a claim about the world, not the shape of the code. When a
  test fails, first ask whether the claim was wrong — twice tonight it was.
- **No dependency that is not a requirement.** `eclipsi26` and `heatwave` ship
  with no `package.json` at all; this repo has three devDependencies that
  matter — Vite, TypeScript, vitest — beside their types, jsdom for the
  browser tests, and vitest's coverage reader (see `DECISIONS.md`), and zero
  runtime ones. Adding another needs a reason written down in `DECISIONS.md`.
- Comments say *why*. The code already says what.
