import { describe, expect, it } from "vitest";
import { resolvedImport } from "./resolvedImport";

const KNOWN = new Set(["platform/page/page.ts", "platform/shell/index.ts", "features/theme/Theme.ts"]);

describe("the file a relative import names", () => {
  it("is the file itself, with or without its .ts, from wherever the import is written", () => {
    expect(resolvedImport("features/theme/Theme.test.ts", "./Theme", KNOWN)).toBe("features/theme/Theme.ts");
    expect(resolvedImport("platform/shell/shell.ts", "../page/page.ts", KNOWN)).toBe("platform/page/page.ts");
  });

  it("is a folder's index, for an import that names the folder", () => {
    expect(resolvedImport("main.ts", "./platform/shell", KNOWN)).toBe("platform/shell/index.ts");
  });

  it("is nothing for what is not source: a package, a stylesheet, a virtual module, a file that is not there", () => {
    expect(["typescript", "./styles.css", "virtual:site", "./platform/page/gone"].map((specifier) => resolvedImport("main.ts", specifier, KNOWN))).toEqual([undefined, undefined, undefined, undefined]);
  });
});
