import type { TimeCalendar } from "./calendar.ts";
import type { Weekday } from "./days.ts";
import {
  dayMinutes,
  layoutSchedule,
  shownWeeks,
  type SchedulePart,
  type ScheduleView,
} from "./schedule-view.ts";
import type { ScheduledEvent } from "./schedule.ts";

export const unassigned = "";

export const resourceDays = (
  view: ScheduleView,
  date: string,
  weekStartsOn: Weekday = 1,
): string[] => {
  const days = shownWeeks(view, date, weekStartsOn).flat();
  return view === "month" ? days.filter((day) => day.slice(0, 7) === date.slice(0, 7)) : days;
};

export const layoutResources = (
  events: readonly ScheduledEvent[],
  days: readonly string[],
  { resources, timeZone }: { resources: ReadonlySet<string> } & Pick<TimeCalendar, "timeZone">,
): SchedulePart[] => {
  const byHour = days.length === 1;
  const { bars, timed } = layoutSchedule(events, [days], {
    timeZone,
    show: byHour ? "hours" : "bars",
  });
  const size = byHour ? dayMinutes : 1;
  const resourceOf = new Map(events.map(({ id, resource }) => [id, resource]));
  return [
    ...bars.map((bar) => ({ ...bar, start: bar.start * size, end: bar.end * size })),
    ...timed,
  ].map((part) => {
    const resource = resourceOf.get(part.event);
    return {
      ...part,
      track: resource !== undefined && resources.has(resource) ? resource : unassigned,
    };
  });
};
