import { foldedLength, lineNumberDigits, splitLines } from "@culmen/core";

export interface LinedContract {
  startLine?: number;
  markedLines?: readonly number[];
  foldAfter?: number;
}

export const foldLabel = ({ foldAfter }: LinedContract, text: string) => {
  const total = splitLines([{ text }]).length;
  return foldedLength(total, foldAfter) === undefined
    ? {}
    : { foldLabel: `Show all ${total} lines` };
};

export const addLines = <T extends { text: string }>(
  target: HTMLElement,
  { lineNumbers, startLine = 1, markedLines, foldAfter }: LinedContract & { lineNumbers?: boolean },
  parts: readonly T[],
  node: (part: T) => Node | string,
) => {
  if (!lineNumbers && !markedLines?.length && foldAfter === undefined) {
    target.replaceChildren(...parts.map(node));
    return;
  }
  const lines = splitLines(parts);
  if (lineNumbers)
    target.style.setProperty(
      "--culmen-code-block-digits",
      String(lineNumberDigits(startLine, lines.length)),
    );
  target.replaceChildren(
    ...lines.slice(0, foldedLength(lines.length, foldAfter)).map((line, index) => {
      const number = startLine + index;
      const element = document.createElement(markedLines?.includes(number) ? "mark" : "span");
      element.className = "culmen-code-block__line";
      element.dataset["line"] = String(number);
      element.append(...line.map(node));
      return element;
    }),
  );
};
