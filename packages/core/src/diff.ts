export type DiffLineKind = "hunk" | "context" | "add" | "remove";

export interface DiffLine {
  kind: DiffLineKind;
  text: string;
  oldNumber?: number;
  newNumber?: number;
}

export interface ParsedDiff {
  lines: DiffLine[];
  additions: number;
  deletions: number;
}

const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

export function parseDiff(patch: string): ParsedDiff {
  const lines: DiffLine[] = [];
  let additions = 0;
  let deletions = 0;
  let oldNumber = 0;
  let newNumber = 0;
  let inHunk = false;
  for (const line of patch.replace(/\n$/, "").split("\n")) {
    const start = hunk.exec(line);
    if (start) {
      oldNumber = Number(start[1]);
      newNumber = Number(start[2]);
      inHunk = true;
      lines.push({ kind: "hunk", text: line });
    } else if (!inHunk || line.startsWith("\\")) continue;
    else if (line.startsWith("+")) {
      additions++;
      lines.push({ kind: "add", text: line.slice(1), newNumber: newNumber++ });
    } else if (line.startsWith("-")) {
      deletions++;
      lines.push({ kind: "remove", text: line.slice(1), oldNumber: oldNumber++ });
    } else if (line.startsWith("diff ")) inHunk = false;
    else {
      lines.push({
        kind: "context",
        text: line.slice(1),
        oldNumber: oldNumber++,
        newNumber: newNumber++,
      });
    }
  }
  return { lines, additions, deletions };
}
