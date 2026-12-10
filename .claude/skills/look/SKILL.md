---
name: look
description: Look at a page of this site as a reader sees it, in headless Chrome, with tools/look.mjs — light and dark, a desktop and a phone with touch, clicks, drags, keys, pictures, and the errors the page logs or throws. Use it after any change a reader sees (content, markup, CSS, a program or a workbench on a page) before committing it, and whenever a page has to be checked in a browser. Never use the Chrome extension for it.
---

# Look at it as a reader does

A change a reader sees is looked at before it is committed: the page it is on,
in both themes, at a desktop's width and at a phone's with touch. The tests
say the code does what it says; only a look says the page shows it. Then read
the pictures you took (the Read tool shows them): a picture no one looked at
proves nothing.

## How

`tools/look.mjs` starts headless Chrome, does what it is told in order, says
what it did and saw, and closes Chrome. An error the page logs or throws is
printed and makes it exit 1; so does a step that fails, which ends the run.

```sh
node tools/look.mjs /projects/blueprints/ --theme light --shot <scratch>/light.png --theme dark --shot <scratch>/dark.png
node tools/look.mjs /projects/blueprints/ --width 390 --height 844 --touch --scroll .workbench --wait 3000 --shot <scratch>/phone.png
node tools/look.mjs /projects/blueprints/ --scroll .workbench --wait 3000 --shot <scratch>/canvas.png --of .wb-stage --eval "document.querySelectorAll('.wb-node').length"
node tools/look.mjs - <<'EOF'      # steps: clicks, drags (a picture before letting go), keys, typing, the wheel
[{"do": "go", "url": "/projects/blueprints/"}, {"do": "scroll", "selector": ".workbench"}, {"do": "wait", "ms": 3000},
 {"do": "drag", "from": ".wb-node[data-node=days] .wb-pin[data-side=output]", "to": [640, 900], "shotBeforeRelease": "<scratch>/wiring.png"}]
EOF
```

`node tools/look.mjs --help` lists every flag and step.

- Pictures go in the session's scratchpad, never in the repository.
- 1400×1000 is the desktop (the default); 390×844 with `--touch` is the
  phone, where a click is a tap and a drag a finger's.
- Both themes, `--theme light` and `--theme dark`; `--reduced-motion` for a
  reader who asked for less motion.
- A workbench wakes only near the screen: `--scroll .workbench --wait 3000`
  before looking at one.
- An `eval` step with `expect` makes a look a check.
- A picture is what a reader sees only when it fits in the window: the
  window, or `--of` an element that fits above the prompt, which is brought
  there, as a click is brought clear of it. `--full`, or `--of` an element
  taller than that, is more than a reader sees whole, with the prompt fixed
  to the window's foot drawn across it where the window ends; look.mjs says
  so in a note. `--full` scrolls through the page first, so pictures that
  load as they come into view have.
- Each run is a new reader, drawn afresh into each trial a feature runs
  (`trial: 0.5` in its flags), so a page may be laid out another way from
  one run to the next: name the side, `/?portfolio=on` or `=off`, to look
  at one.

## Which server

The dev server is http://localhost:5180 (`npm run dev`, which never takes
another port). When the one on 5180 is not yours to restart and you need a
fresh one (a still changed: vite.config loads the features once), start your
own on a port from 5181 to 5189, in the background,
`npx vite --port 5181 --strictPort`, look with `SITE=http://localhost:5181`,
and stop it by its pid when done. Never stop a server you did not start.

## Why not the Chrome extension

Its tab is hidden: timers crawl, requestAnimationFrame and
IntersectionObserver do not run, so a workbench never wakes and nothing that
moves is seen, and the first drag after a page loads is lost. What looks
broken there may be fine, and what looks fine may be broken.

## Chrome's rule

Chrome is started only by `tools/headlessChrome.mjs`: with
`--disable-features=MacAppCodeSignClone`, closed by asking it
(`Browser.close`) however the run ends, a Ctrl-C or an error included,
killed only if it has not gone ten seconds later, which it says. On a Mac,
every Chrome that is killed leaves a copy of itself until the Mac restarts.
So never start Chrome by hand, and never `kill`, `pkill` or `killall` it; to
stop a look, stop look.mjs itself, which closes its Chrome first. After a
run, `ps` shows no Chrome of yours.
