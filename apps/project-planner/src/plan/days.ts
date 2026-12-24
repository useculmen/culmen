import {
  createWorkDays,
  dateOfDay,
  dayOf,
  weekdayOf,
  type WorkCalendar,
} from "@culmen/core/engines/time";

export const calendar: WorkCalendar = { workdays: [1, 2, 3, 4, 5] };

const work = createWorkDays(calendar);

export const today = () => new Date().toLocaleDateString("sv-SE");

export const firstWorkday = (date: string) => dateOfDay(work.onOrAfter(dayOf(date)!));

export const lastWorkday = (date: string) => dateOfDay(work.onOrBefore(dayOf(date)!));

export const inWeek = (week: number, weekday: 1 | 2 | 3 | 4 | 5) => {
  const now = dayOf(today())!;
  const monday = now - ((weekdayOf(now) + 6) % 7);
  return dateOfDay(monday + week * 7 + weekday - 1);
};
