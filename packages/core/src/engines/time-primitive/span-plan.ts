import { announce } from "@ui-sdk/core";
import type { ChangeDetails } from "../../change.ts";
import type { schedulerMessages } from "../../messages/scheduler.ts";
import type { TranslateGroup } from "../../translate.ts";
import type { EventChangeAnswer } from "../time/schedule-change.ts";
import type { SchedulePart } from "../time/schedule-view.ts";
import type { EventMoveRequest, ScheduledEvent } from "../time/schedule.ts";
import type { DrawnSpan, MovingSpan, SpanLayer, SpanShift, TimePrimitiveOptions } from "./index.ts";

export type HeldSpan = Pick<MovingSpan, "id" | "shift">;

export interface ShownSpans<T extends ScheduledEvent> {
  parts: ReadonlyMap<string, SchedulePart>;
  eventOf: (part: string) => T | undefined;
  arrangement: { beside: (part: string, key: string) => string | undefined };
}

export interface SpanPlan<T extends ScheduledEvent, S, V extends ShownSpans<T> = ShownSpans<T>> {
  layers: Readonly<Record<string, SpanLayer>>;
  layerOf: (part: string) => string | undefined;
  eventOf: (part: string) => T | undefined;
  request: (part: string, shift: SpanShift) => EventMoveRequest | undefined;
  shifted: (part: string, shift: SpanShift) => T | undefined;
  fit: (
    part: string,
    shift: SpanShift,
    from: SpanShift,
    by: MovingSpan["by"],
  ) => SpanShift | "sameLength" | "sameTimes" | undefined;
  slot: (drawn: DrawnSpan) => S | undefined;
  show: (held: HeldSpan | null | undefined) => V;
}

export const eventsById = <T extends ScheduledEvent>(
  events: readonly T[],
  parts: ReadonlyMap<string, SchedulePart>,
  moved?: T,
) => {
  const byId = new Map(events.map((event) => [event.id, event]));
  if (moved) byId.set(moved.id, moved);
  return (part: string) => byId.get(parts.get(part)?.event ?? "");
};

export const rememberLast = <K, V>(read: (key: K) => V) => {
  let last: { key: K; value: V } | undefined;
  return (key: K): V => {
    if (!last || last.key !== key) last = { key, value: read(key) };
    return last.value;
  };
};

export interface SpanOptions<T extends ScheduledEvent, S> {
  plan: SpanPlan<T, S>;
  events: readonly T[];
  canMove: (event: T) => boolean;
  change: (request: EventMoveRequest | undefined, details: ChangeDetails) => EventChangeAnswer;
  landed: () => T | undefined;
  beside: (part: string, key: string) => string | undefined;
  draw: ((slot: S, details: ChangeDetails) => void) | undefined;
  t: TranslateGroup<typeof schedulerMessages>;
  when: (event: T) => string;
}

export const spanOptions = <T extends ScheduledEvent, S>({
  plan,
  events,
  canMove,
  change,
  landed,
  beside,
  draw,
  t,
  when,
}: SpanOptions<T, S>): TimePrimitiveOptions => ({
  layers: plan.layers,
  settled: events,
  layerOf: plan.layerOf,
  fit: (part, shift, from, by) => {
    const event = plan.eventOf(part);
    if (!event || !canMove(event)) return undefined;
    const fitted = plan.fit(part, shift, from, by);
    if (typeof fitted !== "string") return fitted;
    announce(t(`scheduler.${fitted}`, { event: event.title }), { priority: "assertive" });
    return undefined;
  },
  shift: (part, shift, details) => {
    const answer = change(plan.request(part, shift), details);
    return answer === "asks" ? answer : answer === "moved";
  },
  draw:
    draw &&
    ((drawn, details) => {
      const slot = plan.slot(drawn);
      if (slot) draw(slot, details);
    }),
  landed: () => {
    const event = landed();
    return event && t("scheduler.drop", { event: event.title, when: when(event) });
  },
  beside,
  message: (type, part, shift) => {
    const event = plan.shifted(part, shift);
    return event ? t(`scheduler.${type}`, { event: event.title, when: when(event) }) : "";
  },
});
