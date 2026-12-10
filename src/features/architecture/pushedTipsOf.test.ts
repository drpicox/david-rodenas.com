import { describe, expect, it } from "vitest";
import { pushedTipsOf } from "./pushedTipsOf";

const MAIN = "9d50e2a826b8b2d735d359a47223eab0ef2d642c";
const OTHER = "1ac016b45c7f78685bb1ac1e62009c875138e6c5";
const NONE = "0".repeat(40);

describe("the commits a push sends, from the lines git hands the hook before a push", () => {
  it("are the commit each ref is pushed at", () => {
    expect(pushedTipsOf(`refs/heads/main ${MAIN} refs/heads/main ${OTHER}\nrefs/heads/trial ${OTHER} refs/heads/trial ${NONE}\n`)).toEqual([MAIN, OTHER]);
  });

  it("are none for a ref being deleted, which sends nothing", () => {
    expect(pushedTipsOf(`(delete) ${NONE} refs/heads/trial ${OTHER}\n`)).toEqual([]);
  });

  it("name a commit pushed to two refs once", () => {
    expect(pushedTipsOf(`HEAD ${MAIN} refs/heads/x ${NONE}\nHEAD ${MAIN} refs/heads/y ${NONE}\n`)).toEqual([MAIN]);
  });

  it("are none, when nothing is pushed", () => {
    expect(pushedTipsOf("")).toEqual([]);
  });
});
