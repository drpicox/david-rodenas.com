import { describe, expect, it } from "vitest";
import { pushedToMainOf } from "./pushedToMainOf";

const PUSH = "git push origin HEAD:main";
/** What git says after a push, as the shell hands it back: where to, then a line for each ref it moved, or did not. */
const said = (...lines: string[]) => ["To https://github.com/drpicox/david-rodenas.com.git", ...lines].join("\n");

describe("the commit a push sent to main, from what git said", () => {
  it("is the one git says it moved main to", () => {
    expect(pushedToMainOf(PUSH, said("   27adc52..384e269  HEAD -> main"))).toBe("384e269");
  });

  it("is so however main was named or moved: the branch it tracks, the ref named whole, a push forced over it", () => {
    expect(pushedToMainOf("git push", said("   27adc52..384e269  main -> main"))).toBe("384e269");
    expect(pushedToMainOf(PUSH, said(" + 27adc52...384e269 HEAD -> refs/heads/main (forced update)"))).toBe("384e269");
    expect(pushedToMainOf("git -C /work/site push origin HEAD:main", said("   27adc52..384e269ab  HEAD -> main"))).toBe("384e269ab");
  });

  it("is found among whatever else the command said: a rebase before it, the check before a push, another branch pushed beside it", () => {
    const command = `git fetch origin && git rebase origin/main && ${PUSH}`;
    const output = ["Successfully rebased and updated refs/heads/track-h.", "Commit 384e269 is green, checked in place in 29 s.", said("   aaaaaaa..bbbbbbb  HEAD -> track-h", "   27adc52..384e269  HEAD -> main")].join("\n");
    expect(pushedToMainOf(command, output)).toBe("384e269");
  });

  it("is none when nothing was sent to main: the push refused, nothing new, another branch, a branch only named like it, or main fetched", () => {
    expect(pushedToMainOf(PUSH, said(" ! [rejected]        HEAD -> main (fetch first)", "error: failed to push some refs to 'https://github.com/drpicox/david-rodenas.com.git'"))).toBeNull();
    expect(pushedToMainOf(PUSH, "Everything up-to-date")).toBeNull();
    expect(pushedToMainOf("git push origin HEAD:track-h", said("   27adc52..384e269  HEAD -> track-h"))).toBeNull();
    expect(pushedToMainOf(PUSH, said("   27adc52..384e269  HEAD -> maintenance"))).toBeNull();
    expect(pushedToMainOf("git fetch origin", "From https://github.com/drpicox/david-rodenas.com\n   27adc52..384e269  main       -> origin/main")).toBeNull();
  });

  it("is none when the push was only tried, which says the same and sends nothing", () => {
    expect(pushedToMainOf("git push --dry-run origin HEAD:main", said("   27adc52..384e269  HEAD -> main"))).toBeNull();
    expect(pushedToMainOf("git push -n origin HEAD:main", said("   27adc52..384e269  HEAD -> main"))).toBeNull();
    expect(pushedToMainOf("git push --no-verify origin HEAD:main", said("   27adc52..384e269  HEAD -> main"))).toBe("384e269");
  });
});
