import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { headlessChrome } from "./headlessChrome.mjs";

/**
 * Photographs the programs running on their pages, for the pictures the
 * portfolio layout shows beside them. A picture of a program is only true of
 * the program as it runs, so it is taken from the running site and not drawn.
 *
 *   npm run dev                          in one terminal, then
 *   node tools/shoot-projects.mjs        every shot
 *   node tools/shoot-projects.mjs rocket the ones you name
 *   THEME=dark node tools/…              the same, as a reader with a dark
 *                                        screen sees them, into name-dark.jpg
 *
 * Chrome is started, driven and closed by headlessChrome.mjs, the one way
 * the tools start it (CHROME= names the program, if it is not where it is
 * looked for), so this tool needs nothing installed.
 */
const SITE = process.env.SITE ?? "http://localhost:5180";
const OUT = "public/projects/shots";
const WIDTH = 1200;
/** A dark screen is asked for as the reader's system would ask: the site follows it, as it does for them. */
const DARK = process.env.THEME === "dark";

/** What to photograph: the program's place on its page, from its top, at a card's proportions. */
const SHOTS = [
  { name: "architecture", route: "/projects/architecture/", selector: '.app[data-app="architecture"] canvas' },
  { name: "fish-market", route: "/projects/fish-market/", selector: '.app[data-app="fish-market"]' },
  { name: "letters", route: "/projects/first-network/", selector: '.app[data-app="letters"]' },
  { name: "fibergochi", route: "/projects/fibergochi/", selector: '.app[data-app="fibergochi"]' },
  { name: "adventure", route: "/teaching/adventure/", selector: '.app[data-app="adventure"]' },
  { name: "worlds", route: "/projects/worlds/", selector: '.app[data-app="worlds"]' },
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const asked = process.argv.slice(2);
const shots = asked.length ? SHOTS.filter((shot) => asked.includes(shot.name)) : SHOTS;
mkdirSync(OUT, { recursive: true });
// Whoever stops reading, as `| head` does, has read what they wanted: the rest of what is said is let go, and every shot is still taken.
for (const stream of [process.stdout, process.stderr])
  stream.on("error", (error) => {
    if (error.code !== "EPIPE") throw error;
  });

await headlessChrome(async (page) => {
  await page.send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: 900, deviceScaleFactor: 1, mobile: false });
  if (DARK) await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
  for (const shot of shots) {
    const { errorText } = await page.send("Page.navigate", { url: SITE + shot.route });
    if (errorText) throw new Error(`${SITE + shot.route}: ${errorText}: is npm run dev running there? (SITE= if it is elsewhere)`);
    // Long enough for the script to mount the program and for anything that moves to have moved a little.
    await wait(2500);
    const { result } = await page.send("Runtime.evaluate", {
      returnByValue: true,
      expression: `(() => {
        const element = document.querySelector(${JSON.stringify(shot.selector)});
        if (!element) return null;
        element.scrollIntoView({ block: "start" });
        const box = element.getBoundingClientRect();
        return { x: box.left + scrollX, y: box.top + scrollY, width: box.width, height: box.height };
      })()`,
    });
    const box = result.value;
    if (!box) {
      console.warn(`${shot.name}: nothing at ${shot.selector}`);
      continue;
    }
    await wait(500);
    const height = Math.min(box.height, Math.round(box.width * 0.6));
    const { data } = await page.send("Page.captureScreenshot", { format: "jpeg", quality: 80, captureBeyondViewport: true, clip: { x: box.x, y: box.y, width: box.width, height, scale: 800 / box.width } });
    const file = `${shot.name}${DARK ? "-dark" : ""}.jpg`;
    writeFileSync(join(OUT, file), Buffer.from(data, "base64"));
    console.log(`${shot.name}: ${OUT}/${file}`);
  }
});
