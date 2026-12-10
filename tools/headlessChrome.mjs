import { execFileSync, spawn } from "node:child_process";
import { accessSync, constants, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { constants as os, homedir, tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { inspect } from "node:util";

/** Where a Mac keeps Chrome, and the names Linux knows it by, looked for along the PATH: in the order they are tried. */
const MAC = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", join(homedir(), "Applications/Google Chrome.app/Contents/MacOS/Google Chrome"), "/Applications/Chromium.app/Contents/MacOS/Chromium"];
const LINUX = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];
/** How long Chrome has to start listening, to answer a command (unless the tool says otherwise), and to go once it is asked to close, before it is given up on. */
const START_MS = 20_000;
const ANSWER_MS = 30_000;
const GRACE_MS = 10_000;
/** How a run is stopped: from a terminal, by whatever started it, by a terminal closed. */
const STOPS = ["SIGINT", "SIGTERM", "SIGHUP"];
/** What a run being stopped is given instead of what it asked for: nothing, ever, so that it goes no further. */
const NEVER = new Promise(() => {});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** A time limit, which does not keep the tool running once all else is done, as a wait would: a Chrome gone at once would otherwise hold it for the whole grace. */
const limit = (ms) => new Promise((resolve) => setTimeout(resolve, ms).unref());
/** A wait with nothing else running, as a process on its way out has to wait. */
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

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

/** Where the browser's own DevTools socket is, from the file Chrome writes into its profile once it listens, with the port it chose: or nowhere yet. */
function endpointIn(profile) {
  try {
    const [port, path] = readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n");
    return port && path?.startsWith("/devtools/browser/") ? `ws://127.0.0.1:${port}${path}` : null;
  } catch {
    // Not written yet.
    return null;
  }
}

/** The socket at a url, once open; or refused, saying why: it could not be reached, or did not open in time. */
function connected(url, ms) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    const timer = setTimeout(() => {
      reject(new Error(`did not open its socket at ${url} in time`));
      socket.close();
    }, ms);
    socket.addEventListener(
      "open",
      () => {
        clearTimeout(timer);
        resolve(socket);
      },
      { once: true },
    );
    socket.addEventListener(
      "error",
      () => {
        clearTimeout(timer);
        reject(new Error(`could not be reached at ${url}`));
      },
      { once: true },
    );
  });
}

/**
 * The DevTools protocol over the browser's socket: a command answered, or
 * refused with Chrome's reason, and every event heard, with the session of
 * the page it came from. A command still waiting when the socket closes is
 * refused, so nothing waits on a Chrome that has gone; and so is one not
 * answered in time, since a page that never answers, or a promise in it that
 * never settles, would otherwise hold the tool, and Chrome with it, for ever.
 */
function protocolOver(socket, answerWithin) {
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
      const id = last;
      const timer = setTimeout(() => {
        waiting.delete(id);
        reject(new Error(`${method}: Chrome did not answer in ${answerWithin / 1_000} s`));
      }, answerWithin).unref();
      const settling = (settle) => (value) => {
        clearTimeout(timer);
        settle(value);
      };
      waiting.set(id, { method, resolve: settling(resolve), reject: settling(reject) });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId && { sessionId }) }));
    });
  const on = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return { send, on, close: () => socket.close() };
}

/**
 * Chrome's DevTools, once Chrome answers: the protocol over the browser's
 * socket; or why there is none — it ended first, it did not answer in time,
 * its socket could not be reached. Never refused, so that the end of a run,
 * however early it comes, can wait on it as the run does.
 */
async function connectionOf(profile, ended, answerWithin) {
  let gone = null;
  void ended.then((how) => (gone = how));
  const until = Date.now() + START_MS;
  while (!gone && Date.now() < until) {
    const url = endpointIn(profile);
    if (url) {
      try {
        return { protocol: protocolOver(await connected(url, until - Date.now()), answerWithin) };
      } catch (error) {
        return { why: error.message };
      }
    }
    await wait(50);
  }
  return { why: gone ?? `did not answer in ${START_MS / 1_000} s` };
}

/**
 * The tab Chrome opened, as a page to drive: its commands and its events.
 * It is the tab a reader would be looking at, so it is never hidden, and
 * its timers, its frames and what it watches come into view all run. A run
 * being stopped goes no further: from then on, nothing is asked of the page,
 * and what was asked before is never answered.
 */
async function pageOf(protocol, stopping) {
  const ask = (method, params, sessionId) =>
    stopping()
      ? NEVER
      : protocol.send(method, params, sessionId).then(
          (result) => (stopping() ? NEVER : result),
          (error) => (stopping() ? NEVER : Promise.reject(error)),
        );
  let tab;
  for (let tries = 0; tries < 100 && !tab; tries += 1) {
    tab = (await ask("Target.getTargets")).targetInfos.find((target) => target.type === "page");
    if (!tab) await wait(50);
  }
  const targetId = tab?.targetId ?? (await ask("Target.createTarget", { url: "about:blank" })).targetId;
  const { sessionId } = await ask("Target.attachToTarget", { targetId, flatten: true });
  return {
    send: (method, params = {}) => ask(method, params, sessionId),
    on: (method, listener) => protocol.on((message) => message.sessionId === sessionId && message.method === method && listener(message.params)),
  };
}

