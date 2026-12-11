import type { Site } from "../../content/Site";
import { CommandHistory } from "../CommandHistory";
import { editLine } from "../editLine";
import type { Outcome } from "../../command/Outcome";
import { parseCommandLine } from "../parseCommandLine";
import type { Command } from "../../command/Command";
import { Shell } from "../Shell";
import { suggest } from "../suggest";
import { typedLines } from "../typedLines";
import { carriedLine } from "../../browser/carriedLine";
import { el } from "../../browser/el";
import { isCovered } from "../../browser/isCovered";

export interface Terminal {
  /** Runs a line as if it had been typed, echo and all, and says what was answered. */
  run(line: string): Outcome[];
  /** The page moved by itself; the prompt follows. */
  moveTo(route: string): void;
}

export interface TerminalOptions {
  /** Moves the address without touching the paper; false when only a real navigation will do. */
  readonly moveTo?: (route: string) => boolean;
  /** Takes the page off the paper as well, when the screen is cleared: the whole paper is the console. */
  readonly clearPage?: () => void;
  /** The site's own commands and whatever the features brought. */
  readonly commands?: readonly Command[];
  /** Told the first word of every command run, and nothing after it. */
  readonly heard?: (word: string) => void;
}

/** Keys pressed before this script arrived, which the head script kept; the listening stops here. */
function replayTyped(): { finished: string[]; unfinished: string } | null {
  window.__stopTyped?.();
  const keys = window.__typed ?? [];
  window.__typed = [];
  return typedLines(keys);
}

/**
 * Wires the prompt on the page to the shell. The shell decides; this prints,
 * and does the few things only a page can do: move, clear, keep the cursor
 * where the caret is.
 *
 * Arriving on a page — by `cd`, by a link, by a real load — starts with an
 * empty screen. The page itself says which command printed it, so what the
 * shell had printed before would be telling the story out of order.
 */
