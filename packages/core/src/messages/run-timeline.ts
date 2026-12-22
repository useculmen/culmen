import type { MessageGroup } from "../translate.ts";

export const runTimelineMessages = {
  "runTimeline.label": "Run timeline",
  "runTimeline.moment": "Moment to show",
  "runTimeline.elapsed": "{elapsed} into the run",
  "runTimeline.bar": "Starts {start} into the run, lasts {duration}",
  "runTimeline.earlier": "Starts before this timeline, lasts {duration}",
  "runTimeline.part": "{status}: {duration}",
} as const satisfies MessageGroup;
