/**
 * Words wrapped to lines of about so many letters, on the lines they were
 * written on, a word longer than a line whole on a line of its own: for a
 * note's words, where what draws them has no stylesheet to wrap them.
 */
export function wrapped(text: string, room: number): string[] {
  return text.split("\n").flatMap((paragraph) =>
    paragraph.split(" ").reduce<string[]>((lines, word) => {
      const last = lines.at(-1);
      if (last !== undefined && `${last} ${word}`.length <= room) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
      return lines;
    }, []),
  );
}
