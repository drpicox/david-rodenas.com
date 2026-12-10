import { spawn } from "node:child_process";
import { accessSync, constants, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { constants as os, homedir, tmpdir } from "node:os";
import { delimiter, join } from "node:path";

/** Where a Mac keeps Chrome, and the names Linux knows it by, looked for along the PATH: in the order they are tried. */
const MAC = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", join(homedir(), "Applications/Google Chrome.app/Contents/MacOS/Google Chrome"), "/Applications/Chromium.app/Contents/MacOS/Chromium"];
const LINUX = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];
/** How long Chrome has to start listening, and to go once it is asked to close, before it is given up on. */
const START_MS = 20_000;
const GRACE_MS = 10_000;
/** How a run is stopped: from a terminal, by whatever started it, by a terminal closed. */
const STOPS = ["SIGINT", "SIGTERM", "SIGHUP"];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** A time limit, which does not keep the tool running once all else is done, as a wait would: a Chrome gone at once would otherwise hold it for the whole grace. */
const limit = (ms) => new Promise((resolve) => setTimeout(resolve, ms).unref());

/** Whether Chrome is still there: started, and not yet gone. */
const running = (chrome) => chrome.pid !== undefined && chrome.exitCode === null && chrome.signalCode === null;

function runnable(path) {
  try {
    accessSync(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/** The program to start: CHROME= when it is given, or else the first Chrome found where a Mac or Linux keeps it. */
function programOf() {
  if (process.env.CHROME) return process.env.CHROME;
  const dirs = (process.env.PATH ?? "").split(delimiter).filter(Boolean);
  const places = process.platform === "darwin" ? MAC : LINUX.flatMap((name) => dirs.map((dir) => join(dir, name)));
  const found = places.find(runnable);
  if (!found) throw new Error(`No Chrome was found (${process.platform === "darwin" ? MAC.join(", ") : `${LINUX.join(", ")}, along the PATH`}): name the program with CHROME=`);
  return found;
}

/**
 * Chrome, started with no window on a profile of its own, choosing its own
 * port, so that two runs never meet: the process, a promise of how it
 * ended, kept once it has, and the last of what it said.
 */
function started(program, profile) {
  const args = ["--headless=new", "--disable-features=MacAppCodeSignClone", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--mute-audio", "about:blank"];
  const chrome = spawn(program, args, { stdio: ["ignore", "ignore", "pipe"] });
  let said = "";
  chrome.stderr.on("data", (chunk) => (said = `${said}${chunk}`.slice(-2_000)));
  const ended = new Promise((resolve) => {
    chrome.once("error", (error) => resolve(`could not be started from ${program} (${error.code ?? error.message}): name the program with CHROME=`));
    chrome.once("exit", (code, signal) => resolve(`ended before it answered (${signal ?? `exit ${code}`})`));
  });
  const heard = new Promise((resolve) => chrome.stderr.once("close", resolve));
  /** What it said, once what it said last, which may still be on its way when it ends, has come. */
  const saying = async () => {
    await Promise.race([heard, limit(500)]);
    return said.trim();
  };
  return { chrome, ended, saying };
}

/**
 * Where the browser's own DevTools socket is, from the file Chrome writes
 * into its profile once it listens, with the port it chose; or why there is
 * none: it ended first, or never answered.
 */
async function endpointOf(profile, ended) {
  let gone = null;
  void ended.then((how) => (gone = how));
  const until = Date.now() + START_MS;
  while (!gone && Date.now() < until) {
    try {
      const [port, path] = readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n");
      if (port && path?.startsWith("/devtools/browser/")) return { url: `ws://127.0.0.1:${port}${path}` };
    } catch {
      // Not written yet.
    }
    await wait(50);
  }
  return { why: gone ?? `did not answer in ${START_MS / 1_000} s` };
}

function connected(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    socket.addEventListener("open", () => resolve(socket), { once: true });
    socket.addEventListener("error", () => reject(new Error(`Chrome's DevTools could not be reached at ${url}`)), { once: true });
  });
}

/**
 * The DevTools protocol over the browser's socket: a command answered, or
 * refused with Chrome's reason, and every event heard, with the session of
 * the page it came from. A command still waiting when the socket closes is
 * refused, so nothing waits on a Chrome that has gone.
 */
function protocolOver(socket) {
  let last = 0;
  const waiting = new Map();
  const listeners = new Set();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id === undefined) {
      for (const listener of listeners) listener(message);
      return;
    }
    const reply = waiting.get(message.id);
    if (!reply) return;
    waiting.delete(message.id);
    if (message.error) reply.reject(new Error(`${reply.method}: ${message.error.message}`));
    else reply.resolve(message.result);
  });
  socket.addEventListener("close", () => {
    for (const reply of waiting.values()) reply.reject(new Error(`${reply.method}: Chrome has closed`));
    waiting.clear();
  });
  const send = (method, params = {}, sessionId = undefined) =>
    new Promise((resolve, reject) => {
      if (socket.readyState !== WebSocket.OPEN) return reject(new Error(`${method}: Chrome has closed`));
      last += 1;
      waiting.set(last, { method, resolve, reject });
      socket.send(JSON.stringify({ id: last, method, params, ...(sessionId && { sessionId }) }));
    });
  const on = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return { send, on, close: () => socket.close() };
}

