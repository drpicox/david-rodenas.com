import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const LOOK = fileURLToPath(new URL("../tools/look/", import.meta.url));

type Step = { do: string } & Record<string, unknown>;
type Asked = { help: true } | { problem: string } | { steps: Step[]; everything: boolean };
type StepsOf = (args: string[], stdin?: () => string) => Asked;
type Held = number | string[];
type Keyboard = { pressOf(spec: string, held?: Held): Record<string, unknown>[]; heldOf(held?: Held): number };
type Box = { top: number; bottom: number; left: number; right: number };
type Bar = { top: number; bottom: number; width: number; height: number; onTop: boolean };
type Sight = { clear: { top: number; bottom: number }; whole: boolean; fits: boolean; beyond: boolean };
type SightOf = (box: Box, bars: Bar[], window: { width: number; height: number }) => Sight;

const stepsOfLook = async () => ((await import(pathToFileURL(join(LOOK, "stepsOf.mjs")).href)) as { stepsOf: StepsOf }).stepsOf;
const keyboardOfLook = async () => ((await import(pathToFileURL(join(LOOK, "keyboard.mjs")).href)) as { keyboard: Keyboard }).keyboard;
const sightOfLook = async () => ((await import(pathToFileURL(join(LOOK, "sightOf.mjs")).href)) as { sightOf: SightOf }).sightOf;

