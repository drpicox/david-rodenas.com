import { readFileSync, statSync } from "node:fs";

/** A command line that cannot be read, said as what is wrong with it. */
class Wrong extends Error {}
const wrong = (problem) => {
  throw new Wrong(problem);
};

/** Whether a path names a file that is there: a route that ends in .json names none, and is a route. */
function isFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/** Steps read from JSON, each saying what it does; or what is wrong with them, said of where they came from. */
function stepsIn(text, from) {
  const what = from === "-" ? "What came on stdin" : from;
  let steps;
  try {
    steps = JSON.parse(text);
  } catch (error) {
    wrong(`${what} is not a JSON array of steps: ${error.message}`);
  }
  if (!Array.isArray(steps)) wrong(`${what} is not a JSON array of steps: it is not an array.`);
  const unsaid = steps.findIndex((step) => typeof step?.do !== "string");
  if (unsaid >= 0) wrong(`${what} is not a JSON array of steps: step ${unsaid + 1} does not say what it does, as {"do": "go"} would.`);
  return steps;
}

/**
 * What a command line of look.mjs asks for, before any Chrome is started:
 * the help; what is wrong with it; or the steps to take, and whether every
 * message the page logs is to be said, not only its errors. The steps come
 * from a file of them that is there, or `-` for stdin, or else from the
 * page and the flags, in the order given: those that set the page up go
 * before it loads, unless they come after an action, where they switch it.
 */
export function stepsOf(args, stdin = () => readFileSync(0, "utf8")) {
  try {
    return asked(args, stdin);
  } catch (error) {
    if (error instanceof Wrong) return { problem: error.message };
    throw error;
  }
}

function asked(args, stdin) {
  const [first, ...flags] = args;
  if (!first || first === "--help" || first === "-h") return { help: true };
  if (first.startsWith("--")) wrong(`The page, or a file of steps, comes first: ${first} does not name one.`);
  let everything = false;
  if (first === "-" || (first.endsWith(".json") && isFile(first))) {
    for (const flag of flags) flag === "--console" ? (everything = true) : wrong(`${flag} does not go with steps from a file.`);
    return { steps: stepsIn(first === "-" ? stdin() : readFileSync(first, "utf8"), first), everything };
  }
  const before = [];
  const after = [];
  const add = (step, setsUp = false) => {
    const steps = setsUp && after.length === 0 ? before : after;
    // --width and --height, side by side, are one size.
    if (step.do === "size" && steps.at(-1)?.do === "size") Object.assign(steps.at(-1), step);
    else steps.push(step);
  };
  for (let at = 0; at < flags.length; at += 1) {
    const flag = flags[at];
    const value = () => {
      at += 1;
      if (flags[at] === undefined) wrong(`${flag} needs a value.`);
      return flags[at];
    };
    const number = () => {
      const given = value();
      if (!Number.isFinite(Number(given)) || given.trim() === "") wrong(`${flag} needs a number, not ${given}.`);
      return Number(given);
    };
    const theme = () => {
      const given = value();
      if (given !== "light" && given !== "dark") wrong(`${flag} is light or dark, not ${given}.`);
      return given;
    };
    if (flag === "--width") add({ do: "size", width: number() }, true);
    else if (flag === "--height") add({ do: "size", height: number() }, true);
    else if (flag === "--scale") add({ do: "size", scale: number() }, true);
    else if (flag === "--theme") add({ do: "theme", theme: theme() }, true);
    else if (flag === "--touch") add({ do: "touch" }, true);
    else if (flag === "--reduced-motion") add({ do: "motion", reduce: true }, true);
    else if (flag === "--wait") add({ do: "wait", ms: number() });
    else if (flag === "--wait-for") add({ do: "waitFor", selector: value() });
    else if (flag === "--scroll") add({ do: "scroll", selector: value() });
    else if (flag === "--click") add({ do: "click", selector: value() });
    else if (flag === "--key") add({ do: "key", key: value() });
    else if (flag === "--type") add({ do: "type", text: value() });
    else if (flag === "--eval") add({ do: "eval", js: value() });
    else if (flag === "--shot") add({ do: "shot", file: value() });
    else if (flag === "--of" || flag === "--full") {
      const shot = after.at(-1);
      if (shot?.do !== "shot") wrong(`${flag} goes after a --shot.`);
      if (flag === "--of") shot.selector = value();
      else shot.full = true;
    } else if (flag === "--console") everything = true;
    else wrong(`There is no flag ${flag}.`);
  }
  return { steps: [...before, { do: "go", url: first }, ...after], everything };
}
