# Architecture

A static site with no runtime dependencies. The one requirement that outranks
everything else is in `CLAUDE.md`: **the content is in the HTML**. Every shape
below follows from it, and `src/architecture.test.ts` is what keeps them true —
each claim here is a test there, and breaking one fails `npm test`.

---

## 1. Two halves

```mermaid
graph TD
  main["src/main.ts<br/><i>the composition root</i>"]
  features["src/features/<br/><b>what this site does</b>"]
  platform["src/platform/<br/><b>the frame it stands in</b>"]
  content["content/<br/><i>markdown — a file is a page is a URL</i>"]

  main --> features
  main --> platform
  features --> platform
  platform --> content

  linkStyle 2 stroke-width:3px
```

`src/platform/` is everything that would still be here if every feature were
deleted: the site, the markdown, the shell over it, the page, the terminal, the
navigation between pages.

`src/features/` is one folder each. A feature owns all of itself — its rules,
its commands, its screen, its storage, its stylesheet — so that deleting the
feature is deleting the folder, its line in `allFeatures.ts` and its lines in
`src/styles.css`, which names every stylesheet in the order of the cascade
(a box's parts through its own, as `lcars.css` names the display's) and is
the only one code imports: `vite.config.ts` loads the features in node, and
its loader stops at a stylesheet (`DECISIONS.md` says more). A feature's
stylesheet styles only what the feature writes; a rule the markup of more
than one box meets — a program's textarea, a board of standings, a file
shown in a test's example — is the frame's, which offers it, so deleting a
feature takes no other box's look with it; and a rule only one feature's
markup meets is that feature's, so deleting it leaves none of its rules
behind.

**The thick arrow only points one way.** The frame never imports a feature. If
it did, you could not read the frame without knowing what a *theme* or a *sky*
was, which is exactly the state this replaced.

---

## 2. The features

```mermaid
graph LR
  subgraph fs["src/features/"]
    world["<b>world</b><br/>the pipeline of 2000, the rasteriser,<br/>the mark in the header, the tab icon,<br/>the page with the dials"]
    theme["<b>theme</b><br/>light, dark, system;<br/>the command and the half-moon"]
    sky["<b>sky</b><br/>two layers of stars,<br/>drifting or driven"]
    debt["<b>technical-debt</b><br/>what shortcuts cost,<br/>compounded"]
    meetings["<b>developer-meetings</b><br/>what a week of meetings<br/>costs a week of work"]
    headline["<b>headline</b><br/>the home headline, typed over<br/>with what else the page says"]
    posttests["<b>post-tests</b><br/>a blog post compiled into its test,<br/>live, with the compiler's rules"]
    fishmarket["<b>fish-market</b><br/>the Dutch auction of 2000 and the<br/>agents that won it, with a seat for yours"]
    lagoon["<b>lagoon</b><br/>a commons that breeds, the bots<br/>that share it, and a seat for yours"]
    maze["<b>maze</b><br/>the VRML maze generator of 2001,<br/>its dig and its spheres, Java's random"]
    firstnetwork["<b>first-network</b><br/>letters told apart by backpropagation,<br/>the visitor's own among them"]
    bowlingkata["<b>bowling-kata</b><br/>Robert C. Martin's kata, commit<br/>by commit, each one run in the page"]
    testsasexamples["<b>tests-as-examples</b><br/>the same tests against a dispatcher<br/>refactored, and one with a bug"]
    gherkingenie["<b>gherkin-genie</b><br/>a scenario, the steps it wishes for,<br/>and the scenario run once they exist"]
    smallsteps["<b>small-steps</b><br/>a row that fills at random: a red<br/>put right at once, clean steps between"]
    guesstherule["<b>guess-the-rule</b><br/>sequences marked by a hidden rule,<br/>and the rule to find, from 2020"]
    stepnames["<b>step-names</b><br/>a sentence read as a method,<br/>and the tests a post becomes"]
    architecture["<b>architecture</b><br/>the source read as a graph:<br/>boxes, arrows, the rules on them,<br/>and its history: what changes, and with what"]
    portfolio["<b>portfolio</b><br/>a flag: the lists with pictures<br/>as cards the width of a program"]
    fibergochi["<b>fibergochi</b><br/>the student pet of 1999, its rules<br/>and its drawings, kept in the browser"]
    adventure["<b>adventure</b><br/>the text adventure of a first-year lab,<br/>sixty-four rooms, playable"]
    thesis["<b>thesis-results</b><br/>the measurements of the thesis,<br/>as a table with its bars"]
    packages["<b>packages</b><br/>what npm counted, year by year,<br/>for the packages strangers install"]
    rocket["<b>rocket</b><br/>a relativistic rocket: the trip<br/>on board, at home, and its fuel"]
    nextword["<b>next-word</b><br/>a language model reduced to<br/>counting which word follows which"]
    weather["<b>weather</b><br/>days over a threshold, year by year,<br/>and the open data it keeps"]
    air["<b>air-quality</b><br/>NO2 by the hour and the month,<br/>and the open data it keeps"]
    sea["<b>sea</b><br/>the sea's surface off the coast,<br/>a day at a time, and the open data it keeps"]
    barcelona["<b>barcelona-series</b><br/>Barcelona's mean temperature since 1780,<br/>month by month, and the open data it keeps"]
    writings["<b>writings</b><br/>the essays and talks the pages list,<br/>as a tool for an agent"]
    recipes["<b>recipes</b><br/>a flag: bigger nodes for the blueprints,<br/>two sources crossed in one"]
    lcars["<b>lcars</b><br/>a flag: the blueprints as a starship's<br/>display, worked by pressing pads"]
    steps["<b>steps</b><br/>a flag: the blueprints as numbered steps,<br/>sentences whose words are changed,<br/>beside the board"]
    plain["<b>plain</b><br/>a flag: the blueprints in plain words,<br/>box, setting and answer"]
    search["<b>search</b><br/>a page by what it says: the command,<br/>and the header that types it"]
  end

  world -. "turning, handed over by allFeatures.ts" .-> sky
```

No feature imports another — a test says so — and the one dotted line here
is not an import: the composition hands what the world announces to the sky,
and §6 is about it. Every feature is an island: cut it out and nothing else
notices.

---

## 3. What a feature plugs into

`Feature` is the whole contract, and every part of it is optional.

```mermaid
graph LR
  feature["a Feature"]

  feature -- "programs" --> programs["a Program<br/><i>an input and an output:<br/>§4 makes it all five ways</i>"]
  feature -- "tools" --> tools["offerTools<br/><i>a tool for an agent in the<br/>reader's browser, written in node</i>"]
  feature -- "flags" --> flags["the flags command<br/><i>a trial a reader switches on,<br/>kept, read off ?name=on,<br/>marked as data-flags on the root</i>"]
  feature -- "commands" --> shell["the Shell<br/><i>alongside the site's own</i>"]
  feature -- "apps" --> apps["mountApps<br/><i>a ::name in the markdown</i>"]
  feature -- "stills" --> stills["fillStills<br/><i>what a program's place holds<br/>in the HTML, before any script</i>"]
  feature -- "sources" --> sources["refreshSource<br/><i>open data, a finished year<br/>at a time, before a build</i>"]
  feature -- "nodes, pinTypes" --> nodes["a blueprint's nodes<br/><i>its data as sources, wired<br/>to steps, statistics, pictures:<br/>§9</i>"]
  feature -- "benches" --> benches["another bench for a blueprint<br/><i>behind a flag, in the<br/>workbench's place: §9</i>"]
  feature -- "words" --> words["other words for a blueprint's parts<br/><i>behind a flag, said by the<br/>workbench's phrasebook: §9</i>"]
  feature -- "install(prompt)" --> once["once, when the page is set up"]
  feature -- "arrive(page)" --> moved["every time the page changes<br/>without a reload"]
```

