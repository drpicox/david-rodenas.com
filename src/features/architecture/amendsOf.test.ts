import { describe, expect, it } from "vitest";
import { amendsOf } from "./amendsOf";

// Command lines as ps shows the git that runs a hook: its words joined by spaces, without their quotes.
const GIT = "/Applications/Xcode.app/Contents/Developer/usr/bin/git";

describe("whether a commit amends the last one, from git's command line", () => {
  it("is so when git is asked to amend, however it was started: an alias is spelled out by the git it starts", () => {
    expect(amendsOf(`${GIT} commit --amend --no-edit`)).toBe(true);
    expect(amendsOf(`${GIT} -C /Volumes/Projects/site commit -a --amend -F message.txt`)).toBe(true);
    expect(amendsOf("/Applications/Xcode.app/Contents/Developer/usr/libexec/git-core/git commit --amend --no-edit -q")).toBe(true);
  });

  it("is so when --amend is shortened as git takes it", () => {
    expect(["--am", "--ame", "--amen"].map((word) => amendsOf(`git commit ${word} --no-edit`))).toEqual([true, true, true]);
  });

  it("is not so for a commit made on HEAD, a merge, or a command line that could not be read", () => {
    expect(amendsOf(`${GIT} commit -F message.txt`)).toBe(false);
    expect(amendsOf(`${GIT} commit -a -m Done`)).toBe(false);
    expect(amendsOf(`${GIT} merge --no-ff topic -m merged`)).toBe(false);
    expect(amendsOf("")).toBe(false);
  });

  it("is said by the last of --amend and --no-amend", () => {
    expect(amendsOf("git commit --amend --no-amend -F message.txt")).toBe(false);
    expect(amendsOf("git commit --no-am --amend")).toBe(true);
  });

  it("is not so for a file named after --, which is a path and not an option", () => {
    expect(amendsOf("git commit -F message.txt -- --amend")).toBe(false);
  });

  it("cannot tell an option from a word of a message given with -m, since ps shows the words without their quotes: with -F, the message is in a file", () => {
    expect(amendsOf("git commit -m Say why --amend is read")).toBe(true);
  });
});
