import type { SentencePart } from "./sentenceOf";

/**
 * A sentence as it reads: its words, what each blank holds, and each part in
 * brackets that is said, where one that is not says nothing. Whatever writes
 * a step as words, and whatever holds what a step's sentence says, reads it
 * so, and so alike.
 */
export function sentenceText(parts: readonly SentencePart[]): string {
  return parts.map((part) => ("words" in part ? part.words : "blank" in part ? part.holds : part.said ? sentenceText(part.run) : "")).join("");
}
