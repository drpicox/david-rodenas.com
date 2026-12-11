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
are deliberately uncommitted, so neither will be in a fresh clone, nor in a
worktree: they stay in the checkout that holds the repository.

**Nothing goes on a page that is not verified there.** When a figure cannot be
traced, write the weaker sentence. Nothing career-facing goes out without
David's yes: the site is personal, not a CV (`DECISIONS.md`).

**Before committing a change under `content/`, ask the claims reviewer**
(`.claude/agents/claims-reviewer.md`), handing it the diff and where
`SOURCES.local.md` is: it only reads, and says what does not hold. A
subagent cannot start it: it checks the change itself as the reviewer would,
pushes no new figure, nor any claim but of how the site itself works, before
the reviewer has read it, and says in its report what it changed there.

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
- `git push` to main — the deploy: the tests, the history and the architecture
  test, then the build, published as soon as they pass; what `shape-report`,
  `unrun` and `mutate` say comes after, to be read, never failing it
- `npm run data` — fetch any finished year of open data that `public/data/`
  does not hold yet, and the year still running into an uncommitted
  `running.json`; it runs before every build, asks for a finished year only
  when the year has changed and for the running one once a day, and never fails
  (`--year 2024` asks again, `--only no2` picks one)
- `node tools/preview-planets.mjs [seeds...]` — grow worlds and write them to
  `tools/planets.png`, so a person can look at them
- `node tools/write-favicon.mjs [seed]` — grow one still world into
  `public/favicon.png`, the icon a browser has before the script runs
- `node tools/shoot-projects.mjs [names...]` — photograph the programs
  running on their pages into `public/projects/shots/`, for the cards; needs
  `npm run dev` running (`SITE=` if it is not on 5180); `THEME=dark` takes
  the dark ones, `name-dark.jpg`, which a card titled `"card dark"` shows
- `node tools/architecture-history.mjs` — the source at every commit of the
  main line, and what each changed, into `public/data/architecture.json`, the
  history the architecture page plays and the changes page reads; the deploy
  writes it on every push, and does not commit it back, so run it here only to
  see them in dev. `shape-report.mjs [sha]`, how the shape of the source moved
  since a commit, is to be read; the ratchet is the test
- `node tools/unrun.mjs` — after `npm run coverage`, what no test runs, under
  the question each file asks, and what to do about it. Coverage is not a
  target; a line no test runs is a question
- `node tools/mutate.mjs [sha] [--only <files>] [--most <n>] [--within <minutes>]`
  — the lines changed since a commit, broken one small change at a time in a
  copy of the tree, and what no test caught: coverage says a line was run;
  this says whether running it was checked. `--only` breaks the files named
  alone, by their paths or the end of them, comma-separated
  (`--only parseBlueprint.ts,platform/workbench`), `--most` makes more or
  fewer changes than its 30, shared out among the files, and `--within`
  begins none that could end past so many minutes, as the deploy asks; a word
  that names no commit is said, not taken for the last one, and `--help` says
  the rest. It takes minutes, so run it in the background
