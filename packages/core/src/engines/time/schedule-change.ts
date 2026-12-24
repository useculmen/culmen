import { attributeChange, createChange, type ChangeDetails } from "../../change.ts";
import type { TimeCalendar } from "./calendar.ts";
import {
  moveEvent,
  type EventMove,
  type EventMoveRequest,
  type ScheduleChangeDetails,
  type ScheduledEvent,
} from "./schedule.ts";

export type EventChangeAnswer = "moved" | "same" | "refused" | "asks";

export const changeEvents = <T extends ScheduledEvent>(
  events: readonly T[],
  request: EventMoveRequest | undefined,
  details: ChangeDetails,
  zone: Pick<TimeCalendar, "timeZone">,
  onChange: ((events: T[], details: ScheduleChangeDetails) => void) | undefined,
): { answer: EventChangeAnswer; events: readonly T[]; move?: EventMove } => {
  const result = request && moveEvent(events, request, zone);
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
  event: T | undefined,
  { from }: EventMove,
): T | undefined =>
  event &&
  (event.start !== from.start || event.end !== from.end || event.resource !== from.resource)
    ? event
    : undefined;

export const pressChange = (event: MouseEvent) =>
  createChange("press", { source: event.detail === 0 ? "keyboard" : "mouse", event });
