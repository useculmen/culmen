import type { IconDrawing } from "./drawing.ts";
import type { FileTypeIconName } from "./files.ts";
import type { IconName } from "./names.ts";

let icons: Record<IconName, IconDrawing> | undefined;
let fileTypes: Record<FileTypeIconName, IconDrawing> | undefined;

const isFileType = (name: IconName | FileTypeIconName): name is FileTypeIconName =>
  name.startsWith("file-type-");

export function loadedIcon(name: IconName | FileTypeIconName): IconDrawing | undefined {
  const loaded: Record<string, IconDrawing> | undefined = isFileType(name) ? fileTypes : icons;
  return loaded && Object.hasOwn(loaded, name) ? loaded[name] : undefined;
}

export async function loadIcon(
  name: IconName | FileTypeIconName,
): Promise<IconDrawing | undefined> {
  if (isFileType(name)) fileTypes ??= (await import("./file-drawings.ts")).fileTypeDrawings;
  else icons ??= (await import("./named.ts")).namedIcons;
  return loadedIcon(name);
}
