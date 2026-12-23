import associations from "./file-associations.json" with { type: "json" };
import type { FileType } from "./file-types.ts";

export const fileTypeStyles = ["mark", "line", "filled"] as const;

export type FileTypeStyle = (typeof fileTypeStyles)[number];

const endings = { mark: "", line: "-line", filled: "-filled" } as const;

export type FileTypeIconName = `file-type-${FileType}${(typeof endings)[FileTypeStyle]}`;

const names = new Map(Object.entries(associations.names)) as Map<string, FileType>;
const extensions = new Map(Object.entries(associations.extensions)) as Map<string, FileType>;
const longestExtension = Math.max(...[...extensions.keys()].map((key) => key.split(".").length));

function fileType(path: string): FileType {
  const name = path
    .slice(Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")) + 1)
    .toLowerCase();
  const exact = names.get(name);
  if (exact) return exact;
  const dots: number[] = [];
  for (let dot = name.length; dots.length < longestExtension && dot > 0;) {
    dot = name.lastIndexOf(".", dot - 1);
    if (dot === -1) break;
    dots.unshift(dot);
  }
  for (const dot of dots) {
    const match = extensions.get(name.slice(dot + 1));
    if (match) return match;
  }
  return "other";
}

export const nameFileType = (type: FileType, style: FileTypeStyle): FileTypeIconName =>
  `file-type-${type}${endings[style]}`;

export const fileTypeIcon = (path: string, style: FileTypeStyle = "mark") =>
  nameFileType(fileType(path), style);
