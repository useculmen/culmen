import type { Drawings } from "../scripts/draw.ts";

export default {
  calendar: {
    means: "Dates and events",
    words: ["date", "schedule"],
    body: [
      "M7 4.75h10a3.75 3.75 0 0 1 3.75 3.75v8.5a3.75 3.75 0 0 1-3.75 3.75h-10a3.75 3.75 0 0 1-3.75-3.75v-8.5a3.75 3.75 0 0 1 3.75-3.75z",
    ],
    line: "M8 2.75v3.5M16 2.75v3.5",
    detail: "M7 10.25h10",
    spots: [
      "M13.8 13.25h2a1.4 1.4 0 0 1 1.4 1.4v1.3a1.4 1.4 0 0 1-1.4 1.4h-2a1.4 1.4 0 0 1-1.4-1.4v-1.3a1.4 1.4 0 0 1 1.4-1.4z",
    ],
    motion: "pop",
    origin: [14.8, 15.25],
  },
  "calendar-add": {
    means: "Plan an event",
    words: ["new event", "schedule"],
    body: [
      "M7 4.75h10a3.75 3.75 0 0 1 3.75 3.75v8.5a3.75 3.75 0 0 1-3.75 3.75h-10a3.75 3.75 0 0 1-3.75-3.75v-8.5a3.75 3.75 0 0 1 3.75-3.75z",
    ],
    line: "M8 2.75v3.5M16 2.75v3.5",
    detail: "M7 10.15h10",
    peak: "M12 13.15v4.6M9.7 15.45h4.6",
    motion: "pop",
    origin: [12, 15.6],
  },
  clock: {
    means: "The time of day",
    words: ["time", "hour"],
    body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
    peak: "M12 6.75V12l3.5 2.2",
    motion: "draw",
  },
  history: {
    means: "What happened before",
    words: ["past", "recent"],
    line: "M4.4 7.6A8.9 8.9 0 1 1 3.1 12M3.75 3.25V7.9h4.65",
    peak: "M12.2 7.5v4.75l3.1 2",
    motion: "draw",
  },
  alarm: {
    means: "Tell me at this time",
    words: ["wake", "reminder"],
    body: ["M4.25 13a7.75 7.75 0 1 0 15.5 0 7.75 7.75 0 1 0-15.5 0z"],
    line: "M3 6.75L6.25 4M21 6.75L17.75 4",
    peak: "M12 9.1V13l2.6 1.7",
    motion: "draw",
  },
  wait: {
    means: "This takes a while",
    words: ["hourglass", "delay"],
    body: [
      "M6.5 3.25h11v3.1a4.5 4.5 0 0 1-1.6 3.45L13.3 12l2.6 2.2a4.5 4.5 0 0 1 1.6 3.45v3.1h-11v-3.1a4.5 4.5 0 0 1 1.6-3.45l2.6-2.2-2.6-2.2a4.5 4.5 0 0 1-1.6-3.45z",
    ],
    peak: "M10.6 17.4h2.8",
    motion: "draw",
  },
  timeline: {
    means: "Work over time",
    words: ["gantt", "schedule"],
    body: [
      "M4.75 3h6a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2z",
      "M13.25 17h6a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2z",
    ],
    spots: ["M8.5 10h7a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v0a2 2 0 0 1 2-2z"],
    motion: "slide",
  },
  milestone: {
    means: "A date that matters",
    words: ["marker", "diamond"],
    line: "M2.5 12h19",
    spots: [
      "M10.7 7.9a1.85 1.85 0 0 1 2.6 0l2.8 2.8a1.85 1.85 0 0 1 0 2.6l-2.8 2.8a1.85 1.85 0 0 1-2.6 0l-2.8-2.8a1.85 1.85 0 0 1 0-2.6z",
    ],
    motion: "pop",
    origin: [12, 12],
  },
  dependency: {
    means: "This waits for that",
    words: ["blocked by", "relation"],
    body: [
      "M5.05 3h4.4a2.3 2.3 0 0 1 2.3 2.3v0.65a2.3 2.3 0 0 1-2.3 2.3h-4.4a2.3 2.3 0 0 1-2.3-2.3v-0.65a2.3 2.3 0 0 1 2.3-2.3z",
      "M14.55 15.75h4.4a2.3 2.3 0 0 1 2.3 2.3v0.65a2.3 2.3 0 0 1-2.3 2.3h-4.4a2.3 2.3 0 0 1-2.3-2.3v-0.65a2.3 2.3 0 0 1 2.3-2.3z",
    ],
    peak: "M6.25 11.4v3.98a3 3 0 0 0 3 3",
    motion: "draw",
  },
  task: {
    means: "A piece of work to do",
    words: ["to-do", "job"],
    line: "M2.75 12.5a8.5 8.5 0 1 0 17 0 8.5 8.5 0 1 0-17 0z",
    peak: "M8 11.9l3.1 3.1L20.75 5",
    motion: "draw",
  },
  subtask: {
    means: "A smaller part of a task",
    words: ["child", "step"],
    body: [
      "M5.55 3h3.4a2.3 2.3 0 0 1 2.3 2.3v1.65a2.3 2.3 0 0 1-2.3 2.3h-3.4a2.3 2.3 0 0 1-2.3-2.3v-1.65a2.3 2.3 0 0 1 2.3-2.3z",
    ],
    line: "M7.25 9.25v5a3.25 3.25 0 0 0 3.25 3.25h0.4",
    spots: [
      "M16.2 14.4h2.35a2.2 2.2 0 0 1 2.2 2.2v1.85a2.2 2.2 0 0 1-2.2 2.2h-2.35a2.2 2.2 0 0 1-2.2-2.2v-1.85a2.2 2.2 0 0 1 2.2-2.2z",
    ],
    motion: "pop",
    origin: [17.4, 17.5],
  },
  kanban: {
    means: "Cards that move across columns",
    words: ["board"],
    body: [
      "M5.1 3.5h0.6a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-0.6a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z",
      "M18.3 3.5h0.6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-0.6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z",
    ],
    spots: ["M11.8 3.5h0.4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-0.4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z"],
    motion: "dip",
    filled: true,
  },
  deadline: {
    means: "When it must be ready",
    words: ["due date", "overdue"],
    line: "M10.8 20.15A8.25 8.25 0 1 1 19.9 9.9M11.75 7.5V12l1.9 1.25",
    spots: ["M17.05 18.25a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0z"],
    peak: "M18.4 12.9v1.9",
    motion: "rise",
  },
  priority: {
    means: "How important it is",
    words: ["urgency", "importance"],
    line: "M4 20v-4M9.35 20v-7.5",
    spots: [
      "M14.6 8.75h0.2a1.2 1.2 0 0 1 1.2 1.2v9.7a1.2 1.2 0 0 1-1.2 1.2h-0.2a1.2 1.2 0 0 1-1.2-1.2v-9.7a1.2 1.2 0 0 1 1.2-1.2z",
      "M19.95 3.75h0.2a1.2 1.2 0 0 1 1.2 1.2v14.7a1.2 1.2 0 0 1-1.2 1.2h-0.2a1.2 1.2 0 0 1-1.2-1.2v-14.7a1.2 1.2 0 0 1 1.2-1.2z",
    ],
    motion: "grow",
    origin: [17, 20.75],
    filled: true,
  },
  goal: {
    means: "What we want to reach",
    words: ["objective", "summit"],
    body: [
      "M2.75 20.25L9.4 10.3a1.6 1.6 0 0 1 2.7 0l1.4 2.2 0.9-1.1a1.5 1.5 0 0 1 2.5 0l3.85 6.9a1.6 1.6 0 0 1-1.4 2.4z",
    ],
    peak: "M10.75 6V3h4.75",
    motion: "rise",
  },
  launch: {
    means: "Set it going",
    words: ["rocket", "start", "go live"],
    body: [
      "M19.9 3.3a0.9 0.9 0 0 1 0.85 0.85c0.25 4.9-1.65 8.7-6.2 11.5l-1.2 0.7a1.4 1.4 0 0 1-1.7-0.2l-3.8-3.8a1.4 1.4 0 0 1-0.2-1.7l0.7-1.2C11.2 4.95 15 3.05 19.9 3.3z",
    ],
    line: "M8.2 9.6H5.3a1 1 0 0 0-0.85 0.5l-1.6 2.75M14.4 15.8v2.9a1 1 0 0 1-0.5 0.85l-2.75 1.6",
    spots: ["M13.3 9a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z"],
    peak: "M6.4 16.1c-1.6 0.6-2.6 2.2-2.9 4.4 2.2-0.3 3.8-1.3 4.4-2.9",
    motion: "fly",
  },
  streak: {
    means: "Many days in a row",
    words: ["flame", "fire", "hot"],
    body: [
      "M12.6 2.9c0.5 3.6 5.9 5.5 5.9 11.2a6.6 6.6 0 0 1-13.2 0.1c0-2.6 1.2-4.3 2.3-5.6 0.5-0.6 1.3-0.3 1.5 0.4 0.3 1 0.8 1.6 1.5 1.9C10.3 7.6 10.3 5 11.4 3c0.3-0.55 1.1-0.6 1.2-0.1z",
    ],
    peak: "M9.4 15.4a2.75 2.75 0 0 0 2.75 2.4",
    motion: "draw",
  },
  achievement: {
    means: "Something earned",
    words: ["award", "medal", "badge"],
    body: ["M5.5 9.25a6.5 6.5 0 1 0 13 0 6.5 6.5 0 1 0-13 0z"],
    line: "M8.3 14.6L6.9 20.4a0.7 0.7 0 0 0 1 0.8L12 19l4.1 2.2a0.7 0.7 0 0 0 1-0.8l-1.4-5.8",
    spots: [
      "M11.54 6.77A0.5 0.5 0 0 1 12.46 6.77L12.93 7.82A0.3 0.3 0 0 0 13.17 7.99L14.32 8.12A0.5 0.5 0 0 1 14.6 8.99L13.74 9.76A0.3 0.3 0 0 0 13.65 10.04L13.89 11.17A0.5 0.5 0 0 1 13.15 11.71L12.15 11.14A0.3 0.3 0 0 0 11.85 11.14L10.85 11.71A0.5 0.5 0 0 1 10.11 11.17L10.35 10.04A0.3 0.3 0 0 0 10.26 9.76L9.4 8.99A0.5 0.5 0 0 1 9.68 8.12L10.83 7.99A0.3 0.3 0 0 0 11.07 7.82z",
    ],
    motion: "pop",
    origin: [12, 9.3],
    filled: true,
    overlap: "line",
  },
  recurring: {
    means: "Happens on a schedule",
    words: ["repeats", "cycle"],
    line: "M3.6 9.5a8.75 8.75 0 0 1 15.6-2.4M19.75 3.25v4.1h-4.1M20.4 14.5a8.75 8.75 0 0 1-15.6 2.4M4.25 20.75v-4.1h4.1",
    spots: ["M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0z"],
    motion: "pop",
    origin: [12, 12],
  },
} satisfies Drawings;
