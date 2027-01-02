import { pickedDateFormat } from "../../date-format.ts";
import type { schedulerMessages } from "../../messages/scheduler.ts";
import type { TranslateGroup } from "../../translate.ts";
import type { TimeCalendar } from "./calendar.ts";
import { dateOfDay, dayOf } from "./days.ts";
import { plainSpaces } from "./plain-spaces.ts";
import { layoutSchedule, type formatEvents, type SchedulePart } from "./schedule-view.ts";
import { eventSpan, type ScheduledEvent } from "./schedule.ts";

export interface AgendaRow<T extends ScheduledEvent> {
  id: string;
  event: T;
  startsBefore: boolean;
  endsAfter: boolean;
}

export interface AgendaDay<T extends ScheduledEvent> {
  date: string;
  rows: AgendaRow<T>[];
}

export const agendaDates = (date: string, days = 7): string[] => {
  const first = dayOf(date);
  if (first === undefined) return [];
  return Array.from({ length: Math.max(Math.trunc(days), 1) }, (_, index) =>
    dateOfDay(first + index),
  );
};

export const layoutAgenda = <T extends ScheduledEvent>(
  events: readonly T[],
  dates: readonly string[],
  zone: Pick<TimeCalendar, "timeZone"> = {},
): AgendaDay<T>[] => {
  const byId = new Map(
    events.map((event) => [event.id, { event, span: eventSpan(event, zone) }] as const),
  );
  const { bars } = layoutSchedule(
    events,
    dates.map((date) => [date]),
    { ...zone, show: "bars" },
  );
  const spanOf = ({ event }: SchedulePart) => byId.get(event)!.span!;
  const inOrder = (one: SchedulePart, other: SchedulePart) => {
    const [first, second] = [spanOf(one), spanOf(other)];
    return (
      Number(second.allDay) - Number(first.allDay) ||
      first.start - second.start ||
      first.end - second.end
    );
  };
  const byDate = Map.groupBy(bars, ({ track }) => track);
  return dates.map((date) => ({
    date,
    rows: (byDate.get(date) ?? [])
      .toSorted(inOrder)
      .map(({ id, event, startsBefore, endsAfter }) => ({
        id,
        event: byId.get(event)!.event,
        startsBefore,
        endsAfter,
      })),
  }));
};

export const shownAgenda = <T extends ScheduledEvent>(
  days: readonly AgendaDay<T>[],
  today: string | undefined,
): AgendaDay<T>[] =>
  days.some(({ rows }) => rows.length > 0)
    ? days.filter(({ date, rows }) => rows.length > 0 || date === today)
    : [];

export const describeAgendaTime = (
  format: ReturnType<typeof formatEvents>,
  { start, end }: Pick<ScheduledEvent, "start" | "end">,
  { startsBefore, endsAfter }: Pick<AgendaRow<ScheduledEvent>, "startsBefore" | "endsAfter">,
  t: TranslateGroup<typeof schedulerMessages>,
): string => {
  const whole = format.clock({ start, end });
  if (whole === undefined || (startsBefore && endsAfter)) return t("scheduler.allDay");
  if (endsAfter) return t("scheduler.from", { time: format.clock({ start, end }, false)! });
  if (startsBefore)
    return t("scheduler.until", { time: format.clock({ start: end, end }, false)! });
  return whole;
};

export const formatAgendaDay = (date: string, locale?: string): string =>
  plainSpaces(
    pickedDateFormat(locale, {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(dayOf(date)! * 86_400_000),
  );
