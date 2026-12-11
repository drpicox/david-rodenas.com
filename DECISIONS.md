# Decisions, and the ones still open

Written the night of 6–7 September 2026. Each entry says what was decided and
why, so the reasoning survives longer than the memory of it.

---

## Decided

### The engine stands in folders named for what they are (11 December 2026)
David said of the blueprints' code that it seemed to be all in one place, in
the going-over that is to make the blueprints trivial for anyone. The engine
(`platform/blueprint`) held 165 entries at its root, 91 files of code and 69
tests beside `nodes/` and `paint/`, so that finding the text of a blueprint
meant reading past its edits, its run, its statistics and its pictures. Its
files now stand in folders named for what they are, and its root holds what
a blueprint is made of: the nouns, `Blueprint`, `NodeKind`, `PinType`,
`Table`, `Evaluation`, `Pending` and `StraightLine`; the kit, `kitOf`,
`fits`, `defineNode`, `coreTypes`, `coreNodes`, and `aKit` for the tests;
and the few small rules shared beyond any one folder, `numberSaid`,
`flagOf`, `oneLine`, `uniqueName`, `tag` and `optionalRead`. Each folder is
something done with them: `text/`, `edits/`, `run/`, `answers/`, `layout/`,
`still/`, `tables/`, `statistics/` and `sentences/`, beside `nodes/` and
`paint/` (`ARCHITECTURE.md` says what each holds). The decisions:

- **The folders the reading of the engine proposed, and two more for what
  came since.** Each step said as a sentence, and what each step of a
  sentence holds, came after it, and stand together (`sentences/`); so do
  the questions of what an answer of the board stands on — its lineage, the
  step that works it out, what changes no answer, the rows the steps before
  it left out and the step that left it none (`answers/`).
- **A rule shared beyond one folder stands at the root**, as the reading of
  the engine left `tag`, `numberSaid` and `optionalRead` there: yes or no
  read by one rule, which the types every blueprint has read too (`flagOf`),
  words said on one line, which a caption and every field of one line say
  them on (`oneLine`), and a name nobody has yet, which the text, a node put
  in, a join's columns and a blueprint begun are each given (`uniqueName`).
  Put into one folder, each would have been that folder's in name only.
- **`coreNodes` stays at the root**, beside `aKit`, though it is the list of
  `nodes/`: it is almost all imports, every one of which would change, and
  git would no longer see it as the file it was, so its past would start
  again at the move.
- **Moved in one commit that does nothing else.** Every line it changes is a
  path that follows a file to where it stands now, imports, a stylesheet in
  the list, and a test's way to the workbench's stylesheet, so git sees each
  of the 131 files of code and tests moved, the least alike at 73 per cent,
  and the history the architecture page and its checks read keeps each one's
  number through the move: none is added, none taken away. It changes more
  than thirty files of the source, so the history reads it as a sweep, and
  leaves it out of what changes with what. Moved a folder at a time, as the
  reading of the engine measured, most of the commits would have been too
  small to be one, and six pairs of files of different boxes would have been
  counted as changing together where nothing joins them, which the
  architecture's test refuses.
- **No rule of the architecture reads the folders.** A box is a folder of
  `platform/` or a feature, whatever stands deeper, so no box, arrow or
  measure changes: the ratchet holds where it held, 1, 5, 12 and 141.
- **The workbench the same way, in a commit of its own.** Its root held 57
  entries; it holds what every bench shares, beside `canvas/`, where
  everything stands on the canvas, and `said/`, its phrasebook and the
  sentences made with it, while what a button is called, said once and of
  no part of a blueprint, is written where the button is made. Its
  `browser/` is left as it stands: `Workbench.ts` is 1789 of its
  4414 lines of code, and the files it would be divided into are what that
  folder's groups would be made of, so grouping it first would be done
  twice.
- **The list of steps the same way, in a commit of its own.** The root of
  the feature that brings it and the answers first held 49 entries; it
  holds the feature and the list itself, beside `chooser/`, what can be put
  in after a step and what each would do, and `said/`, a step said.
- **What an agent is told after editing a file leaves the sweeps out too.**
  How often the file changed is counted without them, as the picture's heat
  and sizes and what changes with what count it, and the note says how many
  it left out, which the review of the sweeps found it did not do: a file
  nobody had changed since it was written, its imports rewritten by one
  sweep and the file moved by another, was said to have changed twice.
- **That the history follows a move is held by a test.** The tests read
  the history the tool writes, and none ran the tool itself: read without
  git's following of renames, as the review of the sweeps read it in a
  copy, the three sweeps were 190 files taken away and 190 written, and
  every check passed. `tools.test.ts` now moves thirty-one files a folder
  deeper in a repository of its own, once in a commit and once in the tree
  a commit is about to make, and runs the tool on it as the check before a
  commit does: each file keeps its number and its past, and the moves,
  sweeps, add nothing to how often it changed. Each move rewrites the
  file's import, as the sweeps rewrote theirs, so that git knows it only by
  how much of it stayed the same, two parts in three, as alike as the least
  alike of the sweeps' files: moved the same to the byte, as the test first
  moved them, they kept the test green with the tool following only such
  files, which read 153 of the sweeps' 190 files as taken away and written
  anew. It runs the tool as the hook after an edit runs it too, in the
  repository whose files it reads, where the notes an agent is told between
  commits come from: for that the tool loads the code that reads the source
  from beside itself, as the mutation tool does, and not from the folder it
  is run in, which is the same folder wherever the hooks and the deploy run
  it.

### A test slow on a busy machine is made cheaper before it is given a time of its own (11 December 2026)
The check before a commit runs every test with the five seconds vitest gives
each, and when agents commit together three checks run at once on one
machine: there the walk over the workbench in plain words and the walk over
the LCARS display ran out of their time, and the list of steps said nothing
of a value hovered, refusing commits for being slow rather than wrong. The
harness is the third thing David asked to be looked at and improved, in the
going-over that is to make the blueprints trivial for anyone. Every test was
timed, alone and with three suites at once, and each one over two seconds
looked at. The decisions:

- **The five seconds stay the default.** A slow test is to be seen; the
  thirty the deploy gives each test are for counting coverage on a slower
  machine, and are the deploy's.
- **A test over two seconds is first made cheaper, its claim no weaker.**
  What the test itself spent is spent once: the display's walk asks the page
  once for every rule not met yet, where it asked once a rule after each
  look, and is walked once for the two questions asked of it, where each
  walked it for itself (`skinContract.test.ts`); the walk in plain words
  listens in one pass over the page, and looks up what it was to hear among
  what it heard, where it searched some fifty thousand words fifty times
  (`plainFeature.test.ts`); the stylesheets a file imports are read from the
  graph's own reading of it, where every file was read again, and a file it
  kept no reading of is said (`architecture.test.ts`); and a dial played is
  moved on by the test's own timers, where it waited a second and a third
  (`controlFor.test.ts`). Each was broken where it holds, and went red.
- **What is still over two seconds, being the work of the code it asks for,
  has a time of its own, named and written beside it with why**: the walks
  in plain words (`WALK`), a step put in after every node of every blueprint
  of the page (`EVERYWHERE`), every offer after every step of One season
  (`EVERY_OFFER`), the tools run as programs (`PROGRAMS`), commits made as an
  agent makes them (`COMMITTING`), and every still of every page drawn and
  every blueprint a page writes run (`STILLS`, which they had), the pictures
  and the blueprints about this site's own source most of either; and the
  two hooks that run every blueprint of the page of blueprints, or of every
  page, before the tests of the steps say why they have their sixty seconds,
  a hook being given ten, which the thirty the deploy gives each test do not
  reach. The display's one walk, in a hook, needs none of its own: about
  half a second alone and up to three and a half with three suites at once,
  of the ten a hook is given. Two that had one and need none lose it, the
  tangle and New from every source, up to 1.2 and 2.1 seconds with three
  suites at once, so that either, grown slower, is seen.
- **A budget of time the code keeps is not read from a busy machine's clock
  in a test of something else.** The tests of the list of steps stand time
  still for its budgets, and each budget is held where it is kept, by a test
  with a clock of its own: the offers tried as the chooser opens
  (`choosingAfter.test.ts`), what a step would give for each value of a
  list (`choicePreview.test.ts`), and, in the chooser, what the answers would
  become with a value under a hand and what words written for a step would
  give (`StepChooser.test.ts`), the last held by no test until the review of
  this found it.

Measured with three suites at once, as when agents commit together: the
walks in plain words took 7.8 to 11.8 seconds before and 2.3 to 4.6 after;
the display's, 3.7 to 7.1 before, out of their time in five runs of six, and
0.9 to 3.6 after; the stylesheets', 2.1 to 3.2 before, and the dial's 1.3,
and a few milliseconds each after. The tests' time summed fell by about an
eighth in each round run side by side, and ten tests failed in six runs of
the tree before, none in three after. Alone, the walks in plain words took
2.9 seconds before and 1.1 and 0.9 after, the display's 1.4 and 1.5 before
and 0.6 and 0.5 after.

Once its two questions shared one walk, the display's took 1.5 and 1.6
seconds in a round of three suites at once, the tree before beside two of
the tree after, where the two walks before took 1.7 and 0.9; and 0.4 alone,
where they took 0.45 and 0.3. In the same round the stills of every page
took 5.5 seconds, every blueprint of every page 3.3, and the two hooks that
run blueprints before the tests of the steps 3.5 and 3.1.

### The answers first, a flag (11 December 2026)
The second of the two ways to be tried of making the blueprints trivial for
anyone, as David asked, is now a bench a reader can choose (`?answers=on`,
`flags answers on`), which no trial draws yet: the board alone, as the page
wrote it, and under every picture and number How is this made?, which
unfolds right there the steps that make it. The decisions in it:

- **The board leads, in the order the page wrote it.** Nothing is moved to
  stand first. The answer asked about spans the board's width while its
  steps are unfolded under it, so that they have the room the list of steps
  has, and goes back beside the others once they are folded.
- **The steps unfolded are the list's own**: the same cards, sentences and
  boxes, the same chooser with its ticks and its values, the same menu of a
  step, the same bar, the same words, the same names at Undo, Redo and the
  line under the dials (`StepCards`, `StepsBar`, which both benches draw,
  and `StepCards.calledIn`). Only where the steps stand differs, so that a
  trial of the two measures that, and nothing besides.
- **One answer's steps unfolded at a time**, numbered from one along its
  chain; the middle of more than seven folded behind one press that says
  how many steps it folds, and which, the keyboard on the first of them
  once they are shown, brought into view no further than it has to.
- **The reader is taken to the step that works the answer out**, as the
  list takes them, brought into view clear of the prompt and the strip and
  saying there why. How is this made? pressed again, or Escape, folds them,
  the keyboard back on the button wherever it was among the steps: at
  Escape, the answer is brought back into view whole, no further than it
  has to, since it may stand screens above the step the reader was on;
  pressed again, the button is where the reader is, and the page stays.
- **A step put in stands where it was put**, the keyboard on it; one the
  answer unfolded does not read, left out of what it applies to, unfolds
  the first answer that does, in its place: a reader who put a step in
  wants to see what it does. It is brought into view before it has run,
  and the run after moves it: what it gave, said under it, makes it taller,
  and one that draws a picture of its own makes an answer whose picture is
  drawn over its steps, pushing it down, under the prompt on a desktop. So
  once it has said what it gave, or why it gave nothing, it is brought into
  view again, if the keyboard is still on it: a reader who went elsewhere
  meanwhile is left where they went.
- **A step that makes no answer stands under the answers whose steps it
  reads** (`looseEndsOf`), after them, in the order the data flows, and
  numbered with them: a summary put in after the days counted, a filter
  handed on to none of what read them, and whatever comes after either.
  The review of the bench found such a step drawn nowhere: put in, it went
  from sight, though Undo named it, and only Undo could take it out. The
  other way the review offered, offering under an answer only what ends on
  the board, would have made the chooser another than the list's, which a
  trial of the two is not to measure, and taken away what a reader builds
  on: a summary is shown on the board by a step put in after it. Over the
  steps, the head says how many make the answer, and how many more change
  none.
- **A step that changes no answer says so, at both benches**: Changes no
  answer: what it gives goes to no picture on the board, under what it
  gave, the step drawn dashed, as the canvas draws its node and the display
  rings its module (`noAnswerOf`). Of one a reader put in that nothing
  reads, it is said in place of Nothing after it uses what it gives, which
  said less: what a reader needs to know is that the answers will not move.
  What is wrong with a step is said alone, as at the canvas, being what to
  mend first. None of the page's blueprints has such a step as it is
  written.
- **A table of the reader's own stands on the board where a dial would**: a
  box to paste into, with what it gave under it, one value in two places
  with the step that reads it. In Your own, the answers are made from it,
  and making one's own should not begin by unfolding anything.
- **Folding is no question.** Unfolding How is this made? is counted as how
  an answer is made asked, as Find is; folding it again is counted as
  nothing.
- **The canvas is a press away twice**: on the bar, Work on it as nodes and
  wires, and at the foot of each chain unfolded, Work on these steps as
  nodes, or as boxes, in plain words; both open it in the place, on the
  blueprint as it now is.
- **A reader with both flags on keeps the list**, listed first, as a reader
  with the display and the list keeps the display.
- **The contract every bench is held to names the menu as lacking here**,
  since what can come after a step opens only under an answer unfolded,
  and no part of it stands on the bench as it opens; the bench's own tests
  hold the rest of it: the keys pressed in it its own, and a search that
  finds nothing said.

### Undo says a value written on a step by the step's own sentence (11 December 2026)
The review of the blueprints' words, in the going-over that is to make the
blueprints trivial for anyone, as David asked, found Undo, Redo and the line
under the dials saying a filter's value as its row writes it, Keep rows:
value 2015, while the step itself, in the list of steps, read Keep the rows
where year equals 2015. The decisions:

- **A value written on a step whose kind has a sentence of its own is said
  by the parts of that sentence that hold it**, as the step now reads: the
  sentence cut where its words come to a comma, a semicolon or a colon, a
  part in brackets never cut. Keep the rows where year is at least 2015;
  Days a year: captioned Made up.
- **The step's title goes first where it has one of its own**, the page's
  or a reader's, or where the part said is not where the sentence begins,
  so that the step is known: Only the whole years: keep the rows where
  whole equals no. A step called as its kind is, said from where its
  sentence begins, is named by it.
- **Each step is named as the bench it is said at names it**
  (`Keeping.called`), in the blueprint as it stood: at the list of steps, a
  trend by the figure it works out, as the list calls it wherever it names
  it, Each decade taken out, with the fitted line from Each decade, where
  Undo said Trend; so a trend whose figure is renamed is not said to be
  renamed itself. The canvas and the display name a step by its title, or
  its kind's.
- **What was just written is said as written** (`holdsOf`, asked to), since
  the words are worked out as the edit is made, before the run it starts:
  what is written on the step, and on the dial that hands it a value, which
  the same edit may have set, as a filter given another column sets its
  dial to the lowest of the new one (Season set to 2006; Only one season:
  keep the rows where year is at least 2006, where it said at least summer,
  the season the dial handed before). Each value is said as what is
  written asks for it, a filter's as the test it is put to now, among the
  values of the column it is put to now; what the step settles on itself,
  and what another step works out for it, as the last run left it.
- **A stretch with one end written is said by the two ends the step
  shows**, the other at the last of the values it is chosen from, which
  keeps the same rows: Keep the rows where year is between 2015 and 2025,
  where it said between 2015.
- **The row's words stay where the sentence would say it badly**: a value
  rubbed out, which a sentence says as nothing; one of several lines, which
  it says on one; a no, which it leaves unsaid; and a part holding nothing
  yet, a file on its way, which would leave a hole in it. A kind with no
  sentence of its own, a note, is said by its row, as before.
- **A filter's value no run reads holds nothing**, where its test asks for
  none, so that a test changed to has a value says Keep the rows where year
  has a value, and not the value left written.
- `holdsOf` moves from the list of steps into the frame's blueprint, beside
  `sentenceOf`, since the frame's open blueprint says steps by it too; the
  bench that asks hands it the name it calls the step a wire comes from by,
  the list a trend by the figure it works out, the canvas by its title.

### A kind of node is handed what its inputs say, and the compiler holds it (11 December 2026)
In the going-over of the code David asked to be put in order, to make the
blueprints trivial for anyone, every kind of node read its inputs as
`inputs["table"] as Table`, `Number(inputs["bins"])`,
`String(inputs["name"] ?? "")`: 115 casts and conversions of an input, each
saying again what the input's type said already, none checked, and any of
them free to read an input its kind does not have. The recipes' Cross two
sources cast what the kinds it runs gave as well. Each kind is written with
`defineNode` now, which only says what the kind is, and the compiler holds
its run to it. The decisions in it:

