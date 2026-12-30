import { colorOfPerson } from "./engines/whiteboard/people.ts";

const charts = { yellow: 4, orange: 2, pink: 5, blue: 1, teal: 3, green: 6, gray: 1 } as const;

export const personHue = (id: string): string =>
  `var(--culmen-color-chart-${charts[colorOfPerson({ id })]})`;
