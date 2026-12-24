import { Indicator, Label, Root, Track, Value, WholeMeter } from "./meter.tsx";

export const Meter = Object.assign(WholeMeter, { Root, Label, Value, Track, Indicator });
export type * from "./types.ts";