- `node tools/look.mjs <route>` — a page as a reader sees it, in headless
  Chrome, failing on an error the page logs or throws; the `look` skill says
  when to look and how. Never the Chrome extension: its tab is hidden, so what
  moves there does not move, and a workbench never wakes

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
  - `plugin/` — what a feature is (`Feature`) and all it may bring
  - `agent/` — the tools that are about the site itself, `read` and `search`,
    as the shell's own commands are; what a tool is (`AgentTool`) and how
    every one answers is in `plugin/`, because a feature brings tools too
  - `data/` — open data kept a finished year at a time, and the year still
    running beside it: `YearlySource`, and the refresh that cannot lose what
    is already held
  - `charts/` — charts as plain SVG strings, drawn the same in node and the browser
  - `random/` — dice that a seed makes the same every time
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
  - `blueprint/` — a program drawn as boxes and wires, as Unreal draws them.
    At its root, what a blueprint is made of: `NodeKind` (typed inputs and
    outputs, a pure `run`), `PinType`, `Table`, the `Blueprint` itself, what
    a run gives (`Evaluation`), the kit every blueprint has (`kitOf`,
    `coreNodes`, `coreTypes`), and the few small rules shared beyond any one
    folder (`numberSaid`, `flagOf`, `tag`…); and a folder for each thing done
    with it: its text (`text/`: `parseBlueprint`, `printBlueprint`), its
    edits (`edits/`), its run and what is read off it (`run/`:
    `evaluateBlueprint`, which keeps what did not change and waits for a file
    on its way), what each answer of the board stands on (`answers/`), its
    layout and tidying (`layout/`), its still (`still/`), what is done to a
    table's rows (`tables/`), statistics (`statistics/`), each step said as a
    sentence (`sentences/`), and the nodes every blueprint has: a dial, steps
    on tables, statistics, pictures (`nodes/`, `paint/`). A feature brings
    the nodes about its own data, as `nodes` and `pinTypes`. Needs nothing
    but the escaping of markup and the slug a heading is linked by, so
    everything can need it
  - `workbench/` — where a blueprint written in a page is worked on:
    `OpenBlueprint`, the one open, with its history, its runs and the
    reader's own version, which stands on no page, and at its root what
    every bench shares; in `canvas/`, where everything stands on the canvas,
    and what a hand on it asks; in `said/`, its phrasebook and the sentences
    made with it; and in `browser/`, the
    canvas, the board, the menu, the text, which draw it. Mounted by
    `main.ts`, the one place that knows every feature's nodes — and, where a
    feature brings another bench behind a flag (`Feature.benches`), which
    bench a blueprint opens at: the LCARS display (`lcars`), the list of
    steps (`steps`), or the answers first (`answers`), each handed the words
    a reader asked for
  - `browser/mountPlayer` — how anything that moves is played: only on screen,
    with a button to pause it, resting on its last frame, never for a reader
    who asked for less motion
- `src/features/` — **one folder each, and deleting the folder deletes the
  feature.** `features/allFeatures.ts` lists them and `ARCHITECTURE.md` draws
  them. A feature owns everything about itself: its rules, its commands, its
  screen, its storage, its stylesheet.
- `src/main.ts` — the composition root, and the only file allowed to know
  about more than one feature at a time.
- `src/styles.css` — the list of the stylesheets, as `allFeatures.ts` is of the
  features: an `@import` each, in the order of the cascade, and no rule of its
  own; each stands beside the code that writes what it styles. Deleting a
  feature is deleting its folder, its line in `allFeatures.ts` and its lines
  here, and takes no other box's look with it.
- `content/` — the site, in markdown. A file is a page is a URL.
- `public/data/` — the open data the features keep, one file a station, one
  line a year. Written by `npm run data`, never by hand.
- `tools/` — things a person runs to look at something, each saying in its
  header how it is run, and with what

See **`ARCHITECTURE.md`** for the diagrams: what the modules are and how they
talk to each other. `architecture.test.ts` holds the rules below about what
a file may import, export and style.

## Rules

- **TDD, the whole cycle.** Red, green, refactor. The refactor is not optional.
- **One change per commit**, one a reader can tell apart, its message a
  paragraph of plain prose on what a reader now sees and why: the history
  counts files committed together as changing together, so a commit of two
  changes ties files that have nothing to say to each other. A change a
  reader sees is looked at in a page before it is committed (`look`).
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
  worse, and one that does is said with what it is made of; one that gets
  better is written in, in the same commit.