export function mountTerminal(site: Site, route: string, options: TerminalOptions = {}): Terminal | null {
  const section = document.querySelector<HTMLElement>(".terminal");
  // The screen is the end of the paper, not part of the prompt: what the shell says is printed on the page.
  const screen = document.querySelector<HTMLElement>(".screen");
  const form = section?.querySelector<HTMLFormElement>("form.prompt");
  const input = form?.querySelector<HTMLInputElement>("input");
  const line = form?.querySelector<HTMLElement>(".line");
  const suggestion = form?.querySelector<HTMLElement>(".suggest");
  const ps1 = form?.querySelector<HTMLElement>(".ps1");
  // The prompt the paper ends on: it says where the session is, shows the line as it is typed, and a click on it sends the hand to the input.
  const end = document.querySelector<HTMLElement>(".ran.end");
  const endPs1 = end?.querySelector<HTMLElement>(".ps1");
  const endLine = end?.querySelector<HTMLElement>(".line");
  const mirror = end?.querySelector<HTMLElement>(".typed");
  if (!section || !screen || !form || !input || !line || !suggestion || !ps1 || !end || !endPs1 || !endLine || !mirror) return null;

  const showPrompt = () => {
    ps1.textContent = shell.prompt;
    endPs1.textContent = shell.prompt;
  };

  const shell = new Shell(site, route, options.commands);
  const history = new CommandHistory();
  let hint: HTMLElement | null = null;

  const print = (node: HTMLElement) => {
    screen.append(node);
  };

  const clearHint = () => {
    hint?.remove();
    hint = null;
  };

  // The block cursor stands where the caret is, and the suggestion where the typing ends. The paper shows the same line, with a ghost of the cursor.
  const refreshLine = () => {
    const caret = input.selectionStart ?? input.value.length;
    line.style.setProperty("--caret", String(caret));
    line.style.setProperty("--typed", String(input.value.length));
    mirror.textContent = input.value;
    endLine.style.setProperty("--caret", String(caret));
    suggestion.textContent = caret === input.value.length ? suggest(input.value, history.lines, shell.complete(input.value)) : "";
  };

  const setLine = (value: string, caret = value.length) => {
    input.value = value;
    input.setSelectionRange(caret, caret);
    refreshLine();
  };

  const perform = (outcome: Outcome) => {
    if (outcome.clear) {
      screen.replaceChildren();
      options.clearPage?.();
    }
    if (outcome.html) {
      const block = el("div", { class: outcome.text ? "listing-out" : "cat" });
      block.innerHTML = outcome.html;
      print(block);
    } else if (outcome.text) {
      print(el("pre", { class: outcome.error ? "error" : "" }, outcome.text));
    }
  };

  // One command at a time, so that a move the page cannot make here can hand the rest of the line to the next page.
  const run = (line: string): Outcome[] => {
    clearHint();
    const answered: Outcome[] = [];
    const echo = el("p", { class: "echo" }, el("span", { class: "ps1" }, shell.prompt), ` ${line}`);
    print(echo);
    let printedPage = false;
    const commands = parseCommandLine(line).map((words) => words.join(" "));
    for (let index = 0; index < commands.length; index += 1) {
      options.heard?.((commands[index] ?? "").split(" ")[0] ?? "");
      const [outcome] = shell.run(commands[index] ?? "");
      if (!outcome) continue;
      answered.push(outcome);
      perform(outcome);
      if (outcome.html && !outcome.text) printedPage = true;
      if (outcome.at && !options.moveTo?.(outcome.at)) {
        carriedLine.carry(commands.slice(index + 1).join(" && "));
        window.location.assign(outcome.at);
        return answered;
      }
      if (outcome.error) break;
    }
    showPrompt();
    refreshLine();
    // A page printed is read from its first line; anything else is the end of the paper, which scrolls so its last line stands over the prompt.
    if (printedPage) echo.scrollIntoView({ block: "start" });
    else window.scrollTo({ top: document.documentElement.scrollHeight });
    return answered;
  };

  const complete = () => {
    clearHint();
    if (input.value.trim() === "") {
      setLine("help");
      return;
    }
    const options = shell.complete(input.value);
    if (options.length === 1) {
      setLine(options[0] ?? input.value);
    } else if (options.length > 1) {
      // The candidates belong to the line being typed, so they show under the prompt, not on the paper.
      hint = el("p", { class: "hint" }, options.map((option) => option.split(" ").pop()).join("  "));
      form.insertAdjacentElement("afterend", hint);
      // The prompt grew by a line and would cover the last line of the paper; the paper moves up with it.
      window.scrollTo({ top: document.documentElement.scrollHeight });
    }
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const line = input.value.trim();
    setLine("");
    if (!line) return;
    history.add(line);
    run(line);
  });

  // The last kill, waiting to be put back somewhere else.
  let killed = "";
  // Whether the key the prompt is about to be given was typed on the page, which it took: the page stays where it was read.
  let fromThePage = false;

  input.addEventListener("keydown", (event) => {
    fromThePage = false;
    // Tab completes, as in a shell; Shift+Tab is left to the browser, so that the keyboard always has a way out of the prompt.
    if (event.key === "Tab" && !event.shiftKey) {
      event.preventDefault();
      complete();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setLine(history.previous(input.value));
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setLine(history.next(input.value));
    } else if (event.key === "ArrowRight" && input.selectionStart === input.value.length && suggestion.textContent) {
      // At the end of the line, the arrow takes the suggestion, as fish does.
      event.preventDefault();
      setLine(input.value + suggestion.textContent);
    } else if (event.ctrlKey && !event.metaKey && !event.altKey) {
      const edited = editLine(event.key, input.value, input.selectionStart ?? input.value.length, killed);
      if (!edited) return;
      event.preventDefault();
      clearHint();
      setLine(edited.line, edited.caret);
      killed = edited.killed;
    } else {
      clearHint();
    }
  });

  for (const type of ["input", "keyup", "click", "focus", "select"]) input.addEventListener(type, refreshLine);

  // The first key of a line typed at the prompt brings the paper to where the line is appearing, so the typing is seen
  // where it lands. One typed on the page, which the prompt takes, is seen in the prompt at the foot of the window, and
  // leaves the page where it was being read: the paper follows once the line runs.
  let wasEmpty = true;
  input.addEventListener("input", () => {
    if (wasEmpty && input.value !== "" && !fromThePage) window.scrollTo({ top: document.documentElement.scrollHeight });
    wasEmpty = input.value === "";
    fromThePage = false;
  });
  document.addEventListener("selectionchange", () => {
    if (document.activeElement === input) refreshLine();
  });

  // A listed README.md is a command to run here, not a page to leave for.
  screen.addEventListener("click", (event) => {
    const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>("a[data-run]");
    if (!anchor?.dataset["run"]) return;
    event.preventDefault();
    run(anchor.dataset["run"]);
  });

  // Start typing anywhere and the letters land in the prompt, as in a terminal: anywhere a key is nobody else's.
  // One already answered is answered, and one pressed on a bench is the bench's, whether it answers it or not:
  // the space bar there asks for a node, and the name typed next is the node's, not a command. Nor does the
  // prompt take a letter while something else stands over it, as a bench on the whole window does: what is
  // typed would go in unseen, and the next Enter would run it. The space bar is the page's, which it scrolls on,
  // as on any page of the web: a reader's first key, taken, threw the page to its end. And the prompt takes a
  // letter where it stands, at the foot of the window, without moving the page.
  window.addEventListener("keydown", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const typing = target?.matches("input, textarea, select, [contenteditable]") ?? false;
    const letter = event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (typing || !letter || event.defaultPrevented || target?.closest("[data-bench]") || isCovered(input, section)) return;
    fromThePage = true;
    input.focus({ preventScroll: true });
  });

  // A click on the prompt's line, not only on the input, is a click into the prompt — and so is one on the paper's.
  form.addEventListener("click", () => input.focus());
  end.addEventListener("click", () => input.focus());

  refreshLine();

  // Pick up where the last page left off: the rest of its line, and what was typed since.
  const pending = carriedLine.take();
  if (pending) run(pending);
  const typed = replayTyped();
  if (typed) {
    for (const line of typed.finished) {
      if (line.trim()) {
        history.add(line.trim());
        run(line.trim());
      }
    }
    setLine(typed.unfinished);
    // Typed on the page, as a letter the prompt takes from it is: it shows where the prompt stands, and the page stays, as the line goes on there.
    wasEmpty = input.value === "";
    input.focus({ preventScroll: true });
  }

  const moveTo = (to: string) => {
    if (!shell.moveTo(to)) return;
    screen.replaceChildren();
    showPrompt();
    refreshLine();
  };

  return { run, moveTo };
}
