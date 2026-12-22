import type { IconDrawing } from "./drawing.ts";
import type { IconName } from "./names.ts";

let loaded: Record<IconName, IconDrawing> | undefined;

export const loadedIcon = (name: IconName): IconDrawing | undefined => loaded?.[name];

export async function loadIcons(): Promise<void> {
  loaded ??= (await import("./named.ts")).namedIcons;
}
