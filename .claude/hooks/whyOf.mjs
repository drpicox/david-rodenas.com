/** Why something could not be done, in the words of what refused: git says it after the command it failed, and a stack's frames never do. */
export const whyOf = (error) =>
  (error instanceof Error ? error.message : String(error))
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("at "))
    .slice(0, 4)
    .join("\n");
