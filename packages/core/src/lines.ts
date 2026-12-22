export const splitLines = <T extends { text: string }>(parts: readonly T[]): T[][] => {
  const lines: T[][] = [];
  let open = false;
  for (const part of parts)
    for (const text of part.text.split(/(?<=\n)/)) {
      if (text === "") continue;
      if (!open) lines.push([]);
      lines.at(-1)!.push({ ...part, text });
      open = !text.endsWith("\n");
    }
  return lines;
};

export const foldedLength = (total: number, foldAfter: number | undefined): number | undefined =>
  foldAfter !== undefined && foldAfter >= 1 && total > foldAfter
    ? Math.floor(foldAfter)
    : undefined;

export const lineNumberDigits = (start: number, total: number): number =>
  String(start + Math.max(total - 1, 0)).length;
