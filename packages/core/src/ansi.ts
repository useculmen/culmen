export const ansiColors = [
  "black",
  "red",
  "green",
  "yellow",
  "blue",
  "magenta",
  "cyan",
  "white",
] as const;

export type AnsiColor = (typeof ansiColors)[number];

export interface AnsiSegment {
  text: string;
  color?: AnsiColor;
  bold?: boolean;
  dim?: boolean;
}

const sequence = new RegExp(`${String.fromCharCode(27)}\\[([0-9;?]*)([A-Za-z])`, "g");

export const withoutAnsi = (text: string): string =>
  text.includes("\u001B") ? text.replaceAll(sequence, "") : text;

export function parseAnsi(text: string): AnsiSegment[] {
  const segments: AnsiSegment[] = [];
  let color: AnsiColor | undefined;
  let bold = false;
  let dim = false;
  const push = (value: string) => {
    if (value === "") return;
    segments.push({
      text: value,
      ...(color && { color }),
      ...(bold && { bold }),
      ...(dim && { dim }),
    });
  };
  let index = 0;
  for (const match of text.matchAll(sequence)) {
    push(text.slice(index, match.index));
    index = match.index + match[0].length;
    if (match[2] !== "m") continue;
    const codes = (match[1] || "0").split(";").map(Number);
    for (let position = 0; position < codes.length; position++) {
      const code = codes[position]!;
      if (code === 0) {
        color = undefined;
        bold = false;
        dim = false;
      } else if (code === 1) bold = true;
      else if (code === 2) dim = true;
      else if (code === 22) {
        bold = false;
        dim = false;
      } else if (code === 38 || code === 48) position += codes[position + 1] === 5 ? 2 : 4;
      else if (code === 39) color = undefined;
      else if (code >= 30 && code <= 37) color = ansiColors[code - 30];
      else if (code >= 90 && code <= 97) color = ansiColors[code - 90];
    }
  }
  push(text.slice(index));
  return segments;
}
