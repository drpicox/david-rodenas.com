/** Words of a sentence, said as they are written. */
interface Words {
  readonly words: string;
}

/** Where an input of the step fills the sentence: its name, and what it holds, said; nothing, where it holds nothing. */
interface Blank {
  readonly blank: string;
  readonly holds: string;
}

/** A part of a sentence in brackets, said only where every input it names holds something, and kept unsaid otherwise, for a bench to offer what it would ask. */
interface Run {
  readonly run: readonly (Words | Blank)[];
  readonly said: boolean;
}

/** A piece of a kind's sentence: words, a blank an input fills, or a part said only where its input holds something. */
export type SentencePart = Words | Blank | Run;

/** A part in brackets, with no bracket inside it: what splits it out is kept, as every other piece split. */
const RUN = /\[([^[\]]*)\]/;
/** An input named in braces, by the name a blueprint's text gives it. */
const BLANK = /\{([A-Za-z0-9-]+)\}/;

/** Words and blanks, as they are written, with no empty words between two blanks. */
const piecesOf = (text: string, holds: Readonly<Record<string, string>>): (Words | Blank)[] =>
  text.split(BLANK).flatMap((piece, at): (Words | Blank)[] => (at % 2 === 1 ? [{ blank: piece, holds: holds[piece] ?? "" }] : piece === "" ? [] : [{ words: piece }]));

/**
 * A kind of step said as a sentence, each blank filled with what the input
 * it names holds, said as plainly as a reader reads it: whole, the name of a
 * choice, 2015. Handed only words, it imports nothing, so that whatever says
 * a step can use it without needing what a step is. A part in brackets is
 * said only where what it names holds something — a filter's value, where
 * its test asks for one — and a blank outside them stands even empty, since
 * what a step has to be given is never left unsaid. Braces round what could
 * be no input's name, words with a space between them, and a bracket that
 * closes nothing, are words, as written, for the test of the site's
 * sentences to find left over. Told no inputs, it cannot tell a name a kind
 * has not from one it has: that is a blank holding nothing, which the test
 * beside the features finds.
 */
export function sentenceOf(template: string, holds: Readonly<Record<string, string>>): SentencePart[] {
  return template.split(RUN).flatMap((piece, at): SentencePart[] => {
    if (at % 2 === 0) return piecesOf(piece, holds);
    const run = piecesOf(piece, holds);
    return [{ run, said: run.every((part) => !("blank" in part) || part.holds.trim() !== "") }];
  });
}
