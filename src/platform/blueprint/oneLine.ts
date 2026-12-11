/**
 * Words written on several lines, said on one: a space where each line
 * ended, whatever room stood around it. A field of one line holds no line
 * break — a browser given one runs the words on either side of it together
 * — so words of one line are said so wherever they are said, the board as
 * the field.
 */
export function oneLine(words: string): string {
  return words.replace(/\s*[\r\n]\s*/g, " ");
}