- **The agent's harness**: four hooks of Claude Code (`.claude/settings.json`:
  when a session starts, after an edit, after a git command, at the end of a
  turn) and three of git's (`.githooks/`: before a commit, a merge's commit and
  a push), held by `src/harness.test.ts`; what each does and why, its header
  says, and `DECISIONS.md` for git's and the deploy's watch. They act only for
  an agent of Claude Code, which sets `CLAUDECODE=1`, so David's own commits are
  left alone. After a push to main, the deploy is watched in the background, and
  the agent woken if it fails or has not landed in fifteen minutes: it need not
  be watched by hand. A commit, a merge's commit or a push is refused while the
  tree it would make is red, however git is asked; what a cherry-pick, a revert,
  a rebase or `git am` make, only the check before a push reads. A tree is
  checked on the commit it is made on, since the history's checks count what
  changed since then, and in a copy of itself when the folder holds more, so
  work left out can neither break nor mend it. A tree checked where it stands is
  read from the folder throughout the check, and checked again in a copy if the
  folder changed meanwhile: leave the folder alone while a commit or a push
  runs. Either takes about twenty seconds, and up to five minutes with slow
  tests: give `git commit` and `git push` a Bash timeout of 300000, and wait,
  since a command that outlasts its timeout goes on in the background while the
  agent goes on. A tree found green is remembered, so checking it again costs
  nothing. A turn cannot end while what it leaves uncommitted is red: the same
  red is held at most twice, since one the agent cannot mend is for the person
  to see, and one prompt's turn three times, so that holding it can never loop;
  when that lets a red turn end, the person is told, with what was red. What the
  hooks decide is decided in `src/features/architecture/`, in files that need
  nothing of the source but types, so plain node loads them.
- **Agents working apart work in worktrees**, one each (`git worktree add`,
  `node_modules` linked to the checkout's), never in another's folder: git's
  checks are of the checkout git runs in, so a worktree checks itself, and
  work in progress in one can neither break nor mend another's check.
  Each runs its own dev server on a port of 5181–5189, leaving 5180 to the
  checkout, and stops only what it started.
- **Chrome is started one way:** by `tools/headlessChrome.mjs`, with
  `--disable-features=MacAppCodeSignClone`, closed by asking it
  (`Browser.close`) however the run ends, and killed only if it has not gone
  ten seconds later. On a Mac, every Chrome that is killed leaves a copy of
  itself that stays until the Mac restarts. `src/tools.test.ts` holds it.
- **A contract no import states is held by a test.** Two files of different
  boxes that changed together twice with no arrow joining them need a test that
  imports both (`pageContract.test.ts` is the page's). Within a box, changing
  together is what makes it one; a pair whose agreement the compiler holds is
  listed in the test, with why. The history it reads is
  `public/data/architecture.json`, which `node tools/architecture-history.mjs`
  refreshes here.
- **A folder named `browser/` is the only place the DOM exists.** Everywhere
  else is plain node, and is tested there. This is what lets the same code
  render pages at build time and answer commands in the browser, and it is the
  one requirement that outranks the folder layout.
- `src/platform` must never import from `src/features`. The dependency only
  points one way.
- **A feature must load in node.** The build loads every feature for its
  stills and a tool loads them for their sources, so a feature never imports
  the browser's copy of the site: a program is handed it (`Surroundings`).
- **Only `main.ts` imports a stylesheet, and only the list:** `vite.config.ts`
  loads every feature in node, and Vite's loader of that file stops at a
  stylesheet anywhere in what it loads, and dev, the build, the tests and the
  hooks with it. **A feature's stylesheet styles what the feature writes**: a
  rule the markup of more than one box meets is the frame's, so that deleting
  a feature takes no other box's look with it, and one only a feature's
  markup meets is that feature's, so that deleting it leaves nothing behind
  (`architecture.test.ts` reads both from the classes each box spells out).
  Nothing else reads a stylesheet, so what one agrees on with its code is
  held by a test that runs both (`skinContract.test.ts`).
- A test asserts a claim about the world, not the shape of the code. When a
  test fails, first ask whether the claim was wrong — twice tonight it was.
- **No dependency that is not a requirement.** `eclipsi26` and `heatwave` ship
  with no `package.json` at all; this repo has three devDependencies that
  matter — Vite, TypeScript, vitest — beside their types, jsdom for the
  browser tests, and vitest's coverage reader (see `DECISIONS.md`), and zero
  runtime ones. Adding another needs a reason written down in `DECISIONS.md`.
- Comments say *why*. The code already says what.
