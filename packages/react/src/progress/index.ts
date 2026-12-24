import { Indicator, Label, Root, Track, Value, WholeProgress } from "./progress.tsx";

export const Progress = Object.assign(WholeProgress, { Root, Label, Value, Track, Indicator });
export type * from "./types.ts";
