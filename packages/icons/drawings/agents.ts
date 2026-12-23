import type { Drawings } from "../scripts/draw.ts";

export default {
  agent: {
    means: "An AI that does work",
    words: ["robot", "bot", "assistant"],
    body: [
      "M8.25 7.25h7.5a4.75 4.75 0 0 1 4.75 4.75v3.75a4.75 4.75 0 0 1-4.75 4.75h-7.5a4.75 4.75 0 0 1-4.75-4.75v-3.75a4.75 4.75 0 0 1 4.75-4.75z",
    ],
    line: "M12 2.75v1.6",
    peak: "M9 12.6v2.4M15 12.6v2.4",
    motion: "blink",
    origin: [12, 13.8],
  },
  agents: {
    means: "Several agents working together",
    words: ["bots", "multi-agent"],
    body: [
      "M6.5 8.75h5.75a3.75 3.75 0 0 1 3.75 3.75v4a3.75 3.75 0 0 1-3.75 3.75h-5.75a3.75 3.75 0 0 1-3.75-3.75v-4a3.75 3.75 0 0 1 3.75-3.75z",
    ],
    line: "M9.4 5v0.75M13.25 3.75h4.25a3.75 3.75 0 0 1 3.75 3.75v6a3.75 3.75 0 0 1-2 3.3",
    peak: "M7.25 13.5v2M11.5 13.5v2",
    motion: "blink",
    origin: [9.4, 14.5],
  },
  generate: {
    means: "Make it with AI",
    words: ["sparkles", "create", "magic"],
    body: [
      "M9.6 5.9a1.2 1.2 0 0 1 2.3 0c0.9 3.7 2.3 5.1 6 6a1.2 1.2 0 0 1 0 2.3c-3.7 0.9-5.1 2.3-6 6a1.2 1.2 0 0 1-2.3 0c-0.9-3.7-2.3-5.1-6-6a1.2 1.2 0 0 1 0-2.3c3.7-0.9 5.1-2.3 6-6z",
    ],
    peak: "M18.6 2.75v4.6M16.3 5.05h4.6",
    motion: "pop",
    origin: [18.6, 5.05],
  },
  "auto-fix": {
    means: "Let AI repair it",
    words: ["wand", "magic", "repair"],
    line: "M3.75 20.25L13 11",
    spots: [
      "M16.53 3.49A0.5 0.5 0 0 1 17.47 3.49L18.2 5.61A0.3 0.3 0 0 0 18.39 5.8L20.51 6.53A0.5 0.5 0 0 1 20.51 7.47L18.39 8.2A0.3 0.3 0 0 0 18.2 8.39L17.47 10.51A0.5 0.5 0 0 1 16.53 10.51L15.8 8.39A0.3 0.3 0 0 0 15.61 8.2L13.49 7.47A0.5 0.5 0 0 1 13.49 6.53L15.61 5.8A0.3 0.3 0 0 0 15.8 5.61z",
      "M6.03 5.29A0.5 0.5 0 0 1 6.97 5.29L7.11 5.7A0.3 0.3 0 0 0 7.3 5.89L7.71 6.03A0.5 0.5 0 0 1 7.71 6.97L7.3 7.11A0.3 0.3 0 0 0 7.11 7.3L6.97 7.71A0.5 0.5 0 0 1 6.03 7.71L5.89 7.3A0.3 0.3 0 0 0 5.7 7.11L5.29 6.97A0.5 0.5 0 0 1 5.29 6.03L5.7 5.89A0.3 0.3 0 0 0 5.89 5.7z",
    ],
    motion: "pop",
    origin: [17, 7],
    filled: true,
  },
  reasoning: {
    means: "How the agent is thinking",
    words: ["brain", "thinking", "thought"],
    body: [
      "M7.75 15.75a4.75 4.75 0 0 1-1.1-9.35 5.75 5.75 0 0 1 10.9-0.2 4.85 4.85 0 0 1-1.05 9.55z",
    ],
    spots: [
      "M7.2 19.65a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
      "M3.9 20.9a1.1 1.1 0 1 0 2.2 0 1.1 1.1 0 1 0-2.2 0z",
    ],
    motion: "rise",
  },
  idea: {
    means: "A suggestion to try",
    words: ["bulb", "tip", "suggestion"],
    body: [
      "M12 2.75a6.9 6.9 0 0 0-4 12.5c0.75 0.55 1.2 1.2 1.2 1.9h5.6c0-0.7 0.45-1.35 1.2-1.9a6.9 6.9 0 0 0-4-12.5z",
    ],
    peak: "M10 20.9h4",
    motion: "draw",
  },
  plan: {
    means: "The steps to take",
    words: ["checklist", "steps"],
    body: [
      "M3.35 12.25a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0 -3.8 0z",
      "M3.35 19a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0 -3.8 0z",
    ],
    line: "M11.25 5h9.5M11.25 12.25h9.5M11.25 19h6",
    peak: "M3 5.2l1.7 1.7 3.2-3.8",
    motion: "draw",
  },
  run: {
    means: "Start the work",
    words: ["start", "execute"],
    body: ["M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0z"],
    spots: [
      "M10 8.9v6.2a0.85 0.85 0 0 0 1.3 0.72l4.9-3.1a0.85 0.85 0 0 0 0-1.44l-4.9-3.1a0.85 0.85 0 0 0-1.3 0.72z",
    ],
    motion: "pop",
    origin: [12.5, 12],
  },
  approval: {
    means: "A person allows it",
    words: ["allow", "permit", "sign off", "shield check"],
    body: [
      "M12 2.9c0.35 0 0.7 0.08 1 0.25l5.6 2.5A2.4 2.4 0 0 1 20 7.85c0.1 6-2.2 10.65-7 13a2.2 2.2 0 0 1-2 0C6.2 18.5 3.9 13.85 4 7.85a2.4 2.4 0 0 1 1.4-2.2l5.6-2.5c0.3-0.17 0.65-0.25 1-0.25z",
    ],
    peak: "M8.4 12.1l2.5 2.5 4.7-5",
    motion: "draw",
  },
  rejection: {
    means: "A person says no",
    words: ["deny", "refuse", "decline"],
    body: [
      "M12 2.9c0.35 0 0.7 0.08 1 0.25l5.6 2.5A2.4 2.4 0 0 1 20 7.85c0.1 6-2.2 10.65-7 13a2.2 2.2 0 0 1-2 0C6.2 18.5 3.9 13.85 4 7.85a2.4 2.4 0 0 1 1.4-2.2l5.6-2.5c0.3-0.17 0.65-0.25 1-0.25z",
    ],
    peak: "M9.4 9.1l5.2 5.2M14.6 9.1l-5.2 5.2",
    motion: "draw",
  },
  checkpoint: {
    means: "A point to return to",
    words: ["restore point", "snapshot"],
    line: "M6 2.75v3M6 18.25v3M20.75 17.5v-2A3.5 3.5 0 0 0 17.25 12H12.5M15.7 8.8L12.4 12l3.3 3.2",
    spots: ["M2.9 12a3.1 3.1 0 1 0 6.2 0 3.1 3.1 0 1 0-6.2 0z"],
    motion: "pop",
    origin: [6, 12],
  },
  handoff: {
    means: "Pass work to someone",
    words: ["transfer", "delegate"],
    body: [
      "M2.5 16.25a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
      "M16.55 12.75h2.4a2.3 2.3 0 0 1 2.3 2.3v2.4a2.3 2.3 0 0 1-2.3 2.3h-2.4a2.3 2.3 0 0 1-2.3-2.3v-2.4a2.3 2.3 0 0 1 2.3-2.3z",
    ],
    peak: "M5.75 8.9a6.4 6.4 0 0 1 11.6-1.6M18 3.4v4.35h-4.35",
    motion: "slide",
  },
  memory: {
    means: "What an agent remembers",
    words: ["recall", "remember"],
    body: [
      "M5.35 5.75h13.3a2.6 2.6 0 0 1 2.6 2.6v4.8a2.6 2.6 0 0 1-2.6 2.6h-13.3a2.6 2.6 0 0 1-2.6-2.6v-4.8a2.6 2.6 0 0 1 2.6-2.6z",
    ],
    line: "M7 18.75v1.5M12 18.75v1.5M17 18.75v1.5",
    spots: [
      "M7.5 9h2.2a1.1 1.1 0 0 1 1.1 1.1v1.3a1.1 1.1 0 0 1-1.1 1.1h-2.2a1.1 1.1 0 0 1-1.1-1.1v-1.3a1.1 1.1 0 0 1 1.1-1.1z",
    ],
    motion: "slide",
  },
  tool: {
    means: "Something an agent can use",
    words: ["wrench", "function"],
    spots: [
      "M14.4 3.35a5.7 5.7 0 0 1 2.2-0.2c0.75 0.05 1 0.9 0.5 1.4L15 6.7V9h2.3l2.15-2.1c0.5-0.5 1.35-0.25 1.4 0.5a5.7 5.7 0 0 1-7.5 5.9l-5.9 6.6a2.6 2.6 0 0 1-3.7-3.7l6.6-5.9a5.7 5.7 0 0 1 4.05-6.95z",
    ],
    motion: "sweep",
    origin: [12, 12],
    moves: "all",
  },
  replay: {
    means: "Watch what happened again",
    words: ["playback", "trace"],
    line: "M5 7.4A8.4 8.4 0 1 1 3.7 11.6M4.2 3.4v4.4h3.9",
    spots: [
      "M10.9 9.6v5a0.75 0.75 0 0 0 1.15 0.63l3.9-2.5a0.75 0.75 0 0 0 0-1.26l-3.9-2.5a0.75 0.75 0 0 0-1.15 0.63z",
    ],
    motion: "pop",
    origin: [13, 12.1],
  },
  workflow: {
    means: "Steps that follow each other",
    words: ["automation", "process"],
    body: [
      "M4.85 9.1h1.55a2.1 2.1 0 0 1 2.1 2.1v1.6a2.1 2.1 0 0 1 -2.1 2.1h-1.55a2.1 2.1 0 0 1 -2.1 -2.1v-1.6a2.1 2.1 0 0 1 2.1 -2.1z",
    ],
    line: "M8.5 12h3M12.4 6.1a0.9 0.9 0 0 0-0.9 0.9v10a0.9 0.9 0 0 0 0.9 0.9",
    spots: [
      "M17.6 3.25h1.7a2 2 0 0 1 2 2v1.7a2 2 0 0 1 -2 2h-1.7a2 2 0 0 1 -2 -2v-1.7a2 2 0 0 1 2 -2z",
      "M17.6 15.05h1.7a2 2 0 0 1 2 2v1.7a2 2 0 0 1 -2 2h-1.7a2 2 0 0 1 -2 -2v-1.7a2 2 0 0 1 2 -2z",
    ],
    motion: "pop",
    origin: [18.4, 12],
  },
  trigger: {
    means: "What starts a workflow",
    words: ["event", "start"],
    body: [
      "M7.75 3.25h8.5a4.5 4.5 0 0 1 4.5 4.5v8.5a4.5 4.5 0 0 1-4.5 4.5h-8.5a4.5 4.5 0 0 1-4.5-4.5v-8.5a4.5 4.5 0 0 1 4.5-4.5z",
    ],
    spots: [
      "M12.78 8.72A0.72 0.72 0 0 0 11.5 8.25L8.72 11.92A0.72 0.72 0 0 0 9.3 13.06L11.05 13.06A0.27 0.27 0 0 1 11.31 13.35L11.22 15.28A0.72 0.72 0 0 0 12.5 15.75L15.28 12.08A0.72 0.72 0 0 0 14.7 10.94L12.95 10.94A0.27 0.27 0 0 1 12.69 10.65z",
    ],
    motion: "pop",
    origin: [12, 12],
    filled: true,
  },
  prompt: {
    means: "What you ask the AI",
    words: ["instruction", "input"],
    body: ["M6.75 5.5h10.5a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4z"],
    detail: "M11 12h6",
    peak: "M7.25 9.75v4.5",
    motion: "draw",
  },
  model: {
    means: "The AI that answers",
    words: ["network", "llm"],
    body: [
      "M3 5.75a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0z",
      "M3 18.25a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0z",
    ],
    line: "M7.6 7.1l8.4 4.9-8.4 4.9M5.5 8.25v7.5",
    spots: ["M15 12a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z"],
    motion: "pop",
    origin: [17.9, 12],
  },
  context: {
    means: "What the AI can see now",
    words: ["window", "scope"],
    line: "M7.5 3.5h-1A3 3 0 0 0 3.5 6.5v11a3 3 0 0 0 3 3h1M16.5 3.5h1a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-1",
    peak: "M8.5 9.5h7M8.5 14.5h4.25",
    motion: "draw",
  },
  knowledge: {
    means: "What the AI can look up",
    words: ["library", "docs"],
    body: ["M7.25 2.9h10.5a2 2 0 0 1 2 2v14.2a2 2 0 0 1-2 2H7.25a3 3 0 0 1-3-3V5.9a3 3 0 0 1 3-3z"],
    detail: "M8 17.4h8",
    spots: [
      "M11.53 6.49A0.5 0.5 0 0 1 12.47 6.49L13.1 8.32A0.3 0.3 0 0 0 13.28 8.5L15.11 9.13A0.5 0.5 0 0 1 15.11 10.07L13.28 10.7A0.3 0.3 0 0 0 13.1 10.88L12.47 12.71A0.5 0.5 0 0 1 11.53 12.71L10.9 10.88A0.3 0.3 0 0 0 10.72 10.7L8.89 10.07A0.5 0.5 0 0 1 8.89 9.13L10.72 8.5A0.3 0.3 0 0 0 10.9 8.32z",
    ],
    motion: "pop",
    origin: [12, 9.6],
    filled: true,
  },
  source: {
    means: "Where an answer came from",
    words: ["origin", "reference"],
    line: "M3.25 7.25h8.75M3.25 13h17.5M3.25 18.75h11.5",
    spots: ["M15.3 6.75a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0 -5.4 0z"],
    motion: "pop",
    origin: [18, 6.75],
  },
  citation: {
    means: "A numbered reference",
    words: ["footnote", "reference"],
    line: "M8 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25h2M16 3.75h2A2.25 2.25 0 0 1 20.25 6v12A2.25 2.25 0 0 1 18 20.25h-2",
    peak: "M9.75 9.75L12.5 8v8.25",
    motion: "draw",
  },
  evaluate: {
    means: "Check how good the answers are",
    words: ["eval", "test", "score"],
    line: "M13 6.75h7.5M13 17.25h7.5M4 14.9l4.6 4.6M8.6 14.9L4 19.5",
    peak: "M3.5 7.1l2 2 4-4.6",
    motion: "draw",
  },
  guardrail: {
    means: "A limit the agent must respect",
    words: ["safety", "limit", "fence"],
    body: [
      "M5.35 5.25h13.3a2.6 2.6 0 0 1 2.6 2.6v3.3a2.6 2.6 0 0 1 -2.6 2.6h-13.3a2.6 2.6 0 0 1 -2.6 -2.6v-3.3a2.6 2.6 0 0 1 2.6 -2.6z",
    ],
    line: "M6.75 13.75v5.75M17.25 13.75v5.75",
    peak: "M7.6 13.75l3.1-8.5M13.3 13.75l3.1-8.5",
    peakWidth: 1.8,
    motion: "draw",
    overlap: "body",
  },
  budget: {
    means: "How much may be spent",
    words: ["cost", "limit", "spend"],
    line: "M14.7 9.7c-0.3-1.1-1.35-1.7-2.7-1.7-1.6 0-2.75 0.8-2.75 2 0 3 5.5 1.3 5.5 4.2 0 1.2-1.15 2-2.75 2-1.35 0-2.4-0.6-2.7-1.7M12 6.3V8M12 16.2v1.7M2.84 13.29A9.25 9.25 0 0 1 3.02 9.76M3.99 7.37A9.25 9.25 0 0 1 6.31 4.71",
    peak: "M12 2.75A9.25 9.25 0 1 1 4.71 17.69",
    motion: "draw",
  },
  artifact: {
    means: "Something the AI made",
    words: ["output", "result"],
    body: ["M6.75 3.5h10.5a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z"],
    detail: "M6.25 7.25h2.5",
    spots: [
      "M12.93 9.39A0.5 0.5 0 0 1 13.87 9.39L14.6 11.51A0.3 0.3 0 0 0 14.79 11.7L16.91 12.43A0.5 0.5 0 0 1 16.91 13.37L14.79 14.1A0.3 0.3 0 0 0 14.6 14.29L13.87 16.41A0.5 0.5 0 0 1 12.93 16.41L12.2 14.29A0.3 0.3 0 0 0 12.01 14.1L9.89 13.37A0.5 0.5 0 0 1 9.89 12.43L12.01 11.7A0.3 0.3 0 0 0 12.2 11.51z",
    ],
    motion: "pop",
    origin: [13.4, 12.9],
    filled: true,
  },
  skill: {
    means: "Something an agent has learned to do",
    words: ["ability", "plugin"],
    body: [
      "M3.25 9A2 2 0 0 1 5.25 7h2.9a2.65 2.65 0 1 1 4.7 0h2.9a2 2 0 0 1 2 2v2.4a2.65 2.65 0 1 1 0 4.7v2.65a2 2 0 0 1-2 2H5.25a2 2 0 0 1-2-2z",
    ],
    peak: "M7.75 14l2 2 3.75-4.2",
    motion: "draw",
  },
  queue: {
    means: "What is waiting to be done",
    words: ["backlog", "waiting"],
    line: "M4.1 13.75h15.8M4.1 19h15.8",
    spots: [
      "M5.65 3.75h12.7a2.4 2.4 0 0 1 2.4 2.4v0.7a2.4 2.4 0 0 1-2.4 2.4h-12.7a2.4 2.4 0 0 1-2.4-2.4v-0.7a2.4 2.4 0 0 1 2.4-2.4z",
    ],
    motion: "rise",
  },
  takeover: {
    means: "A person takes control",
    words: ["intervene", "step in"],
    body: [
      "M2.75 19.4a5.7 5.4 0 0 1 11.4 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      "M4.9 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
    ],
    peak: "M21.25 10h-5.5M18.75 7l-3 3 3 3",
    motion: "slide",
  },
  instant: {
    means: "Happens right away",
    words: ["bolt", "fast", "quick"],
    spots: [
      "M13.34 6.21A1.15 1.15 0 0 0 11.28 5.46L6.36 11.97A1.15 1.15 0 0 0 7.27 13.8L10.46 13.8A0.39 0.39 0 0 1 10.84 14.21L10.66 17.79A1.15 1.15 0 0 0 12.72 18.54L17.64 12.03A1.15 1.15 0 0 0 16.73 10.2L13.54 10.2A0.39 0.39 0 0 1 13.16 9.79z",
    ],
    motion: "pop",
    origin: [12, 12],
  },
} satisfies Drawings;
