import type { Drawings } from "../scripts/draw.ts";

export default {
  location: {
    means: "A place on the map",
    words: ["pin", "address", "place"],
    body: [
      "M12 2.9a7.75 7.75 0 0 1 7.75 7.75c0 4.3-3.6 7.9-6.2 10a2.5 2.5 0 0 1-3.1 0c-2.6-2.1-6.2-5.7-6.2-10A7.75 7.75 0 0 1 12 2.9z",
    ],
    spots: ["M9.1 10.5a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z"],
    motion: "pop",
    origin: [12, 10.5],
  },
  map: {
    means: "Find the way",
    words: ["directions", "atlas"],
    body: [
      "M3 7.4a2 2 0 0 1 1.25-1.85l3.6-1.45a2 2 0 0 1 1.45 0l5.4 2.1a2 2 0 0 0 1.45 0l2.9-1.15A1.45 1.45 0 0 1 21 6.4v10.2a2 2 0 0 1-1.25 1.85l-3.6 1.45a2 2 0 0 1-1.45 0l-5.4-2.1a2 2 0 0 0-1.45 0l-2.9 1.15A1.45 1.45 0 0 1 3 17.6z",
    ],
    detail: "M8.6 4v13.7",
    peak: "M15.25 10.2v5",
    motion: "draw",
  },
  compass: {
    means: "Explore what is there",
    words: ["explore", "discover"],
    body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
    spots: [
      "M15.25 7.83A0.7 0.7 0 0 1 16.17 8.75L14.01 13.65A0.7 0.7 0 0 1 13.65 14.01L8.75 16.17A0.7 0.7 0 0 1 7.83 15.25L9.99 10.35A0.7 0.7 0 0 1 10.35 9.99z",
    ],
    motion: "swing",
    origin: [12, 12],
  },
  navigation: {
    means: "The direction to go",
    words: ["direction", "gps"],
    spots: [
      "M10.63 4.68A1.5 1.5 0 0 1 13.37 4.68L19.2 17.79A1.5 1.5 0 0 1 17.2 19.77L12.62 17.68A1.5 1.5 0 0 0 11.38 17.68L6.8 19.77A1.5 1.5 0 0 1 4.8 17.79z",
    ],
    motion: "rise",
  },
  globe: {
    means: "The whole world or the web",
    words: ["world", "web", "internet"],
    body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
    peak: "M12 2.75c2.4 2.4 3.75 5.6 3.75 9.25S14.4 18.85 12 21.25C9.6 18.85 8.25 15.65 8.25 12S9.6 5.15 12 2.75zM2.75 12h18.5",
    peakWidth: 1.6,
    motion: "wave",
    origin: [12, 12],
    overlap: "body",
  },
  building: {
    means: "An organization or its office",
    words: ["company", "office"],
    body: [
      "M6.55 2.75h5.4a2.8 2.8 0 0 1 2.8 2.8v12.9a2.8 2.8 0 0 1-2.8 2.8h-5.4a2.8 2.8 0 0 1-2.8-2.8v-12.9a2.8 2.8 0 0 1 2.8-2.8z",
      "M14.75 9.25h2.75a2.75 2.75 0 0 1 2.75 2.75v6.5a2.75 2.75 0 0 1-2.75 2.75h-2.75z",
    ],
    detail: "M7.5 7h3.5M7.5 11h3.5",
    peak: "M9.25 16.75v4.5",
    motion: "draw",
  },
  business: {
    means: "Work and jobs",
    words: ["briefcase", "job"],
    body: [
      "M6.5 7h11a3.75 3.75 0 0 1 3.75 3.75v5.75a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.75a3.75 3.75 0 0 1 3.75-3.75z",
    ],
    line: "M8.25 7V6a2.25 2.25 0 0 1 2.25-2.25h3A2.25 2.25 0 0 1 15.75 6v1",
    peak: "M6.75 13h10.5",
    motion: "draw",
  },
  education: {
    means: "Learning and schools",
    words: ["school", "graduation", "course"],
    body: [
      "M11.05 4.25a2.1 2.1 0 0 1 1.9 0l8 4.05a1 1 0 0 1 0 1.8l-8 4.05a2.1 2.1 0 0 1-1.9 0l-8-4.05a1 1 0 0 1 0-1.8z",
    ],
    line: "M6.5 12.1v4.3c0 1.7 2.5 3.1 5.5 3.1s5.5-1.4 5.5-3.1v-4.3",
    peak: "M21 13.6v4",
    motion: "swing",
    origin: [21, 13.6],
  },
  sun: {
    means: "Light mode or daytime",
    words: ["light", "day"],
    line: "M12 2.5v1.25M12 20.25v1.25M2.5 12h1.25M20.25 12h1.25M5.3 5.3l0.85 0.85M17.85 17.85l0.85 0.85M5.3 18.7l0.85-0.85M17.85 6.15l0.85-0.85",
    spots: ["M7.8 12a4.2 4.2 0 1 0 8.4 0 4.2 4.2 0 1 0-8.4 0z"],
    motion: "pop",
    origin: [12, 12],
  },
  moon: {
    means: "Dark mode or night",
    words: ["dark", "night"],
    body: [
      "M10.4 3.6a0.9 0.9 0 0 1 1 1.3 6.9 6.9 0 0 0 8.7 9.7 0.9 0.9 0 0 1 1.1 1.15A8.9 8.9 0 1 1 10.4 3.6z",
    ],
    peak: "M17.5 3.5v4.5M15.25 5.75h4.5",
    motion: "pop",
    origin: [17.5, 5.75],
  },
  weather: {
    means: "Conditions outside",
    words: ["forecast", "cloud"],
    body: ["M6.7 20.75a3.6 3.6 0 0 1-0.4-7.2 4.6 4.6 0 0 1 8.9 0.85 3.2 3.2 0 0 1 0.4 6.35z"],
    peak: "M12.55 7.6a3.1 3.1 0 1 1 5.85 2M15.5 2.7v0.2M21.2 8.1h0.2M19.45 4.25l0.15-0.15M11.55 4.25l-0.15-0.15",
    peakWidth: 1.5,
    motion: "rise",
  },
  health: {
    means: "How well something is",
    words: ["heartbeat", "status", "vitals"],
    body: [
      "M12 20.7a2 2 0 0 1-1.1-0.33C6.2 17.3 2.75 13.7 2.75 9.2A5.15 5.15 0 0 1 12 6.15a5.15 5.15 0 0 1 9.25 3.05c0 4.5-3.45 8.1-8.15 11.17a2 2 0 0 1-1.1 0.33z",
    ],
    peak: "M6.9 12.1h2l1.7-3 2.5 5.3 1.6-2.3h2.4",
    motion: "draw",
  },
} satisfies Drawings;
