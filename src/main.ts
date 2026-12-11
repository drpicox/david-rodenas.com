import "./styles.css";
import { allFeatures } from "./features/allFeatures";
import { eventName } from "./platform/analytics/eventName";
import { BrowserFlags } from "./platform/flags/browser/BrowserFlags";
import { countEvent } from "./platform/browser/countEvent";
import { modelContextHere } from "./platform/browser/modelContextHere";
import { mountApps } from "./platform/browser/mountApps";
import { mountNavigation } from "./platform/page/browser/mountNavigation";
import { mountSlides } from "./platform/browser/mountSlides";
import { mountTerminal, type Terminal } from "./platform/shell/browser/mountTerminal";
import { offerTools } from "./platform/browser/offerTools";
import { pageAppsOf } from "./platform/workbench/browser/pageAppsOf";
import { siteTools } from "./platform/agent/siteTools";
import { siteInBrowser } from "./platform/browser/siteInBrowser";
import { flagsCommand } from "./platform/flags/flagsCommand";
import { enterTrials } from "./platform/flags/enterTrials";
import { chooseFlag } from "./platform/flags/browser/chooseFlag";
import { flagsInAddress } from "./platform/flags/flagsInAddress";
import { benchEventNamesOf } from "./platform/plugin/benchEventNamesOf";
import { commandsOf } from "./platform/plugin/commandsOf";
import { toolsOf } from "./platform/plugin/toolsOf";
import { siteCommands } from "./platform/shell/commands/siteCommands";

/**
 * The composition root, and the only file allowed to know that there is more
 * than one feature. Everything here is an improvement on a page that already
 * works: the words arrived in the HTML, and this collects what the features
 * brought, wires the prompt to the shell, and starts them.
 */
function mount(): void {
  // The trials: what a link asks for is kept, and the command switches the rest.
  const flags = allFeatures.flatMap((feature) => feature.flags ?? []);
  const flagStore = new BrowserFlags();
  for (const [name, on] of Object.entries(flagsInAddress(flags, window.location.search))) flagStore.set(name, on);

  // A reader in a trial is counted once a visit under the side they are on, and so is what they open from the home.
  const trials = enterTrials(flags, flagStore, Math.random);
  const sideOf = (trial: { name: string; on: boolean }) => `${trial.name}-${trial.on ? "on" : "off"}`;
  for (const trial of trials) countEvent(eventName("trial", sideOf(trial)));
  document.addEventListener(
    "click",
    (event) => {
      const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>("main a[href]");
      if (!anchor || window.location.pathname !== "/" || trials.length === 0) return;
      const href = anchor.host === window.location.host ? anchor.pathname : anchor.href;
      for (const trial of trials) countEvent(eventName(sideOf(trial), "open", href));
    },
    { capture: true },
  );

  const commands = [...siteCommands, ...commandsOf(allFeatures), flagsCommand(flags, flagStore)];
  // What a reader does at a blueprint's bench is counted by what it is alone, and again under the side of each trial of a bench they are in.
  const benchEventNames = benchEventNamesOf(allFeatures, trials);
  const told = (what: string) => {
    for (const name of benchEventNames(what)) countEvent(name);
  };
  // The programs the pages make room for, the blueprint's workbench among them, handed every feature, since a blueprint a page writes can name the nodes of any;
  // it opens at the workbench, unless a feature brings another bench behind a flag that is on, which a reader who asks for the canvas instead switches off for good,
  // and out of the address that switched it on, which would switch it on again at the next load.
  const apps = pageAppsOf(allFeatures, (name) => flagStore.isOn(name), { told, choose: (name, on) => chooseFlag(flagStore, name, on) });

  const here = (path: string) => (path.endsWith("/") ? path : `${path}/`);
  const route = here(window.location.pathname);
  const page = siteInBrowser.at(route);

  // A page change swaps <main>: the programs on the old one stop, the ones on the new one start.
  let stopApps = mountApps(apps, { site: siteInBrowser });
  let stopSlides = mountSlides(document);
  let terminal: Terminal | null = null;
  const goTo = mountNavigation(siteInBrowser, (arrived, kept) => {
    stopApps();
    stopApps = mountApps(apps, { site: siteInBrowser });
    stopSlides();
    stopSlides = mountSlides(document);
    for (const feature of allFeatures) feature.arrive?.(arrived);
    // A move the shell made itself is not news to the shell; a link's is.
    if (!kept) terminal?.moveTo(arrived.route);
  });

  // clear takes the page off the paper too, and the programs on it stop with it.
  const clearPage = () => {
    stopApps();
    stopApps = () => {};
    stopSlides();
    stopSlides = () => {};
    document.querySelector("main")?.replaceChildren();
  };
  // What is run at the prompt is counted by the command's name alone: what follows it is whatever the reader typed, and stays theirs.
  const heard = (word: string) => countEvent(eventName("command", commands.some((command) => command.name === word) ? word : "unknown"));
  terminal = mountTerminal(siteInBrowser, page ? route : "/", { moveTo: (route) => goTo(route, { keep: true }), clearPage, commands, heard });

  // A feature that has something to say about the page it started on says it now.
  if (page) for (const feature of allFeatures) feature.arrive?.(page);
  const prompt = { run: (line: string) => void terminal?.run(line) };
  for (const feature of allFeatures) feature.install?.(prompt, { site: siteInBrowser });

  // An agent in the reader's browser is offered what the reader is: the site to read, the programs, and the prompt.
  const tools = [...siteTools, ...toolsOf(allFeatures)];
  const read = (path: string) => fetch(path).then((response) => (response.ok ? response.text() : Promise.reject(new Error(`${path}: ${response.status}`))));
  offerTools(modelContextHere(), { tools, site: siteInBrowser, origin: window.location.origin, read, goTo: (route) => goTo(route), run: (line) => terminal?.run(line) ?? [] });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mount);
} else {
  mount();
}
