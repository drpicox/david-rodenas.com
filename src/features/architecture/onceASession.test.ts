import { describe, expect, it } from "vitest";
import { onceASession } from "./onceASession";

describe("a note said to the agent", () => {
  it("is said the first time in a session, and remembered", () => {
    const { say, said } = onceASession(undefined, "s1", "history platform/page/page.ts");
    expect(say).toBe(true);
    expect(said).toEqual({ session: "s1", keys: ["history platform/page/page.ts"] });
  });

  it("is not said again in that session, though another note of the same file is", () => {
    const { said } = onceASession(undefined, "s1", "rules platform/page/page.ts");
    expect(onceASession(said, "s1", "rules platform/page/page.ts").say).toBe(false);
    expect(onceASession(said, "s1", "history platform/page/page.ts").say).toBe(true);
  });

  it("is said again in another session, which remembers only its own", () => {
    const { said } = onceASession(undefined, "s1", "history platform/page/page.ts");
    expect(onceASession(said, "s2", "history platform/page/page.ts")).toEqual({ say: true, said: { session: "s2", keys: ["history platform/page/page.ts"] } });
  });

  it("is always said when there is no session to remember it by, or what was remembered cannot be read", () => {
    expect(onceASession({ session: "", keys: ["history main.ts"] }, undefined, "history main.ts").say).toBe(true);
    expect(onceASession({ session: "s1", keys: "garbled" } as never, "s1", "history main.ts").say).toBe(true);
  });
});
