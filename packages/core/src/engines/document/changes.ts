import type { Node } from "prosemirror-model";
import { wordEdits } from "../../diff-words.ts";
import type { DocumentChange } from "./contract.ts";
import type { DocumentText } from "./format.ts";
import { documentSchema as schema } from "./schema.ts";

export interface PlacedChange {
  id: string;
  from: number;
  to: number;
  nodes: readonly Node[];
}

export type ChangeMark =
  | { kind: "removed"; from: number; to: number; isBlock: boolean }
  | { kind: "added"; at: number; nodes: readonly Node[]; isBlock: boolean };

const isEmptyDocument = (doc: Node) =>
  doc.children.every((node) => node.type === schema.nodes.paragraph && node.childCount === 0);

export const placeChange = (
  doc: Node,
  { source, parts }: DocumentText,
  change: DocumentChange,
  read: (source: string) => readonly Node[],
): PlacedChange | null => {
  const { id } = change;
  const before = change.before.replaceAll("\r\n", "\n");
  const after = change.after.replaceAll("\r\n", "\n");
  if (before === "")
    return isEmptyDocument(doc) ? { id, from: 0, to: doc.content.size, nodes: read(after) } : null;
  const start = source.indexOf(before);
  if (start === -1 || source.indexOf(before, start + 1) !== -1) return null;
  const end = start + before.length;
  const touched = parts.filter((part) => part.from < end && part.to > start);
  const first = touched[0];
  const last = touched.at(-1);
  if (!first || !last) return null;
  const nodes = read(
    source.slice(first.from, Math.max(start, first.from)) + after + source.slice(end, last.to),
  );
  const old = touched.map(({ node }) => node);
  let head = 0;
  while (head < old.length && head < nodes.length && old[head]!.eq(nodes[head]!)) head += 1;
  let tail = 0;
  while (
    tail < old.length - head &&
    tail < nodes.length - head &&
    old.at(-1 - tail)!.eq(nodes.at(-1 - tail)!)
  )
    tail += 1;
  const left = touched.slice(head, touched.length - tail);
  const from =
    left[0]?.at ?? (head > 0 ? touched[head - 1]!.at + old[head - 1]!.nodeSize : first.at);
  const lastLeft = left.at(-1);
  return {
    id,
    from,
    to: lastLeft ? lastLeft.at + lastLeft.node.nodeSize : from,
    nodes: nodes.slice(head, nodes.length - tail),
  };
};

const textOf = (node: Node) => node.textBetween(0, node.content.size, "", "\uFFFC");

const hasSameWords = (old: Node, next: Node) => {
  const length = Math.max(old.content.size, next.content.size);
  const changed = wordEdits(textOf(old), textOf(next)).reduce(
    (sum, edit) => sum + Math.max(edit.old[1] - edit.old[0], edit.new[1] - edit.new[0]),
    0,
  );
  return changed <= length * 0.7;
};

const textMarks = (old: Node, next: Node, at: number): ChangeMark[] => {
  const start = at + 1;
  const edits = wordEdits(textOf(old), textOf(next));
  const replaced = (from: readonly [number, number], to: readonly [number, number]) =>
    [
      ...(from[1] > from[0]
        ? [{ kind: "removed", from: start + from[0], to: start + from[1], isBlock: false } as const]
        : []),
      ...(to[1] > to[0]
        ? [
            {
              kind: "added",
              at: start + from[1],
              nodes: next.slice(to[0], to[1]).content.content,
              isBlock: false,
            } as const,
          ]
        : []),
    ] satisfies ChangeMark[];
  const ends = [
    ...edits,
    {
      old: [old.content.size, old.content.size] as const,
      new: [next.content.size, next.content.size] as const,
    },
  ];
  let from = [0, 0] as readonly [number, number];
  return ends.flatMap((edit) => {
    const keptOld = [from[0], edit.old[0]] as const;
    const keptNew = [from[1], edit.new[0]] as const;
    from = [edit.old[1], edit.new[1]];
    const isKept = old.slice(...keptOld).content.eq(next.slice(...keptNew).content);
    return [...(isKept ? [] : replaced(keptOld, keptNew)), ...replaced(edit.old, edit.new)];
  });
};

const mostNodes = 300;

const equalPairs = (old: readonly Node[], next: readonly Node[]) => {
  if (old.length > mostNodes || next.length > mostNodes) return [];
  const width = next.length + 1;
  const best = new Uint16Array((old.length + 1) * width);
  for (let i = old.length - 1; i >= 0; i--)
    for (let j = next.length - 1; j >= 0; j--)
      best[i * width + j] = old[i]!.eq(next[j]!)
        ? best[(i + 1) * width + j + 1]! + 1
        : Math.max(best[(i + 1) * width + j]!, best[i * width + j + 1]!);
  const pairs: (readonly [number, number])[] = [];
  for (let i = 0, j = 0; i < old.length && j < next.length;) {
    if (old[i]!.eq(next[j]!)) pairs.push([i++, j++]);
    else if (best[(i + 1) * width + j]! >= best[i * width + j + 1]!) i++;
    else j++;
  }
  return pairs;
};

const rowMarks = (old: Node, next: Node, at: number): ChangeMark[] => {
  let position = at + 1;
  return old.children.flatMap((cell, index) => {
    const start = position;
    position += cell.nodeSize;
    return textMarks(cell, next.child(index), start);
  });
};

const compareNodes = (old: Node, next: Node, at: number): ChangeMark[] | null => {
  if (!old.sameMarkup(next)) return null;
  if (old.type === schema.nodes["table_row"])
    return old.childCount === next.childCount ? rowMarks(old, next, at) : null;
  if (old.isTextblock) return hasSameWords(old, next) ? textMarks(old, next, at) : null;
  return old.isLeaf ? null : compareBlocks(old.children, next.children, at + 1);
};

export const compareBlocks = (
  old: readonly Node[],
  next: readonly Node[],
  at: number,
): ChangeMark[] => {
  const marks: ChangeMark[] = [];
  const pairs = [...equalPairs(old, next), [old.length, next.length] as const];
  let position = at;
  let i = 0;
  let j = 0;
  for (const [toOld, toNext] of pairs) {
    while (i < toOld || j < toNext) {
      const before = i < toOld ? old[i] : undefined;
      const after = j < toNext ? next[j] : undefined;
      const compared = before && after ? compareNodes(before, after, position) : null;
      const added: ChangeMark[] = [];
      if (compared) {
        marks.push(...compared);
        j += 1;
      } else {
        if (before)
          marks.push({
            kind: "removed",
            from: position,
            to: position + before.nodeSize,
            isBlock: true,
          });
        if (after) {
          const end = position + (before?.nodeSize ?? 0);
          added.push({ kind: "added", at: end, nodes: [after], isBlock: true });
          j += 1;
        }
      }
      marks.push(...added);
      if (before) {
        position += before.nodeSize;
        i += 1;
      }
    }
    position += old[i]?.nodeSize ?? 0;
    i += 1;
    j += 1;
  }
  return marks;
};
