/**
 * A number as a person reads it off a picture: whole when it is whole, with
 * three figures that matter when it is not, and a real minus sign — and,
 * asked to say which way a change goes, a plus before one that rises, and
 * nothing before nought. Only ever for showing: a blueprint's text keeps its
 * numbers as they were written.
 */
export function numberSaid(value: number, { signed = false }: { readonly signed?: boolean } = {}): string {
  if (!Number.isFinite(value)) return "—";
  const size = Math.abs(value);
  const decimals = Number.isInteger(value) ? 0 : size >= 100 ? 1 : size >= 1 ? 2 : Math.max(0, 2 - Math.floor(Math.log10(size)));
  const written = String(Number(size.toFixed(decimals)));
  if (written === "0") return written;
  return value < 0 ? `−${written}` : signed ? `+${written}` : written;
}
