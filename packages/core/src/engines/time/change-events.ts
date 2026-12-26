import type { ChangeDetails } from "../../change.ts";
import { moveEvent, repeatScopes } from "./move-event.ts";
import type { Zone } from "./repeat.ts";
import { offerMove, type EventsChange, type OnEventsChange } from "./schedule-change.ts";
import type { EventMoveRequest, ScheduledEvent } from "./schedule.ts";

export const changeEvents = <T extends ScheduledEvent>(
  events: readonly T[],
  request: EventMoveRequest | undefined,
  details: ChangeDetails,
  zone: Zone,
  onChange: OnEventsChange<T>,
): EventsChange<T> => {
  if (!request) return { answer: "same", events };
  const scopes = request.scope === undefined ? repeatScopes(events, request, zone) : [];
  if (scopes.length > 1) return { answer: "asks", events, question: { request, scopes } };
  return offerMove(events, moveEvent(events, request, zone), details, onChange);
};