/** A file of steps of a test's own, in a folder taken away after. */
function withStepsFile(text: string, check: (file: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), "look-"));
  try {
    const file = join(dir, "steps.json");
    writeFileSync(file, text);
    check(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The keys Chrome is told of for one key pressed: down, then up, with what both carry. */
const pressed = (key: string, code: string, vk: number, modifiers: number, text?: string) => {
  const base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
  return [{ type: text ? "keyDown" : "rawKeyDown", ...base, ...(text && { text, unmodifiedText: text }) }, { type: "keyUp", ...base }];
};

/**
 * How tools/look.mjs reads what it is asked, before any Chrome is started:
 * a command line or a file of steps, and the keys a step names; and how a
 * reader sees what a step points at or takes a picture of.
 */
describe("look.mjs", () => {
  it("reads a command line as the steps a reader takes: what sets the page up before it loads, and the rest in the order given", async () => {
    const stepsOf = await stepsOfLook();
    const args = ["/projects/blueprints/", "--width", "390", "--height", "844", "--touch", "--theme", "dark", "--scroll", ".workbench", "--wait", "3000", "--shot", "a.png", "--of", ".workbench", "--theme", "light", "--shot", "b.png", "--full"];
    const more = ["--key", "Meta+z", "--type", "corr", "--click", ".wb-node", "--eval", "1 + 1", "--wait-for", ".done", "--reduced-motion", "--console"];
    expect(stepsOf([...args, ...more])).toEqual({
      everything: true,
      steps: [
        { do: "size", width: 390, height: 844 },
        { do: "touch" },
        { do: "theme", theme: "dark" },
        { do: "go", url: "/projects/blueprints/" },
        { do: "scroll", selector: ".workbench" },
        { do: "wait", ms: 3000 },
        { do: "shot", file: "a.png", selector: ".workbench" },
        { do: "theme", theme: "light" },
        { do: "shot", file: "b.png", full: true },
        { do: "key", key: "Meta+z" },
        { do: "type", text: "corr" },
        { do: "click", selector: ".wb-node" },
        { do: "eval", js: "1 + 1" },
        { do: "waitFor", selector: ".done" },
        { do: "motion", reduce: true },
      ],
    });
  });

  it("reads steps from a file of them, or from what it is handed on stdin, and a route that ends in .json as a route", async () => {
    const stepsOf = await stepsOfLook();
    const steps = [{ do: "go", url: "/" }, { do: "shot", file: "a.png" }];
    withStepsFile(JSON.stringify(steps), (file) => expect(stepsOf([file, "--console"])).toEqual({ steps, everything: true }));
    expect(stepsOf(["-"], () => JSON.stringify(steps))).toEqual({ steps, everything: false });
    expect(stepsOf(["/data/no2/index.json"])).toEqual({ steps: [{ do: "go", url: "/data/no2/index.json" }], everything: false });
  });

  it("says what is wrong with a command line, or a file of steps, before any Chrome is started", async () => {
    const stepsOf = await stepsOfLook();
    const problemOf = (args: string[], stdin?: () => string) => {
      const asked = stepsOf(args, stdin);
      return "problem" in asked ? asked.problem : asked;
    };
    expect([[], ["--help"], ["-h"]].map((args) => stepsOf(args))).toEqual([{ help: true }, { help: true }, { help: true }]);
    expect(problemOf(["--width", "390"])).toBe("The page, or a file of steps, comes first: --width does not name one.");
    expect(problemOf(["/", "--width"])).toBe("--width needs a value.");
    expect(problemOf(["/", "--width", "wide"])).toBe("--width needs a number, not wide.");
    expect(problemOf(["/", "--theme", "blue"])).toBe("--theme is light or dark, not blue.");
    expect(problemOf(["/", "--of", ".workbench"])).toBe("--of goes after a --shot.");
    expect(problemOf(["/", "--click", ".wb-node", "--full"])).toBe("--full goes after a --shot.");
    expect(problemOf(["/", "--zoom", "2"])).toBe("There is no flag --zoom.");
    withStepsFile("[]", (file) => expect(problemOf([file, "--width", "390"])).toBe("--width does not go with steps from a file."));
    withStepsFile('[{"do": "go", "url": "/"}', (file) => expect(problemOf([file])).toMatch(new RegExp(`^${file} is not a JSON array of steps: `)));
    expect(problemOf(["-"], () => '{"do": "go", "url": "/"}')).toBe("What came on stdin is not a JSON array of steps: it is not an array.");
    expect(problemOf(["-"], () => '[{"do": "go", "url": "/"}, {"go": "/"}]')).toBe('What came on stdin is not a JSON array of steps: step 2 does not say what it does, as {"do": "go"} would.');
  });

  it("presses keys as a keyboard sends them: a key named or a character, the keys held with it, and a shortcut that types nothing", async () => {
    const keyboard = await keyboardOfLook();
    expect(keyboard.pressOf("a")).toEqual(pressed("a", "KeyA", 65, 0, "a"));
    expect(keyboard.pressOf("Shift+a")).toEqual(pressed("A", "KeyA", 65, 8, "A"));
    expect(keyboard.pressOf("7")).toEqual(pressed("7", "Digit7", 55, 0, "7"));
    expect(keyboard.pressOf("Meta+z")).toEqual(pressed("z", "KeyZ", 90, 4));
    expect(keyboard.pressOf("z", ["Control"])).toEqual(pressed("z", "KeyZ", 90, 2));
    expect(keyboard.pressOf("Control+Shift+ArrowLeft")).toEqual(pressed("ArrowLeft", "ArrowLeft", 37, 10));
    expect(keyboard.pressOf("Enter")).toEqual(pressed("Enter", "Enter", 13, 0, "\r"));
    expect(keyboard.pressOf("Space")).toEqual(pressed(" ", "Space", 32, 0, " "));
    expect(keyboard.pressOf("F6")).toEqual(pressed("F6", "F6", 117, 0));
    expect(keyboard.pressOf("Shift++")).toEqual(pressed("+", "", 0, 8, "+"));
    expect(keyboard.pressOf("é")).toEqual(pressed("é", "", 0, 0, "é"));
    expect([keyboard.heldOf(), keyboard.heldOf(["Alt", "Shift"]), keyboard.heldOf(["Cmd"]), keyboard.heldOf(6)]).toEqual([0, 9, 4, 6]);
    expect(() => keyboard.pressOf("Hyper+x")).toThrow("there is no key Hyper to hold");
    expect(() => keyboard.pressOf("Launch")).toThrow("there is no key Launch");
  });

  it("sees an element as a reader does: whole only where no bar drawn over the window covers it, as the prompt covers its foot", async () => {
    const sightOf = await sightOfLook();
    const window = { width: 1400, height: 1000 };
    const prompt = { top: 947, bottom: 1000, width: 1400, height: 53, onTop: true };
    const from = (top: number, bottom: number, left = 0, right = 1056): Box => ({ top, bottom, left, right });

    // The first network's program, in the window, its last row under the prompt: it could be seen whole, scrolled up.
    expect(sightOf(from(597, 990), [prompt], window)).toEqual({ clear: { top: 0, bottom: 947 }, whole: false, fits: true, beyond: false });
    expect(sightOf(from(277, 670), [prompt], window)).toMatchObject({ whole: true, fits: true, beyond: false });
    // A workbench taller than the window less the prompt is never seen whole: a picture of it is more than a reader sees.
    expect(sightOf(from(0, 960), [prompt], window)).toMatchObject({ whole: false, fits: false, beyond: false });
    expect(sightOf(from(-40, 1084), [prompt], window)).toMatchObject({ whole: false, fits: false, beyond: true });
    // A button whose middle is under the prompt is not where a click would reach it.
    expect(sightOf(from(974, 974, 700, 700), [prompt], window).whole).toBe(false);
    expect(sightOf(from(940, 940, 700, 700), [prompt], window).whole).toBe(true);
    // A bar held at the top of the window covers what scrolls under it.
    expect(sightOf(from(40, 300), [{ top: 0, bottom: 80, width: 1400, height: 80, onTop: true }], window)).toMatchObject({ clear: { top: 80, bottom: 1000 }, whole: false, fits: true });

    // What covers nothing: a prompt something else covers, as a workbench on the full screen does; a bar too narrow to be one; a dialog over the whole window.
    const whole = from(0, 1000, 0, 1400);
    expect(sightOf(whole, [{ ...prompt, onTop: false }], window)).toEqual({ clear: { top: 0, bottom: 1000 }, whole: true, fits: true, beyond: false });
    expect(sightOf(whole, [{ top: 900, bottom: 1000, width: 300, height: 100, onTop: true }], window).whole).toBe(true);
    expect(sightOf(whole, [{ top: 0, bottom: 1000, width: 1400, height: 1000, onTop: true }], window).whole).toBe(true);
    // An element wider than the window reaches beyond it.
    expect(sightOf(from(100, 200, -10, 1500), [], window)).toMatchObject({ whole: false, fits: false, beyond: true });
  });
});
