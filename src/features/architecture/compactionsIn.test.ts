import { describe, expect, it } from "vitest";
import { compactionsIn } from "./compactionsIn";

// Lines of a Claude Code transcript, one JSON object each, cut down to what tells them apart.
const said = (text: string) => JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text }] } });
const compacted = (trigger: string) => JSON.stringify({ type: "system", subtype: "compact_boundary", content: "Conversation compacted", compactMetadata: { trigger } });

describe("how many times a conversation was compacted, as its transcript tells", () => {
  it("counts each compaction the transcript records", () => {
    expect(compactionsIn([said("one"), compacted("auto"), said("two"), compacted("manual"), said("three")].join("\n"))).toBe(2);
  });

  it("does not count a line that only quotes one, as a tool's output that read a transcript does", () => {
    expect(compactionsIn([said(`grep found ${compacted("auto")}`), said("then")].join("\n"))).toBe(0);
  });

  it("is none for a conversation never compacted, or no transcript at all", () => {
    expect(compactionsIn(said("one"))).toBe(0);
    expect(compactionsIn("")).toBe(0);
  });
});
