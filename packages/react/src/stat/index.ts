import { Change, Label, Root, Value, WholeStat } from "./stat.tsx";

export const Stat = Object.assign(WholeStat, { Root, Label, Value, Change });
export type * from "./types.ts";
