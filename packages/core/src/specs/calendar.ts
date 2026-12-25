import { dateLimitsData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

const weekday = '<th class="culmen-calendar__weekday" scope="col" role="columnheader"></th>';
const day = '<td class="culmen-calendar__day" role="gridcell"></td>';

export default defineSpec({
  name: "Calendar",
  category: "forms",
  status: "beta",
  since: "0.2",
  summary:
    "Shows the days of one or more months in a grid with one tab stop, and picks a date, several dates or a range with the pointer or the arrow keys.",
  behavior: [
    "With monthMenus, a month menu and a year menu take the place of the heading, for dates that are far away. Set min and max to choose the years.",
  ],
  parts: {
    root: { element: "div" },
    header: { element: "div" },
    previous: { element: "button" },
    menus: { element: "div" },
    menu: { element: "select" },
    heading: { element: "h2" },
    next: { element: "button" },
    icon: { element: "svg" },
    months: { element: "div" },
    grid: { element: "table" },
    weekday: { element: "th" },
    day: { element: "td" },
  },
  props: {
    mode: { type: ["single", "range", "multiple"], default: "single" },
  },
  data: dateLimitsData,
  needsApp: true,
  state: {
    value: {
      type: "string | string[] | null",
      holds: "The selected ISO date, dates or range, by mode",
    },
    month: { type: "string", holds: 'The first month shown, such as "2026-10"' },
  },
  other: {
    monthMenus: "Adds menus that pick the month and year; default false",
  },
  markup: {
    html: `<div class="culmen-calendar"><div class="culmen-calendar__header"><button class="culmen-button culmen-calendar__previous" type="button" aria-label="Previous month" data-variant="ghost" data-size="sm"><svg class="culmen-icon culmen-calendar__icon" data-size="md" aria-hidden="true"><use href="#chevron-left"></use></svg></button><h2 class="culmen-calendar__heading" aria-live="polite"></h2><button class="culmen-button culmen-calendar__next" type="button" aria-label="Next month" data-variant="ghost" data-size="sm"><svg class="culmen-icon culmen-calendar__icon" data-size="md" aria-hidden="true"><use href="#chevron-right"></use></svg></button></div><div class="culmen-calendar__months"><table class="culmen-calendar__grid" role="grid"><thead><tr role="row">${weekday.repeat(7)}</tr></thead><tbody><tr role="row">${day.repeat(7)}</tr></tbody></table></div></div>`,
    slots: { heading: ".culmen-calendar__heading" },
    attributes: { mode: "data-mode" },
  },
  dataAttributes: ["data-mode"],
  cssVars: [
    "--culmen-calendar-day-size",
    "--culmen-calendar-day-bg-hover",
    "--culmen-calendar-selected-bg",
    "--culmen-calendar-selected-border",
    "--culmen-calendar-selected-fg",
    "--culmen-calendar-range-bg",
  ],
  keyboard: {
    ArrowLeft: "move to the previous day",
    ArrowRight: "move to the next day",
    ArrowUp: "move to the same day a week earlier",
    ArrowDown: "move to the same day a week later",
    Home: "move to the first day of the week",
    End: "move to the last day of the week",
    PageUp: "move to the same day a month earlier",
    PageDown: "move to the same day a month later",
    Enter: "pick the focused day",
    Space: "pick the focused day",
  },
  a11y: {
    role: "grid",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.3", "2.4.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["month view", "day picker"],
  useWhen: [
    "The user picks a date or a range where seeing the weekdays helps, such as booking nights or scheduling a meeting",
  ],
  doNotUseWhen: [
    "A well-known date such as a birthday: use a date field the user can type into",
    "Choosing a date inside a form field: use DatePicker, which opens a Calendar from the field",
  ],
});
