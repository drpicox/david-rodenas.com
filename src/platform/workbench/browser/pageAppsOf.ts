import { appsOf } from "../../browser/appsOf";
import { benchOf } from "../../plugin/benchOf";
import { blueprintKitOf } from "../../plugin/blueprintKitOf";
import type { BenchEvent } from "../../plugin/BENCH_EVENTS";
import type { App, Feature } from "../../plugin/Feature";
import { wordsOf } from "../../plugin/wordsOf";
import { mountWorkbench } from "./mountWorkbench";

/**
 * Every program a page can make room for, by the name the markdown calls it:
 * the features' (`appsOf`), and the blueprint's workbench, handed every
 * feature, since a blueprint a page writes can name the nodes of any of them;
 * it opens at another bench where a feature brings one behind a flag that is
 * on, and says a blueprint's parts in other words where one brings those;
 * tells what the reader does at it, to be counted (`told`); and, where the
 * reader asks for the canvas instead of another bench, switches its flag
 * off as their own choice (`choose`). The
 * browser's side of the stills the build draws in the same places
 * (`stillsOf`): a page reached without a load holds no still, so a place no
 * program here fills is left blank.
 */
export function pageAppsOf(
  features: readonly Feature[],
  isOn: (flag: string) => boolean,
  hands: { readonly told?: (what: BenchEvent) => void; readonly choose?: (flag: string, on: boolean) => void } = {},
): Record<string, App> {
  return {
    ...appsOf(features),
    blueprint: mountWorkbench(
      blueprintKitOf(features),
      isOn,
      () => benchOf(features, isOn),
      () => wordsOf(features, isOn),
      hands,
    ),
  };
}
