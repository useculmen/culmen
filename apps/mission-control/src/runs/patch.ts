import type { TextChange } from "@culmen/core/engines/runs";

const linesOf = (text: string) => (text === "" ? [] : text.replace(/\n$/, "").split("\n"));

const rangeOf = ({ length }: readonly string[]) => `${length === 0 ? 0 : 1},${length}`;

const sameLines = (a: readonly string[], b: readonly string[]) => {
  const end = a.findIndex((line, at) => line !== b[at]);
  return end === -1 ? a.length : end;
};

export const patchOf = ({ oldText = "", newText }: TextChange) => {
  const before = linesOf(oldText);
  const after = linesOf(newText);
  const start = sameLines(before, after);
  const end = sameLines(before.slice(start).toReversed(), after.slice(start).toReversed());
  const rows = [
    ...before.slice(0, start).map((line) => ` ${line}`),
    ...before.slice(start, before.length - end).map((line) => `-${line}`),
    ...after.slice(start, after.length - end).map((line) => `+${line}`),
    ...before.slice(before.length - end).map((line) => ` ${line}`),
  ];
  return `@@ -${rangeOf(before)} +${rangeOf(after)} @@\n${rows.join("\n")}\n`;
};