/**
 * Chrome gone the way it should go: asked to close, over the protocol, and
 * given time to. A Chrome still starting is waited for, so that it can be
 * asked too. One that cannot be asked, since it never answered, is told to
 * stop with SIGTERM, which Chrome takes as a request to quit; and one that
 * has not gone by the end of the grace is killed. Both are said, since on a
 * Mac a Chrome killed may leave a copy of itself behind.
 */
async function ending(chrome, ended, connecting) {
  if (!running(chrome)) return;
  const { protocol } = await Promise.race([connecting, ended.then(() => ({}))]);
  if (!running(chrome)) return;
  if (protocol) void protocol.send("Browser.close").catch(() => {});
  else {
    process.stderr.write(`Chrome could not be asked to close, so it was told to stop with SIGTERM (pid ${chrome.pid}).\n`);
    chrome.kill("SIGTERM");
  }
  if (await Promise.race([ended.then(() => true), limit(GRACE_MS).then(() => false)])) return;
  process.stderr.write(`Chrome ${protocol ? "was asked to close" : "was told to stop"}, and had not gone ${GRACE_MS / 1_000} s later, so it was killed (pid ${chrome.pid}).\n`);
  chrome.kill("SIGKILL");
  await ended;
}

/** A profile taken away, or, if it cannot be, where it was left said. */
function removed(profile) {
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  } catch (error) {
    process.stderr.write(`Chrome's profile could not be taken away (${error.code ?? error.message}): ${profile}\n`);
  }
}

/** Whether a process has ended: gone, or ended and not yet waited for, which a process on its way out can no longer do. */
function hasEnded(pid) {
  try {
    return execFileSync("ps", ["-o", "stat=", "-p", String(pid)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
      .trim()
      .startsWith("Z");
  } catch {
    // No such process, or no ps to ask: nothing more can be known.
    return true;
  }
}

/**
 * What can still be done for a Chrome left open by a process that ends
 * without closing it — `process.exit()` called while it is open — with
 * nothing but what runs at once: it can no longer be asked, so it is told to
 * stop, waited for, and killed only if it has not gone by the end of the
 * grace; and its profile is taken away. All of it said.
 */
function leftOpen(chrome, profile) {
  if (running(chrome)) {
    chrome.kill("SIGTERM");
    const until = Date.now() + GRACE_MS;
    while (!hasEnded(chrome.pid) && Date.now() < until) pause(50);
    const killed = !hasEnded(chrome.pid) && chrome.kill("SIGKILL");
    process.stderr.write(`The tool ended with Chrome still open, so Chrome was told to stop with SIGTERM${killed ? `, and, not gone ${GRACE_MS / 1_000} s later, killed` : ""} (pid ${chrome.pid}).\n`);
  }
  removed(profile);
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
 * path. A run stopped by a signal, or by an error no one caught, goes no
 * further: Chrome is closed the same way, waited for if it is still
 * starting, and the run then ends as one so stopped ends; the first reason
 * to end is the one it ends for. Only a process ended by `process.exit()`
 * with Chrome open can no longer ask it, and tells it to stop instead. A
 * command Chrome does not answer within `answerWithin` ms, half a minute
 * unless the tool says otherwise, is refused. The protocol is spoken over
 * the browser's own socket, with the WebSocket node already has, so nothing
 * is installed for it. CHROME= names the program; otherwise it is looked for
 * where a Mac or Linux keeps it.
 */
export async function headlessChrome(use, { answerWithin = ANSWER_MS } = {}) {
  const program = programOf();
  const profile = mkdtempSync(join(tmpdir(), "headless-chrome-"));
  const { chrome, ended, saying } = started(program, profile);
  const connecting = connectionOf(profile, ended, answerWithin);
  let stopping = false;
  let finished = null;
  // What Chrome says is let go once it has gone: a helper of its own, its crash handler, has been seen to outlive it by minutes holding the pipe, which would hold the tool open with it.
  const finish = () =>
    (finished ??= ending(chrome, ended, connecting)
      .then(() => connecting)
      .then(({ protocol }) => protocol?.close())
      .finally(() => {
        chrome.stderr.destroy();
        removed(profile);
      }));
  const stop = (code, said = "") => {
    if (stopping) return;
    stopping = true;
    if (said) process.stderr.write(said);
    void finish().finally(() => process.exit(code));
  };
  const failed = (error) => stop(1, `${inspect(error)}\n`);
  const handlers = [...STOPS.map((signal) => [signal, () => stop(128 + os.signals[signal])]), ["uncaughtException", failed], ["unhandledRejection", failed], ["exit", () => leftOpen(chrome, profile)]];
  for (const [event, handler] of handlers) process.on(event, handler);
  try {
    const { protocol, why } = await connecting;
    if (!protocol) {
      const said = await saying();
      throw new Error(`Chrome ${why}${said ? `, and said:\n${said}` : ""}`);
    }
    return await use(await pageOf(protocol, () => stopping));
  } finally {
    await finish();
    for (const [event, handler] of handlers) process.off(event, handler);
  }
}