- **The run converts, the kind does not.** A value written by hand, or a
  dial's, is made the input's type before a node is handed it (`literalAs`,
  a type's `becomes`), so a `Number()` or a `String()` in a kind was the
  second of two, and gone; an input it may do without, and that starts with
  nothing, is the one that can be missing, and the compiler says so.
- **What flows along a type is said once** (`PinValues`, beside
  `defineNode`). A feature that brings a type says what flows along it in
  its own folder, by declaring the same interface again, which TypeScript
  merges, as `graphType` does for the source's graph; a type no one has
  declared comes as `unknown`, to be looked at before it is used.
- **One thing comes as nothing whatever its type**: a figure a program's
  answer does not hold this time, a break-even never reached, which its
  node gives as no value rather than a zero. A kind reads it at a number as
  it read the NaN `Number()` made of it; the sea's day by day, the one that
  says years of its normal in words, says such a year so, and a test holds
  it. Making it NaN on its way would have told an agent's numbers a null,
  and a program's own parameter a number it refuses.
- **What a run gives is said in its kind's own names.** An output, what it
  settled or took a value to mean, how a figure is read: each named by an
  output or an input the kind has, and a run that gives one it has not
  got, or a field no run gives, does not build. TypeScript checks no
  further an object whose type it worked out itself, so a name it has not
  got went through wherever it stood beside one it has — a column settled
  as colum beside the x it settles, an output beside the one it gives —
  which the review of this change found, though a test said otherwise;
  `defineNode` now works out what the run gives and holds each name in it
  to the kind's, where it is given and only there. A pin named by any
  words at all, as one written apart and typed only as a pin is, would
  make every name the kind's, and is refused: one shared is written as the
  words it is, as the caption of a picture is.
- **What is not held.** The NO2 kinds' days are still told to be one of the
  three choices: the run hands words, and only the editor offers the three.
  What a refit writes on the node is keyed by any name, as what a hand or
  an agent writes is.
- **`defineNode` takes the place of `NodeKind` in each kind's file**, so
  that the deepest core of the source stays five deep; beside it, it went to
  six. The lists of a feature's kinds, and a program's node, whose pins are
  its program's, stay `NodeKind`, which each kind written this way is.

### A step is put in where it reads the steps, in place, saying what it would do (11 December 2026)
The list of steps, behind its flag, added nothing: a reader who wanted
another step went to the canvas. In the going-over that is to make the
blueprints trivial for anyone, as David asked, the fourth task of the study,
in One season, year by year, keep only some years and see the answer change,
is now six actions on a phone, a scroll among them. The decisions:

- **+ Add a step here stands at the foot of each step that gives
  something**, between it and the next — none after a picture, which gives
  nothing — and opens **in place**, under the step, never floating over the
  steps it is about. It is the frame's menu of what to add, laid in the list,
  so every promise a bench makes of that menu is held of the list too, which
  lacks no part of them now.
- **Two groups that say what a choice does before it is made**: change the
  rows on their way, which what comes after then uses, and look at them here,
  after which nothing changes; under them a field to say in words what is
  wanted, which a finger is not offered the keyboard for, since it would rise
  over the list on a phone. Words that find nothing say so, told once.
- **Where two or more steps read what a step gives, the reader is asked
  first** which a step that changes the rows is to hand them on to — Will use
  them: the chart, Each decade — each ticked, since handing it on to every
  one is what was asked for every time in the study. A step is named as the
  reader meets it: by its own title, or a trend with none by the figures it
  works out.
- **A value chosen from a list is chosen in the chooser**, so that putting
  the step in and choosing its value is one edit, which one Undo takes back
  whole: the years a filter keeps from, as the step's own box would offer
  them, each saying what it would keep. Over them, one line says what the
  answers would become with the one under the pointer, the finger or the
  keyboard — one line, its room kept, rather than one under each value, so
  that nothing moves under the hand — worked out on the last run, so that
  only what the change reaches runs again, and never fetching a file, within
  forty milliseconds a value, past which no more are while it is open. A
  finger shows it as it lands and chooses as it lifts: one press, not two,
  since the strip of the answers then says the same, with what it was.
- **A step a reader put in says what it applies to**, each step that reads
  it a chip whose ✕ takes it off, that one reading what the step reads, as
  one edit; nothing of the kind is said of a step the page wrote, which would
  say it of every one.
- **A step's ⋯ renames it, takes it out, or shows its rows**: its own title
  is said over its sentence, and is the one name the list calls it by
  wherever it names it — the steps that read it, what opens after it, the
  chips, the chooser, its menu, the line that says it was taken out — a
  trend with none by the figures it works out, the name its field starts
  with. Renamed as it was called, it is no edit, for Undo to take back with
  nothing to show; and while the new name is written, Ctrl+Z is the field's,
  as in any form, since the name is not the blueprint until it is applied.
  Taking it out joins the chain again, as the canvas does, and is said in the
  list's own words — taken out, never with the wires a list does not show —
  at the step that then stands where it stood too, the keyboard on it; its
  rows are the canvas's peek, in the list, following each run until put
  away, and forgotten when another blueprint opens.
- **What is open under a step closes once the blueprint changes**, by any
  hand — Undo, a dial, an agent — and offers again what a newer run of the
  same blueprint offers, the words and the ticks kept.
- **The names of its groups are no headings**: the page's headings are its
  own, and a list of what to add is no part of what the page is about.
- **Only what can come there is offered, each saying what it would give**:
  every offer is tried on the last run as the chooser opens, within a tenth
  of a second, never fetching a file — The ten with the most tn — keeps 10
  of 19 years — and one is left out where its own step would fail on the
  rows it would be handed, a season's mean where there is no month, or where
  a step that answers now would then fail, which would hold back every
  answer after it with nothing said; words that ask for one are told why. An
  offer the budget left untried is tried as it is put in, and said there if
  it cannot come. A step that cannot run without words a reader writes, a
  formula, asks for them before it is put in, saying as they are written
  what it would give or why it cannot. A value of a list that would make a
  later step fail is refused as it is pressed, and why is said over the
  values while the hand stays on it. Not done: such a value is not marked
  in the list before it is pressed; the line over the values says it under
  a pointer, but a finger, choosing as it lifts, is told only once refused.

### The step a reader is taken to stands clear of what covers the window, and says why (11 December 2026)
The review of the list of steps, in the going-over that is to make the
blueprints trivial for anyone, as David asked, found a step taken to by How
is this worked out? or by a held-back picture's Find standing under the
site's prompt at the window's foot, and on a phone the line saying why a
screen and more away from it, over the board; and the steps moving as the
bench woke. The decisions:

- **A step is brought into view a margin inside what covers the window**:
  the prompt at its foot, and at its top the strip of the board's figures,
  4.5rem each, as the LCARS display keeps. The strip takes three lines on a
  phone, more than that margin; but there the board stands over the steps,
  so a step taken to from it is only ever brought up from below.
- **Why the reader was taken there is said at the step too**, over its
  sentence, while the line over the board still says it, and goes when that
  line says another thing.
- **Nothing a step will say moves the steps under it as it comes**: the line
  under each keeps its line before it says anything, a trend keeps the room
  of its picture until a run says it cannot draw one, its first file on its
  way included, and keeps its last picture, faint and late as the board keeps
  its last answer, while it waits; a list and a field in a sentence are one
  height, since a filter's value turns from the one to the other once its
  column's values are known. What still moves is the last of a step's own
  words, which nothing knows before it has run.
- **The board comes first in the page**, as it did to the eye under 64rem:
  a keyboard and a voice meet the answers, then how they are worked out.
  Side by side, the steps stand on the left, as the data flows into the
  answers, and both are in view at once.
- **A chain of every step says so**, where it said the rest stood back
  with none left to.
- **The words agree with the presses**: the flag says the canvas of nodes
  and wires, as the press that puts it there does, and the help's keys say
  Ctrl+Y and ⌘, which do what it says.
- **Under a finger, a box is as tall as a finger needs**, 2.5rem.

### A step offers every part of its sentence a hand can write, said or not (11 December 2026)
The review of the list of steps, in the going-over that is to make the
blueprints trivial for anyone, as David asked, found that a part of a
step's sentence said only once every blank in it holds something went from
the page as soon as a hand emptied it, and nothing offered a place to write
it again: a formula's unit rubbed out took its box and the keyboard with
it, a bar chart's faint unless set to nothing and a dot chart's fitted line
unticked left no way back, and a filter turned from has a value to equals
offered no box for the value it now asked for. The decisions:

- **A part in brackets stands where it stood, said or not**, wherever a
  hand writes every blank in it: its words stand back while it is not
  said, its box as ready to write in as any, so that nothing moves under
  the hand that empties it, and the keyboard stays where it was. A part
  that names what no hand writes there, the line a wire brings, says
  nothing until it is. The cost is more grey words in the longer steps — a
  caption, a colour, a name — the price of every blank being there to
  write.
- **A yes or no is a box to tick with its words beside it**, one thing to
  press, the words too, which are bigger to press than the box.
- **A list's choice of nothing says what the step then does**: auto, with
  what it chose, where it chooses for itself, the column a trend runs
  along; and nothing at all where it does without, so that faint unless
  reads as a part not said, not as a choice made (`ControlOptions.nothing`).
  Which it is, the sentence says: a blank said nowhere but in a part in
  brackets is one the step does without.
- **The value a filter's test asks nothing of is no part of its
  sentence**: has a value and is empty read no value, and the sentence
  neither says one written there nor offers a box for it, which comes
  back as soon as the test asks for one.
- **A number a dial turns shows the dial as written**: rubbed out, it stays
  empty, where the board's 0 was put under the caret.
- **While a file is on its way, a list says what its step last settled
  on**, auto: year, rather than auto, as though it had never chosen; it
  picks it only where the list offers it, since the columns it will be
  handed are not known until the file comes.

### The changed lines are broken where the compiler finds code, thirty times at most (11 December 2026)
The mutation tool, which breaks the lines a push changed one small change at
a time to see whether a test notices, found the code it breaks by reading
the characters alone, and they cannot always say where code is: a slash
after a parenthesis may begin a pattern or divide, and a backtick may end a
template or begin one nested in it. It guessed, and left unbroken the code
inside every template's `${…}`, where much of what a page says is decided,
while it broke a `true` that only a type says, which no test can catch,
since the tests run with the types taken out. Now the compiler finds the
code, as it finds the graph of the source, so the tool needs nothing it did
not have.

It gave each file the push changed an even share of its thirty changes,
and one at least, however many the files: a file with fewer to offer than
its share left the rest unmade, and a push of a hundred files had a hundred
changes made, with no bound on the time they took, though the deploy gives
them three quarters of an hour and then cuts them off with nothing said.
Now it makes thirty at most in all, shared out one at a time to each file in
turn while it has any left, and, where the files are more, one each in files
spread evenly over them; the report says how many the lines offered. A step
that changed many files for the sake of a few breaks those alone, as often
as it likes, with `--only` and `--most`: the steps of the going-over David
asked for had kept a copy of the tool of their own to do so.

A word that names no commit is said, and nothing is run. The commit is the
one word that is no flag's, so `--only a.ts b.ts` took `b.ts` for it, found
no such commit, and broke the last commit's lines in place of those asked
for, with nothing said of it but a line of git's: a report as sure of
itself as any, of lines no one had asked about. Only what the deploy hands
the tool still falls back on the last commit's lines, since a push may
start from a commit the clone cannot hold: nothing, for a push that made a
branch, and a whole name the clone does not hold, for one that wrote over
the history, which the report says.

What the report says is decided apart from the tool, in node, with a test
of its own (`mutationReportOf`), as the command line and the plan are: no
test ran the tool past its command line, and its sentences had drifted
from what they counted, 1 were made, shared out among the files where
there was one file, or where most of thirty files had none, and nothing on
those lines to break where no name had named a file, so that no line had
been looked at. A test runs the whole tool besides, in a repository of its
own with a vitest of its own, so that what the tool hands the plan and
the report cannot part from them unseen.

The report is written once every change is made, and the deploy cuts the
step off after three quarters of an hour, when a step cut off writes
nothing: thirty changes whose tests each ran on until they were stopped,
at three minutes each, would have lost the report whole, and with it what
the push left unchecked. The deploy now gives the tool forty minutes with
`--within 40`, and it begins no change whose run could end past them, the
report saying how many were left unmade; a test holds the forty below the
step's own limit. Given no minutes, as a step runs it by hand, the tool
takes as long as its changes do, since a run of three hundred is often
what was asked.

### A picture with no rows to draw says which step left it none (11 December 2026)
The going-over that is to make the blueprints trivial for anyone, as David
asked, found a picture that ran with no rows drawing empty axes and saying
nothing: a filter that kept no hour above 24 left the hour the evening is
at its highest a frame with nothing in it. An empty picture is no failure
— its node ran, and what it was handed it drew — so it is drawn as before,
counted as before, and the board says over it, where it says why a
picture is not there, which step left it no rows, how many rows that step
was handed, and what to do, with a way to the step, as a picture held back
has: Nothing to draw: From hour 16 on keeps none of the 288 rows it is
handed — change what it asks for, Find From hour 16 on. The step is
followed back along the tables the rows come through, as the rows left
out are (`emptiedBy`): the nearest that was handed rows and gave none, or,
where none was handed any, where the rows come from, which gives none; and
of two tables joined, where one side was handed none, the step that left
that side none, since the join had nothing there to match its rows to. The board the
build writes says nothing of it: none of the thirty blueprints the site
writes draws an empty picture, and one that did would be mended there.

The review of it found the words wrong where the rows come from a reader:
Your numbers, written with only the names of its columns, was told to
change what it asks for, which is nothing. It is told now that it has no
rows yet, and to write or paste some into it, as a source a reader writes
the rows of is; a source that fetches them, a station with no year, still
gives no rows, and what it asks for is still what to change. And a join
that matched none of the rows of either side was told it kept none of the
rows of the side that had more; it says now that it matches none of the
rows it is handed, so many on one side and so many on the other.

### A number on the board is pressed to ask how it is worked out (11 December 2026)
The study of the blueprints saw Anna and Marta press the number on the
board, expecting it to say where it comes from, and nothing happened: the
way to it was the button under it, How is this worked out?. In the going-
over that is to make the blueprints trivial for anyone, as David asked, a
press on the number now does what that button does, at every bench, all of
which show the same board: what works it out chosen and brought into view,
what it stands on lit, and counted as the button is. Pointed at, the
number lights what pressing it would choose, as the button does, where it
lit its own node, which pressing it no longer goes to; a hand's pointer
says it can be pressed, and the figure is underlined while it is pointed
at, as a link is. A chart pressed asks nothing: a reader presses one to
read it, and how it is worked out is under it. The button stays, for the
keyboard and for whoever reads it first.

The review of it found a reader choosing the figures, to copy them, taken
to the canvas, the page scrolled from under the hand; the underline left
on by a finger's tap, as if still pointed at; and the help saying only the
button asks. A drag across the figures chooses them and asks nothing, nor
does the press that lets go of them, nor a double-click's second click;
its first asks, as a link's does, since waiting to see whether a second
comes would slow every press. The underline is drawn only under a pointer
that hovers, and the help says a press on the figure asks too.

### A finger renames a node and takes it out from under the canvas (11 December 2026)
The going-over that is to make the blueprints trivial for anyone, as David
asked, found that a finger could not take a node out: a phone has no
Delete key, and the canvas had no other way. The node chosen alone is
taken out now by Take out, which does what Delete does, through the same
step (`OpenBlueprint.takeOut`): the chain the node stood in joined again, a
dial that turned nothing else gone with it, said on the line, one Undo
bringing it back, the keyboard kept on the bench. Beside it stands Rename,
which writes the node's name where its title stands, as ✎ does: two taps
on a title come nearer, so a finger renamed with ✎ alone. Both stand in
the row under the canvas, first, before what could come next, which is
about the node chosen too; each as tall as a fingertip under fingers, as
the offers beside them are now; at the row's left, where a finger reaching
for + − and Fit, over the canvas's right foot, never meets them.

Take out stood first over the node chosen, a small button pressed as far
around it as a fingertip covers, and the node chosen was lifted over the
others so that none drawn after it covered the button. The review of it
found that reach lying over the foot of the node above, so that a tap
there took the chosen one out; and ✎'s, which rose over the node's top,
renaming it: over a node drawn after it once the node chosen was lifted,
and over one drawn before it, as Station is before Kind of day, however it
stood. Under the canvas they cover nothing, and nothing pressed there
means anything else; the node chosen is lifted no longer, and under
fingers a node draws no ✎, which nothing hovers over to show anyway. Nor
are they offered under fingers on a canvas in the page, where fingers
scroll the page and do not work on the blueprint, as the ＋ on a wire is
not: the review found a press on a number on the board choosing Trend
there, and Take out, offered over it, taking Trend out at the next tap.
Nodes chosen together have neither: Delete takes them all at once. They
are offered at a desk too, where their titles say what they do; the help
says them.

### The list of steps reads a blueprint beside its board, a flag (11 December 2026)
The first of the two ways to be tried of making the blueprints trivial for
anyone, as David asked, is now a bench a reader can choose (`?steps=on`,
`flags steps on`), which no trial draws yet: the blueprint as numbered
steps, each its kind's sentence, beside the same board. The decisions in it:

- **Everything but how the blueprint is read is the canvas's**: the same
  blueprint open, the same board, the same report under the dials with its
  Undo, the same panels, the same events counted. What a trial of it
  measures is then the list, and nothing besides.
- **Every bench is handed the words a reader asked for**
  (`BenchSetting.words`), where a bench a feature brought kept its own: a
  reader in plain words who chose the list would otherwise read node and
  wire beside it, and the trial would measure the words as well. The list
  says them in its own sentences and its board's, and calls the kinds by
  their plain titles where the words say so, as the canvas does; the LCARS
  display, whose words are its look, keeps its own. So the way to the
  canvas is Work on it as nodes and wires, or as boxes and connections,
  never the boxes and wires the plan wrote, which are neither's.
- **A dial's word in a step is the dial**: one value in two places, turned
  in either, and told as a dial turned wherever it is turned.
- **A blank a sentence says twice is written where it is said first**, and
  read as what it holds after: a bar for each year, where they stand one
  year after another, has one list of the columns, not two.
- **A list shows what a step reads**, as its sentence says it: the column a
  trend runs along, which it settled on itself, where the canvas writes
  auto, which no sentence reads as.
- **How is this worked out? lights every step an answer stands on** and
  puts the keyboard on the one that works it out; a long chain's folded
  middle is lit with the rest, since the list shows every step anyway.
  Show all, Escape, or another blueprint brings every step back.
- **No whole window.** A list needs no room it does not already have.
- **The drawing as boxes and wires is folded under both columns**, as wide
  as the bench: under the steps alone, half the width, the words of Nights
  that do not cool came out under five pixels tall at a desktop's width,
  too small to read; as wide as the bench, they are nine.
- **The canvas asked for instead opens on the version as the list left
  it**, as the reader's own version is kept; what Undo could take back
  there is not carried, and the canvas says that the changes are kept.
- **The board's figures stand in a strip at the top while the board is out
  of view** (`AnswersStrip`), the frame's, so that the canvas can take it up.
  It takes no room in the page, drawn over what scrolls under it: taking
  its own, it pushed the step being read down by its height as it came,
  wherever a browser does not keep what is read in place as the page above
  it grows (measured with Chrome's keeping switched off).
- **It adds nothing yet**: no step put in or taken out, no chooser, no menu
  of a step, no table of the reader's own begun. The contract every bench
  is held to names the one part it lacks, the menu of what to add, and
  holds that it lacks it, so that the day it has one it is held to all of it.

### What the bench brings into view, it brings into the part a reader sees (11 December 2026)
The going-over that is to make the blueprints trivial for anyone, as David
asked, found a step put in after another — by what could come next, by a ＋
on a wire, by ＋ Node — brought into view on the whole of the canvas, though
not all of the canvas is seen: at a desk, the page scrolled so that the
canvas ran past the window's top, a Sum up put beside A year a row stood
with its title under the line the bench holds there; on a phone, on the
whole window, its main part scrolled down to what could come next, a trend
stood above that part's top, under the bar. A step is now brought into the
part of the canvas a reader sees: inside the window, inside what the
canvas scrolls in, up to the whole window, which the page is scrolled
under wherever it was, and clear of the line held over its top and of the
prompt over its foot (`seenRoomOf`); where too little of it is seen to
hold a margin, into the whole of it, where it will be once a reader
scrolls there (`Camera.reveal`). The menu of kinds, which is placed in the
same part, is placed there on the whole window too. What the board takes a
reader to, by Find or How is this worked out?, brings the canvas into view
and looks at the node in its middle, and was seen whole already; it is as
it was.

### A dial turns a filter's value as its node offers it (11 December 2026)
A dial on the board turns one value, and where it turns a filter's, that
value was a list of the column's own only where the filter asks whether a
row's is the one chosen, equals or differs; where it asks for an end, where
the rows kept start or stop, a dial among numbers slides along them, and a
dial among words was a box to type in, while the node itself offered the
words as a list. In One season, year by year, whose words say the dial is a
list of the seasons, Only one season turned from equals to is at least made
the Season dial a box holding summer. The review of the tests a filter puts
its rows to, in the going-over that is to make the blueprints trivial for
anyone, as David asked, left it to be decided on purpose; it was never
chosen, only kept. Now a dial offers a filter's value as the node does
wherever the value is one value: one of the column's own, in the order the
filter compares them, wherever it is one of a few, forty or fewer, to be or
not to be or an end among words, and a slider for an end among numbers,
however few, as it was. A stretch, the two ends of between, stays words on
the board, where a dial turns one value and a stretch is two; in the node
it is two lists. Several values, some words, or nothing to ask, stay words.

### The help says first how a blueprint is changed, and the keys last (11 December 2026)
The study of the blueprints, in the going-over that is to make them trivial
for anyone, as David asked, found the page and the help teaching the desktop
editor first: fourteen bullets of gestures and keys stood between the page's
first words and its first example, which on a phone began nearly fifteen
screens down, and the help began with wiring, its keys among its first
lines, to a reader who came to read a picture and turn a dial. The bullets
have moved into the help, which says only where the hands are, and the page
says in one sentence where it is: in the editor's own help, which on the
canvas is under ?, since the LCARS display has its own, under Help; the first
example now begins five
screens down on a phone, and what still stands before it is David's own
prose, which is his to shorten. The help says first how a blueprint is read
and changed — a dial turned and what it changed, how a picture is worked
out, the next step put in, Undo, New — then the rest of what a hand does,
and the keys last, under their name, and none of its lines before them names
one: a reader who came to read a picture and turn a dial needs no key first,
and a reader who wants them finds them together. What only the page said,
the help says now: what a wire is and that it says what it carries when
pointed at, where what comes next stands when a wire is let go in empty
space, that one Undo takes a step out with the wires it took over, that the
line along the top stays in view, and says when nothing reads a step yet, a
picture greyed, Examples and Link. It scrolls within itself, as tall as 70%
of the window, its ✕ always in reach: it ran on past the foot of the window.
The ✕ stands in a margin of the help's own, beside the lines that scroll
past it, whose ends it covered; and the keys are under a heading, which a
screen reader goes to, some thousands of pixels down: what the review of
this step found, with a setting set, which the plain words said first, now
a setting changed.
The LCARS display's help, in its own words, is in the same order since a
step of its own: a dial turned and what it changed, how a picture is worked
out, a module pressed and what comes after it, Add, Undo, New, then the
rest, and its keys last, under their name, where it began with what the
line at the top is and how a port is dragged, and said each key beside what
it does, Remove, or Delete, and Undo, or Ctrl+Z.

### A panel goes as anything opened over a page goes (11 December 2026)
The study of the blueprints, in the going-over that is to make them trivial
for anyone, as David asked, saw the help stay open over the board and its
dials through two of Anna's tasks: she pressed elsewhere, and pressed Escape
with the keyboard off the bench, and only its ✕ closed it. A panel over a
bench — the help, the examples, New — closed by its ✕, by its button pressed
again, and by Escape pressed on the bench; now it goes too at a press
anywhere else, on the page or on the bench, and at an Escape nothing else
answered, wherever the keyboard is, as a menu, a question and a look at an
output already did. One Escape still lets go of one thing: what has the
keyboard answers it first, and a panel goes only at an Escape nobody
answered. The text is left open by a press elsewhere, since it is written in
while what it says, or what it would change, is looked at; it goes at
Escape, and what was typed is kept, as before. The button of each panel says
whether it is open (`aria-expanded`), to whoever hears the bar read aloud,
and on the canvas is drawn pressed while it is; a press on it is left to it,
so that pressed again it puts its panel away, where the press would have
closed it and its click opened it again. The display's Add says so of its
menu of kinds, and that it opens one (`aria-haspopup`), and the menu leaves
a press on it to it, as a panel does: the review of the display found the
menu closed by the press and opened again by its click, where the
keyboard's Add put it away. A press on a panel's button, its panel open
beside the menu, as the text can be at the canvas, still puts the menu
away. The canvas's + Node opens the menu again where it is pressed, as it
always has, and says nothing. A panel taken off the page with its
bench, as a move to another page without a load takes it, hears nothing
more, and keeps no Escape from the next page. On the canvas a panel opens
right after the bar, where its last row ends, and is read next after it: on
a phone the bar takes two rows, and a panel opened a row under the bench's
top covered the second, ? among them, which the review of this step found;
pressed again, it is what puts the help away. The button that opens a
panel, or the menu of kinds, takes the keyboard first, at every bench, so
that what it opened gives it back there as it closes: Safari and a phone
give a pressed button none, and the text opened so and put away by Escape
left the keyboard on the page's body, where the site's prompt takes a
letter typed, unseen under a bench on the whole window. The review of the
display found the benches of steps and of answers, which share a bar, left
out of that, and so the buttons under a step, + Add a step here and ⋯: they
take it first now, and every bench the site has is held to it
(`benchPromises.test.ts`), its buttons pressed both ways.

### The space bar is the page's, and a letter typed on it leaves it where it is (11 December 2026)
The study of the blueprints, in the going-over that is to make them trivial
for anyone, as David asked, saw Anna's first key on the page, the space bar,
pressed to read on, throw the page to its end, past the first example, and
type a space into the prompt; j did the same. The prompt took every key of
one character typed where nothing else answered it, and the first key of a
line brought the paper to its end, as it has since David saw it on 12
September, so that the line is seen where it lands. Now the space bar is
left to the page, which it scrolls a screen on, as on any page of the web,
and as PageDown did there all along: before the script arrives too, where
the head keeps what is typed for the prompt, while no line is begun. Once a
letter has begun one, a space is the line's, as it is at the prompt, where
that letter puts the keyboard: the review of this step found cd projects,
typed before the script arrived, replayed as cdprojects. Enter and
Backspace pressed with no line begun, which would give the prompt nothing,
are left to the page too, so that Enter is the link's that has the
keyboard before the script arrives, as it is after. A letter typed on the
page still goes to the prompt, since the site is a terminal, but the prompt
takes it where it stands, at the foot of the window, where it is seen as it
is typed, and the page stays where it was being read, as the line goes on
there, one typed before the script arrived among them; the paper follows
once the line runs, as it did. The first key of a line typed at the prompt
itself, or pasted there, still brings the paper to its end.

### A step goes through its rows once (11 December 2026)
In the going-over David asked for of the blueprints, to make them trivial
for anyone, with as much of what they answer as can be in real time, a
reading of the engine's code found four steps that copied a group of rows
again for every row it gained: Group, Top rows, Join, and the recipes' Two
times of a day, whose time grew with the square of a group's rows. Over the
largest table a source of the site gives, the hours of every year at
Sabadell's measuring point, nearly ten thousand rows, a group by season took
16 milliseconds in node, the five highest hours of each season 16 and the
ten highest of them all 47, each time a dial before them was turned, where a
frame is 17. Each puts a row into its group as it comes now (`groupedBy`),
and they take 3, 2 and 3. The mean of each key, which the season taken out,
the heat map, Two times of a day and the sea's day by day each worked out by
hand, is worked out in one place (`meansBy`), each number added to its key's
sum in the order it came, as each of them did, so that nothing a page draws
moves in its last digit: every answer of every node of every example of the
three pages that write blueprints, at the first six values of each of their
dials, and sixteen runs of the six steps over the largest tables, read byte
for byte the same before and after. The sea's day by day worked out the day
of the calendar of each number twice, and copied the numbers of that day
again for each one it added; working it out once, and adding each number to
its day's sum, it runs again for its point in 8 milliseconds where it took
14, which was the slowest dial of the site.

Group keeps its five ways of summing a group up in `summaryOf`, the mean
among them, as a summary does, so that a group's mean and a summary's of the
same rows are one figure by one rule; its median sorts each group, which is
half of the 3 milliseconds of a mean by season, and is left so. A test holds
that rows are grouped as they come without timing it: two hundred thousand
rows grouped in two within the five seconds a test is given, which copying
took twenty-five seconds over here.

The page's own examples hardly change, their groups being small, a month's
four hours or a season's three months: Does the NO2 rise as the evening
cools?, the largest, runs again for its measuring point in 8.3 milliseconds
in node where it took 8.7, and in headless Chrome, on a dev server, timed
with performance marks, in 6.9 where it took 7.3; turned on the board, run
and drawn, in 21 where it took 22. A reader's own over the hours of every
year at Sabadell, a bar a season and its ten highest hours, runs again for
its measuring point in 7.6 milliseconds where it took 54, and is turned on
the board in 18 where it took 60; and for how many hours it shows, in 2.6
where it took 38.

### One measure for every bench (11 December 2026)
The going-over that is to make the blueprints trivial for anyone, as David
asked, is to try other benches behind flags, a list of steps first, against
the canvas, and the simulated tasks decide; GoatCounter is to confirm, on
the site, over weeks. So what a reader does at a bench is counted the same
way at every bench, by what it is alone, from one closed list
(`BENCH_EVENTS`): `blueprint-dial` for every reader, which gives a rate
before and after a change of the canvas, and `steps-on-blueprint-dial`,
`steps-off-blueprint-dial` for a reader in the trial of a bench, which sets
the sides against each other. A trial that changes no bench, as the
portfolio's, is not named again: it would say nothing of the blueprints.
Nothing outside the list is counted, whatever a bench tells, so no name can
carry a title, a word typed, a station or an id. What every bench does
alike is told by the blueprint open, so that two benches cannot count one
thing two ways; what only a bench knows, by the bench; and the bench that
woke near the screen, by the place, which is what everything else is set
against.

When each is told was decided so, with no one to ask. A dial is told as
the hand lets it go, once however many values it passed, and not where it
came back to where it began; any other input written, as a choice, and a
table pasted into one of the reader's own, as their own. A step is told
added however a bench adds it, from the menu, after a node, into a chain,
by a ＋, duplicated or named anew in the text, since the measure is whether
a reader got a step onto the blueprint; a dial or a note is no step, which
works nothing out. Each step added is watched until an edit of the
reader's own moves an answer by it, and told then, once: that is a reader
getting the answer to change by a step of their own, the fourth task of the
study, live. An edit moves an answer by a step where it was of the step, of
the picture or of a node between them, and the step, run, gives on
something it was not handed (`movedBy`). Reaching a picture is not enough:
the canvas puts every step it can into the chain, where a filter keeps
every row until a value is chosen on it, so that every step would be
counted, whatever the reader got the answer to do; a dial turned or a
source written before the step moves the answer through it, and a picture
set otherwise after one that changes nothing moves it past it, and neither
is the step's doing; and a picture is no step on the way to an answer. An
answer moved and trouble are told once of an edit, at the run that shows
them, the edits of one hand one edit, however many runs come between them,
and only of the reader's own: what Undo, Redo or Reset bring back is
counted as a step back, and an agent's blueprint is not theirs. An answer
moved where a picture that stood, painted or greyed with the last it
painted, shows another figure or picture after an edit that turned no
dial, since a dial moves an answer as it is meant to, and not where it is
painted again as it stood once what held it back is mended; trouble where
a picture that stood, and did not fail, nor was held back, does now: one
added that asks for its table is the next thing to do and no fright, and
counted, every picture added would be one. Undo is told only where it
took a step back, and Reset only where it took the blueprint back: one that
changes nothing is a fright of its own, and is not regret. Another
blueprint opened is told, from the bench or by a link of the page, and not
the first opened for one thrown away, or one of the reader's own begun.
How an answer is worked out, asked, and the step that holds it back, found
from the board, are traced; the whole window is told by its way in, and
not as the browser's Forward brings it back; a search that finds nothing,
once, as the words come to find nothing; the text, as it opens.

A bench a flag asked for can give its place back to the canvas, as the list
benches are to offer under their steps: the place switches the flag off as
the reader's own choice, which takes them out of the trial for good, and
fills itself again with the canvas, on the blueprint the bench had open, as
the reader left it there, without a reload. An address that switched the
flag on, `?name=on`, asks for it no longer (`chooseFlag`), since it would
switch it on again at the next load, over the reader's choice; the rest of
the address, and the page's place in the history, stay as they were. It is
counted, `canvas`, where it happens, whichever bench asked; and the rest of
that visit is still counted under the side the reader was drawn, so that a
side whose readers leave it is not made to look better by losing them. The
LCARS display does not offer it: it is a flag a reader chooses, and no
trial, and `flags lcars off` gives the canvas back.

### An output wired by two presses (11 December 2026)
Marta, on a phone, could not drag from a dot 2.8 pixels across to another,
and David sometimes found the LCARS display's Feed, a press beside an output
and then one on a module, easier to use than the canvas. In the going-over
that is to make the blueprints trivial for anyone, an output's dot pressed
and let go where it came down is held now, on the canvas, with a mouse and
with a finger: the nodes that can read it are lit, the rest step back, and
the line says to press the one that should read it. The node pressed next
reads it through the one input of it that takes what the dot gives, in place
of whatever fed it (`landingOf`). Where more than one does, a join's two
sides or a filter's words, they are offered by name at the node, each with
what it would read in place of (`openWhich`), rather than chosen for the
reader, as the display chose the only one nothing fed yet: which side of
a join is which is the reader's to say. A press elsewhere, Escape, a key
that does something else on the canvas (the space bar or A, Delete, Ctrl or
⌘ with Z, Y, D or A), or a press off the canvas lets it go; +, − and Fit do
not, nor F, nor a drag across the canvas, which moves about, so that a phone
finds the node a screen away, nor any other key. A press anywhere on a node
is a press on the node, on a field of it too, which it does not open; and so
is one beside a dot of it, with a mouse as with a finger, since a dot stands
half outside its node and, lit, is what a hand aims at: the review of this
step found half the clicks aimed at a lit dot let the one held go, without a
word. A drag is told from a press by how far
the hand wandered before it let go: 4 pixels for a mouse, 10 for a finger,
which shakes.

A step a press handed what it gives on, one table in and the same out, a
filter, a sort, a group, which nothing reads yet, is held next, so that the
press after puts it in the chain: Marta put a Keep rows standing on its own
between two steps with three presses, the dot before, the Keep rows, the
step after. A join, which takes a table through another input too, is not
held, since what comes next there is its other side; nor is a picture or a
statistic. It is no splice, as a step put in after a node is: the press
after takes the place of what fed the step it lands on, as a drag onto its
input does, and the line says which input reads what now. Said in full, that
and what to press next were cut off on a phone, so the line says then only
that the step reads it now, and the name of the step to be read; let go, by
Escape or by a press elsewhere, which is how a finger lets go, it says whole
what that press did, where a tap elsewhere wiped it. The input is named in
quotation marks, Trend's “table”: a filter's inputs are called column, is
and value, a join's left and right, a chart's x, and the review of this step
read Only the whole years' is now reads Station as no sentence. A wire that
would close a circle is refused naming its nodes by their titles, A year a
row needs Only one season already, where it named them by their names in
the text, which no reader sees; on the display too, whose refusals are the
same words.

The LCARS display caught up in a step of its own. A conduit it runs, pad by
pad or dragged onto a module, asks which input where more than one could
take it (`joinsOf`), as the canvas asks, where it ran into the only one
nothing fed yet, though the reader may have meant it to take the place of
what fed the other. Run by Feed into a step that gives on what it is fed,
which nothing reads yet (`passedOnOf`, which the canvas asks too), it runs
on from that step, so that the module pressed next is fed by it, and the
line says what was done and which module to press: Feed ran the conduit and
left the reader with nothing to do next. Dragged, it does not run on, as a
wire dragged on the canvas does not: the hand let go. Once a conduit is
run, the line says what the module it feeds, which it chooses to show, does
now: of a picture, that it draws on the board; of any other, once it has
run, what is to be done next there, and only what is so, as the next
paragraph says. And Next, under the module asked, says
while the data it would be read off is on its way that it is offered once
that data has come, and whose, where it said nothing, as the row under the
canvas says. Under fingers, the line says to tap the module, and that Feed
again lets the conduit go, and of a question, that a tap elsewhere does,
where it said to press Escape, which a phone has none of, as the menu's
line already said.

What the review of that step found was mended in the next. A conduit asked
for at a pad waited through Undo, Redo and Reset, the line still saying it
was there and the modules still lit for the press, which then fed a module
of the blueprint as it was after: it is let go of now once the blueprint
changes by anything but the press it waits for, as the canvas lets go of a
dot held at Ctrl+Z; one dragged is the hand's, let go of where the hand
lets go. The line said that what could come after the module fed was
offered in turn before the module had run, and where Next offered nothing,
under a Join fed on one side: it says now, once the module has run and
while it is the one asked, only what is so — the input still to be chosen,
from the list under it; that what could come after it is offered, where
Next offers it; that it will be, once the data on its way has come; or
nothing — and so of a step put in after it. The input fed is named only
where another input of the module takes what it takes, which side of a
join, and not the table of a filter, which takes no other; Undo names it
always. A press at the middle of a module lands on a line written under
it, and was taken for that input, refused, and the conduit let go: a line
whose input cannot take the conduit counts as the module now, while a
port, which a hand aims at, is still only its input. The module the
conduit runs from, pressed, lets it go, as the canvas lets go of a dot held
at a press on its own box, where it was refused as a node that cannot feed
itself: the display's refusals are in its own words now, a module, a
conduit (`joinsOf`). And the line after a run on is shorter, Tap the lit
module Keep rows should feed, since on a phone its three lines cut it.

On a phone, where the schematic shows a column of it at a time, the module
a conduit fed was brought into view where it stood before the conduit
moved it: the stylesheet glides a module to where it now stands, and the
browser measured it on its way, so that neither it nor any module lit for
the next press was in view. A stand-in, which nothing glides, is put where
it will stand and brought into view in its place; and, of a conduit asked
for at a pad or run on, the module nearest the one it runs from that can
take it, its column first. The question of which input, asked where a
finger let go near the foot of the window, opened there, under the site's
prompt and past the window's foot: it stands now inside what is seen of
the decks, below the line held at their top, which says how to answer it,
and above the prompt, as the menu of kinds stands.

Under fingers an output's dot is taken by a tap within a fingertip of it,
22 pixels, however near the canvas is looked at: the stylesheet gives every
output's dot a reach drawn nowhere, 44 pixels across, over the name of its
output beside it though not over a field, and the bench takes the nearest
output's dot within it, so that rows a few pixels apart on a phone are not
taken for one another. A tap further off on the name looks at what the
output gives, as before; a wire a finger drags finds a dot as far off as a
tap does. An input's dot reaches only outside its node, the half of that
reach beyond the node's edge: a tap holds no input's dot, and the review of
this step found that a finger beside one took it before the node it came
down on, so that a node dragged by its input rows, a row apart on its edge,
pulled a wire off instead, a tap on them chose nothing, and a dial, which
draws no dot for its input, was dragged by the one it does not draw into a
menu that wired a dial into it. Each node is a layer of its own under
fingers, so that its fields, which stand over the reach of its own dots,
stand under any node drawn over it.

### A node is the one it was, through the text (11 December 2026)
In the going-over David asked for of the blueprints, to make them trivial
for anyone, a reading of the engine's code found that a node did not stay
the one it was through the text. A page's text names only a node a wire
comes from, the rest called after their kind, numbered in the order they
are written: so the second of two pictures, the first taken out, was
written as the first and read back as it, and the canvas, finding a node it
did not know, laid itself out again whole when Apply was pressed with
nothing changed; and a line written above another of its kind, with no
name, took that one's name, and with it its row at the display and its
place among what was chosen, while the canvas laid itself out again whole.
The text a bench gives a reader to write in now names every node;
a link, and the version a browser keeps, name each node that would be read
back as another, so that each is called what it was (`printBlueprint`, its
`names`), where a page's own text, which a person writes and reads, stays
bare. Naming every node in a link too was weighed: it would say again what
the text says already, and make every link longer; naming none in the text
a reader writes in would leave the line written above another renaming it.
Named so, a line copied to write another, a second number, carries its
name with it, and is refused; it says which line gave the name, and offers
one to give it instead that no node of the text is read under, so that
following it renames no other. Reading a name given again as a node of its
own was weighed: which of two lines is the copy cannot be told from the
text, and a copy written above the line it came from would take that one's
name, and where it stood.
Applied (`OpenBlueprint.rewrite`), a node the text still names stands where
it stood, or where its line says, and one it names anew stands where a hand
would have put it, beside what feeds it (`placedAnew`). One written into a
chain, between a node and what read it, as a filter is when the method is
changed in the text, stood a column after what feeds it, under what it
feeds, its wire running back into it, a tangle Tidy alone undid; it stands
now as the canvas stands a step it puts in, in a column of its own, and
whatever stood after what feeds it a column further on, where Next would
have put it into that chain. So Apply moves, to make that room, nodes the
text left as they were, as a step put in does, rather than leave the wire
running back. At the display, every module keeps its row, as once a hand
has put one on another, until Tidy hands the layout back. Read, the text
says on which line each node is written, and it opens at the line of the
one chosen, where a browser left the keyboard at the end of its last line,
which Marta found opened in the middle of a line; Throw away, showing the
text again, puts the keyboard there too, where it left it at the end of the
last line as well. Wherever the panel puts the keyboard, there or at the
end of a line Apply refused, it puts it there before the keyboard comes: a
browser brings into view where the keyboard comes to, and not where it is
put once it is there, so that a line refused stayed out of sight to the
right. Where on its line a problem is, the reading of the engine's code
asked for too; nothing would read it yet, so it is left for whatever first
does.

### A dial plays only on screen (11 December 2026)
▶ on a dial with a range plays it from where it stands to its end, about
ten seconds, and each step runs the blueprint again. Scrolled away, it went
on: every node the dial turns run again for nobody, and a reader who came
back found it at its end, having seen none of it. As whatever moves on a
page does (`mountPlayer`), it now plays only while its bench is on screen,
the board it stands on or the canvas: with both out of sight it waits where
it stands, still playing, and goes on once one is back. Waiting while the
dial alone was out of sight, as it first did, it froze the blueprint under
the eyes of a reader who had scrolled from the board to the canvas, where
the dial's own node shows each step, with nothing on screen to say why.
It is not stopped, which would make the step it had played one for Undo
that the reader did not choose to end there. It still plays for a reader
who asked for less motion, since it moves only when pressed, as the slider
does under a hand.

Set otherwise while it plays — typed into the dial's node on the canvas,
taken back by Undo, Reset — it stops where that put it, rather than play on
from where it stood: the value is the reader's choice, which the next step
wrote over, at once where it was seen and, where it waited out of sight,
once it was back, after the reader had seen it take. Going on from the
value set was the other way, and would only write over it a step later.

### A look open at an output follows the run (11 December 2026)
A look at what an output gives, opened by pressing its name on the canvas,
showed what it gave when it was opened: with a dial played, a file come or
an edit undone with the keyboard, it went on showing rows the blueprint no
longer had. The study of the blueprints asked that it follow the run, in
the going-over that is to make them trivial for anyone: it is shown again,
in place, each time the blueprint runs, the keyboard and the scroll where
they were, and closed once the node or the output it looked at is gone,
rather than left as a look at nothing. The display's look, under the module
chosen, was drawn again at every run already. A press anywhere else still
closes it, so a reader who turns a dial with a hand closes it as before.

### What the last edit did, under the dials (11 December 2026)
Pere, at 150 %, chose el Raval on the board of the first example, and the
number it changed stood further down the board, out of sight: he scrolled to
find whether anything had happened. On a phone, nothing near the dials said
what Undo had done either. In the going-over that is to make the blueprints
trivial for anyone, the board says under its dials, at both benches, what
the last edit did, until the next: what was done, as Undo names it, or
what Undo or Redo took back or did again; each figure it changed, as it is
now and as it was, *Each decade: +16.53 days a decade, was +5.65*; then the
pictures it drew again; those it left with nothing to show, which say why
where they stand; that a file is on its way, while one is; or, where it ran
something and changed no picture, that none changed. Beside it, ↶ Undo
takes it back, and is ↷ Redo once it has, the same button, so the keyboard
stays on it.

The figure comes first as it is now, since it is what the dial was turned
to see, and *was* after it, rather than an arrow between the two, which is
heard as one. What changed is what a reader could tell apart — what a node
says, paints and gives, a table row for row (`changedOf`) — not what ran
again: turning the weather station of Patterns of heat and NO2 runs again
nineteen nodes, and the heat map of the NO2 among them draws what it drew,
on the same months, and is not named. It is set against where the hand
began, not against its last move: a slider dragged, a year typed, are said
from the value they began at, and said as nothing once they come back to
it. The figure is what the number says it shows (`Painting.figure`), not
read back out of its markup.

Only what changed is heard as it changes, from a place in the page from the
first, which takes no room until there is something to say: what was done
is the reader's own doing, or said on the line Undo and Redo speak on, and
would be heard twice. An edit that ran nothing, a node moved, says only
what was done, since *no picture changed* heard at every move of the
keyboard would be noise; a picture new to the board is not named, since
what was done names it. The wave of what ran that the study proposed is
not drawn: the display's pulse along what ran again stays as it was.

Where it changed things, it is seen too, until the next edit: each node and
each picture whose answer it changed is marked — on the canvas by a tag on
its top edge that says changed, in ink on the paper; at the display by a
light at its corner, white in a ring of the glass's black, since a bar of
white along a module's name was lost on the pale ones — and under a figure
it changed is what it was, small. The canvas first marked them as the
display does, with a round mark at the corner, in the colour of the line
under the dials, and the review of the step found it a table's dot, its
size and its colour on the same edge of the node, while in plain words
both were called a dot: no dot is drawn in ink, or stands on a top edge,
and the tag says what it marks in the words of either vocabulary. The marks are still, so they are the same for a reader who
asked for less motion, and they mark what changed, not what ran: the heat
map of the NO2 in Patterns of heat and NO2 runs again when the weather
station is turned, and gets none. A picture an edit left with nothing to
show is marked, as it is named, and one waiting for a file is not, until
the file has come.

On the whole window the board is a glimpse under the canvas, and the line
stood below the window, out of sight of the dial just turned: on a phone at
either bench, and for Pere at 150 %. There it is brought into view once the
hand lets go of what it did at the board — a choice made, a slider let go
of, ▶ paused or at its end, the button beside the line pressed — and again
as what that changed comes to be said, whatever holds it moved no more
than it has to. Not before: a slider still dragged would move from under
the finger, and ▶, whose steps are no hand's, plays with the canvas where
it stands. Not for an edit made on the canvas, or by the bench's own Undo
above it, which would move the canvas the reader is looking at; nor in the
page, where the line stands right under the dial. The line was not put
above the dials in that glimpse instead: coming, it would push the dial
just turned out of the window, from under the hand.

### Yes and no are read by one rule, and 1 is yes (11 December 2026)
A blueprint's text read yes and no by words of its own, yes, true and on,
and no, false and off, refusing anything else; a run read them by another,
the same words and a 1 for yes, and anything else for no. So a 1 written on
a node was refused, a 1 written on a dial wired into a yes or no was read as
no, and a 1 a dial handed a node as it ran was yes. In the going-over David
asked for of the blueprints, whose code he found too little modular, they
are read by one rule (`flagOf`): yes, true, on and 1 are yes, and no, false,
off and 0 no, written as words or handed over as they are; the text says
what is wrong with anything else, as it did, and a run, which must hand a
node yes or no, takes it for no. 1 is yes, rather than refused by both,
because the run already took it so, because a reader who has written
programs, or an agent, may well write yes as 1, and because reading it
refuses nothing that was read before: the text still writes yes and no, and
every blueprint the pages write reads as it did. Words in capitals are
still neither, as they were to both. What shows a yes or no reads it by the
same rule: a box for yes or no, and the words a value is said in, on the
board, on the canvas and at the display. A dial typed 1, or yes, while it
turned nothing, then wired into a fitted line, drew the line while its box
was left empty and its words said no; it is ticked now, and said yes, as
the run hands it on.

### The menu of kinds opens where it is seen, and under fingers leaves the keyboard alone (11 December 2026)
Pere, at 150 %, pressed ＋ Node with most of the canvas under the window's
foot, and the menu opened a quarter of the way down the canvas, most of it
past the window and under the site's prompt, which the site holds at the
foot of the window over whatever is there. It now stands inside the part
of the canvas a reader sees: the window, the prompt over its foot and the
line held at its top leave it, which only the browser can measure
(`seenRoomOf`, looked for along the canvas's left edge, where nothing of
the bench stands over it), and the rest is decided in node
(`menuPlacement`). Where too little of the canvas is seen to open it in,
the canvas is brought into view first, as little as it must be, at once;
and a panel over it that still leaves too little, as the text leaves none
on a phone turned on its side, is put away then, where the menu opened
under it, past the window's foot, holding the keyboard out of sight; and
＋ Node puts what it adds a quarter of the way down the part seen. On
Marta's phone, the menu's search took the keyboard as it opened, and the
phone's rose over the canvas: under a pointer as coarse as a finger, the
menu holds the keyboard instead, answering its arrows, Enter and Escape,
until a finger taps the search, or a letter typed, on a tablet's keyboard,
asks for it. At the LCARS display, which opens the same menu, so does its
search. What the line along the top says while the menu is open says so
too: under fingers, to tap the search to narrow it, and that a tap
elsewhere closes the menu, where it went on telling a phone to type, and to
press Escape, which a phone has none of; and so does the display. The
display opens it inside the part of its decks seen, as the canvas does,
where on a phone it ran under the prompt, and out of sight once the decks
were scrolled past the window's top; and since a step of its own, where
the reader is, under the module chosen, where a conduit was let go, or a
quarter of the way down the part seen, below the line held at the top of
the decks, which says how to choose from it and stays over the menu's
shade, where it opened at the top of the part seen, over the line, and,
on the whole window, at the top of the decks however far they were
scrolled; and it puts away the panel open there, the text keeping what
was typed in it, as a panel puts away the menu, one thing open at a time,
where it opened under a panel, out of sight and holding the keyboard; and
at either,
the menu is never wider than what it opens on, less 4 pixels each side,
where it was 18rem across, wider than the canvas on a phone 320 pixels
wide and than the display's decks on any phone, and ran off the window.

### A double-click comes nearer; the menu opens from ＋ Node (11 December 2026)
On her phone, on the whole window, Marta tapped twice on the canvas to see
it bigger, as on a map, and the menu of what to add opened, its search took
the keyboard, and the phone's rose over the canvas she was trying to read. A
double-click, or two taps, now comes nearer where it lands, by the step +
takes, the point under it staying there, in the page as on the whole window,
and on a node too, but for a field or a button on it. A hand's double-click
on a title still renames the node; two taps there come nearer, since a name
being written takes the keyboard, and a finger renames with Rename, under
the canvas, with the node chosen: ✎, drawn as near as the node's words, was
7.4 pixels across at the zoom a phone opens the canvas at, and a reach as
big as a fingertip around it, rising over the node's top, lay over the foot
of the node above, as the entry on Rename and Take out says. The menu of
kinds opens from ＋ Node and the space bar, which its title names, from a ＋
on a wire, and from a wire let go in empty space: each is a reader asking to
add. A right click, which a finger held down says too, opens none, and a
node is no longer asked for at a point of the canvas: what is added stands
where nothing else does, or after what is chosen, as it did from ＋ Node.

### +, − and Fit stand over the canvas (11 December 2026)
On a phone, a reader can pinch a canvas only on the whole window, and in
the page cannot pinch it at all, nor turn a wheel with Ctrl held; and Fit
stood in the bar, a row of buttons away from what it fits. Now +, − and
Fit stand over the canvas, one under the other at its foot on the right,
where a map keeps them, each as big as a fingertip under fingers, clear of
Work on it in the middle of the foot. + and − come nearer and go further
by half again about the middle of the view, and − goes further than Fit
looks from, down to the furthest the canvas goes, since a reader who asks
to see more may. They are not in the bar, so that it is no longer; and no
key is added for them: a keyboard has F, and Ctrl with the wheel. Fit
leaves room for them: a blueprint seen whole stands a little clear of
them, where at a desk the first example's last box stood under them, its
caption and its foot covered; the first example is fitted at 0.84, where
it was at 0.86, and no example that was seen whole is seen in part for it.

### The canvas is never fitted smaller than it can be read (11 December 2026)
In the study of the blueprints, which David asked to make trivial for
anyone, a box's title on the canvas in the page stood on a line 3.4 pixels
tall on Marta's phone; and Pere, who reads at 150 %, found that his
browser's zoom made nothing bigger there. It made the canvas narrower in its
pixels, and Fit, which looked at the whole blueprint, looked at it from
further: a title stood on 11.8 pixels of his screen at 100 % and on 11.5 at
150 %. Fit now looks from no further than a title stands on a line 11
pixels tall (`LEGIBLE`, four fifths of as near as it is written), as it was
read on a desk: in the page as on the whole window, when the page is
opened, when Fit or F is pressed, when another example is opened and as the
canvas changes size. A blueprint too big to be seen whole from there is
seen from where its data comes in, or around what is chosen, and the rest
is dragged into view; a browser zoomed in draws it bigger. The study
measured titles by the line they stand on and asked for 11 pixels; the
floor focus mode had, seven tenths, gave 9.7, and only on the whole window.
The cost is on a desk: at 1400 by 1000, eight of the page's twenty
examples, which were seen whole with their titles on a line 4.4 to 10.5
pixels tall, are now seen from where their data comes in, the rest dragged
into view.

### New, a blueprint of the reader's own (11 December 2026)
David asked for a New button in the full editor, in the going-over that is
to make the blueprints trivial for anyone. It stands among the buttons of
either bench only while it has the whole window — Full screen, Work on it
under fingers, Full display — where a reader has come to make something,
and not in the page, whose blueprints are what the page is about. It asks
first, in words, where the data comes from: every source the kit offers,
each by its name and the line that says what it is, under the shelf it is
kept on, in the kit's order (`openNew`). The blueprint begins as that
source alone, and once it has answered, the first picture the row of what
comes next offers after it is put in (`OpenBlueprint.begin`): a reader
sees an answer at once, and the row goes on offering the first steps. The
picture is chosen as the row chooses it, from what the source gave, so
that no source needs a picture of its own written for it, and a new one
brings its picture with it: the first the row offers that can be drawn of
it, run on its own first, since one that cannot be is no answer — the 246
years of Barcelona since 1780 are too many to be bars, and the review found
it opening with their red why, with nothing to undo; it opens with the
table of them shown. It is part of what was begun, not a step Undo takes
back, since a blueprint with no picture is not what New promised; and it
is not put in where the reader has already changed the blueprint, or left
it for another, before the source answered. Opened again, left or loaded
again before then, with nothing kept of it since, it is given its picture
once the source does answer; one whose picture the reader took out has
been kept since, and is left as they left it. On the whole window, where
the board stands under the work, the picture is brought into view once it
is drawn, the next steps the source offers standing right over it: the
review found it below the fold at a desk, its top only on a phone, and
more than a screen down at the display there. In the page, which offers
no New, a picture comes only to one opened or loaded again, maybe while
the reader reads on, and nothing is scrolled for it.

A blueprint of the reader's own is named after its source, numbered where
that name is taken (Days of a kind 2), and is no example of the page's:
it is theirs from the first, so Reset has nothing to go back to and is
greyed, and beside it the bench says *yours*. The page keeps it in the
reader's browser for the place it was begun in, by its name and its text
(`BenchSetting.yours`), as it keeps a changed example, and the address
names it after that place (`#blueprint-1-yours-1`), so that the page
opened again opens it, there. Examples lists the reader's own apart,
before the page's, since they are the ones looked for and the page's run
to twenty, and numbered at the display where ◀ ▶ leaf through them,
after the page's, whose numbers do not move. Each is renamed where it
stands, by its pen, and thrown away for good once asked again, which
takes everything the browser kept of it; the one open is left for the
page's first. The pen and Throw away pressed while a name is being
written do what they do, the name typed kept first: the field stays
where it stands until the press is over, since the review found the
first press lost, the buttons built anew as the field was left, and at
the display its name drawn back, a line taller than the field, moved
Throw away from under the finger. The list is read again from the
browser before one is begun, renamed or thrown away, and written over
as it stands then: two tabs of the page each wrote its own list over the
other's, and one begun in the second under an address the first had just
given opened with the first one's text. One begun is given nothing kept
under its address before. Where the browser keeps nothing, or is full, the
list is kept on the page while it stands, as it was before it was read
again. On a phone, where New made the canvas's buttons on the
whole window a row taller, ← Back to the page says ← Back there; the
display's keys stand in a column, where it has room to say it whole.
Examples says, by its title and by the name of its panel, that it opens
a blueprint of the reader's own as well as one of the page's, and the
reader's stand under Yours, kept in this browser, which is true of one
begun and of one taken in from a link; the words over the page's are
theirs, and stay. Under fingers, the pen and Throw away beside one of the
reader's own, and the two answers to whether to throw it away, are as tall
as a fingertip, 44 pixels, as the ＋ on a wire is, at either bench: the
review found them 21 pixels tall at the display and 30 on the canvas. New
says each source whole, where Examples says each blueprint by the start
of what it is about, which the bench says whole once it is open: nothing
says where a source's data comes from once it is chosen, and the review
found it cut after two lines, mid-sentence.

A link to a blueprint of the reader's own carries its name beside its
text (`&name=`), and lands on the place, as one to any blueprint does
that the page does not name. It used to carry the text alone, and
whoever followed it found it as a version of the page's first, under that
blueprint's name and its words, with Reset going back to a blueprint it
was never made from: the review found Nights that do not cool over
somebody's own. It is taken in among their own, under the name it
carried, numbered where they have one called so (`OpenBlueprint` handed
`start.name`), kept as it came, with nothing for Reset to go back to, and
the address names it then and carries the link no more, so that a reload
opens it as it is kept. It is not opened under that name as a blueprint
from a link, Reset greyed, which the review offered too: that would be a
fourth whose, kept nowhere, and a reader who changed it would need
somewhere to keep it, which is what their own are. Followed again, the
link opens the one it was taken in as, or the one of the reader's own it
was copied from, while that is still as the link carries it: a link
copied and tried by its own reader adds nothing. A source alone taken in
so is given no picture, since it came as the link carried it. A link
that carries no name is opened as one to the page's own, as every link
was before: one to a reader's own copied before then cannot be told from
one to the page's first.

### A list of steps is worked out in node first (11 December 2026)
Of the two ways to be tried first of making the blueprints trivial for
anyone, as David asked, a list of numbered steps is built first, and what
it is worked out from comes before any bench draws it, in plain node, each
piece a file with its own test, in a feature of its own (`steps`) that
brings no flag and no bench yet. The decisions in it:

- **The order is the flow's, the text's own wherever it already is.** A
  list is read top to bottom, so every step comes after every step it takes
  something from; of the steps ready, the first the text writes comes next
  (`flowOrderOf`). Three of the page's twenty examples write a picture before
  the trend whose line it draws, so the list reads them after it. The run
  orders the nodes too, but takes whichever became ready first, which any
  run may, and a reader should not.
- **A number that only shows a figure a step hands it is said with that
  step**, beside the figure it shows: shown as Each decade, under the trend
  (`stepsOf`), where How is this worked out? takes a reader. A step's words
  say its first figure, as a run says a step's first where the step says
  nothing of itself, so a number showing another is said apart, by that
  figure's name and as the number says it — the median, shown as Half the
  files are needed by at most, under a sum whose words say its mean —
  since a title said after a figure is where a reader looks for that
  figure. A picture's words say what it paints, a program's too, and not
  the first figure it gives besides. A table shown is a step of its own:
  how many of its rows it shows is a reader's to set, and said with the
  step that hands it over, ten rows shown of twenty kept would be said to
  be the twenty. Shown as, not on the board as: the plain words call the
  board the answers, and shown as is plain in both. A dial, and a number
  showing a dial's value, stay on the board, where a dial is turned.
- **An answer's chain folds its middle beyond seven steps**, keeping the
  three it starts from and the three that end in it (`chainOf`): the cold of
  the night in winter stands on nine.
- **A step takes what it works on only from a step above it**, and never
  from one it hands anything to, wherever the text put it (`usesOf`), so
  that no choice in a list can make a circle.
- **What can come after a step comes in two groups**, steps that change the
  rows on their way and pictures and figures that only look at them, so a
  reader knows which a choice is before making it (`chooserOf`). What the
  canvas offers comes first, its columns chosen; then every other kind that
  takes what the step gives as what it works on, blank, by the first part
  of its sentence, since a list of steps is a list of sentences: what is
  still to be chosen said as …, up to the first comma or colon after the
  first of it, which says how rather than what, Measure how nearly … and …
  go up and down together, Sort the rows by…; cut at its first blank, it
  stopped before what the step does, Measure how nearly…. A choice the
  words go on past is said as the step put in starts it, Keep the rows with
  the most…, since said as … what it holds would be lost in the … after
  it; a sentence that opens with what is to be chosen, Show …, gives way to
  the kind's title, Number…. A kind offered with its columns chosen is not
  offered blank too: its words are changed on the step. Never what a step
  after it already does: one of the same kind, reading it into the same
  input, about no other column, a filter of the same column whatever it
  keeps of it; such a kind is offered blank again only where it can be made
  about another column, as a filter can and a number showing the same
  figure cannot, whether or not the canvas, which offers eight things at
  most, offered it: the figures of the network are nine. Never a program
  after a figure: its inputs are the settings it runs with, each starting
  at a value of its own, and a trend's change each decade made the
  acceleration of a rocket is no way to look at that change; after a figure
  only a number is offered, to show it. A kind that needs a second table is
  offered only with one beside it, as a join with it, or when the words
  typed ask for it.
- **Under a step is what it gave, in its table's grain** (`resultOf`,
  `rowsCalled`), as the data stood on 11 December 2026: 19 years, 2007 to
  2025; keeps 20 of 22 years, leaving out 2005 and 2026, as the board names
  them under a picture, from one piece of the frame both use (`rowsLeftOut`,
  taken out of `leftOutOf` rather than written twice); the years kept, where
  more than three were left out; all 246 years, where a step kept every row;
  a figure or a picture as its step says it. A row left out is named as a
  reader names it, leaving out June 2026, July 2026 and August 2026, where
  it was 2026 6 summer, which no one calls a month: what it is about first,
  then when, the finest time first, as a date is written (`timesOf`), a
  month by its name and its season unsaid, an hour or a day of what it is
  one of, hour 16 of June, and any other number a key holds after the key's
  name, from 0 to 5. A key is known by its name however a reader wrote it,
  so the years of a table pasted with a column called Year are counted as
  years, and said from which to which (`rowsCalled`, by `timesOf`). What a step that gave nothing
  says is the bench's phrasebook's (`footSaid`), in its own words.
- **A choice says what it would give before it is chosen** (`choicePreview`):
  2015: keeps 11 of 19 years, then. Only that step runs, on what it was
  handed, the choice written as a hand writes it (`literalAs`, taken out of
  the run so that both write it alike), within forty milliseconds, and
  never fetching a file, which would keep a list waiting for what may never
  be chosen: a step that needs one says nothing of that choice.
- **The tests say these figures from the rows themselves**, which gain a
  finished year every January, as the board's tests do: a test that held
  19 years under One season would have refused every commit, and every
  deploy, from the January the build first fetched 2026 whole.
- **CLAUDE.md lists no features any more** (since the going-over of the
  harness: `allFeatures.ts` lists them and ARCHITECTURE.md draws them), so
  the feature is named in those two. The filler of S1's sentences stays in
  its test until a bench first reads the sentences.

### Words of a reader's own, under a picture and in a note (11 December 2026)
David asked that words could be put to be shown on the pictures, or on
the blueprint being made, in the going-over that is to make the blueprints
trivial for anyone. Every picture of the site — the frame's bars, lines,
scatter, heat map, table and number, a feature's, and a program's as a
node — takes, as the last of its inputs, words of the reader's own, its
caption (`CAPTION`), which none asks for. They are written as any other
value is, on the node at the canvas and in the module asked at the
display, and so they are kept in the blueprint's text, in a link and in
the reader's own version, and one Undo takes back all that was typed into
the field at once. They are said straight under the picture, on the board
of either bench and in the still the page has before any script, in ink,
before the words the picture says of itself, which are dim: what whoever
wrote the blueprint would have a reader see in it comes before what it is
drawn from. Those words of its own stay, since they are what a reader who
cannot see the picture is told, and nothing else would tell it. A caption
is written in a field of one line, since it is a sentence or two, and it
is said on one line wherever it is said, the board as the field (`oneLine`,
through `saidBy` for every field of one line): written on several, in the
text or in a link, its lines are joined by a space. A browser given a line
break in a field of one line runs the words either side of it together,
and a word typed there kept them so: the review of the captions found two
sentences glued for good. Words of several lines are a note's. No ◉
stands beside a caption, nor beside a note's words, to put them on the
board as a dial (`InputPin.dial`): it put there a box of words called
caption, which no one turns, a dial that was none. The caption
is the last input of a picture so that its first is still the one a step
put in after a table is wired into (`withStepAfter`), and so that it
stands under what the picture is drawn from, on the node and in the text.
The pages' examples write none: the words about each stand above its
board already, in David's own, and said twice they would be said once
too many.

A note was already a kind every blueprint has, words standing on the
canvas, but nothing of it reached the board, and at the LCARS display its
module showed one row of its words, cut, under the name of its input. Its
words are now what it paints, with no picture (`Painting.words`), so the
board of either bench and the still put it among the pictures, where the
blueprint has it, as they put a picture: its words as they were written,
line by line, on the note's own colour, under the title a reader gave it,
if any, and with no How is this worked out?, since nothing works a note
out. It needs no wire, and a note of no words is not on the board. Its
module at the display shows the first four lines of its words, wrapped as
the still's canvas wraps them, under no name: the words are all a note is.
The menu finds it first by note, text, comment, label and explain, which
are what a reader calls words put on a drawing; and by caption, since its
line says where a picture's own words go: in its caption, the last of its
inputs. Not by title: a title is given to a node already there, not
added as one.

A note is mostly about a picture, and the review of the notes found one
added with a picture chosen standing wherever the menu was, and on the
board after the last picture, far from the one it was about; and its box,
from the keyboard, forty-six Tab presses away. Added with a node chosen,
at either bench, a note now stands right after it in the blueprint's order
(`withNode`, given the node it goes after), so the board and the text have
it beside it, and on the canvas under it, from its left edge (`spotFor`,
`below`); and the keyboard goes into its box, where its words are written,
since they are all a note is.

### Every kind of step says what it does, in a sentence (10 December 2026)
Of the ways weighed, after the study of the blueprints, of making them
trivial for anyone, as David asked, the two to be tried first both list a
blueprint as steps, each a sentence whose words can be changed, rather than
drawing it as boxes and wires. They come later, behind flags. What both
need comes first, and stays useful if neither is kept: every kind of step
says what it does in a sentence its own file writes (`NodeKind.sentence`),
beside its title and its plain title, since whoever owns a kind knows what
it does. A sentence says what the step does to the rows it is handed, not
what its inputs are called: Keep the rows where {column} {is}[ {value}];
Fit a straight line through {y} along {x}. It is a claim about what the
step does, so where the step does it only so, it says so: the bars are
drawn with the fitted line from {line} where they stand one {x} after
another, since the line is left out over bars in another order, or with
one missing between two. A blank names one of the kind's
own inputs, and is filled with what it holds; a part in brackets is said
only where every input it names holds something, so that Keep the rows
where year has a value says no value it does not ask for. The table the
step before hands it goes unsaid, as the steps follow one another; a kind
that has to be handed two names both, by the steps they come from, since
either may come from further up than the step before, as the left of a
join often does on the site's pages: Set the rows of Weather by month
beside those of NO2 by month that agree with them on year month season. A
kind that writes none is said by its title and its inputs'
labels, as a program is, and a dial, which a bench of steps leaves on the
board.

Two tests hold them. One, beside the features, walks every kind of the
site's kit and finds none naming an input it does not have, none leaving
unsaid one its kind cannot do without, but the one table the step before
hands it (`handedInputOf`: its first, where no hand writes it and the kind
has to be handed nothing else no hand writes), no part in brackets that
names none, and no yes or no out of brackets. The other fills the sentence
of every step of every blueprint the pages write with what the step holds
once it has run — a choice by its name, a number as its picture says it,
two ends of a stretch joined by and, a table by the step it comes from, a
yes by its label and a no by nothing, so that a scatter reads with the
fitted line where it draws one and says nothing of a line where it does
not, rather than asking draw the line fitted through them: no — and reads
one plain sentence from each: a capital first, no brace or
bracket left, no blank empty, no two spaces; and it finds a sentence of its
own for every kind a page uses, but a program's and a dial's. It holds, too,
that a step whose sentence says what each row it gives is gives rows of
that, a table keyed by the month where it says month by month: a reader
told day by day looks for a row a day. For that it runs as well a blueprint
of Two times of day, on trial, which no page writes yet, and which gives a
row for each month of a year, the day its hours make up. The test of
the plain words walks the sentences too, so that none says node, input or
board. How a value is said lives in that test until a bench reads the
sentences, which will take it.

### Undo says what it takes back, and whose the blueprint is (10 December 2026)
In the study of the blueprints, getting back was where readers were least
sure what had happened: a first Undo that changed nothing seen, Undo and
Reset going dark as the only sign the page's own was back, and the first
example, changed and left, opened again looking like the page's. Jordi
said it: nothing marked it as his version except an enabled Reset.

So every step is kept with its words, worked out from the blueprint before
and after it (`editSaid`), and Undo's name and Redo's say what each would
take back or do again: *Undo: Station set to Barcelona - Observatori
Fabra*. The line says what they did: *Undone: Station set to … Redo does
it again.* Beside Reset, at both benches, a chip says whose the blueprint
open is, *the page's own* or *yours*, or *from a link* until a link's
version is changed; and the page's blueprints, under Examples, mark with
● each the reader changed, from what became of it on the visit, or else
from the version their browser keeps.

The words are worked out from the two blueprints, not told by each hand
that edits, so that whichever bench, hand or agent made a step, it is
said the same, and none can forget to. What changed is said in the order
it is seen: nodes come or gone, then values, then wires, then titles,
then where nodes stand. A dial is said as the board says it, a station by
its name and not its code; a value chosen from a list the kind keeps, a
filter's test, as the list says it; any other value after what its input
is called, *Keep rows: value 2015*, rather than as the filter would read
it whole, *year is at least 2015*, which only a kind could say, and none
is asked to yet; and a value whose row has no name, all its node takes —
a note's words, the table pasted into Your numbers — after the node's
title alone, *Note: Turn the station*, where the name of the input, which
no row shows, read as the first of the reader's own words. Where what changed does not name the step, whoever made
it does: Reset, Tidy, an agent's blueprint, a module carried to another
row of the LCARS display, which the blueprint does not hold, and a
conduit fed or cut there, in the display's own words. The words go
through the bench's vocabulary, so that in plain words a step is said
with connections and boxes. `editSaid` is handed how the bench names a
node and a value rather than reaching for it, so that it needs nothing
of the kit, and the deepest core of the source stays at five.

Whose a blueprint is, what is kept as the reader's, what ● marks and what
the line says of one opened, are all read from one thing: the text the
bench keeps of it, and links to, set beside the text it would keep of the
page's own. The review of this found them read from two: the chip from
the blueprint and what the bench drew beside it, and what was kept from
the text. A module put on another row of the LCARS display was called
the reader's, and the page's own kept as their version, which carries no
rows; opened again, the page marked an untouched example yours, and said
it was as the reader left it, under a chip calling it the page's own. A
module moved there is a step for Undo, and Tidy hands the layout back,
but it is no version of the reader's, and Reset has nothing to take back.
A version kept that is the page's own, as the bench writes it, is the
page's own, so a browser that kept one is not believed.

At the canvas, whose it is stands in one piece with Reset, words with no
frame round them: drawn as a pill, it was one more button among the
bar's, to be pressed for nothing, and on a phone it took the bar a third
row, or, on the whole window, started a row of its own away from Reset.
On a phone it stands under Reset, as the display writes it under its pad,
and the bar keeps the two rows it had.

The review also found steps Undo could take back but not name, while the
chip called the blueprint yours. Text applied with only its lines moved
changes the order of the nodes, which the board shows its pictures in and
the text its lines, and nothing else: it is said by the nodes that moved,
the fewest that put the one order into the other, so that a line moved
past several is said alone, *Days a year put in another order*. A node
renamed to its own name with spaces round it changed nothing anyone
sees, and the canvas drops the spaces, as the board did. And a value put
on the board by ◉ is a dial called as its input is, which said alone, *of
put on the board*, says nothing of which: it is said with the node the
input is on, *of of Trend put on the board*, wherever the dial is called
just as the input it turns.

### The board says what the words say (10 December 2026)
In the study of the blueprints, every reader read the first example, Nights
that do not cool, off its board, and every one looked for what its words
promise and the board did not show: the straight line fitted through the
whole years, drawn nowhere; whether 5.65 days a decade meant more such
nights or fewer; what a torrid night is, said only at the foot of a node,
cut off. David asked for the blueprints to be trivial for anyone, and,
asked whether the line should be drawn or the words should stop promising
it, answered that texts should be able to be shown on the pictures.

So a trend gives the straight line it fits, as a value of its own along a
wire a reader can see, and bars and lines take it, optionally, as their
fitted line: drawn over them where it was fitted, dashed, with how much it
changes each decade beside it, +5.65 days a decade, and in the caption for
whoever does not see the picture. It is a wire rather than something a
chart works out by itself, because then the blueprint says it, and a reader
can give any picture of the same two columns the line of any trend: the
first example's text wires its trend's line into its bars, which is all it
took for its picture to draw what its words promise. A line along another
column than the picture's, or of another, is refused in words, since it
would be drawn where it does not belong. It is drawn between the first year
it was fitted through and the last, and no further, since it says nothing
of the rest; where it falls below the bars' floor, as a line through few
nights a year does at its start, it stops at the axis rather than
stretching the picture down to nights there cannot be. Over bars it is
drawn only while they stand in order of the years it runs along, none
missing between them: a bar stands a band from the next whatever lies
between them, so over the bars sorted by how many nights each year had it
zigzagged, and over a year left out it would bend, and a line that is not
straight says something false of the trend. Where it is left out, the
caption says so, and where it is drawn, or that it stands over too few of
the bars to be seen; the bars are not refused for it, since in another
order they are still worth seeing. What it changes by stands where it ends,
over whatever is drawn under the words, the bars and the line itself, as
near the line as that leaves room: by the line's end, over the first
example's bars, the words had stood across the two tallest of the last
years, readable only for the paper drawn round them. Where the highest of
what is drawn stood at the very top of its axis, as a season's mean night
did at 23.97 °C on an axis to 24, there was no room over it at all: an
axis with a straight line drawn on it goes on a round step higher wherever
that leaves no line of the words free over its highest. On a phone they are
drawn as big as the picture's other words, which they had been left out of;
and the trend's own foot says the line as the bars and the number do, +5.65
days a decade, by the name of the column it is fitted through where that
has no unit, where it said +5.65 a decade.

The number beside it said 5.65 days, which a reader could not tell from
fewer. It says now +5.65 days a decade, and under it, in ink, more each
decade. A number is handed only a figure, so the node a figure comes from
says how it is read, and the run hands that on along the wire with it: a
trend says each of its three figures is a change, for a decade, a year,
or from the first year to the last, and which way it goes is said by when
(more each decade, more in 2025 than in 2006, more as tm rises, along a
column that is not the years). A wire, rather than words written on the
number, because a reader who wires a trend into a number of their own
should be told as much without writing it; and only along a wire that
brings the figure as it was given, since one made into another type on
its way is no longer that figure. A count, a mean or a correlation is no
change, and is said without a sign, as before.

What a torrid night is was said only at the foot of a node, cut off on a
phone. A dial says under it what the value chosen is, where the list it is
chosen from says: the daily minimum at least 25 °C, under torrid nights,
and below 0 °C under frost days once it is turned to them. It is the list's
to say, a line on each of its values, since a dial knows only the input it
turns; and the node's, where more than the value decides it. Once the
threshold of Days of a kind was moved to 22, the dial still said a torrid
night's own 25 °C while the bars beside it counted nights of at least 22:
so a node says, each time it runs, what it took a value it was handed to
mean, and the days of a kind say what they counted, threshold and all, in
the words of their column of days, from one place, which the dial says in
place of the list's line. So the dial and the table cannot disagree: while
the node waits for a file, the dial says what it last took the value to
mean; only before it has run with the value at all does it say the list's.
A screen reader hears the line with the control it stands under.

The dial of the station offered every station, and every long series, and
either stood the years of every station on one another in one row of
bars, a jumble that said nothing. A choice that pools many series says so,
and a picture of one series, bars and lines not split, says it is one; a
dial whose node is drawn, however far along, as one series leaves such
choices out of its list, unless one is what it is set to, since a list
must show what it holds. The rule is the wires', not the data's: a step
that groups the rows of every station into one a year would make the
picture readable again, and the dial still leaves the choice out; every
example that offered it there was about one station, or one point, and a
reader who wants every one at once wires a picture that can show them, a
line for each, or a scatter. The node's own list, at either bench, still
offers them all. And a picture of one series handed a table where an x
comes more than once, however it got there, is refused in words, naming
what tells the rows apart: each year comes more than once: choose one
station; or, for lines, or a line for each station; or, where nothing
does, group the rows by year first.

The change each decade is fitted through the whole years only, and the bars
beside it draw every year, the first one faint and no taller than nothing:
the words around the board said which years the line went through, and
nothing on the board did. Under a picture the board now names the rows a step before it
left out of what it shows, where they are three or fewer, by their keys and
by the step's own title: 2005 and 2026 left out by Only the whole years.
The step's title says why in the blueprint's own words, which a rule worked
out from what the step asks (whole is not yes) would not. More than three
are not named at all, since naming only some would say the rest were
there; and a picture that draws every row says nothing of a line fitted
over it without some, whose own words say where it was fitted.

### How is this worked out?, under every picture of the board (10 December 2026)
In the study of the blueprints, the third task asked which node works out
the change each decade, and every reader, at both benches, was taken to the
number on the board that only shows it, and had to follow its wire back to
the trend: Marta in fourteen actions on her phone, the rest in two to four.
The way there was the picture's title, a button no one could tell was one.
David asked for the blueprints to be trivial for anyone. Now under every
picture a button says it in words, How is this worked out?, as tall as a
finger under one, and the title is a title.

It chooses the node that works the picture out, not the picture's own: a
number, or a table, shows what it is handed as it is handed it, so it is
worked out by whatever feeds that input, which the kind names
(`NodeKind.shows`); a chart draws what it shows itself, so for a chart it is
its own. Following the wire once is enough for every picture on the page;
a step that only passes the figure on would want following further, and
none does yet. Where what a picture shows is handed nothing, no wire into
it and nothing written on it, nothing works it out yet, and the button
says so, Nothing works out Each decade yet: wire something into its node,
chosen on the canvas, choosing the picture's own node for it to be given
something and lighting nothing: it said the number was drawn by its own
node, which draws nothing.

The node is brought into view and chosen, and what the picture stands on is
lit — itself, every node a wire brings something from, however far back,
and the wires between them — while the rest stands back, at the display the
display's way: the conduits it stands on lit as a chosen module's are, the
other modules dimmed, the picture's bracket white. It lasts while that node
is the one chosen and no wire is being drawn, and is not asked again by
choosing that node again by hand: another node chosen, Escape, a wire
drawn or another example opened lets it go. The line along the top says
so only while it lasts, Each decade is worked out by Trend, lit with what
it stands on: it added until another node is chosen, and went on saying
it once Escape had let it go. Pointing at the button lights
what pressing it would choose, and the line along the top says so as
pressing it does, Each decade is worked out by Trend, the node lit on the
canvas: it lit the number at first, as pointing at the number does, and
named the number beside the trend the button had chosen, which seemed to
disagree. Two readers pressed the number itself, expecting it to answer; it
does not yet, since a number is also read, chosen and copied, and the button
says what it does.

Where the board takes a reader, the node that works a picture out or the
step that holds one back, it is looked at in the middle of the view from no
further than its title can be read (`LEGIBLE`), and from as near as it was
where that was nearer: on Marta's phone the canvas in the page was fitted at
a quarter, and a title was three pixels tall. The canvas is brought into the
window without a glide for a reader who asked for less motion.

### A table is chosen, never written by hand (10 December 2026)
The LCARS display offered a field for every input nothing fed, a table's
among them, and in the study of the blueprints Jordi typed into it the name
of what it should read from: the words were handed to the run as a table,
and the page threw. A type now says whether a hand writes it
(`PinType.writable`: a number, some words, yes or no, a dial's value), and
neither bench offers to write any other; words written where only a wire
brings what is wanted are never handed to a run, which lacks it as though
nothing were written there and says to choose where it reads it from. The
canvas has its wires for it.

At the module asked, the display offers instead a list of what could feed
the table, the modules a conduit from would fit (`sourcesOf`). It is the
input's own, whether or not something feeds it: it says what does, with Cut
beside it, and choosing another runs the conduit from that one in place of
the last. The first list stood only while nothing fed the table, and gave
its place, and the keyboard, to what then did; but a browser chooses in a
closed list at a letter typed, and at an arrow on Windows and Linux, so a
keyboard ran a conduit from whatever its first key landed on, and the rest
of what it typed went to the pad that stood there then, which took the
reader to another module. Now that it stays, the list behaves as the
display's other lists do: whatever is chosen in it is run, and is a step
Undo takes back, and the next key goes on from there. A pad for each module that could feed it, as the
question the display asks where a conduit is let go, was the other way: it
reads well where there is room, but the row of a table on a phone is a
hundred and fifty pixels wide, and a list opens the phone's own picker,
where every name is whole. What the list gave up is the pad that took a
reader to the module the table comes from: the schematic, just above, has
it, and its conduit leads there.

### A step put in after a node goes into the chain (10 December 2026)
In the study of the blueprints, a step added never joined the chain, in all
seven sessions: ＋ Node, Next and the display's ADD each set down a box on its
own. A filter of the years worked where no one looked, and the answers stayed
as they were until the reader wired it in, and what came after it again, by
hand, with pins 2.8 px wide on a phone; wired into one of the two that read
the table, the figure moved and the chart did not. The fourth task, to
change the method of One season and see the answer change, took from 15 to
21 actions where it was done, and three sessions ended without it. David
asked for the blueprints to be trivial for anyone. Now what is taken from
the row of what comes next, or
from the menu with one node chosen (＋ Node, the space bar, ADD at the
display), is put in after that node, as one step that one Undo takes back
whole: the filter, and every wire it took over.

Into the chain, or beside: the kinds say what they take and give, so a step
that takes a table and gives a table could go in by type alone, but a group
of the months by year, put in before a picture of the months, would leave it
asking for a column there is no longer. The review of this step found more,
on the page's own blueprints, where it first went in wherever it kept every
column: the ten with the most NO2, put in before the join of Patterns of heat
and NO2, left a correlation with no row to go through and moved three others
without a word; the ten with the most nights made the trend of One season one
of ten scattered years, still said to be fitted through the years; the files
gathered into boxes left the picture of the files asking for a file. So a
step goes in only where it changes nothing yet: run once on its own, on what
the node last gave, in a run that is then let go, it has to give that back
as it was, every row and every column, in the same order (`sameTable`; a
graph, as the table of its files) — as a filter does that keeps every row
until a value is chosen on it, which is what the row of what comes next
offers first. The picture and the figure after it then move together when
the value is chosen, and nothing moves, or stops, that the reader did not
move. Anything else — a picture, a statistic, a table made of the rows, the
ten with the most, the season taken out, a join, which brings columns of
its own, a step that cannot run yet — is set beside the node, as every step
was before, and drawn dashed until it is wired on the way to an answer. It
is judged on what the node last gave, not only on what it gives now: a
station turned, whose file is still on its way, has nothing to give yet,
and a filter put in then would be set beside where a moment later it would
have gone in.

After what, and into which input: the menu took the first input of the
kind that took what the node gave, wherever it came, and the review found
a dial chosen and a filter taken wired the dial's value into the column the
filter keeps, which then kept no row — a station is no column — and a
trend chosen and the ten with the most taken wired the trend's number into
how many it keeps. So what is taken goes only into its first input, where
that takes what the node gives: every kind takes first what it works on,
the table of a step or a picture, the number of a figure, and a setting
further down is the reader's to set. And nothing is put after a dial, which
a hand wires into the input it is to turn, nor after a picture, which gives
nothing: there the menu asks as it does with nothing chosen, Choose a node,
and not what comes after a node nothing can come after, and what is taken
stands on its own. A source chosen after a dial, whose place the dial could
turn, stands on its own too: a dial turns what it is wired into by hand, and
one dial wired into two sources of different places would offer the places
of neither.

Where it stands: on the canvas, whatever stands to the right of the node
moves a column further on, as far as the step needs and no further, and the
step stands in the column made, so the data still flows from left to right
and no wire runs backwards. One that stands far enough already does not
move, nor does anything to the left. The display lays its modules out
itself. The line along the top says who reads it now, and calls the step
by the title it stands under: Keep rows put after A year a row: The
season's mean night, year by year and Trend now read it. It called it by
what it was offered as, Keep some years, which says more, but the review
found the line and the canvas then named one node two ways, and the display
said Summary of tn: added over a module called Sum up; and an offer's words
would go stale on the node once its column was changed.

Taken out again, with Delete on the canvas, or Remove or Delete at the
display, what read it reads what fed it (`withoutStep`), as one step, which
one Undo takes back, and the line says which reads what: Keep rows taken
out: The season's mean night, year by year and Trend now read A year a row.
The study found a filter taken away leaving the picture and the figure after
it with nothing to read, blank, where the reader only wanted it gone from
the chain. A reader is handed on what the node was handed through the one
input whose feed fits where the reader takes it, a table for a table, the
graph of the source for the table of its files: so a sort of the files
changed most, taken out, leaves the list after it reading the graph it
sorted, as a sort of a table leaves it reading the table, where the review
of Delete found the list left with nothing. What only set the node, a dial choosing its column or its value,
hands nothing on, though a dial's value becomes a number wherever one is
taken: the simulation of technical debt taken out would otherwise leave the
month the clean road overtakes reading the interest the dial turned. What
read a join, two tables, is left with nothing, since which of the two it
would read is a guess, and a picture of the weather beside the NO2 handed
the weather alone would ask for a column it no longer has under a wire no
hand drew. A node that stood in no chain, a
source or a picture, goes with its wires, as before. A dial that turned
nothing but what is taken out goes with it, in the same step, and the line
names it: Only one season taken out: Only the months measured whole now
reads Weather by month; Season, which turned nothing else, went with it.
The review of Delete found the Season dial left on the board over a chart of
every month, saying summer, and Changed at least left over every file: a
dial that turns nothing is a sign that says what is no longer so. A dial
that turns something else too stays; one chosen with what goes is taken out
as anything chosen is. What stood to its right
stays where it stood, rather than moving back a column, since a hand may
have placed it since: Tidy lays the canvas out again, and Undo puts back
both the node and the wires.

A ＋ stands halfway along a wire, where a step can be put in: what Anna
looked for in the fourth task of the study, a way to drop a filter onto the
wire between two steps, where she copied one, dragged it aside and wired it
in and out by hand. It stands on every wire out of the one node chosen,
which a finger can do, on the wire chosen, and on a wire under a hand's
pointer, which it stays on for a moment once the pointer leaves the wire,
long enough to be reached from anywhere along it; on a coarse pointer it is
44 px across, at any zoom, being drawn over the canvas rather than in it,
and drawn inside that as a disc of 28, since one as big as a fingertip hid
the whole of a short wire chosen under it; and it is ringed under a pointer
that hovers, or the keyboard, never by a finger, whose tap a browser keeps
as hovering where it last touched. Under fingers it stands only on the whole window, where Work on it takes
them: in the page they scroll it and do not work on it, and the review of
the ＋ found How is this worked out? choosing a node there and its ＋ taking
a tap that opened the menu of kinds over the page. None stands on a wire
out of a dial, which is wired by hand into what it turns. Pressed, it opens the menu of what takes what the wire carries, and
what is taken is put in after the wire's output by the rule the row of what
comes next keeps (`putAfter`): into the chain where it changes nothing yet,
so that every reader of that output reads it, not only the one the wire
went into, since a filter on the wire into the trend alone would leave the
chart beside it showing years the figure no longer counts; set beside
otherwise. So the ＋ is named for what it puts in after, Put a node in
after Nights, and for the output it is put in after, where the node gives
more than one, and not for the wire it stands on: the review of the ＋
found it saying on the wire into Trend while what it put stood beside the
chain, on no wire, since it would have changed Trend at once. A step set
beside a chain it would have changed is said so, on either bench: Group
added beside Nights, wired from it: nothing reads it yet, and Bars and
Trend read Nights as before. It stands at the middle of the wire's two
ends, which is the middle of the wire as drawn, since a wire leaves and
arrives level by the same reach.

The page's own examples are unchanged: every step in them is already wired
where it reads.

A node on the way to no picture of the board (`noAnswerOf`) is drawn
dashed wherever it is drawn — on the canvas, in the still, at the display —
and its foot says first that it changes no answer, before what it made: a
filter keeping some of the rows, which no picture reads. The words are the
foot's own (`footOf`), so every place says the same, as the foot of a node
held back does. They are said only while the blueprint paints something,
since where nothing does every node would be dashed, and the board already
says how to add a picture; a note answers nothing and is not asked to; and
where a node is in trouble, what is wrong is said alone, as it is what to
mend first. A dial that turns nothing is drawn dashed, and its foot on the
canvas still says what it is set to, as the board does.

### A picture keeps its last answer, and says what holds it back (10 December 2026)
In the study of the blueprints, Anna set the filter of One season so that
Trend had a single year to go through: the number of Each decade went from
the board, which said it was fetching its data, though nothing was, for as
long as she looked; the foot of Each decade said it waited for `trend`, a
name a reader never sees. Going over the blueprints so that anyone can use
them, as David asked, that became three decisions.

A node held back is held back by the first node back along its wires that
is not held back itself, not by the one just before it, and every place
that says so names it by the title it is drawn under: at its foot, on the
board, at the display, in the still, to an agent. Where that one waits for
a file, the run says which (`fetching`), and only then does anything say it
is fetching its data — nothing before the blueprint has run.

A run that cannot answer a node anew — a file on its way, a step before it
that cannot run, a wire taken from it — keeps what the node gave the last
time one did, beside why (`was`), and the board shows that picture greyed,
under why, rather than an empty card: a station turned keeps its bars until
the next station's come, and grows them back into colour where they stood.
Only the board shows it: a foot, a look at an output and a module's tabs
say what is now, not what was. The grey comes a beat late, a third of a
second, so that a run quick enough is not seen to grey at all, and at once
for a reader who asked for less motion. While a file comes, the words stand
on the card's top edge, by its title — at the LCARS display, whose title is
the bar along its top, on its bracket's foot — rather than above the
picture, which would jump down and back up, or on it, where they hid half
of the number they kept in view; a step that cannot run is said above it,
in the colour of trouble, until it is mended. The way to that step wraps
as the words around it do, and under a finger is as tall as a finger
without moving a line.

A picture held back says Held back: Trend cannot run — and why, in the
words of the step itself, with Find Trend at the end, which chooses that
step and brings it into view, on the canvas and at the display alike;
pointed at, it lights the step, and the line along the top of the canvas
says Trend holds Each decade back, where it said the picture came from it. The
sentence is the phrasebook's, so it says the plain title under the flag
(Held back: Straight-line trend cannot run), and the still says the same
before any script.

### The blueprints in plain words, a flag (10 December 2026)
Going over the blueprints so that anyone can use them, David preferred plain
words to Unreal's: "caixa, ajust i resposta m'agrada més" — box, setting and
answer, where the canvas says node, pin and wire. `features/plain` brings
them behind `flags plain on`, or `?plain=on`: a flag a reader chooses, never
one drawn for them. It brings words, not a bench. The workbench says
everything through one phrasebook, `workbenchSaid`, and every word it says
for a part of a blueprint comes from one `Vocabulary`, the canvas's own or
the one a feature brings (`Feature.words`), so a sentence written later says
the plain word without knowing of the flag.

The words: a node is a box; what it takes, a setting, and what it gives, an
answer; a pin, the dot at either end; a wire, a connection, and to wire, to
connect; the canvas, the drawing; the board, the answers, and a dial on it a
setting too, set by hand, which in the drawing, where a box's settings take
connections, is the Setting box it stands in, which takes none. A kind whose
title is a programmer's says a plain one in its own file (`NodeKind.plain`,
beside `words`): Keep some rows, Group rows, Straight-line trend, Bar chart,
Line chart, Scatter chart, Combine two tables, Setting, none of them with a
colon, which the bench writes after a title; one whose summary names a node,
the board or the canvas says it plainly too, as the dial's value does its
label. Take the season out was plain already. The text of a blueprint keeps
the kinds' own names, `bars`, `dial`: it is a language, and a link copied
under one flag opens under the other. A plain name is often longer than the
canvas's, Keep some rows for Keep rows, and stands beside a box's own title
in a header that does not grow: under the flag the title has its room first,
and the kind's name is cut where it does not fit, said whole when the box is
pointed at (`plain.css`).

What stays as it was: the page's own words, its examples' titles and what
they are about, which it writes for every reader; the text of a blueprint
and its problems; what a kind says when it fails; the agent's tools; and
the LCARS display, which keeps its own words.

A test of the feature holds that nothing the workbench says in plain words
uses node, pin, wire, canvas, dial, board, readout, output or input: every
sentence of the phrasebook, each way it has of saying something given a
sample there, so that one added without a sample fails; every kind and type
of the site's kit; and the workbench itself, mounted under the flag and
walked by hand, with a mouse and with fingers — a run, a node chosen and
every pin pointed at, the menu, the panels, a value put on the board and the
board pointed at, a number offered as what comes next and taken, a filter
given another column its dial cannot follow, wires drawn where they cannot
go, drawn, chosen and taken away, a wire let go in empty space, Undo, a node
taken away, a picture with nothing to paint, an example that paints nothing,
the whole window. Each place where it says something that names a part of a
blueprint is listed with what is heard there, in plain words and, by the
same walk without the flag, in the canvas's, so the walk is known to reach
it: a sentence said there in the canvas's words under the flag, or handed
the canvas's words, is heard. The rocket's "on board" is a ship's.

### The stylesheets stand beside what they style, and one list names them (10 December 2026)
The site's look was one file, `src/styles.css`, 8,872 lines that belonged to
no box, changed in a third of the commits, and read by no check: deleting a
feature's folder left its rules behind, 1,775 of them for the LCARS display
alone. A bundler's way is to import a stylesheet from the code it styles,
and here that cannot be done: `vite.config.ts` loads every feature in node,
some six hundred files of `src/`, to draw the stills and write `llms.txt`,
and Vite's loader of the config, which bundles it with esbuild, stops at a
stylesheet anywhere in what it loads ("Cannot import … into a JavaScript
file without an output path configured"). Dev, the build, the tests, the
hooks and most of the tools load that config, and all of them would stop. So the
composition names the stylesheets: `src/styles.css` is a list of `@import`s,
as `allFeatures.ts` is of the features; `main.ts` imports it, the page links
it, and the build makes of it the one stylesheet in the head it always was,
so a page is styled before any script runs. Each stylesheet stands beside
the code that writes what it styles, and removing a feature is removing its
folder and its lines in both lists.

The list's order is the cascade's, kept as the one file had it: of two
rules as specific as each other the later wins. A box whose rules had
another's between them stands in the list more than once — the page before
and after the programs, the rocket and its map of the stars, the
architecture page and its page of changes. A rule the markup of more than
one box meets is the frame's, which offers it to whoever writes that
markup, since a feature's stylesheet goes with the feature: what a program
is written in, a textarea or a dial that takes words
(`platform/browser/fields.css`, once the next word's, which every textarea
on the site leaned on, the workbench's own included); a program that asks
in words, and the line to answer it on (`prompts.css`, once the
adventure's, which the Fibergochi's form and a failing test's words meet
too); the board of standings and the seat for a reader's own agent, which
the fish market and the lagoon both keep (`standings.css`, `ownAgent.css`);
the bar a run ends in, a file with its name and the results of the tests,
which the kata, the tests as examples and the Gherkin Genie all show
(`platform/testing/testing.css`); and a picture titled card, which the
markdown writes and the portfolio's trial lays out
(`platform/markdown/cards.css`). A rule only another feature's markup meets
went to that feature: the Genie's box for its words out of the step names',
the dispatcher's headings out of the kata's. Each moved to its own place in
the cascade, or past rules that meet other elements alone, so the build
holds the same rules, a few in another order, and the computed style of
every element on the pages that draw them is what it was. The other way
round, a rule of the frame's that only one feature's markup meets went to
that feature, which deleting it would otherwise have left behind, meeting
nothing: the pictures the architecture's node paints, out of the
blueprints' (`features/architecture/nodes/pictureNode.css`); the meetings'
week and heat maps, out of the programs'; the sky a hand drives and the
world grown in the header, out of the page's (`features/sky/sky.css`,
`world.css`); and the air quality's figure, its grades and its scale, and
the weather's, its bars, its calendar and its record, out of the open
data's (`air-quality.css`, `weather.css`), where the year still running,
grey for every chart, is said again by each, since their bars outweigh the
frame's.

The build could gather each feature's stylesheet by a name agreed on, so
that deleting a folder needed no line anywhere; that would put the order of
the cascade in a convention and the gathering in `vite.config.ts`, which no
test covers, while a line left behind, or one never written, already fails
the tests. `architecture.test.ts` holds that no code but `main.ts` imports a
stylesheet, and `main.ts` only the list; that each is reached from the list
once, through imports the build reads, and that only the list names another
box's; that the list holds no rule; that a feature's rules meet only what
the feature writes, and that the frame's name no class only one feature
writes, read from the classes each box spells out in its source, which is a
reading and not a proof: classes a box only puts together from parts are
not seen, and a word the frame says anywhere is taken for a class it may
write, as `.planet.grown` shows, which stands with the world all the same.
`skinContract.test.ts` holds that each rule of the LCARS display that
names the frame's markup still meets something the frame shows, renamed
classes, a legend's or the page's blueprint open now, included, and that
it gives again every colour the blueprints give.

### The site is published first, and the reports on a push come after (10 December 2026)
The deploy ran three reports on each push before it built the site: how the
shape of the source moved, what no test runs, and the lines the push changed
broken on purpose one small change at a time, which alone may take three
quarters of an hour. They are there to be read, and none of them could stop
a push, but the site waited for them, and every later push waited behind
them. Now the deploy builds and publishes as soon as the tests and the
architecture test pass, and hands what the reports read, the lines each test
ran and the history it wrote, to a second job that comes after it. The
reports read those rather than count them again, so that they speak of the
run that was published, and the tests, minutes on GitHub's runner, do not
run twice. Only the latest reports are read, so the reports of a later push
stop those still running, and nothing in them fails a run. A deploy has
thirty minutes, where it takes a few: a test that loops can no longer
hold it, and every push queued behind it, for the six hours a runner gives a
job. And there, counting coverage, each test has thirty seconds where a desk
gives five: two walks over the whole workbench took six and seven seconds on
the runner, and five of the ten deploys of the day this was written failed
on them, while nobody heard.

So an agent that pushes is told how its deploy went, by a hook of Claude
Code that watches it in the background (`after-push.mjs`), where watching
one had been something to remember. It runs after any git command, and ends
at once unless the command pushed to main. It asks the site when it last
changed every twenty seconds, which costs nothing, and GitHub, whose answers
are counted, only when that moves, or every four minutes, since a deploy
that fails, or publishes nothing new, moves nothing; and it reads only a
later time as a change, since an edge of the cache in front of the site may
say an earlier one for ten minutes. It wakes the agent when the deploy
failed, was cancelled with no later push to publish what it pushed, has not
landed fifteen minutes after the push, or could not be watched; a deploy
that gave way to a later push's, which publishes it too, is left to whoever
pushed that. When it landed, the agent hears so on its next turn. Claude
Code's documentation says that a hook run with `asyncRewake` wakes the
agent when it ends with code 2, even while the session is idle, and that
such a hook keeps its time limit, so it is given twenty minutes.

### Chrome is started one way, and a change is looked at in it (10 December 2026)
A change a reader sees is looked at before it is committed, and the Chrome
extension cannot show it: its tab is hidden, so timers crawl,
requestAnimationFrame and IntersectionObserver never run, and the first drag
after a page loads is lost. So agents kept writing drivers of headless Chrome
of their own, and the one tool here that started it, `shoot-projects.mjs`,
killed it when it was done: on a Mac every Chrome killed leaves a copy of
itself until the Mac restarts, and 86 were left on 8 December. Now
`tools/headlessChrome.mjs` is the one way a tool starts Chrome — with
`--disable-features=MacAppCodeSignClone`, closed by asking it, killed only if
it has not gone ten seconds later, its profile taken away on every path — and
`tools/look.mjs`, on top of it, is how a page is looked at, with the `look`
skill saying when and how; `src/tools.test.ts` holds the rule. It speaks the
DevTools protocol over the WebSocket node already has, so it needs no
dependency, as Puppeteer would have been.

The dev server's port, 5180, is written into `vite.config.ts`, with
`strictPort`: vite's own was another project's, and a port taken is said
rather than swapped for the next, where the tools would find someone else's
server, or none.

### The check before a commit is git's own (10 December 2026)
An agent of Claude Code may not commit what is red. The check that held it
was a hook of Claude Code, run before any shell command that looked like
`git commit`, and it checked the folder rather than the commit: in
`git add a && git commit` the add had not happened yet, so a file left
unstaged passed it and failed the deploy, while unrelated work elsewhere in
the folder refused a commit that was right. It never saw `git -C … commit`,
`sh -c`, or a push, and when it crashed or ran out of time the commit went
ahead. Git's own hooks see what git is about to write — the tree of a
commit or of a merge's commit, the commit each ref of a push is pushed at —
however `git commit`, `git merge` or `git push` was asked for, and a hook
that fails stops it. So the check moved there, into `.githooks/`: it checks
that tree, in a copy of it when the folder holds more, and remembers the
trees it found green, so committing again what was checked costs nothing.
A cherry-pick, a revert, a rebase and `git am` make commits that no hook
before a commit sees; the check before a push is what reads those, and the
deploy builds nothing that has not passed it.

A tree is green or red on the commit it is made on, not by itself, as a
review found the same night: the history's checks count how often two files
changed together, so the same files can pass after one line of commits and
fail after another. Remembered by its tree alone, a revert brought back a
tree found green before, though the change it undoes now counted twice; an
amend was read against a history that still held the commit it replaces,
and could be refused when right or let through when red; a branch pushed
was read against HEAD's line. So a tree found green is remembered with the
commit it was checked on; an amend is checked on the commit before the one
it replaces — git does not tell its hook of an amend, so the hook reads
git's command line, as `ps` shows it, and where that misleads it, the check
before a push still reads the real commit; and the commit each ref is pushed
at is checked on its own first parent, the history read up to there, as the
deploy reads it.

It changes nothing outside Claude Code. The hooks act only when
`CLAUDECODE=1`, which Claude Code sets in the shells it runs, so a commit or
a push from a terminal, an editor or any other program goes as it always
did, without so much as starting node. `core.hooksPath` is set to
`.githooks` by the hook that starts a session, in this repository's own
config, and only where nothing sets it already.

### The blueprints as an LCARS display, a trial (13 October 2026)
David saw an LCARS panel drawn for the web — the displays of Star Trek's
starships — and asked whether the blueprints could have a version in that
style: behind a flag, a side project that need not do everything, "and not
an LCARS with the blueprints set in it". So it is not a skin on the
workbench. A canvas where nodes are dragged about and wires pulled by hand
is Unreal's idea of what hands do; an LCARS panel is pads to press, and the
display lays itself out. `features/lcars` is another bench, behind
`flags lcars on`: the same blueprint, laid out as a schematic on a grid —
the tidying's columns, conduits that run level and turn only in the
channels between columns, each output on a lane of its own — and worked by
pressing: a module, to ask what it takes and gives, where its inputs are
written; a pad, for what could come next (`suggestionsFor`, already there),
to take a module away, to go back.

A module was first a pad with a figure and a name, and David, the same
day: it looked well, but which inputs were which was lost. A node of the
workbench carries its inputs on its face, and a blueprint is not read
without them: which wire goes into which input, and what is written on the
rest. So a module is read from left to right, as the data flows (`faceOf`):
a port for each input a conduit feeds, called as the input is; its name;
and the port its conduits leave from, which carries its figure, or says
which output it is where the kind gives several. A port is in the colour of
what passes it, so a conduit joins two blocks of its own colour, and the
name is in the colour of what the module is for. Under it, a line for each
input no conduit feeds: what a hand wrote there, and, said lower, what the
module chose where it was left to it — not what merely starts as its kind
says, which would make every module as tall as its kind. A row of the grid
is as high as the tallest module in it.

Two things the idiom gave that the workbench has not. An LCARS panel is
covered in figures that mean nothing; here every one is real — the rows a
module gave, the number it found, what a dial is set to (`codeOf`). And a
module is seen to run: a run keeps what did not change, so what it made
anew is known, and a pulse goes once along the conduits out of whatever ran
again, a column later the further along the flow. Turning a dial shows what
depends on it. It runs once and stops, so it needs no button to pause it.

David, having seen it run: the flow is the best of it — could it stay on,
slowly, or at least when a conduit is made or something touched? So what
flows is seen flowing all the while: short strokes a fixed way apart go
slowly along every conduit that carries something. Each conduit is as far
out of step as the flow has come when it sets out along it (`flowOf`), so
one movement of the stylesheet does for all of them, and what leaves a
module is what came into it a module's width before. The pulse is still
what ran again, brighter and faster, and a conduit that is new is seen to
begin, since it is called by both its ends. This is the one thing on the
display that moves without being asked, so it keeps the rule of whatever
moves on this site: only while the display is on screen, with a pad (Flow)
that puts it to rest, and never for a reader who asked for less motion.

The first day it drew no wire by hand, and David, pleased past what he
expected, said what it lacked: dragging, and new connections. A conduit is
run by hand now, and not as the workbench runs a wire. A module shows a
port only for what is wired, so there is no pin to aim at: the port at a
module's end is dragged onto a *module*, and the display works out which
input takes it (`joinsOf`) — the only one that fits, where it was the only
one nothing fed yet too, until the step that made it ask as the canvas
does — and where several could, it asks, a pad for each,
saying what the answer would take the place of. A port, or a line written
under a module, can still be aimed at. Lifted by the port it arrives at, a
conduit is let go on another module, or where nothing stands, which takes
it out; dragged out of a port to where nothing stands, it offers what could
take it, as Unreal does. Pad by pad it is the same, for a finger or a
keyboard: Feed beside an output, then the module pressed; Cut beside an
input. So a module of any kind can be added, and what it needs run to it.

A module is moved by hand too, as far as a grid that lays itself out lets
it. It is carried up and down its column, onto another row, and what stood
there changes places with it. Its column it keeps: that says what comes
before what, and a conduit run backwards would say the opposite. Moving
one module among others that stood where the layout wished would move
nothing — each stands level with what feeds it, so its neighbours would
follow it and the rows close up as they were — so from the first move
every module stays where it stood (`withRow`), and the layout only finds a
place for what is new, around them. Tidy hands it all back. A move is a
step Undo takes back, though the blueprint is the same before and after:
where modules were put is kept beside each state of it, while the page is
open. And a hand on the schematic is read against the schematic as it is
drawn, which says of itself where its rows are and which each module
stands on.

What it does not do, on purpose: where modules were put is not kept with
the reader's version of an example, nor carried in a link. The text of a
blueprint says nothing of it, and both benches keep that text in the same
place — the display's without where its nodes stand. And a finger on a
module moves the page, not the module; Alt and an arrow move the one
chosen. The blueprint's text is a pad away for the rest, and the workbench
a flag away.

It cost the frame one seam and one refactor, and both stand without it. A
feature may bring a bench (`Feature.benches`, by flag; `plugin/Bench` says
what any bench is handed and asked), and the mount asks which each time it
fills a place. And two benches each keeping a history, running the
blueprint and saving the reader's version made the knot of files deeper —
the ratchet said so, by two — so what is the same at every bench became
`OpenBlueprint`, tested without a page, and the workbench and the display
are two views of it. The workbench lost a hundred lines by it.

No font was added. The face is the narrowest each system has — DIN or
Helvetica condensed on a Mac or an iPhone, Bahnschrift on Windows, Roboto
condensed on Android — which is not the same display everywhere, and was
only looked at on a Mac. A web font would make it
so, and would be the first thing this site ships that was not written here:
not for a trial.

### Search: the header and the prompt, one command (10 October 2026)
The site has grown past what `ls` and the directories show at a glance, and
David asked for a search, but first for three ways of it to try against each
other behind one flag: at the prompt, in the header, and in a palette over the
page. He kept the first two, joined, and dropped the palette, which was a
window, the thing the terminal's rule leaves out. So there is one way now,
for every reader, and no flag: the session that opens every page with `ls`
says `search` when `/`, the search beside `ls`, or the key at the end of the
prompt bar is pressed, and prints what it finds where `ls` printed the
directories, as the words are typed — and the same line is written at the
prompt below as it is typed above, because it is the one command, seen in two
places. Enter follows the page chosen; `search` typed at the prompt prints
what it finds there, as `find` and `grep` print.

It reads the markdown already in the browser, so nothing is indexed and
nothing is fetched: every word must start a word of the page, whatever its
case and accents, so that salva finds Salvà and rain does not find brain; a
title counts most, then the summary, the address, a little for each time the
text says it, and a little more when it says it whole. Code and programs are
not the page's words. A flag can still be a choice among a few, as the trial
needed, for the next one.

### The long record, from the Meteocat's climatologists (8 October 2026)
David remembered charts he had made from the Meteocat — Barcelona's mean
temperature every year since 1780, and the days and nights over 30 and 20 °C
at the Observatori Fabra since 1950 — and asked for them beside the hot
nights, maxima included. They are two of the Meteocat's climatology
products, not its network's open data: CADTEP, its daily series since 1950,
checked, homogenised and blended where a record breaks off, and the
reconstructed monthly series of Barcelona since 1780. Both are kept as the
stations are, a finished year at a time, and both are kept apart from the
stations, with an index of their own: they are credited to another source,
have no year still running, cover other years, and are homogenised where the
stations are not — so a question names a station or a series, or every one
of either, and never the two mixed, and the page shows where the two records
of the one observatory disagree, without guessing why. The series are served whole, a file each, so a
refresh asks for a file once however many years it fills; the file of 1780 is
renamed with every year, so a source can follow the page that links to it.
Six series were chosen of the twenty-eight with temperatures: the Fabra, the
coast at el Prat, and four inland, Granollers, just behind the hills of the
Maresme, among them; the one series of the Maresme, Malgrat de Mar, holds
only rain.

### The sea, from NOAA (7 October 2026)
David asked for the temperature of the sea. The Catalan coast has better
measurements than a satellite analysis — the buoys of Puertos del Estado, the
long series of L'Estartit — but the buoys' terms forbid passing the data on to
anyone, the series of L'Estartit is open only as monthly means that end in
2018, and Copernicus Marine's finer grid asks its users to register. NOAA's
daily Optimum Interpolation analysis, OISST, is free to use and to pass on,
reaches back to 1982 and is three days behind, from a server that needs no
account; its cells are a quarter of a degree, so a point is the sea off a
place, and the page says so. The server answers in words and slowly, so a
source of open data can now be answered in text and is told what day it is,
and a year is asked for a quarter at a time; the years before this one were
fetched once, by hand, and are kept in the repository like every other.

### Blueprints: the site's data, wired by hand (5 October 2026)
David asked for an explorer "estil blueprint" — Unreal's and Unity's — where
statistics and graphs are configured by wiring nodes, with dials, rather than
by a fixed set of selects, and one that reaches the weather and the air as
well as the source, so that data can be crossed: whether the heat goes with
the NO2. So the engine is the frame's (`platform/blueprint`), and a feature
brings the nodes about its own data, as it brings tools; the composition
gathers them, and no feature knows another's.

A blueprint is data, and has a text — one node a line, a name that fits an
input being a wire — because a page has to write its examples somewhere,
and the place for them is the page: next to their prose, readable on GitHub,
run by the content test at every commit, and readable by an agent through
`read`. The build runs every blueprint a page writes, so its pictures are in
the HTML like every other figure's. What flows along most wires is a table,
so the steps, the statistics and the pictures are written once and work on
every source alike; the source's graph is a type of its own, and becomes the
table of its files wherever a table is taken. Every table carries who
measured it, and every picture says so.

Nothing was added to `package.json`: the canvas is a few hundred lines of DOM
and SVG, the pictures are strings, the formulas are read by recursive descent
and never by eval.

Making a blueprint was hard for David for two reasons he named: knowing
which nodes to put, and seeing what flows between them (7 October 2026). So
what could come next after a chosen node is offered under the canvas, read
off what the node gave, a click adding it wired and written; and an output's
name opens a look at what it gives. Bigger nodes — two sources crossed, two
times of a day compared — might be easier, or might be harder to use, so
they are a trial, a feature of their own behind the flag `recipes`: offered
only to a reader who switches it on, run for everyone, each one checked to
give what the chain of small nodes it stands for gives.

The examples were first a workbench each, under their own headings, and a
page of fifteen editors was too much page (6 October 2026). They are now
written in one place, each under a `## Title`, and opened one at a time in
one editor, from its Examples menu or from a link on the page that names
one; the still still draws the first and writes out the text of every one,
so all of them are in the HTML and the content test still runs every one.

### The site is personal, not a CV (27 September 2026)
There is no `work/` folder, and no pages of case studies from industry: they
were published under it once, and David took them out the same day. A
credential, when there is one, is said in words on a page where it has
context, never as a badge on the home.

### Trials, weighed with GoatCounter events (27 September 2026)
A flag can be a trial: on for a share of readers, drawn once for each and kept
in their browser, so the site they see does not change under them on a
reload. What is kept is which site they see, not anything about them. Out of
the trial goes anyone who chooses for themselves.

GoatCounter has no experiments, but it counts an event once a visit, so an
event named after the side a reader is on counts visits on that side:
`trial-portfolio-on`, and what those visits open from the home,
`portfolio-on-open-projects/rocinante`. Beside the trials: the theme a visit
arrives with and the one it sets, `theme-start-dark`, `theme-set-pink`, and
the commands run at the prompt, by name alone — `command-ls`,
`command-unknown` — because what follows a command is whatever the reader
typed, and it is not sent anywhere. Nothing joins one event to another: there
is no one to join them to.

### A fourth devDependency: `@vitest/coverage-v8` (27 September 2026)
The architecture page shows what the tests reach, and which file a test
imports is only half of it: a file can be imported and still have most of its
lines never run. How many lines the tests run is something only the runtime
knows, and V8 already counts it; this package is vitest's own reader of that
count, versioned with vitest, and nothing else. It is a devDependency — it
never reaches the browser — and `npm test` does not use it: only
`npm run coverage` does.

### The site is prerendered, and the content is in the HTML
The 2025 site was a terminal that built itself in JavaScript. It looked good
and no search engine could read a word of it. Whatever else changes, this does
not: markdown goes in, HTML comes out at build time.

### No framework, no runtime dependencies
`eclipsi26` and `heatwave` are live, useful and have no `package.json`. A
personal site does not need React. What it needs is that `src/core` stays
DOM-free, so the same functions render a page in node at build time and answer
a command in the browser afterwards.

### The terminal is a grammar, not a costume
Keep: a path, a prompt, autocompletion, everything at one address. Drop: the
16-colour EGA palette, the scanlines, the palette bar in the header. The
commands **navigate the document**; they do not open windows. Windows would put
the content back behind JavaScript, which is the thing this rebuild exists to
fix.

### The grid is the 2019 one
37rem column, generous vertical rhythm, one accent. The narrow measure is the
real asset: nothing superfluous fits in it, so the minimalism maintains itself.

### The planet is generated, not photographed
The avatar was an old photo. It is now the MGC filter pipeline of 2000 — raise
the land, work out the climate, choose the sea, paint it — run live, so the
mark on the page is a different world every visit and is itself the evidence
for the first entry in the work list.

The pipeline's order is asserted by a test: painting before the land exists
leaves one flat colour. Order is meaning, not style.

The climate has the shape of the original `PosarTemperatura`, read from the
source on 7 September 2026 after the author noticed the summits away from the
poles were not white: warmth falls in a straight line with height above the
sea, to a summit number below freezing, plus a latitude term. Height alone
makes a summit white, which is what the Himalaya and the Teide do. The paint
stayed this site's own: the original table by temperature band and surface type
was ported, looked at, and put back — the author preferred these colours. The
surface type of `FractalRadialTexturat` still rides through the subdivision,
unused, for whoever wants to mottle the ground with it. The sea runs before
the climate so that the lowest point is sea level.

### Positioning: the role in the headline, the rarity underneath
"I design languages" is true and almost unhireable — perhaps four companies in
the world hire for it. The work is *platform* work, done five times in
twenty-five years, and the language design is the recurring **method**. So the
headline names the work and the prose keeps the searchable words.

### The colour is navy, and there is no selector
Decided 7 September 2026, the afternoon. A picker over five accents was built
and then removed: every choice on the page is one more thing that is not the
content. The navy is the 2019 blue, lifted so it carries links on the dark
ground as well.

### The first published version says three things, and keeps what was alive
The book, the essays, and what the mark in the header is. The five platforms
and the method underneath them came out: written as a list, they read as a CV,
and this is not a CV. Pages of case studies from industry went up once under
`work/`, with a line on the home, and came out the same day, for the same
reason (see *The site is personal, not a CV*).

What the 2025 site had that existed nowhere else stays: the Bowling Game Kata
with its slides, and the two simulators, rewritten without React or a chart
library — the arithmetic in `core/simulators`, tested; the drawing in
`ui/apps`, as inline SVG.

The intro line under the headline is the 2015 one, brought back: *computer
enthusiast, doctor and engineer*, plus the vice-deanship, which is verified.

The book page is the only record of the book on the open internet — it is in
no library catalogue — so it carries `schema.org/Book` markup, read from the
front matter.

### Navigation is `ls /`
The header prints the directories at the root, by name, in the author's
order. Adding a section is adding a directory; there is no list of routes to
keep in step.

**Seven directories, in two bands, numbered in tens** (2026-09-24). Twelve
had grown in the order they were made, one-page sections standing beside real
ones and the things to play spread over five of them; the header read as
chaos. Now: what you can use today — `book/` 10, `essays/` 20, `projects/`
30 — then the record — `open-source/` 40, `research/` 50, `teaching/` 60,
`talks/` 70. A new page goes into one of them; **a new top-level directory
needs a reason written here**, as a dependency does. `kata/` went to
`teaching/`; `simulators/`, `worlds/` and `open-data/` to `projects/`, each
leaving its old address behind as a redirect (`was:`). `content.test.ts`
refuses two pages in a directory with the same order, and a directory page
that does not name every page it holds; and a directory at the top that is
not named here with its place, as each is above: one named only as gone, as
`kata/` is, has none.

**`craft/`, 35** (2026-09-27): how David works, as a manifesto — in the code,
with others and behind it — each line where it runs on this site or with the
essays where he argued it: the kata replayed commit by commit, the tests of an
essay run against a dispatcher, a post that is its own test. It is none of an
essay, a project or a course, though it stands some of those in it by links,
so it has a directory of its own, between the two bands.

**The home lists the root too.** It used to print nothing, since its
directory was the navigation; but the navigation only has names, and a
stranger needs what each one is before choosing. It is generated, so it
cannot go stale when a section is added.

### A link is a page standing in a second directory
Some pages belong to two places: a lab I set is teaching and is also a thing
to play. A file whose front matter is only `link: /teaching/adventure/` and
an `order` stands the page in a second directory: listed there with the
page's own title and summary, marked `name@` as `ls -F` marks a link, and
leading straight to the page. `cd` and `cat` follow it. It is not a page:
the sitemap, `grep` and `find` count the page once, where it lives, and the
build leaves a redirect at the link's own address. Not a symlink on disk,
because the build would read two pages with one text, which is the duplicate
content this site exists to avoid. Few of them: only where a stranger
browsing that directory would expect the page.

### The prompt is real, or it is not there
The 2025 site pretended: a line that looked typed and nothing to type into.
Now every page ends in a prompt wired to a shell in `core/shell` — `ls`, `cd`,
`cat`, `pwd`, `help`, `clear`, `theme`, the same seven the 2025 site had —
over the same markdown the pages were rendered from, shipped to the browser as
a virtual module. `cd` moves the page; `cat` prints one here. The shell has no
DOM in it, so its tests run in node. Without JavaScript the prompt stays
hidden, because a prompt that does nothing is a lie.

The theme button in the header runs `theme` through that shell, so pressing
it and typing it are the same thing.

Once the script is there, a page change is not a page load. The markdown and
the renderer are already in the browser, so a link or a `cd` swaps what is
inside `<main>` (`renderMain`, the same function the build used), pushes the
URL, and the header, the planet and the shell stay where they were. The
programs on the old page are stopped and the ones on the new page started.
Anything not in the site — a PDF, Medium — is a real link, and the back button
works because it is `pushState`, nothing cleverer.

For the first load, and for anything that still has to be a real load, the
shell carries itself over: what it had printed and the rest of the line
(`cd book && cat *` finishes on `/book/`), through session storage. And a
two-line script in the head keeps every key pressed before the bundle
arrives, so typing into a page that is still loading loses nothing.

### A page may insist on its own sky
`theme: dark` and `sky: stars` in the front matter, and the worlds page is
night whatever the reader chose: the attributes are in the HTML, so it opens
dark without waiting for a script, and the theme button changes the reader's
choice for every other page without lifting the night from this one. The
stars are two tiled layers the size of the viewport whose background slides,
the way a sky does behind a turning world: a turn about the axis slides them
sideways, a tilt up or down, and left alone they drift, by a CSS animation
until the worlds program takes over. The far layer moves at 0.6 of the near
one and its tile is 0.6 of the near one's, so both wrap on the same step and
the loop is invisible. The tiles are large (1600 × 1000 and 960 × 600) with
one star per cell of a jittered grid, drawn once from a seeded generator, so
neither a repeat nor an empty patch shows. Rotating the sky in the plane of
the screen was the first try, and it was the wrong axis; sliding a layer
larger than the viewport was the second, and it slid off the screen. The sky
goes with the hand, not against it, because that is what felt right.

The world has inertia: let go while moving and it keeps the hand's pace,
losing it with a time constant of 1.4 seconds until it is back at its idle
turn, the sky going with it. Stop before letting go and it stops. It is the
one exception, and it is the page that earns it.

### The favicon is the planet
The same world, 32 pixels wide, painted into the tab's icon a few times a
second from the same rotation. Chrome and Firefox turn it; Safari shows the
first frame. Until the script runs there is `favicon.png`: a still world,
grown with the header's recipe from seed 1999 by `tools/write-favicon.mjs`.
It is all that bookmarks, the history and a background tab ever see, so it
had to be a planet too — the triangle inherited from the 2025 site is gone.

### One external script: GoatCounter
Analytics have to come from somewhere, and the 2025 site already counted at
`drpicox.goatcounter.com`. It is the one thing on the page not written here;
it loads last, asynchronously, and the page does not depend on it.

### A `::name` line in the markdown is where a program mounts
The words around it are still words, so the page reads whole without the
program; the program gets a `div` to grow into. Three so far: the two
simulators and the worlds.

---

### Open data is kept in the repository, a finished year at a time
Two pages are made of public measurements: hourly NO2 from the Generalitat's
air-quality network, and the Meteocat's daily extremes and rain. The analyses
they come from asked the portal for everything on every visit, or needed
Python and half a gigabyte of cache. Here:

- **What is kept is sums, and the files are both the history and what is
  served.** `public/data/<source>/<station>.json` holds every finished year of
  one station — sums and counts for NO2, monthly histograms for the weather —
  one year to a line, so a new year is a one-line diff. There is no second
  copy to fall out of step, and the daily series stays at its source.
- **The portal is asked only when the year has changed.** `npm run build`
  runs `tools/refresh-data.mjs` first, which asks for the finished years a
  source does not hold. That is nothing at all, with no network, on every
  build but the first of a year.
- **The running year is shown, and shown to be unfinished.** It was left out
  at first — half a bar at the end of a chart is misinformation made of
  correct numbers — and David wanted it: what this summer did is the question
  a reader comes with. So it is drawn in grey, not as the outline a year with
  holes gets, with the last day it reaches said beside it, and kept out of
  every mean and every comparison of halves. It lives in a file of its own,
  `running.json`, which is never committed: it changes every day, and a commit
  back from every deploy would leave the main line behind wherever it was
  pushed from. The build asks for it once a day at most; in CI, where there is
  no copy, at every deploy, and a weekly run keeps it fresh when nobody
  pushes. In January it is last year's, until the portal has its December.
- **It fails safe, because it will fail.** A year is written only when all of
  it arrived and made sense — not cut short at a limit, no day twice, reaching
  December, no quality mark nobody has decided how to read. Anything else is
  logged, the files are left as they were, and the build goes on with what it
  holds. It stops at the first year that fails rather than asking thirty more
  times. `--year 2024` asks again for a year that is held, because the
  Meteocat corrects backwards.
- **In CI the workflow commits the year back**, so the next build asks for
  nothing; if that push fails, the deploy still happens and the next build
  asks again. One scheduled run in mid-January fetches the year even when
  nobody pushes.
- **No dependency was added.** `fetch`, `fs` and the portal's own SoQL: for
  NO2 the portal does the adding up, and thirty-five years of nine stations
  arrive in thirteen seconds.

### A figure made of data is content, so it is in the HTML
A `::name` program draws when the script runs, which is after a search engine
and a reader without JavaScript have left. A feature may now bring a **still**
for its program: markup written into the program's place at build time, from
the same files the browser will fetch, by the same pure function the program
redraws with — so the two cannot disagree. The heat maps are real `<table>`s
with the numbers in them; the colour is one custom property a cell, mixed by
the stylesheet, so neither theme's ramp is written in the markup. Stills are
filled into the finished document, not inside the markdown renderer, because
that renderer also runs in the browser, where the program is about to draw
and the data is not at hand.

### NO2 is coloured good to bad; everything else is one hue
The first version of the NO2 page drew its table in one hue, light to dark, on
the reasoning that a magnitude is a sequential scale. David's original ran
green–yellow–red–purple and he asked for it back, and he was right: the
question a reader brings to that table is not *how much* but *is this bad*,
and the one-hue ramp could not answer it. The Observatori Fabra, green above a
purple city, is the whole argument in two tables. So `no2Colour` is his scale,
hung on the European annual limit — green at nothing, yellow at 20, red at 40,
purple at 60, nearly black from 80 — fixed, so the same colour is the same air
at any station in any year, and the same in either theme, which is why the
colours are written into the cells and the numbers on them are black or white
rather than the page's ink. The yearly bars wear the same colours. The two
ruled lines are the EU's annual limit (40) and the WHO's 2021 guideline (10).

The weather calendar keeps the other scheme: one hue from the paper through
`--heat` to `--heat-top`, further from the surface is more in either theme,
mixed by the stylesheet from one custom property a cell; warm for heat, the
site's blue for the rest. A count of days has no limit to be good or bad against.

**Adding a station** to a source does not fetch its past, because every year
is already held: ask again for the years it has, `npm run data -- --only no2
--year 2018 --year 2019 …`. The other stations' files come back byte for byte.

### A program is handed the site; it does not go and get it
The next-word model can read this website, and the first version imported the
browser's copy of the site to do it. That import reaches `virtual:site`, which
exists only inside the bundler, so the build — which loads every feature for
its stills — stopped loading at all, and so did the tests. A feature is loaded
in three places (the browser, the build, the refresh tool) and may assume only
what all three have. So `App` takes a second argument, `Surroundings`, and
`main.ts` hands the site over. `architecture.test.ts` keeps it that way.

### Rewritten here, with the original a link away
The next-word model and the rocket exist as separate apps with their own
dependencies (React, Three.js). Here they are written again on nothing, smaller:
the idea and its sums, tested — the rocket against the Usenet Physics FAQ's
table — with the first moment in the HTML. Each page links the original, which
does more. The same as was done with the worlds, for the same reason.

### A page that moves says where it was
`code/` became `open-source/` once there was an `open-data/` beside it, and
the AngularJS account moved a level down to make room for the npm packages.
Links from outside cannot be edited, so a page carries its old addresses in
its front matter — `was: /code/` — and the build leaves a page at each that
sends the reader on and tells a search engine which address to keep. A static
host cannot answer "moved"; it can only serve a file that says so. A living
page always wins over a former address.

### A section opens with what is in it
A directory's page used to end with its `ls`, which a reader met after two
thousand words or not at all. Sections that hold several things now say so
first, a line for each, the way `simulators/` always did; and `research/`,
which was one long page, is an opening and two parts.

### The shell says what things are, and can look for them
`ls` prints each name with its title after a `#`, the way a shell comment
would; in the markup the title is a span the stylesheet cuts to whatever
width is left, so a phone shows as much as fits and no line wraps. `help` is
a list of terms that folds into one column when two do not fit. And two
commands a reader of a site actually wants: `find [path] [word]`, every page
under a directory or only those with a word in the name or title, and
`grep <word> [path]`, the lines of every page that say a word, whatever its
case, each hit a way to go there. Both read the same markdown the pages were
made of, which is already in the browser.

### Code is coloured at build time, by a tokeniser written here
(It now knows C and Java as well as JavaScript and HTML: one tokeniser for the C family, differing only in its words.)

The pages with code on them — the AngularJS one, the teaching one — read
better with the strings and keywords picked out, and David asked for it.
The usual answer is a highlighter library. Prism and highlight.js are runtime
dependencies, and the browser would have to run them over every `<pre>`; the
whole point of this site is that nothing runs in the browser that was not
written here, and that a page is finished before any script arrives.

So the colouring is done once, at build time, by `platform/markdown/highlight`:
a small tokeniser that knows the two languages the content is written in,
JavaScript and HTML, and marks strings, comments, keywords, numbers, tags and
attributes with a `<span>` each. It is a few dozen lines with tests, it ships
as HTML and a handful of CSS rules, and a language it does not know is left
plain. A fence names its language — ```` ```js ````, ```` ```html ```` — or it is
left alone, which is what the ASCII diagram on the teaching page wants.

What it does not try to be: a general highlighter. Regular expressions,
template-literal interpolation, JSX and every other language are out of scope
until a page needs them, and a page that needs them gets a token added, with a
test, not a library.

### Diagrams are drawn at build time, by a layout engine written here

The teaching page needed a flowchart, and an ASCII one in a `<pre>` was hard
to read and David said so. Mermaid is the obvious tool and it is two and a
half megabytes in the browser, with d3, dagre and cytoscape inside it — the
opposite of this site. Rendering Mermaid at build time needs a headless
browser as a dependency, which is heavier still.

So `platform/markdown/flow/` is a small layered-graph layout of its own: a
parser for a subset of Mermaid's flowchart syntax (`A[label] --> B`,
`-->|label|`, `TD`/`LR`), so a diagram written here reads the same there;
ranks by longest path, a waypoint for every row an edge skips so an arrow
bends round a box rather than through it, rows ordered by the barycentre of
their neighbours, boxes pulled towards their neighbours and pushed apart
where they overlap; and inline SVG coloured by the page's own variables, so
it follows the theme. About two hundred lines, twenty-two tests, nothing in
the browser. A ```` ```flow ```` fence is a diagram; every other fence is a
listing.

What it does not do, on purpose: subgraphs, shapes other than a box, edge
styles, cycles. A page that needs one of those gets it added with a test.

### The grammar has to be seen: the quiet terminal
Decided 12 September 2026. "The terminal is a grammar, not a costume" stayed
true and nobody noticed the terminal: one grey line at the end of the page,
read as a caption. A first attempt (`terminal-at-hand`) stuck the prompt to
the bottom of the window with a grip and a blur, and read as a web page with
a terminal bolted on. The answer is not more terminal but the grammar made
visible, in the bones of the page and not on its skin — the shuttle keeps its
distance without looking like it is keeping its distance.

**Two voices.** The machine speaks in the monospace and speaks first: the
name, `~ $ ls` and the names it printed, the command that printed the page,
the listings, the footer, the prompt. The author speaks in the text face,
inside `<main>`. The prose is *not* monospace: two thousand words are read
and not typed, and the 2019 measure was drawn for a text face. So the frame
is set in the machine's type and the words in the author's, and the eye
learns in one screen which is which.

**The page is a session.** It opens on one line, the way a shell puts the
user in the prompt — `@drpicox ~ $ ls` — and what that `ls` printed at the
root: `README.md`, then the directories with their slashes. It goes on with
the command that printed the page, `cat README.md` at home and `cd x && cat
README.md` elsewhere, prints a directory's listing at its own prompt as `ls`
would, name first, and ends with a prompt: the last line of the page, after
the footer, where a session ends. Arriving on a page clears the shell's
screen, because the page itself now says which command printed it.

**The prompt is at hand, and the paper is the console.** Asked for by David
after seeing the first cut, in two steps. First: the last line keeps to the
bottom of the window while the page scrolls past, and settles into its
place when the page runs out, under a hairline — the same rule the footer
has over it. Second: what the shell answers is not printed inside that
line but on the paper, at the end of the page after the footer, in the
machine's type; the page grows with it and scrolls so the last line stands
over the prompt, and `clear` takes it away. A console inside the prompt was
a second console on a page that already was one. The one thing that does
show under the prompt is what Tab could make of the line being typed, as a
shell lists candidates under its prompt: it belongs to the line, not to the
paper. The paper itself ends on the prompt it is at, `~/essays $`, as a
screen does, and a click on it sends the hand to the input below; the
footer comes after it, outside the session — it is the colophon, not a line
of it — so it no longer climbs the page as the shell prints. A page shown by
`cat` is set exactly as the page above it: the paper does not know the
difference.

**The session moves, the paper stays.** Asked for by David: a `cd` used to
rebuild the page and wipe what the shell had printed, as a link does. Now a
`cd` changes where the session is — the address, the title, the lit name in
the navigation, what the page declares about its looks — and nothing on the
paper. A `cat` prints the page on the paper and the address follows it,
because the page printed is the page being read; the paper then scrolls to
the first line of what was printed, not the last. A link still turns the
page, as a link should. The line being typed shows on the paper too, at the
prompt the paper ends on, with a ghost of the cursor: the two prompts are
one line seen in two places, and only the one that takes the keys blinks.

**The titles are in the machine's type.** Heavy, a step smaller than the
text face was, and a little tight. They are the one place the two voices
meet — a heading the machine could have printed over words it could not —
and they give the page the character the monospace frame promised.

**The cursor is in the HTML.** A block, `1ch` wide, in the prompt from the
first paint; an outline while the prompt is not focused, the way a terminal
shows the window that is not being typed into; solid and blinking when it
is. It is painted by difference, so it is ink on paper in either theme and
the character under it shows through inverted. It is shown only on a page
the head has marked as scripted (`html.js`), because a prompt that does
nothing is a lie — and the head has already caught whatever was typed before
the script arrived, so the cursor is not lying either. After it, in grey,
the rest of the line the reader is probably typing, fish-style: what was
typed before wins over what could be completed, `→` takes it, and an empty
line is offered `help`.

**What "not a costume" turned out to require:** the column is 72 of the
machine's columns (`72ch`), within a few pixels of the 2019 measure; the
rules are hairlines; the theme button is a bare glyph; no ligatures in the
monospace, because a terminal shows `->` as two characters and the cursor is
placed by counting them; no fade on the prompt, because a cursor that
arrives is a cursor that was not there. Nothing else was added. No window
chrome, no phosphor, no scanlines, no box-drawing.

**Kept on purpose:** the world in the header — a 2026 terminal shows images
inline, and the mark is the site's; the navy; the 37rem-ish measure; the
three-line headline; the theme feature exactly as it was, both themes
excellent because the palette did not change.

### The headline is typed over, and the words are in the HTML first
Decided 12 September 2026. David asked for the home headline to sit with a
cursor at its end, then be taken back a character at a time and retyped as
something else, from a handful of lines chosen by lot. The headline itself
does not move: it is in the HTML from the first byte, exactly as before,
and the feature only adds a cursor and starts after a few seconds — a
reader without a script, a search engine, or someone who asked for less
motion sees the headline as it was, and the heading keeps its real words in
`aria-label` for anyone being read to. Every line it turns into is a
shortening of a claim already on the home page, verified there; the list
adds nothing, and no line of it is longer than the longest line of the
headline it replaces, so none wraps where it did not. The heading keeps
the room of the three lines it opened with, so the page under it never
jumps, and its lines are not balanced while typing, because balancing
would re-break them at every character. The lines come in rounds drawn by
lot — every line once, the first headline among them, never the one just
shown — after David saw the first headline come back too often when each
turn was drawn on its own. Every line is three lines long, like the
headline it replaces, so no line of the heading is left empty under a
shorter one; and where the site has a page for what a line says, the line
is a link to it — the words in their own ink, never underlined, a heading
underlined reads as a mistake — and what says it leads somewhere is an
arrow after the cursor, in the soft accent, that arrives with the last
letter; so a headline that raises a question leads to the answer. The
timing runs on animation frames, so a tab in the background does not type
to nobody, and stopping puts the first headline back whole.

### clear clears the paper
Decided 12 September 2026. With the paper as the console, `clear` that only
wiped what the shell had printed left the page standing, which is not what
clear means. It now takes the page off the paper too, and stops the
programs that were running on it; the header, the prompt the paper ends on
and the footer stay, and `cat README.md` prints the page again.

## Open

### The noun in the headline
"I build ___ other engineers build on." Ruled out so far:

- **platforms** — in 2026 job ads this mostly means Kubernetes, CI/CD and
  internal developer platforms. A reader primed for that will expect Terraform.
- **what** — vague, and reads badly.
- **tools** — makes a compiler sound like a script.
- **infrastructure** — puts him in the SRE bucket.
- **substrate** — precise and obscure.
- **building blocks** — "build the building blocks" repeats itself.

**Current recommendation: foundations.** The junior reading of the word
("foundations" as "the basics") does not survive the sentence — "the
foundations other engineers build on" can only mean the architectural sense.
It keeps the building metaphor he reached for himself.

The verb is now **lay**, not *build*: "I lay the foundations" is the idiom, and
it removes the *build… build* echo instead of arguing that it read as a chain.
The headline is set on three lines, broken by hand — *I lay / the foundations
/ other engineers build on.* — so the first line is two words and the weight
falls on the last.

Runner-up worth trying out loud: **"I build to be built on."**

### Dark ground
Not pure black. `#15181d` or thereabouts, with the title carrying a calm hue
rather than either shouting (`#88f`) or disappearing into the body text.

### The photograph
The generated planet is a better mark than an out-of-date photo, but for a
person reading a candidacy a recent face still helps. If one appears, it goes
in and the planet moves somewhere else on the page.

### The worlds are from 2000, not 1999
The oldest copy of Mons fractals that survives is `MGC.jar` on a floppy of
18 January 2001, with eight filters and no sea yet; David does not think it
was as late as 2001 but cannot place it, and the site said 1999 on his say-so
alone. The pages said *around 2000* for a day; then the record turned up: the
course was taken in the autumn term of 2000, which the January 2001 jar fits,
so the pages say *2000*, and the code's comments say *the original*.