`main.ts` collects the browser's from `allFeatures` and hands them to the
frame; `vite.config.ts` collects the stills, and `tools/refresh-data.mjs` the
sources — the two that happen in node. The frame knows the shape and no feature by name.

---

## 4. A program, read five ways

A demonstration used to be an app: a function of a DOM node that drew its own
dials and ran its own arithmetic. Most of them were a pure function underneath
already, with the dials copied from one app to the next. A `Program` says the
function out loud — its parameters, and `run(values) → { text, html, data }` —
and the frame makes the rest from that.

```mermaid
graph LR
  program["<b>Program</b><br/>name, summary, parameters<br/>run(values) → text, html, data"]

  program -- "programStill<br/><i>node, at build time</i>" --> still["the still<br/><i>$ name, and the figure it answers</i>"]
  program -- "programCommand" --> command["a command<br/><i>name --option value</i>"]
  program -- "browser/mountProgram" --> dials["the dials on its page<br/><i>run again on every move,<br/>the line that would ask the same under them</i>"]
  program -- "plugin/programTool" --> tool["a tool for an agent<br/><i>its JSON schema is the parameters, and show;<br/>the answer is summary, data, url, shown</i>"]
  program -- "plugin/programNode" --> node["a node of a blueprint<br/><i>its dials its inputs, the figures of its<br/>answer its outputs, its picture on the board: §9</i>"]
```

A page can show a program small: `::technical-debt --shortcuts` in the
markdown puts only that dial in the reader's hand, leaves the others where they
start, and draws the program's `glance` — one figure — instead of all of its
answer. The home does that; the program's own page has the whole of it.

A parameter is a quantity with a range, or a choice among names. Whoever asks
— a slider, a command line, an agent — is settled by the same `settleValues`,
which refuses what is out of range rather than moving it.

The dials and the tool meet on the program's host, by two events:
`PROGRAM_ASKED` in, which is how an agent's call moves the dials the reader is
looking at, and `PROGRAM_RAN` out, which is how whatever a page draws around a
program keeps in step without being part of it. The rocket's star map is that:
its feature brings an app by the program's name, the app mounts the program's
dials and puts the map above them.

```mermaid
sequenceDiagram
  participant agent as an agent in the browser
  participant tools as browser/offerTools
  participant nav as the navigation
  participant host as the program's host
  participant dials as browser/mountProgram

  agent->>tools: rocket { to: "Tau Ceti" }
  tools->>tools: settleValues, run
  opt show is not false
    alt the program is not on this page
      tools->>nav: goTo(the page with ::rocket)
    end
    tools->>host: PROGRAM_ASKED { to: "Tau Ceti" }
    host->>dials: the dials move, it runs again
    dials-->>host: PROGRAM_RAN, for the star map
  end
  tools-->>agent: { summary, data: the trip, url, shown }
```

A tool is written in node, as an `AgentTool` (`plugin/`): what it takes, and
an answer — words, figures, the page it is about, and what to show the reader.
The browser only registers it and decides whether to show. Every answer has
the same shape, and one that can show says whether it did, because an agent
that cannot tell what the reader has in front of them cannot talk to them
about it. Showing is what a tool does unless the agent asks otherwise.

Besides the programs, the site offers what is about itself (`agent/`): `read`,
a page as its markdown, and `search`, the pages that say some words — neither
moves anything on the reader's screen. The prompt is offered too, as one more
tool, `shell`: a line is run as if typed, echoed where the reader sees it, and
answered with what it printed. A browser without a model context — most of
them, while WebMCP is a draft — is offered nothing and loses nothing.

Not every demonstration is a program. The ones that keep a session —
the Fibergochi, the adventure, the lagoon, the fish market, the letters drawn
by hand, the next word written one at a time, a week of meetings painted on a
calendar — are a state and a step, not a function of their dials, and stay apps.

---

## 5. A command, and the thing it causes

The shell returns an `Outcome`: text, html, an error, and the two effects that
are the shell's own business — `navigate`, because a shell over a site moves
around it, and `clear`, because a shell has a screen. `Command` and `Outcome`
live in `platform/command/`, apart from the shell: they are what the features,
the programs and the flags agree on with it, and the boxes everything needs
should need nothing that changes as often as the shell does. The terminal, the
shell's face in the browser, is in `platform/shell/browser/`; the move between
pages, which writes the page's `<main>` again, in `platform/page/browser/`.

A feature's effects are **not** on that list. `Outcome` used to carry a `theme`
field, and that was the frame carrying a feature's vocabulary. Instead:

```mermaid
graph LR
  subgraph tf["features/theme/"]
    cmd["themeCommand(theme)<br/><i>words: which are choices,<br/>what to say back, when to refuse</i>"]
    port["<b>Theme</b><br/><i>apply(choice) → what it settled on</i>"]
    impl["browser/BrowserTheme<br/><i>storage, the root element,<br/>the system preference</i>"]
  end
  fake["a fake, four lines<br/><i>in themeCommand.test.ts</i>"]

  cmd --> port
  impl -.->|implements| port
  fake -.->|implements| port
```

The arrow into the port is the point: the command depends on what it needs, not
on the browser that provides it. The half worth testing is the half about
words, and it is tested without a DOM.

---

## 6. The connector: the sky follows the world

The stars used to live inside the worlds app, on the reasoning that a hand on
the world moves them together. True — and no reason for one to be written
inside the other.

```mermaid
sequenceDiagram
  participant hand as a hand on the world
  participant world as features/world
  participant signal as Signal&lt;Turning&gt;
  participant sky as features/sky

  hand->>world: drag
  world->>signal: send({ byRadians, tiltedBy, seconds })
  Note over signal: the world does not know<br/>whether anyone is listening
  signal->>sky: follow(...)
  sky->>sky: take the wheel from the CSS drift,<br/>then slide the stars
```

The world announces to nobody in particular. The sky says what it can follow —
`Turns`, in its own words — and does not know what that will be. The one line
that joins them is in `allFeatures.ts`, where the features are put together:
`skyFeature(turning)`, and the compiler checks there that what the world
announces is what the sky can follow. Neither imports the other. Delete
`features/sky/` and the world still turns and still says so, to an empty room,
which costs nothing; delete `features/world/` and the sky still drifts, and the
line goes with the world's.

---

## 7. The same code, twice: node and the browser

This is the shape the founding requirement forces, and the one that would
actually crash if it were broken.

```mermaid
graph TD
  md["content/*.md"]

  subgraph node["at build time, in node — no DOM exists"]
    site1["Site"]
    doc["renderDocument"]
    html["dist/**/index.html<br/><b>the words, in the HTML</b>"]
  end

  subgraph browser["later, in the browser"]
    site2["Site<br/><i>the same markdown, via virtual:site</i>"]
    shell["Shell<br/><i>ls, cd, cat over the same content</i>"]
    feat["the features"]
  end

  md --> site1 --> doc --> html
  md --> site2 --> shell
  html -->|"is already readable, and then"| feat
```

A search engine, a reader with no JavaScript, and a reader on a slow line all
get the finished page. Everything the script does afterwards is an improvement
on a page that already works.

Which is why **a folder named `browser/` is the only place the DOM exists**.
`renderDocument` runs in node; anything it can reach that said `document` would
crash the build. The test walks the import graph from `renderDocument` and
checks every file it reaches.

The one place the frame names a field belonging to a feature is
`declaredAppearance`, and it is there for the same reason: a page that insists
on night has to *be* night in the HTML, before a stylesheet paints and long
before a script runs. So the document writes `data-page-theme` and `data-sky`
from the front matter, the navigation keeps them in step across a move, and the
features read them back off the root. Nothing else in the frame knows what
`dark` or `stars` mean.

---

---

## 8. The rules, and where they are enforced

