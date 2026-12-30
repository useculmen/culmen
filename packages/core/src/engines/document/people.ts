import type { Node } from "prosemirror-model";
import { Decoration } from "prosemirror-view";
import type { DocumentPerson } from "./contract.ts";
import type { DocumentPart, DocumentText } from "./format.ts";

interface Letter {
  text: string;
  start: number;
  end: number;
  edge?: "block" | "break";
}

const breakMark = /(?:[ \t*_~`]|\]\([^)\n]*\))*(?:<br\s*\/?>|\\?\n)/iy;

const isSpace = (text: string) => /\s/.test(text);

const lettersOf = ({ node, at }: DocumentPart): Letter[] => {
  const letters: Letter[] = [];
  const read = (child: Node, start: number) => {
    if (child.isText)
      for (const [index, text] of child.text!.split("").entries())
        letters.push({ text, start: start + index, end: start + index + 1 });
    else if (child.type.name === "break")
      letters.push({ text: "\n", start, end: start + 1, edge: "break" });
    else if (child.isTextblock && start !== at)
      letters.push({
        text: child.type.name.startsWith("table") ? "|" : "\n",
        start,
        end: start + 1,
        edge: "block",
      });
    return true;
  };
  read(node, at);
  node.descendants((child, offset) => read(child, at + 1 + offset));
  return letters;
};

const readParts = new WeakMap<DocumentPart, (Letter & { offset: number })[]>();

const matched = (part: DocumentPart, source: string) => {
  const known = readParts.get(part);
  if (known) return known;
  const found = lettersOf(part);
  const isAtEnd = (index: number): boolean => {
    const next = found[index + 1];
    return !next || Boolean(next.edge) || (isSpace(next.text) && isAtEnd(index + 1));
  };
  let read = part.from;
  let isAtStart = false;
  const letters = found.map((letter, index) => {
    const mayBeUnwritten = !letter.edge && isSpace(letter.text) && (isAtStart || isAtEnd(index));
    const isUnwritten = mayBeUnwritten && !/[ \t]/.test(source[read] ?? "");
    isAtStart = Boolean(letter.edge) || (isAtStart && isUnwritten);
    if (letter.edge === "break") {
      breakMark.lastIndex = read;
      if (breakMark.test(source)) read = Math.min(breakMark.lastIndex, part.to);
    }
    if (letter.edge === "break" || isUnwritten) return { ...letter, offset: read };
    let at = read;
    const isSame = (written: string) =>
      written === letter.text || (isSpace(letter.text) && isSpace(written));
    while (at < part.to && !isSame(source[at]!)) at += 1;
    if (at < part.to) read = at + 1;
    return { ...letter, offset: read };
  });
  readParts.set(part, letters);
  return letters;
};

export const offsetAt = ({ source, parts }: DocumentText, position: number): number => {
  const part = parts.findLast(({ at }) => at <= position) ?? parts[0];
  if (!part) return source.length;
  if (position >= part.at + part.node.nodeSize) return part.to;
  return matched(part, source).findLast(({ end }) => end <= position)?.offset ?? part.from;
};

export const positionAt = ({ source, parts }: DocumentText, offset: number): number => {
  const part = parts.findLast(({ from }) => from <= offset) ?? parts[0];
  if (!part) return 1;
  return matched(part, source).findLast((letter) => letter.offset <= offset)?.end ?? part.at + 1;
};

const hueName = "--culmen-document-editor-person";

const keepInside = (label: HTMLElement) => {
  const field = label.closest(".culmen-document-editor__field")?.getBoundingClientRect();
  if (!field) return;
  const { left, right } = label.getBoundingClientRect();
  const shift = Math.max(Math.min(0, field.right - right), field.left - left);
  if (shift) label.style.translate = `${shift}px`;
};

const caretOf = ({ name, hue }: DocumentPerson) => {
  const caret = document.createElement("span");
  const label = document.createElement("span");
  caret.className = "culmen-document-editor__person";
  caret.style.setProperty(hueName, hue);
  caret.setAttribute("aria-hidden", "true");
  label.className = "culmen-document-editor__person-name";
  label.dir = "auto";
  label.textContent = name;
  caret.append(label);
  queueMicrotask(() => keepInside(label));
  return caret;
};

export const drawPeople = (
  doc: Node,
  text: DocumentText,
  people: readonly DocumentPerson[],
): Decoration[] => {
  const end = doc.content.size;
  return people.flatMap((person) => {
    const [anchor, head] = [person.anchor, person.head].map((offset) =>
      Math.min(positionAt(text, offset), end),
    ) as [number, number];
    return [
      Decoration.widget(head, () => caretOf(person), {
        side: 1,
        marks: [],
        ignoreSelection: true,
        key: `${person.key}:${person.name}:${person.spot}`,
      }),
      ...(anchor === head
        ? []
        : [
            Decoration.inline(Math.min(anchor, head), Math.max(anchor, head), {
              class: "culmen-document-editor__person-selection",
              style: `${hueName}: ${person.hue}`,
            }),
          ]),
    ];
  });
};