/**
 * The tab Chrome opened, as a page to drive: its commands and its events.
 * It is the tab a reader would be looking at, so it is never hidden, and
 * its timers, its frames and what it watches come into view all run.
 */
async function pageOf(protocol) {
  let tab;
  for (let tries = 0; tries < 100 && !tab; tries += 1) {
    tab = (await protocol.send("Target.getTargets")).targetInfos.find((target) => target.type === "page");
    if (!tab) await wait(50);
  }
  const targetId = tab?.targetId ?? (await protocol.send("Target.createTarget", { url: "about:blank" })).targetId;
  const { sessionId } = await protocol.send("Target.attachToTarget", { targetId, flatten: true });
  return {
    send: (method, params = {}) => protocol.send(method, params, sessionId),
    on: (method, listener) => protocol.on((message) => message.sessionId === sessionId && message.method === method && listener(message.params)),
  };
}

/**
 * Chrome gone the way it should go: asked to close, and given time to; it is
 * killed only if it has not gone by then, and that is said, since on a Mac a
 * Chrome killed may leave a copy of itself behind.
 */
async function ending(chrome, ended, protocol) {
  if (!running(chrome)) return;
  if (protocol) await Promise.race([protocol.send("Browser.close").catch(() => {}), ended]);
  if (await Promise.race([ended.then(() => true), limit(GRACE_MS).then(() => false)])) return;
  const asked = protocol ? "was asked to close and had not gone" : "could not be asked to close, and had not gone by itself";
  process.stderr.write(`Chrome ${asked} ${GRACE_MS / 1_000} s later, so it was killed (pid ${chrome.pid}).\n`);
  chrome.kill("SIGKILL");
  await ended;
}

/**
 * Starts Chrome without a window, hands `use` its page, and closes it once
 * `use` is done, however that went: the one way the tools start Chrome, so
 * that the rule it keeps is kept in one place.
 *
 *   await headlessChrome(async (page) => {
 *     await page.send("Page.navigate", { url });
 *     page.on("Runtime.exceptionThrown", (params) => …);
 *   });
 *
 * On a Mac, every Chrome that is killed leaves a copy of itself in
 * /private/var/folders/…/X/com.google.Chrome.code_sign_clone, which stays
 * until the Mac restarts: 86 of them on 8 December 2026, 205 GB as the disk
 * counted them. Started with --disable-features=MacAppCodeSignClone it makes
 * none, and closed by asking it, over the protocol, it leaves none either.
 * Its profile is a folder of its own, taken away once it has gone, on every
 * path: a start that fails, and a run stopped by a signal, which closes it
 * the same way first. The protocol is spoken over the browser's own socket,
 * with the WebSocket node already has, so nothing is installed for it.
 * CHROME= names the program; otherwise it is looked for where a Mac or Linux
 * keeps it.
 */
export async function headlessChrome(use) {
  const program = programOf();
  const profile = mkdtempSync(join(tmpdir(), "headless-chrome-"));
  const { chrome, ended, saying } = started(program, profile);
  let protocol = null;
  let finished = null;
  const finish = () =>
    (finished ??= ending(chrome, ended, protocol).finally(() => {
      protocol?.close();
      try {
        rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
      } catch (error) {
        process.stderr.write(`Chrome's profile could not be taken away (${error.code ?? error.message}): ${profile}\n`);
      }
    }));
  // Stopped by a signal, the tool ends as one so stopped does, once Chrome is closed.
  const stops = STOPS.map((signal) => [signal, () => void finish().finally(() => process.exit(128 + os.signals[signal]))]);
  for (const [signal, stop] of stops) process.once(signal, stop);
  // A process that ends without a word, as an exception no one caught ends it, can only stop Chrome there and then: and says so.
  const leaving = () => {
    if (!running(chrome)) return;
    process.stderr.write(`The tool ended with Chrome still open, so Chrome was stopped (pid ${chrome.pid}).\n`);
    chrome.kill();
  };
  process.once("exit", leaving);
  try {
    const endpoint = await endpointOf(profile, ended);
    if (!endpoint.url) {
      const said = await saying();
      throw new Error(`Chrome ${endpoint.why}${said ? `, and said:\n${said}` : ""}`);
    }
    protocol = protocolOver(await connected(endpoint.url));
    return await use(await pageOf(protocol));
  } finally {
    await finish();
    for (const [signal, stop] of stops) process.off(signal, stop);
    process.off("exit", leaving);
  }
}