| Claim | Enforced by |
|---|---|
| The DOM lives only in folders named `browser/` | `architecture.test.ts` |
| `src/platform` never imports `src/features` | `architecture.test.ts` |
| Nothing reachable from `renderDocument` touches the DOM | `architecture.test.ts` |
| Every feature folder is installed in `allFeatures` | `architecture.test.ts` |
| No code but `main.ts` imports a stylesheet, and it only the list; `styles.css` reaches each one once, and alone names another box's | `architecture.test.ts` |
| A feature's stylesheet styles only what the feature writes, and the frame's nothing only one feature writes | `architecture.test.ts` |
| Every feature folder is drawn in this file | `architecture.test.ts` |

The last one is why these diagrams should still be right when you read them: a
feature that is not in them fails the build.

---

## 9. A blueprint: a program drawn as boxes and wires

A program, in §4, is a function with dials; a blueprint is many functions
wired together by a reader. Each node is a `NodeKind` — typed inputs, typed
outputs, and a pure `run` — and each wire carries one type, drawn in its
colour as Unreal draws its pins: a number, some words, yes or no, a table, a
graph of the source. The frame brings the nodes every blueprint has; a
feature brings the ones about its own data, and the composition gathers them,
so a blueprint can wire the weather to the air without either feature
knowing the other.

A kind is written with `defineNode`, which holds its run to what it
declares: the run makes every input its type before a node is handed it, a
number a number, words words, a table a table, nothing where an input may
be left so, and the kind reads no input it does not declare, gives every
output it does and no other, each as its type says, and says what it
settled, or how a figure is read, only of its own pins, or does not build.
So a kind converts nothing, but in two places the types do not reach: a
figure a program's answer does not hold this time, a break-even never
reached, comes as nothing at any input, which the sea's day by day reads
as a year that is none; and the NO2 kinds' days are told to be one of the
three their editor offers, since the run hands words. What flows along each
type of wire is said once (`PinValues`), and a feature that brings a type
says what flows along it in its own folder, by declaring that again, as the
source's graph does (`graphType`). The lists of a feature's nodes and the
kit hold them as `NodeKind`, which each of them is, and so is a program's
node, whose pins are its program's.

```mermaid
graph LR
  text["a fenced ```::blueprint<br/>in a page's markdown"]
  lines["text/statementsOf<br/><i>one node a line,<br/>knowing no kind</i>"]
  parse["text/parseBlueprint<br/><i>with the kinds: a name<br/>that fits an input is a wire</i>"]
  run["run/evaluateBlueprint<br/><i>in the order the wires need;<br/>what did not change is kept;<br/>a file on its way is waited for</i>"]
  still["still/blueprintStill<br/><i>node, at build time:<br/>the board, the blueprint drawn,<br/>its text</i>"]
  open["workbench/OpenBlueprint<br/><i>the one open: its history, its runs,<br/>the reader's own version, kept</i>"]
  bench["workbench/browser<br/><i>the canvas and the board:<br/>wires dragged by hand</i>"]
  other["a feature's bench<br/><i>behind a flag: lcars, a schematic<br/>laid out by the display, pads,<br/>conduits run and modules moved by hand</i>"]

  text --> lines --> parse --> run
  run --> still
  run --> open
  open --> bench
  open --> other
