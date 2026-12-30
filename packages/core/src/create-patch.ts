const contextLines = 3;
const mostChanges = 1000;

export type Edit = readonly [sign: " " | "-" | "+", line: string];

const linesOf = (text: string) => {
  if (text === "") return [];
  const lines = text.split("\n");
  const last = lines.pop()!;
  return last === "" ? lines : [...lines, `${last}\n\\ No newline at end of file`];
};

const replaced = (old: readonly string[], next: readonly string[]): Edit[] => [
  ...old.map((line): Edit => ["-", line]),
  ...next.map((line): Edit => ["+", line]),
];

const goesDown = (reach: Int32Array, center: number, diagonal: number, changes: number) =>
  diagonal === -changes ||
  (diagonal !== changes && reach[center + diagonal - 1]! < reach[center + diagonal + 1]!);

const shortestEdits = (old: readonly string[], next: readonly string[]): Edit[] => {
  const most = Math.min(old.length + next.length, mostChanges);
  const middle = most + 1;
  const furthest = new Int32Array(2 * most + 3);
  const steps: Int32Array[] = [];
  const isReached = (changes: number) => {
    for (let diagonal = -changes; diagonal <= changes; diagonal += 2) {
      let x = goesDown(furthest, middle, diagonal, changes)
        ? furthest[middle + diagonal + 1]!
        : furthest[middle + diagonal - 1]! + 1;
      while (x < old.length && x - diagonal < next.length && old[x] === next[x - diagonal]) x += 1;
      furthest[middle + diagonal] = x;
      if (x >= old.length && x - diagonal >= next.length) return true;
    }
    return false;
  };

  for (let changes = 0; ; changes += 1) {
    if (changes > most) return replaced(old, next);
    steps.push(furthest.slice(middle - changes - 1, middle + changes + 2));
    if (isReached(changes)) break;
  }

  const edits: Edit[] = [];
  let x = old.length;
  let y = next.length;
  for (let changes = steps.length - 1; changes > 0; changes -= 1) {
    const reach = steps[changes]!;
    const center = changes + 1;
    const isAdded = goesDown(reach, center, x - y, changes);
    const from = reach[center + x - y + (isAdded ? 1 : -1)]!;
    const start = isAdded ? from : from + 1;
    while (x > start) {
      x -= 1;
      y -= 1;
      edits.push([" ", old[x]!]);
    }
    if (isAdded) edits.push(["+", next[(y -= 1)]!]);
    else edits.push(["-", old[(x -= 1)]!]);
  }
  while (x > 0) edits.push([" ", old[(x -= 1)]!]);
  return edits.toReversed();
};

const same = (line: string): Edit => [" ", line];

export const editsBetween = (old: readonly string[], next: readonly string[]): Edit[] => {
  const shorter = Math.min(old.length, next.length);
  let head = 0;
  while (head < shorter && old[head] === next[head]) head += 1;
  let tail = 0;
  while (tail < shorter - head && old.at(-1 - tail) === next.at(-1 - tail)) tail += 1;
  return [
    ...old.slice(0, head).map(same),
    ...shortestEdits(old.slice(head, old.length - tail), next.slice(head, next.length - tail)),
    ...old.slice(old.length - tail).map(same),
  ];
};

const range = (before: number, count: number) => `${count === 0 ? before : before + 1},${count}`;

export const createPatch = (oldText: string, newText: string): string => {
  const edits = editsBetween(linesOf(oldText), linesOf(newText));
  const changed = edits.flatMap(([sign], index) => (sign === " " ? [] : [index]));
  const hunks: [start: number, end: number][] = [];
  for (const index of changed) {
    const last = hunks.at(-1);
    const end = Math.min(edits.length, index + contextLines + 1);
    if (last && index - contextLines <= last[1]) last[1] = end;
    else hunks.push([Math.max(0, index - contextLines), end]);
  }
  let at = 0;
  let oldLine = 0;
  let newLine = 0;
  return hunks
    .map(([start, end]) => {
      oldLine += start - at;
      newLine += start - at;
      at = end;
      const shown = edits.slice(start, end);
      const oldCount = shown.filter(([sign]) => sign !== "+").length;
      const newCount = shown.filter(([sign]) => sign !== "-").length;
      const header = `@@ -${range(oldLine, oldCount)} +${range(newLine, newCount)} @@\n`;
      oldLine += oldCount;
      newLine += newCount;
      return header + shown.map(([sign, line]) => `${sign}${line}\n`).join("");
    })
    .join("");
};
