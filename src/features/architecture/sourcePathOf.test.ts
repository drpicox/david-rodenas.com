import { describe, expect, it } from "vitest";
import { sourcePathOf } from "./sourcePathOf";

const ROOT = "/Volumes/Projects/site";
const asItIs = (path: string) => path;
// The same disk under another name: a home folder's link to where the projects really are.
const throughTheLink = (path: string) => path.replace(/^\/Users\/me\/Projects\//, "/Volumes/Projects/");

describe("the file of the source an edit was to", () => {
  it("is its path inside src/", () => {
    expect(sourcePathOf(ROOT, `${ROOT}/src/platform/workbench/browser/Workbench.ts`, asItIs)).toBe("platform/workbench/browser/Workbench.ts");
  });

  it("is the same file when it was edited through a link to the repository, or the repository was named through one", () => {
    expect(sourcePathOf(ROOT, "/Users/me/Projects/site/src/platform/workbench/browser/Workbench.ts", throughTheLink)).toBe("platform/workbench/browser/Workbench.ts");
    expect(sourcePathOf("/Users/me/Projects/site", `${ROOT}/src/main.ts`, throughTheLink)).toBe("main.ts");
  });

  it("is none for anything the notes are not about: outside src/, a test, a declaration, what is not TypeScript, nothing at all", () => {
    const edited = [`${ROOT}/tools/unrun.mjs`, `${ROOT}/src/main.test.ts`, `${ROOT}/src/vite-env.d.ts`, `${ROOT}/src/styles.css`, `${ROOT}/srcs/main.ts`, "/elsewhere/src/main.ts", ""];
    expect(edited.map((file) => sourcePathOf(ROOT, file, asItIs))).toEqual([null, null, null, null, null, null, null]);
  });
});