```

The blueprint is only data, so it has a text, and the text is what a page
writes, what a link carries and what the content test runs: every blueprint a
page writes must read without a problem and answer at every node. It is read
in two steps: its lines first, each as the node it writes, with its line,
knowing no kind there is (`statementsOf`); then, knowing the kinds, each
value written on a node as a wire, where it names a node whose output could
go into that input, or else as what the input takes (`parseBlueprint`). A
line that cannot be read is told as a fact, by its line, not in words
(`Unread`): whoever shows it says it (`unreadSaid`), the text's panel in the
words its bench calls the parts of a blueprint by, an agent's tool in the
canvas's own, which the text is written in. What
reading the text and writing it (`printBlueprint`) agree on is said once:
where an input holds words of its own, a column's name, a caption, a bare
name written there is those words (`holdsWords`); and a node the text does
not name is called after its kind, numbered apart from every other, as a node
a bench puts in is, a column a join brings beside one of the same name, and
a blueprint a reader begins or a link brings among their own (`uniqueName`),
every name a line gives kept for its own line first (`namesReadOf`). So a
page's text names only the nodes a wire comes from; the text a bench gives
a reader to write in names every node, since a line written among its lines
as a page writes one, with no name, would otherwise take the name of the one
of its kind under it, and with it where that one stood; and what a link
carries and a browser keeps names each node that would be read back as
another, the second of two pictures once the first was taken out, so that
every node is called what it was (`printBlueprint`, its `names`). Read, the
text says on which line each node is written (`BlueprintRead.lines`), and a
bench opens it at the line of the node chosen.
Yes and no are read one way by the text and by a run, 1 and 0 among them
(`flagOf`): the text says what is wrong with a value that is neither, and a
run, which must hand a node yes or no, takes it for no; and so do a box for
yes or no and the words a value is said in (`saidBy`), so that a dial typed
1 while it turned nothing, and wired since into yes or no, is ticked and said
yes where it draws what yes draws. One place
can hold many, each under a `## Title` line with what it is about in `#`
lines — remarks to the language, so each one's lines are a blueprint as they
stand (`examplesOf`): the still draws the first and writes out every one, and
the workbench opens on the first, or on the one the address names, and offers
the rest in its Examples menu, keeping the reader's changes to each apart.
What could come next after a node (`suggestionsFor`) and what an output gives
(`peekOf`) are read off its result in node, where they are tested; the
workbench only offers them — under the canvas, and beside an output's name,
where the look stays open as the blueprint runs again (`openPeek` gives back
a `Peek` the canvas shows each run in, in place) and closes once what it
looked at is gone; the display's look, under the module chosen, is drawn
again with it at every run.
After a table, what comes first is keeping some of its rows — the years
measured whole, and some of each key that holds more than one value, the
season speaking for the months, every row at first, so that nothing changes
until a value is chosen — since that is what a reader looks for first; and
it takes none of the eight places of what else is offered. What is taken
there, or from the menu with one node chosen that something can come after
(`OpenBlueprint.followable`: not a picture, which gives nothing, nor a dial,
which a hand wires into what it turns), is put in after that node, wired
into its first input, where that takes what the node gives
(`OpenBlueprint.follow`, `putAfter`), at either bench, as one step: into the
chain (`withStepAfter`), whatever read the node reading it, where it changes
nothing yet — run once on its own, on what the node last gave, it gives that
back as it was (`sameTable`; a graph, as the table of its files), as a filter
keeping every row does until a value is chosen on it; beside the node
otherwise, a picture, a statistic, a table grouped into other rows, the ten
with the most, a join, a step that cannot run yet, so that no answer moves,
or stops, that the reader did not move. On the canvas, a ＋ halfway along a
wire (`plusesOf`: every wire out of the one node chosen, the wire chosen,
the wire under a hand's pointer, and none out of a dial) opens the menu of
what takes what the wire carries, and what is taken is put in after that
output (`putAfter`, the output named) by the same rule: into the chain
where it changes nothing yet, whatever read the output reading it, not only
the node the wire went into; beside it otherwise. Taken out again, by Delete
or by Take out in the row under the canvas, beside Rename and what could
come next (`NextRowView`), which a finger presses for want of a Delete key,
or by Remove at the display, as one step
(`OpenBlueprint.takeOut`), a node leaves what read it reading what fed it
(`withoutStep`), through the one input of the node whose feed fits where it
went — a table for a table, the graph of the source for the table of its
files — fed by anything but a dial, and the line says which reads what; what
read a join, two tables, or a figure off a trend, which no input of it was
handed, is left with nothing, as a node taken away leaves it; and a dial
that turned nothing else goes in the same step, and is said. The canvas
makes room for it as it puts it in (`placedAfter`): whatever stands to the
right of the node moves a column further on, as far as the step needs and no
further, and the step stands in the column made; the display lays its
modules out itself. A node on the
way to no picture (`reachesAnswer`, gathered by `noAnswerOf`) is drawn
dashed wherever it is drawn, the still and the display included, and its
foot (`footOf`) says first that it changes no answer, while the blueprint
paints something. A kind is found
in the menu, at either bench, through one search (`kindsFor`), by its title,
its name, and the words its own file may say a reader would look for it by
(`NodeKind.words`: filter, for Keep rows; chart, for Bars), those a word
names whole before those a word only begins. Each says, too, what it does as
a step, in a sentence its own file writes (`NodeKind.sentence`), for a bench
that lists a blueprint as steps rather than drawing it: what it does to the
rows it is handed, a blank where one of its inputs fills it, and a part in
brackets said only where every input it names holds something — Keep the
rows where {column} {is}[ {value}] — read into words, blanks and runs by
`sentenceOf`, which imports nothing, and said by its title and its inputs'
labels where it writes none (`sentenceTemplateOf`). A test beside the
features holds that each names only inputs of its own and leaves unsaid
only what its kind does without and the one table the step before hands it
(`handedInputOf`), so that a join, handed two, names both; another fills
the sentence of every step of every blueprint the pages write, and reads
one plain sentence from each. A
kind on trial (`NodeKind.flag`) runs for everyone and is offered only to a
reader with its flag on, which the composition hands the workbench. A step
that sorts rows into groups — a group, the most of each, the partners of a
join, two times of a day — puts each row into its group as it comes
(`groupedBy`), and one that takes the mean of each key — the season taken
out, the cells of a heat map, the sea's normal for each day — adds each
number to its key's sum as it comes, in the order it came (`meansBy`): each
goes through its rows once, where copying a group again for every row it
gained made a step over the hours of every year of a measuring point take a
frame's time, or several, whenever a dial before it was turned. A filter
puts each row, or each file of a source, to one of a closed list of tests
(`ROW_TESTS`), each saying what it is called and what it asks for: one
value, which a cell is or is not; an end, where the rows it keeps start or
stop; the two ends of a stretch; several values; some words; or nothing.
That is all the editor of its value reads to offer one (`resolvedEditor`) —
one of the column's own, an end that on the board slides along its
numbers, a stretch — and all the filter reads to keep every row while
nothing is written yet (`keptRows`), so that a test added to the list is
offered as it asks, with no other list to add it to. The editor reads the
test, and the column, as the filter's last run took them: a dial's, where
one on the board turns them, and never what was written on the filter
before a wire was drawn over it, which no run reads. The code names a test
only by a name the compiler knows to be one (`RowTest`): the one a filter
starts at, the one the next step offers, the one a filter given another
column asks. A name a blueprint writes, or a dial hands, means a test only
where it is that test's own (`rowTestOf`), never what every object answers
to, toString or constructor, which the filter refuses as it refuses any
name there is no test of, naming the tests there are; a formula's
functions, a group's ways of summing up and the source's measures are
looked up the same way, each only among its list's own. The
pictures are markup, the same at build time and in the browser, keyed so
that the browser can change them in place and a bar that grows is seen to;
what the keyboard is in is never moved as they are (`morphInto`), so that
it stays on a button when what stood before it goes. A trend gives the
straight line it fits as well as its figures (`StraightLine`, along wires
of a type of their own, `line`), and bars and lines of the same two columns
draw it over what they show, from the first x it was fitted through to the
last, the frame taking in the whole of it but below the bars' axis, where
it stops (`lineOver`, `fitLine`), with how much it changes each decade by
its end, over whatever the picture draws under those words, its bars or its
points, the axis keeping a line of them free over its highest
(`scaleOf`'s room), and in what the column it is of counts, by its unit or else its
name, the trend's own foot saying it the same (`lineSaid`), so that a
picture draws the line its words promise;
bars draw it only while they stand in order of what it runs along, none
missing between them, since a bar stands a band from the next whatever lies
between them and over any others it would not be straight, and say so in
their caption where they leave it out. A node
may say of a figure it gives that it is a change, and how it is read
(`Ran.changes`: a trend's for each ten, a decade, which way it goes each
decade, from `changesAlong`); the run hands that on with the figure, to
whatever a wire brings it to as it is (`RunContext.changeOf`), and runs a
node again where it changed, so that a number on the board says a trend's
change with its sign and which way it goes, +5.65 days a decade, more each
decade (`wayOf`), and a count, or a correlation, as it always did. A
choice may say what it is where its name does not (`Choice.about`, the
kinds of day saying what each counts, `dayKindSaid`), and a dial that
chooses it says so under it, on both benches' board and in the still
(`dialsOf`): torrid nights, the daily minimum at least 25 °C; and a node
may say what it took a value it was handed to mean, where more than the
value decides it (`Ran.means`: the days of a kind, their threshold moved
to 22, at least 22 °C), which the dial says in place of the list's line,
from the last run that took that very value. A choice
that pools many series in one table, side by side, says so
(`Choice.pools`: every station, every measuring point, every point of the
sea), and a picture of one series says it is one (`NodeKind.oneSeries`:
bars, and lines unless they are split); a dial whose node is drawn, however
far along its wires, as one series (`reachesOneSeries`) leaves those choices
out of its list, unless one is what it is set to; a node that can only refuse
one offers none (`no2-hours`, whose hours are of one measuring point at a
time); and a picture of one series
handed a table where an x comes more than once is refused in words, naming
what tells the rows apart (`comesAgain`): each year comes more than once:
choose one station. Under a picture, the board and the still name the few
rows a step before it left out of what it shows, three at most, by their
keys as a reader names a row, when it is the finest first, June 2026, hour
16 of June (`timesOf`), and by the step (`leftOutOf`, followed back from
the input a picture shows, or the tables a chart draws, along the tables
its rows come through, never along a number a step was only handed; a step
left rows out where it gave back some of the very rows it was handed, which
`rowsLeftOut` works out of one step for whatever says it): 2005 and 2026
left out by Only the whole years, under a change each decade worked out
without them. Over a picture drawn with no rows, the board says which step
left it none and how many it was handed, on each side of a join, or that
a reader writes them into it, with a way to it (`emptiedBy`, followed back
the same way to the nearest step handed rows that gave none, a side of a
join handed none followed first, or to where the rows come from, where
that gave none). Straight under the picture, before all that, they say the
words a reader wrote in its caption, on the one line its field holds
(`CAPTION`: the last input of every picture of the site, the frame's, each
feature's and each program's, which none asks for, carried as
`Painting.words`; written on several lines, in the text, they are said
with a space where each ended, by `oneLine`, which `saidBy` says every
field of one line with, so that the field shows what the board says).
A node held back is held back by the first node back along its wires that
is not held back itself (`evaluateBlueprint`), and its foot names that one
by the title a reader knows it by, never the name the text gives it: it
waits for it while it fetches a file, and is held back by it where it
cannot run (`footOf`, at both benches, in the still and to an agent); one
given nothing to read where it has to be says to choose where it reads it
from, naming each input by the label a reader sees on the node, and the
board and the still say the same of a picture that lacks one.
What the board shows, at either bench, is read off a run in node too
(`cardsOf`): for each note, its words, where it has some, among the
pictures where the blueprint has it, under the title a reader gave it and
with no way to how it is worked out (a note paints no picture, only
`Painting.words`; its module at the LCARS display shows the first lines of
them, wrapped as the still's canvas wraps them, `wrapped`); and for each
node that paints, its picture, or why there is none —
and where a node before it cannot run, however far back, that node by its
title and why, with a way to it, where it said it was fetching a file no one
was bringing; fetching only while a file is on its way, and nothing before
the blueprint has run. A run that cannot answer a node anew keeps what it
gave the last time one did (`NodeResult.was`, carried through every run
that cannot answer it either, forgotten once it answers, never across
examples, since opening one starts its runs afresh, nor across a node
written again as another kind under the same name), so that the board
keeps the last picture there was, greyed, under why: it does not blink out
while a station's file comes or a filter leaves a trend one year. It greys a
beat late, so that a run quick enough is not seen to, and a card has its
parts in one order whatever it says, so that the picture is changed where
it stands and grows back into colour. Under every picture, How is this
worked out? chooses the node that works it out (`workedOutBy`): the one
that feeds the input a picture shows as it is handed it, which its kind
names (`NodeKind.shows`: a number's value, a table's table), so the trend
for the change each decade; or the picture's own, for a chart, which draws
what it shows itself; or none, where what it shows is handed nothing,
which the bench says, choosing the picture's own. What the picture stands
on (`lineageOf`: itself and every node a wire brings something from,
however far back) is lit, with the wires into it, and the rest stands
back, at either bench, for as long as that node is the one chosen; the
title is a title, no longer a button. A
field
its kind says a reader pastes into (`Editor.pasted`, the table of Your
numbers) is chosen whole whenever it is reached until a hand writes in it,
so that a paste takes the place of what it holds, has a line a row however
long, and a Clear under it; a paste that does not read names the first line
that cannot be a row, by its number, as it reads, and why: too few values
or too many, or a line of names standing where a row should, as where a
range is pasted after another.
`platform/blueprint` needs nothing but the escaping of markup and the slug a
heading is linked by, so the features' nodes, the plugin and the workbench
can all need it; the workbench
is needed by the composition, and by a feature that brings a bench of its own.

The engine stands in folders named for what they are, so that what a
blueprint is made of is found apart from what is done with it. At the root
stand the nouns — the `Blueprint`, `NodeKind`, `PinType`, a `Table`, what a
run gives (`Evaluation`, `Pending`), the `StraightLine` a trend fits — the
kit (`kitOf`, `fits`, `defineNode`, the kinds and the types every blueprint
has, `coreNodes` and `coreTypes`, and `aKit` for the tests), and the few
small rules shared beyond any one folder: a number as a reader reads it
(`numberSaid`), yes or no (`flagOf`), words said on one line (`oneLine`), a
name nobody has yet (`uniqueName`), markup (`tag`), and a file that may not
be there (`optionalRead`). Each folder is something done with them: `text/`,
the blueprint read and written as text, and the many a page holds
(`statementsOf`, `parseBlueprint`, `printBlueprint`, `examplesOf`);
`edits/`, the edits a bench makes, each a new blueprint, why a wire cannot
be drawn, and whether two blueprints are one to whoever looks at them
(`withStepAfter`, `withoutStep`, `wireRefused`, `sameBlueprint`); `run/`,
the run (`evaluateBlueprint`) and
what is read off it — a node's foot, a look at an output, what could come
next, how an input is written by hand and said, the dials, what a run
changed; `answers/`, what each answer of the board stands on, and what the
steps before it did to it (`lineageOf`, `workedOutBy`, `noAnswerOf`,
`leftOutOf`, `emptiedBy`); `layout/`, where nodes stand, how big they and
their wires are drawn, and how far the canvas looks from them (`NODE`,
`nodeShapeOf`, `tidyBlueprint`, `LEGIBLE`); `still/`, the
board and the blueprint drawn as markup, needing no page, for the still a
page holds before any script (`blueprintStill`, `renderBoard`,
`renderBlueprintSvg`) and for the browser after it — the blueprint drawn
where a bench shows one not to be worked on, as the list of steps' map
does, and a note's words broken into lines (`wrapped`), as an LCARS
module shows them, a line a row — with the stylesheets of the board and of
the blueprint drawn, which the board a bench draws, and the list of steps'
map, wear after a script too;
`tables/`, what is done to a table's rows and columns (`ROW_TESTS`,
`keptRows`, `pickColumn`, `groupedBy`, `meansBy`); `statistics/`, a fit,
ranks, a summary, and how a change is said; `sentences/`, each step said as
a sentence; `nodes/`, the kinds every blueprint has; and `paint/`, the
pictures they draw. The folders are inside one box, so no rule of the
architecture reads them: they are for whoever looks for something. They
were made by moving the files alone, in one commit, which the history reads
as a sweep and follows, each file keeping its past under its new name.

The workbench stands the same way. At its root is what every bench shares:
the blueprint open (`OpenBlueprint`), its steps for Undo (`EditHistory`),
what a run after a reader's own edit moved (`runToldOf`, `movedBy`), the
pictures of the board (`cardsOf`), the panels opened one at a time
(`PanelSlot`), what a key means (`keyCommandOf`), the kinds the menu offers
(`kindsFor`), where an output held lands and what a step hands on
(`landingOf`, `passedOnOf`), the kit called in plain words (`plainKitOf`),
and a blueprint carried in a link, or kept under a short name for its text
(`linkCodeOf`, `textOfLinkCode`, `hashOf`). `canvas/` holds where
everything stands on the canvas and where what is put in goes (`Camera`,
`sceneOf`, `pinAt`, `spotFor`, `freeSpot`, `placedAfter`, `placedAnew`,
`plusesOf`, `menuPlacement`), and what a press on it begins, and what each
move and letting go of the three simple hands asks, the view moved about,
the nodes chosen dragged and a rectangle drawn with Shift (`Tool`,
`toolFor`, `panTool`, `moveTool`, `marqueeTool`), which `Workbench.ts`
only carries out; `said/`, its phrasebook (`workbenchSaid`)
and the sentences made with it (`statusOf`, `footSaid`, `refusedSaid`,
`editSaid`, `runReportOf`); and `browser/`, what draws them. The
phrasebook is not all a bench says: a bench writes what its buttons are
called, and their titles, where it makes them (`Workbench.ts`,
`StepsBar.ts`, `LcarsConsole.ts`), and the help names the same buttons
again; of those, only Undo's and Redo's titles, which say what each would
take back or do again, come from the phrasebook, at every bench, and at
the canvas ＋ Node and Tidy's title, which name the nodes in a reader's
words.

A bench is what a page's blueprint is worked on at (`plugin/Bench`), and
there can be more than one. What is the same at every bench is not a bench's:
`OpenBlueprint` is the blueprint open — which of the page's examples, every
state it was in, what a run of it made, the reader's own version kept — and
it stands on no page, so it is tested in node. Every state it was in is a
step for Undo (`EditHistory`), but one a reader could not tell from the
last — the same nodes where they stood, written and wired as they were
(`sameBlueprint`), and drawn the same beside them, where the display put
its modules, which a module alone on the last row put a row further down
is (`standingOf`) — which is no step; and what a hand does to one input until it lets
go, a year typed into a field and the field left, a dial dragged, is one, so
that no Undo takes back something that changed nothing. In a box of several
lines a hand lets go at each line it ends and around each paste
(`controlFor`), so that a table typed by hand is taken back a line at a
time, not all at once. Each step is kept with the words it is said in,
worked out from the blueprint before it and the one it made (`editSaid`),
over what a reader sees — a dial set, said as the board says it, a station
by its name; a value written on a step, by the parts of its kind's own
sentence that hold it, as the step now reads (Keep the rows where year is
at least 2015, filled by `holdsOf` with what was just written on the step,
and on the dial that hands it a value, before the run it starts has read
it, and the rest as the last run left it), after its title where it has
one of its own, or else as its node's row writes it,
where the sentence would say it badly: a value rubbed out, of several
lines, or one a part of the sentence would leave a hole beside; a node added,
put in after another, taken out, or put on the board, with the node it
turns where it is called just as that input is; a wire drawn or taken
away; a node renamed, moved, or put elsewhere in the order the board
shows its pictures in — or given by whoever made it, where what changed does
not name it: Reset, Tidy, an agent's blueprint, a module carried to another
row of the display, which the blueprint does not hold. So Undo and Redo name
what they would take back or do again, at both benches, and the line says
what they did. `editSaid` is handed how the bench names a node — as the
bench calls it, where it says (`Keeping.called`), the list of steps and the
answers first a trend by the figure it works out, Each decade, as their
steps call it (`StepCards.calledIn`), or else by its title —, writes a
value and says a step, by `OpenBlueprint`, which knows the kit, so that it
needs nothing but the blueprint's shape, a value said as its editor says it
and a sentence read into its parts. Each of the
page's examples keeps its own steps for as long as the page is open, so
that one opened again is stepped back through as it was left, and is said
to be the page's own, as the page wrote it, the reader's own, or as a link
carried it, until it is changed (`OpenBlueprint.whose`), beside Reset at
both benches; of the others, whether the reader changed one is read from
what became of it on the visit, or else from the version their browser
keeps (`OpenBlueprint.mine`), which ● marks among the page's blueprints
(`openExamples`). All of it is told by the text the bench keeps of a
blueprint, and links to, which says nothing of what a bench draws beside
it: a module put on another row of the display is a step for Undo, and no
version of the reader's. A blueprint of the reader's own is begun at
either bench, on the whole window, from a source of the kit's, which
`openNew` asks for in words (`OpenBlueprint.begin`): the source alone, and,
once it has answered, the first picture the row of what comes next offers
after it that can be drawn of what the source gave, run alone on it first,
laid out beside it, as part of what was begun, which Undo does not take
apart; given too to one opened again still waiting for it, left, or loaded
again, before its source answered. The bench is told of the picture once
it is drawn (the `pictured` an `OpenBlueprint` is made with), and on the
whole window brings it into view (`BoardView.reveal`). It is
no example of the page's: the page keeps it in the reader's browser, by its
name and its text, for the place it was begun in (`BenchSetting.yours`),
read again before one is begun, renamed or thrown away, since another tab
of the page may have changed them, and kept on the page alone where the
browser keeps nothing; the address names it, and Examples lists it apart, to open, rename, or
throw away once asked again (`openExamples`). A link to it carries its
name, and whoever follows it has it taken in among their own under that
name (`BenchSetting.start.name`), the address naming it then. Ctrl+Z in a
field is the bench's Undo too (`keyCommandOf`), and the control a hand is
in shows what Undo put back: every input written by hand, in a node, in the
module the display is asked about, as a dial of the board, is drawn by one
row (`InputRow`), which keeps a field a hand is typing in, written the same
way, and builds again, the keyboard handed to it, a list, a box or a
slider once its input is written another way, where it would show nothing
it offers. A slider's ▶ plays it only while its bench is on screen, the
board or the canvas (`watchOnScreen`), as whatever moves on a page, since
each step runs the blueprint again, and stops where its dial is shown a
value it did not play, set otherwise. Only an input a hand writes has a control: a number, some
words, yes or no, a dial's value, as its type says (`PinType.writable`); a table is read
from what feeds it, so no bench offers to write one, and words written in
its place, which a run handed them as a table threw at, are no table: the
run lacks it as though nothing were written there, and what a filter offers
is worked out from a table only (`resolvedEditor`). What a node and the
display's query agree on of it, which no import between them says,
`inputContract.test.ts` holds. The workbench is one view of
it, with a canvas and wires to drag, and what it decides about the canvas it
decides in node as well: where everything of the blueprint shown stands
(`sceneOf`, once for each blueprint), which draws the wires, finds the pin a
wire is let go on (`pinAt`), the output a finger's tap takes a fingertip
from it, or the node whose pin a press comes down beside while one is held,
and says what a rectangle takes in, and what each node and pin is called
there, for whatever names them; what a press begins, on a node, on a wire
or on nothing, with Shift or without (`toolFor`): the wire pressed chosen,
in place of the nodes; the view moved about with the hand, a press that
never moves letting go of what is chosen (`panTool`); the nodes chosen
dragged, a tremor of two units moving nothing, and kept where they are let
go as one step to undo (`moveTool`); or a rectangle that takes in what it
touches with what was chosen before, and gives back what it took in on
Escape (`marqueeTool`); each a `Tool`, whose moves and letting go the
canvas only carries out; which input of the node pressed next reads
an output whose pin was pressed and is held, where only one takes it, which
are to be asked for, where several do, or why none can (`landingOf`), the
asking done at the node, each by name, in the browser (`openWhich`), and the
output of a step it hands on, held next (`passedOnOf`); where a
node added stands (`spotFor`) — a column to the right of what feeds it, or to the
left of the input it turns, or, for a note added with a node chosen, under
that node, which it is about, and right after it in the blueprint's order
(`withNode`), then down or up to the nearest place where it stands on no
other (`freeSpot`); and how far the view moves to bring it in
sight, no further than it has to, into the part of the canvas a reader
sees (`Camera.reveal`), and, for a node the board takes
a reader to, how near it comes for its title to be read, never further than
`LEGIBLE` (`Camera.lookAt`), which is as far as Fit looks from too, in the
page as on the whole window (`Camera.fit`), a whole fitted clear of +, −
and Fit over the canvas's right edge (`Fitting.aside`); and where the menu of kinds
stands, inside the part of the canvas a reader sees (`menuPlacement`),
which only the browser can measure, clear of the window's edges, of what
the whole window's main part has scrolled it under, of the line held over
its top and of the site's prompt over its foot (`seenRoomOf`), at either bench, the LCARS
display's decks measured as the canvas is, below the line held at their top, which stays
over the menu's shade. What was just done is told to
the blueprint open (`OpenBlueprint.tell`), by either bench, and kept until
the next edit, so a run that ends a moment later does not wipe it. What the
last edit did is the blueprint open's to say too (`OpenBlueprint.report`):
the edit is kept with every node's result as it stood before it — before
the first of a hand's edits of one thing, a slider dragged, a year typed
(`EditHistory.joins`) — set against each run after it by what a reader
could tell apart, not by what ran again (`changedOf`), and said in the
bench's words (`runReportOf`) under the dials of either bench's board
(`BoardView`), with a figure as the number says it shows it
(`Painting.figure`), never read back out of its markup; on the whole
window, which each bench tells the board of (`onTheWholeWindow`), it is
brought into view once a hand lets go of what it did there. The same report
says which nodes it changed, and what each figure showed before, so that
the board marks those pictures and says under each figure what it was, the
canvas marks those nodes (`NodeShown.changed`), and the display those
modules (`SchematicShown.changed`), each in its own stylesheet. A value
written by hand is written through it too (`OpenBlueprint.write`), with
whatever the node's kind writes again because of it (`NodeKind.refit`): a
filter given another column keeps every row that holds a value of it — at
least its lowest number, or anything at all of words — and one given a test
its value keeps no row under lets the value go, keeping every row until
another is chosen; what it asked before is told, so no bench knows what a
filter is. A dial that turns such an input, and nothing else, is set with
it; where the input comes from a dial that turns others too, or from a node
no hand turns, nothing is written again, and that is told instead. What the
filters and the bench agree on, which no import says, `filterContract.test.ts`
holds, and `keepFilesContract.test.ts` of the filter of a source's files,
which asks what the filter of rows asks. The line
along the top of the canvas says what was told, or what a hand is in the
middle of, and apart from it what is under the pointer (`statusOf`), in
words kept in one phrasebook (`workbenchSaid`) that the help and the pins'
titles read too, and the bench's own buttons, its board and its menu; the
help, which the page points to and no longer repeats, says first how a
blueprint is read and changed, and its keys last, apart (`openHelp`). Every
word it says for a part of a blueprint — node, input, output, pin, wire,
dial, canvas, board — comes from one `Vocabulary`: the canvas's own, or
other words a feature brings behind a flag (`Feature.words`, chosen by
`wordsOf` and handed by the composition as benches are), in which
`workbenchSaid.in` says every sentence, so that one written later says them
without knowing of the flag. `plain` brings box, setting and answer, and,
since its words say so, the kinds of node called by the plain titles their
own files give them (`NodeKind.plain`, put in their place by `plainKitOf`):
Bar chart for Bars, which its stylesheet cuts first where a box has a title
of its own beside it. Where a sentence comes from the blueprint itself, the
bench says the parts of it that name a part of a blueprint in its own
words (`footSaid`, `refusedSaid`, `unreadSaid`); a test of the feature
walks every sentence of the phrasebook, every kind of the site's kit and
every hand on the workbench, a line of the text that cannot be read among
them, and finds none of the canvas's words. A bench a feature
brings is handed them (`BenchSetting.words`), to say them or keep its own:
the LCARS display keeps its own, the words its help says, modules, the
ports at their ends, and conduits that feed what they run into
(`lcarsWords`), which the blueprint open says what was done in too, so
that Undo names a step as the display's line does, and hands on to what
the display says beside it (`OpenBlueprint.phrases`): its text, One module
a line, and what of it cannot be read, fed from a module; and the list of
steps says them, its kinds called as the canvas calls them. Whatever bench opens
a blueprint hands it the words it says things in (`OpenBlueprint`'s
`words`), and it says them in its phrasebook's sentences. A feature can bring another bench
behind a flag (`Feature.benches`, chosen by `benchOf` each time a place is
filled):
`lcars` lays the same blueprint out as a schematic on a grid (`schematicOf`:
the tidying's columns, a row for every module and for every conduit that
only passes a column — the row a hand put it on, for a module it moved —
and a lane for each output in the channels between),
shows on each module's face what comes into it, by name, what is written on
it and what leaves it (`faceOf`), and what flows along each conduit, in
step with the rest (`flowOf`). It is worked by pressing pads, by running a
conduit from a module's port onto another module — which input takes it is
the display's to work out, or to ask, or to say in its own words why none
can (`joinsOf`), and pad by pad it runs on
from a step that gives on what it is fed, as the canvas's two presses do
(`passedOnOf`) — and by carrying a
module to another row of its column (`withRow`); a table is chosen at the
module asked from a list of what could feed it, the modules a conduit from
would fit (`sourcesOf`), which says what feeds it once something does: the
list is the input's own, and choosing in it runs the conduit in place of the
last, never taking the list away nor the keyboard off it, since a browser
chooses in a closed list at a letter typed. What was just done, or what
to do next, is said at the top of the work, above the schematic and the
module asked, and held at the top of the window while any of it is on
screen, as the canvas holds its line, the whole of it once pressed; a panel opened over the decks is
brought whole into view and scrolls inside itself, where the display's
glass cut off what stood out of it. It draws the frame's own
board and panels, which its stylesheets restyle as black glass by the
frame's class names and the blueprints' colours, an agreement no import
states and `skinContract.test.ts` holds. The mount,
the address, the examples, an agent's blueprint and what the reader's
browser keeps are the same for both, and so is the whole window: either is
given it, and gives it back, by one piece of the frame (`FocusMode`), as a
step of the browser's history, so that Back leaves it as it leaves a page —
a dialog named after the blueprint, the tab too, the rest of the page out of
reach under it, its way back first among its buttons, and the reader brought
back where they were, the keyboard on what took them there. So are the
promises to the page around them, which no import states: what the page
counts on of any bench — the keys pressed on it its own, the keyboard never
left nowhere, nothing of one blueprint left over the next — is held of
every bench the site has, the canvas and each a feature brings, beside the
list of features (`benchPromises.test.ts`), each check shown a bench that
breaks it, and a part a bench does not offer yet named there, held to be
lacking, and every other part held of it — the menu, at the bench of
answers, which opens what can be put in after a step only under an answer
unfolded, and whose own tests hold it there; what the canvas and the display
do alike
besides, `benchContract.test.ts` holds of both. So is what a reader does at
any of them told, to be counted, by what it is alone, from one closed list
(`BENCH_EVENTS`, `BenchSetting.told`): what every bench does alike — a dial
turned, as it is let go, an input written, a step added or taken out, an
answer moved or a picture in trouble after the reader's own edit, and a step
added by which one moved an answer, Undo, Reset, another blueprint opened —
by the blueprint open (`OpenBlueprint`, the board read by `runToldOf`, the
step by `movedBy`);
what only a bench knows — the text opened, the whole window taken
(`FocusMode`'s way in), a search of what to add that found nothing
(`openKindMenu`), how an answer is worked out asked — by the bench; and
which bench woke near the screen, the canvas or the flag that asked for
another (`benchOf`), by the place. The composition
counts each under the blueprints' name and again under the side of each
trial of a bench the reader is in (`benchEventNamesOf`), and nothing outside
the list, which its test holds, so that no name carries a title, a word
typed, a station or an id; that each bench tells what is done at it once
each time it is done, `benchPromises.test.ts` holds of every bench. A bench
a flag asked for can give its place back to the canvas
(`BenchSetting.instead`), as a reader in its trial may ask: the place
switches the flag off as the reader's own choice, which takes them out of
the trial for good, and out of the address that asked for it
(`chooseFlag`), counts it, and fills itself again with the canvas, on
the blueprint the bench had open as the reader left it there — what the
reader changed is kept, and so is what a link carried, while nothing has
changed it — without a reload; the visit is still counted under the side
it was drawn. Escape lets go of one thing at a
time, in one order on both — a menu or a panel, a drag, the keyboard in a
field of what is worked on, given back to it, what is chosen — each bench
saying what it held (`dismiss`); then the browser's own full screen, where
it was taken, which a browser that keeps Escape to itself gives back first;
and, with nothing left, gives the page back. A panel opens over either one at a
time, the one rule kept for both in one place (`PanelSlot`), its button
saying whether it is open (`aria-expanded`), and closes by Escape, by its
✕, by its button again, or as anything opened over a page does, at a press
anywhere else and at an Escape nothing else answered, wherever the keyboard
is (`dismissible`) — but for the text, which a press elsewhere leaves open,
since it is written in while what it says is looked at. On the canvas,
and at the list of steps, it opens right after the bar, where its last row
ends, so that none covers a button of it however many rows the bar takes on
a phone; the text, closed,
keeps what was typed into it, which the blueprint open keeps for each example where
the page keeps the reader's own version of it, in their browser
(`BenchSetting.drafts`), and says so when it is found there again, until it
is applied or thrown away (`OpenBlueprint.keep`), and Apply writes nothing
while a line of it cannot be read, saying which (`openTextPanel`). Applied,
as one step (`OpenBlueprint.rewrite`), a node the text still names is the
one it was, where it stood, or where its line says, and one it names anew
stands where a hand would have put it, beside what feeds it, on no other
node (`placedAnew`), and, written into a chain, in a column of its own,
whatever reads it a column further on, as a step put in stands, the canvas
handing it the way it stands one (`placedAfter`); at the display, every
module stays on the row it stood on, and the display finds a place for what
is new. A text with nothing in it that stood is laid out as a page's is. A
key pressed on a bench is the bench's: its root carries `data-bench`, and
the site's prompt, which takes a letter typed anywhere, leaves alone a key
pressed there, as it does any key already answered, and so does the search
that `/` opens anywhere (`searchContract.test.ts`) — and neither takes a key
while a bench stands over the whole window, the prompt under it, where what
was typed would go in unseen (`isCovered`); on the workbench, what a key
means anywhere on it is decided once (`keyCommandOf`), a key pressed while a
hand drags stops the drag first, and Tab, never taken, moves on. The
keyboard, once on a bench, stays on it: a menu, a
panel or a question put away gives it back to what had it (`keyboardBack`):
of a menu or a panel, the button that opened it, which takes it first where
a press gave it none; of a question, which a conduit let go of opens and no
button does, wherever the keyboard was as it was let go. What is drawn
again without what it was on hands it to the canvas, or the schematic
(`keyboardKept`) — left on the page's body, a key would be the
prompt's, unseen under full screen. And another blueprint opened, or one an
agent wrote, finds nothing of the last left over it: whatever a hand held
there — what was chosen, a drag, a conduit asked for, a panel open — is let
go of first.

`steps` brings a bench of its own, behind a flag (`?steps=on`), which no
trial draws yet: the blueprint as a list of numbered steps, each a sentence
whose words can be changed, with what it gave under it, beside the board
(`StepsBench`), the board first in the page, as one column under 64rem
shows it. It stands on the
same blueprint open as every bench, with no place for a node to stand
(`OpenBlueprint`, kept without positions, as the display keeps it), and
draws the frame's board, its report under the dials and its panels. Each
step is its kind's sentence, each blank filled with what it holds once the
blueprint has run (`holdsOf`: a station by its name, a stretch's two ends,
a table by the step it comes from) and read as a reader reads it
(`sentenceText`, which the tests of the sentences read with too), a box in
place of each blank a hand writes (`StepCard`): the step's own input,
written as the canvas writes it (`InputRow`), or the dial it reads, which is
one value in two places, turned in either; a blank a sentence says twice is
written where it is said first; a part in brackets stands there said or
not, wherever a hand writes every blank in it, its words standing back
while it is not said; and a yes or no is a box to tick with its words beside
it. Under each, what it gave, or why not, as its foot says it
(`stepSaidOf`), and under a trend its dots and its line, its room kept
before it first answers and its last picture kept faint while it waits; a
step on the way to no picture says it changes no answer, drawn dashed, as
the canvas draws its node (`noAnswerOf`, handed by the bench, which knows
what it draws).
How is this worked out? under a picture lights the steps it stands on
(`chainOf`), the rest standing back, and puts the keyboard on the step that
works it out, brought into view clear of the prompt and the strip and
saying there why; the blueprint as boxes and wires is folded under the steps
and the board, as wide as both, drawn as the still draws it, of the version
open, only while unfolded (`MapView`); and the canvas is a press away
(`BenchSetting.instead`). While the board is out of view, its figures stand
in a strip stuck to the top of the window, drawn over what scrolls under it
(`AnswersStrip`, the frame's, for the canvas to take up too). What that list
is worked out from is in plain node, each piece taking at most three of a
blueprint, a kit, a kind and a run, and plain facts for the rest, so that
the deepest core of the source stays as deep: the steps in the order the
data flows (`flowOrderOf`, the text's own wherever it already is, a picture
written before the trend whose line it draws read after it), a number that
only shows a figure said with the step that works it out, with the figure it
shows, a table shown a step of its own, and the dials left to the board
(`stepsOf`), the steps one answer stands on, the middle of more than seven
folded (`chainOf`), where a step can take what it works on from, never from
a step below it nor one it hands anything to (`usesOf`), what can come after
a step, in two groups, what changes the rows on their way and what only
looks at them, never what a step after it already does nor a program after a
figure, a kind offered blank by the first part of its sentence (`chooserOf`,
from `suggestionsFor`, the kinds' sentences, `saidBy` and `kindsFor`), the
steps a new one would be read by (`appliesTo`, from `withStepAfter`), what a
step gave, in its table's grain, how many years and from which to which,
what it kept and left out, and every figure of it a number shows beside that
number's title (`resultOf`, `rowsCalled`, `timesOf`, `rowsLeftOut`), what
each choice of a list would give before it is chosen, running that one step
on what it was handed, as a hand writes it (`literalAs`), and never fetching
a file (`choicePreview`), and a trend's dots with the line it fits
(`trendPreview`).

What can be put in after a step opens under it, in place, at its foot —
never floating over the steps it is about — through the frame's menu of what
to add laid in the list (`StepChooser`, which draws and asks only what it is
handed): what changes the rows on their way and what only looks at them,
which of the steps that read what it gives a step that changes the rows is
to hand them on to, asked where there are two or more, each ticked, a field
for words under them, not offered the keyboard under a finger; and, for an
offer that asks for a value of its column from a list, its values, each
with what it would keep, and over them what the answers would become with
the one under a hand, within a time budget. What it is handed is worked out
in plain node (`choosingAfter`): the offers after each thing the step gives,
each tried on the last run within a time budget, what it would give said
beside it and what could not come there left out, with why, for words that
ask for it — its own step failing on the rows it would be handed, or a step
that answers now failing on what it would then be handed (`offerTried`) —;
the words a step asks to be written before it can run, a formula's, asked
for first (`wordsToWrite`); the readers by the names a reader knows them by
— their own titles, or a trend by the figures it works out, Each decade
(`knownAs`) —, the step put in handed on only to the readers chosen
(`withStepHandedTo`, over `withStepAfter`), the values it asks for, run on
what it was last handed (`valuesToChoose`), and the answers the
board would show, worked out on the last run so that only what the change
reaches runs again, and nothing is fetched (`answersAfter`). Putting one in
is one edit, the reader taken to it. A step a reader put in says what it
applies to, each step that reads it taken off it by its ✕, that one reading
again what the step reads (`handsOnTo`, `withoutReader`, mended as
`withoutStep` mends a chain); a step's menu (`StepMenu`) renames it, its own
title said over its sentence, takes it out as the canvas takes a node out,
or shows the rows it gave under it (`rowsShownOf`, as `peekOf` peeks at
them).

The feature's files stand by what they are about. At its root, the feature
and the list itself: the steps in the order the data flows (`flowOrderOf`,
`stepsOf`), those one answer stands on and those that stand on them
(`chainOf`, `looseEndsOf`), where a step takes what it works on from
(`usesOf`) and what it hands it on to (`handsOnTo`, `withoutReader`).
`said/` holds a step said (`stepSaidOf`, `resultOf`, `rowsCalled`,
`rowsShownOf`, `trendPreview`, `knownAs`); `chooser/`, what can be put in
after a step and what each would do, worked out before it is put in
(`choosingAfter`, `chooserOf`, `offerTried`, `appliesTo`, `wordsToWrite`,
`withStepHandedTo`, `valuesToChoose`, `choicePreview`, `answersAfter`); and
`browser/`, what draws them.

`steps` brings a second bench, behind a flag of its own (`?answers=on`),
which no trial draws either: the answers first (`AnswersBench`). The board
alone leads, in the order the page wrote it, and under every picture and
number How is this made? unfolds, in a place the board leaves to the bench
under that answer (`BoardView.unfoldedIn`, marked `data-own`, whose insides
`morphInto` leaves as they are), the steps that make it (`chainOf`), and
after them those that stand on its steps and make no answer, which would
otherwise stand nowhere here (`looseEndsOf`), one answer at a time, as one
list (`HowPanel`): the cards the list of steps
draws, each changed where it stands, with what can come after it and its
menu (`StepCards`, which both benches draw), numbered along the chain, the
middle of more than seven folded behind one press that says how many steps
it folds, and which. The answer spans the board's width while its steps are
unfolded, the reader is taken to the step that works it out, as the list
takes them, and the strip watches the button pressed. A table of the
reader's own — an input a whole table is pasted into, nothing wired into it
— stands on the board where a dial would (`YourTable`, stood there by
`BoardView.stand`), one value in two places with the step that reads it.
The bar over both benches is one (`StepsBar`): Examples, Reset and whose the
blueprint open is, Undo and Redo, the text, the link, the help, and the
canvas a press away, as at the foot of each chain unfolded, Work on these
steps as nodes, in the reader's words. A reader with both flags on keeps
the list.
