import { describe, expect, it } from "vitest";
import { onceToEachAgent } from "./onceToEachAgent";

const PAGE = "history platform/page/page.ts";
// The session's main agent, which the hook is given no id for, and a subagent of the same session, which is.
const MAIN = { session: "s1", compactions: 0 };
const SUBAGENT = { session: "s1", agent: "a8cdc366e8d600fc2", compactions: 0 };

describe("a note said to an agent", () => {
  it("is said the first time the agent hears it, and remembered", () => {
    const { say, said } = onceToEachAgent(undefined, MAIN, PAGE);
    expect(say).toBe(true);
    expect(onceToEachAgent(said, MAIN, PAGE).say).toBe(false);
  });

  it("is not said again to that agent, though another note of the same file is", () => {
    const { said } = onceToEachAgent(undefined, MAIN, "rules platform/page/page.ts");
    expect(onceToEachAgent(said, MAIN, "rules platform/page/page.ts").say).toBe(false);
    expect(onceToEachAgent(said, MAIN, PAGE).say).toBe(true);
  });

  it("is said to another agent of the same session, which never heard it, and each one's hearing is kept beside the other's", () => {
    const toMain = onceToEachAgent(undefined, MAIN, PAGE).said;
    const toSubagent = onceToEachAgent(toMain, SUBAGENT, PAGE);
    expect(toSubagent.say).toBe(true);
    expect(onceToEachAgent(toSubagent.said, MAIN, PAGE).say).toBe(false);
    expect(onceToEachAgent(toSubagent.said, SUBAGENT, PAGE).say).toBe(false);
  });

  it("is said again to an agent whose conversation was compacted since: what it was told went with it", () => {
    const { said } = onceToEachAgent(undefined, MAIN, PAGE);
    const compacted = onceToEachAgent(said, { ...MAIN, compactions: 1 }, PAGE);
    expect(compacted.say).toBe(true);
    expect(onceToEachAgent(compacted.said, { ...MAIN, compactions: 1 }, PAGE).say).toBe(false);
  });

  it("is said again in another session, which remembers only its own", () => {
    const { said } = onceToEachAgent(undefined, MAIN, PAGE);
    const another = onceToEachAgent(said, { ...MAIN, session: "s2" }, PAGE);
    expect(another.say).toBe(true);
    expect(another.said.session).toBe("s2");
    expect(onceToEachAgent(another.said, MAIN, PAGE).say).toBe(true);
  });

  it("is always said when there is no session to remember it by, or what was remembered cannot be read", () => {
    const { said } = onceToEachAgent(undefined, MAIN, PAGE);
    expect(onceToEachAgent(said, { compactions: 0 }, PAGE).say).toBe(true);
    expect(onceToEachAgent({ session: "s1", keys: [PAGE] } as never, MAIN, PAGE).say).toBe(true);
    expect(onceToEachAgent({ session: "s1", agents: { main: { keys: "garbled", compactions: 0 } } } as never, MAIN, PAGE).say).toBe(true);
  });
});
