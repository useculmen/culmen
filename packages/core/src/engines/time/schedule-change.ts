import { attributeChange, createChange, type ChangeDetails } from "../../change.ts";
import { readTime } from "./calendar.ts";
import { moveEvent, repeatScopes } from "./move-event.ts";
import type { Zone } from "./repeat.ts";
import type {
  EventMove,
  EventMoveRequest,
  RepeatScope,
  ScheduleChangeDetails,
  ScheduledEvent,
} from "./schedule.ts";

export type EventChangeAnswer = "moved" | "same" | "refused" | "asks";

export interface RepeatQuestion {
  request: EventMoveRequest;
  scopes: readonly RepeatScope[];
}

export const changeEvents = <T extends ScheduledEvent>(
  events: readonly T[],
  request: EventMoveRequest | undefined,
  details: ChangeDetails,
  zone: Zone,
  onChange: ((events: T[], details: ScheduleChangeDetails) => void) | undefined,
): {
  answer: EventChangeAnswer;
  events: readonly T[];
  move?: EventMove;
  question?: RepeatQuestion;
} => {
  if (!request) return { answer: "same", events };
  const scopes = request.scope === undefined ? repeatScopes(events, request, zone) : [];
  if (scopes.length > 1) return { answer: "asks", events, question: { request, scopes } };
  const result = moveEvent(events, request, zone);
  if (!result) return { answer: "same", events };
  let asks = false;
  const ask = () => {
    asks = true;
    details.cancel();
  };
  const attributed = Object.defineProperties(attributeChange(details), {
    move: { value: result.move, enumerable: true },
    ask: { value: ask },
  }) as ScheduleChangeDetails;
  onChange?.(result.events, attributed);
  return details.canceled
    ? { answer: asks ? "asks" : "refused", events, move: result.move }
    : { answer: "moved", events: result.events, move: result.move };
};

export const landedEvent = <T extends ScheduledEvent>(
  events: readonly T[],
  { event, added, scope, from, to }: EventMove,
  zone: Zone,
): T | undefined => {
  const id = added ?? event;
  const own = events.find((entry) => entry.id === id);
  if (own)
    return scope !== undefined ||
      own.start !== from.start ||
      own.end !== from.end ||
      own.resource !== from.resource
      ? own
      : undefined;
  const start = readTime(to.start, zone);
  return events.find((entry) => entry.series === id && readTime(entry.start, zone) === start);
};

export const pressChange = (event: MouseEvent) =>
  createChange("press", { source: event.detail === 0 ? "keyboard" : "mouse", event });
