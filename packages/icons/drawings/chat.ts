import type { Drawings } from "../scripts/draw.ts";

export default {
  message: {
    means: "Talk with someone",
    words: ["chat", "talk"],
    body: [
      "M12 3.5c5.1 0 9.25 3.45 9.25 7.9S17.1 19.3 12 19.3c-1 0-2-0.13-2.9-0.38L5.3 20.7a0.85 0.85 0 0 1-1.2-0.9l0.5-3.1a7.3 7.3 0 0 1-1.85-5.3C2.75 6.95 6.9 3.5 12 3.5z",
    ],
    spots: [
      "M6.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0zM10.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0zM14.65 11.4a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 1 0-2.7 0z",
    ],
    motion: "rise",
  },
  conversation: {
    means: "Messages back and forth",
    words: ["chat", "discussion"],
    body: [
      "M6.25 3.25h6.5A3.5 3.5 0 0 1 16.25 6.75v2.5a3.5 3.5 0 0 1-3.5 3.5H8.1l-2.7 2.2a0.75 0.75 0 0 1-1.2-0.6V12.3a3.5 3.5 0 0 1-1.45-2.85v-2.7a3.5 3.5 0 0 1 3.5-3.5z",
    ],
    spots: [
      "M13.25 12.25h4.75a3.25 3.25 0 0 1 3.25 3.25v1.1a3.25 3.25 0 0 1-1.4 2.7v1.3a0.7 0.7 0 0 1-1.15 0.55l-1.6-1.3h-3.85a3.25 3.25 0 0 1-3.25-3.25v-1.1a3.25 3.25 0 0 1 3.25-3.25z",
    ],
    motion: "pop",
    origin: [15.5, 16],
  },
  comment: {
    means: "A remark on something",
    words: ["remark", "feedback"],
    body: [
      "M7 3.5h10a4.25 4.25 0 0 1 4.25 4.25v5.5A4.25 4.25 0 0 1 17 17.5h-4.3l-4.1 3.2a0.9 0.9 0 0 1-1.45-0.7v-2.5H7a4.25 4.25 0 0 1-4.25-4.25v-5.5A4.25 4.25 0 0 1 7 3.5z",
    ],
    peak: "M7.5 8.5h9M7.5 12.5h4.5",
    motion: "draw",
  },
  mention: {
    means: "Call someone by name",
    words: ["at", "notify"],
    line: "M15.75 12v1.25a2.75 2.75 0 0 0 5.5 0V12a9.25 9.25 0 1 0-3.7 7.4",
    spots: ["M8.25 12a3.75 3.75 0 1 0 7.5 0 3.75 3.75 0 1 0-7.5 0z"],
    motion: "pop",
    origin: [12, 12],
  },
  channel: {
    means: "A place for one topic",
    words: ["hash", "room"],
    line: "M9.75 4L7.25 20M16.75 4l-2.5 16",
    peak: "M4.5 9h15.75M3.75 15h15.75",
    motion: "draw",
    overlap: "line",
  },
  send: {
    means: "Send it off",
    words: ["submit", "paper plane"],
    body: [
      "M20.9 4.35L15.2 19.9a1.35 1.35 0 0 1-2.5 0.1L9.75 14.25 4 11.3a1.35 1.35 0 0 1 0.1-2.5L19.65 3.1a0.98 0.98 0 0 1 1.25 1.25z",
    ],
    peak: "M10.6 13.4l4-4",
    motion: "fly",
    moves: "all",
  },
  reply: {
    means: "Answer this message",
    words: ["respond", "answer"],
    line: "M9 4.75l-5.5 5.5 5.5 5.5M3.75 10.25h9.75a7 7 0 0 1 7 7v1.5",
    motion: "slide",
    moves: "all",
  },
  forward: {
    means: "Pass this message on",
    words: ["pass on"],
    line: "M15 4.75l5.5 5.5-5.5 5.5M20.25 10.25H10.5a7 7 0 0 0-7 7v1.5",
    motion: "slide",
    moves: "all",
  },
  mail: {
    means: "Email",
    words: ["envelope", "letter"],
    body: [
      "M6.5 4.75h11a3.75 3.75 0 0 1 3.75 3.75v7a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-7a3.75 3.75 0 0 1 3.75-3.75z",
    ],
    peak: "M7 9.6l3.35 2.6a2.7 2.7 0 0 0 3.3 0L17 9.6",
    motion: "dip",
  },
  "mail-open": {
    means: "An email that was read",
    words: ["read", "opened"],
    body: [
      "M2.75 9.9a3 3 0 0 1 1.4-2.55l6.2-3.9a3.1 3.1 0 0 1 3.3 0l6.2 3.9a3 3 0 0 1 1.4 2.55v7.35a3.5 3.5 0 0 1-3.5 3.5H6.25a3.5 3.5 0 0 1-3.5-3.5z",
    ],
    peak: "M7 12.3l3.4 2.4a2.8 2.8 0 0 0 3.2 0l3.4-2.4",
    motion: "rise",
  },
  inbox: {
    means: "Where new things arrive",
    words: ["incoming", "tray"],
    body: [
      "M7.25 3.5h9.5a4.25 4.25 0 0 1 4.25 4.25v8.5a4.25 4.25 0 0 1-4.25 4.25h-9.5a4.25 4.25 0 0 1-4.25-4.25v-8.5a4.25 4.25 0 0 1 4.25-4.25z",
    ],
    peak: "M6.5 13.25h2.1l1.4 2.4h4l1.4-2.4h2.1",
    motion: "draw",
  },
  person: {
    means: "One person",
    words: ["user", "profile"],
    body: ["M4.25 20a7.75 6.25 0 0 1 15.5 0 0.9 0.9 0 0 1-0.9 0.9H5.15a0.9 0.9 0 0 1-0.9-0.9z"],
    spots: ["M8.15 6.75a3.85 3.85 0 1 0 7.7 0 3.85 3.85 0 1 0-7.7 0z"],
    motion: "nod",
  },
  people: {
    means: "More than one person",
    words: ["users", "group"],
    body: [
      "M2.75 19.6a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      "M5.35 7.75a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0z",
    ],
    peak: "M16.1 4.6a3.4 3.4 0 0 1 0 6.3M18 14.9a6 6 0 0 1 3 4.6",
    motion: "rise",
  },
  "person-add": {
    means: "Invite someone",
    words: ["user add", "invite"],
    body: [
      "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
    ],
    peak: "M18.25 7.25v6M15.25 10.25h6",
    motion: "pop",
    origin: [18.25, 10.25],
  },
  "person-check": {
    means: "This person is confirmed",
    words: ["user check", "verified"],
    body: [
      "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
    ],
    peak: "M15.4 10.5l2 2 3.85-4.3",
    motion: "draw",
  },
  "person-remove": {
    means: "Take someone out",
    words: ["user remove", "kick"],
    body: [
      "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
    ],
    peak: "M16 8.1l4.4 4.4M20.4 8.1L16 12.5",
    motion: "pop",
    origin: [18.25, 10.25],
  },
  account: {
    means: "Your own profile",
    words: ["user", "me"],
    body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
    spots: [
      "M9.6 9.2a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0 -4.8 0z",
      "M7.9 16.75a4.1 3.3 0 0 1 8.2 0 0.75 0.75 0 0 1-0.75 0.75h-6.7a0.75 0.75 0 0 1-0.75-0.75z",
    ],
    motion: "nod",
    filled: true,
  },
  identity: {
    means: "Proof of who someone is",
    words: ["id", "badge", "card"],
    body: ["M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z"],
    detail: "M14.25 10h3.5M14.25 14h3.5",
    spots: [
      "M7 9.2a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0 -3.4 0z",
      "M5.7 15a3 2 0 0 1 6 0 0.7 0.7 0 0 1-0.7 0.7h-4.600a0.7 0.7 0 0 1-0.7-0.7z",
    ],
    motion: "nod",
  },
  team: {
    means: "People who work together",
    words: ["group", "crew"],
    body: [
      "M6.4 19.6a5.6 5 0 0 1 11.2 0 0.85 0.85 0 0 1-0.85 0.85h-9.5a0.85 0.85 0 0 1-0.85-0.85z",
    ],
    line: "M5.4 5.6a2.5 2.5 0 0 0 0 4.9M18.6 5.6a2.5 2.5 0 0 1 0 4.9M4.6 14.2a5 5 0 0 0-2.1 3.2M19.4 14.2a5 5 0 0 1 2.1 3.2",
    spots: ["M8.6 7.6a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0z"],
    motion: "nod",
  },
  role: {
    means: "What a person may do",
    words: ["permission", "access"],
    body: [
      "M2.75 19.4a6 5.4 0 0 1 12 0 0.85 0.85 0 0 1-0.85 0.85H3.6a0.85 0.85 0 0 1-0.85-0.85z",
      "M5.25 7.4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0z",
    ],
    spots: [
      "M17.75 6.1a1 1 0 0 1 0.7 0l2.4 0.85a0.8 0.8 0 0 1 0.55 0.75v2.6c0 2-1.35 3.4-3 4.1a0.8 0.8 0 0 1-0.6 0c-1.65-0.7-3-2.1-3-4.1V7.7a0.8 0.8 0 0 1 0.55-0.75z",
    ],
    motion: "pop",
    origin: [18.1, 10.2],
    filled: true,
  },
  reaction: {
    means: "Answer with an emoji",
    words: ["smile", "emoji"],
    body: ["M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0z"],
    detail: "M9 9.4v0.6M15 9.4v0.6",
    peak: "M8 14a4.7 4.7 0 0 0 8 0",
    motion: "draw",
  },
  like: {
    means: "This is good",
    words: ["thumbs up", "good"],
    body: [
      "M8.25 10.4l3-6.4a1.55 1.55 0 0 1 2.95 0.65V8.9h4.25a2.5 2.5 0 0 1 2.45 3l-1.2 6a2.9 2.9 0 0 1-2.85 2.35h-7.6a1 1 0 0 1-1-1z",
    ],
    peak: "M4 11v9",
    motion: "sweep",
    origin: [4, 20],
    moves: "all",
  },
  dislike: {
    means: "This is not good",
    words: ["thumbs down", "bad"],
    body: [
      "M8.25 13.6l3 6.4a1.55 1.55 0 0 0 2.95-0.65V15.1h4.25a2.5 2.5 0 0 0 2.45-3l-1.2-6a2.9 2.9 0 0 0-2.85-2.35h-7.6a1 1 0 0 0-1 1z",
    ],
    peak: "M4 13V4",
    motion: "tilt",
    origin: [4, 4],
    moves: "all",
  },
  call: {
    means: "Talk by phone",
    words: ["phone", "ring"],
    body: [
      "M5.3 3.25h2.5a1.65 1.65 0 0 1 1.55 1.15l0.9 2.8a1.65 1.65 0 0 1-0.5 1.75L8.3 10.2a12 12 0 0 0 5.5 5.5l1.25-1.45a1.65 1.65 0 0 1 1.75-0.5l2.8 0.9a1.65 1.65 0 0 1 1.15 1.55v2.5a2 2 0 0 1-2.15 2.05A17 17 0 0 1 3.25 5.4 2 2 0 0 1 5.3 3.25z",
    ],
    peak: "M14.5 3.5a6.3 6.3 0 0 1 6 6",
    motion: "swing",
    origin: [8.5, 15.5],
    moves: "all",
  },
  announcement: {
    means: "News for everyone",
    words: ["megaphone", "broadcast"],
    body: [
      "M2.75 9.93A1.9 1.9 0 0 1 4 8.15L13.95 4.53A1.9 1.9 0 0 1 16.5 6.31L16.5 16.19A1.9 1.9 0 0 1 13.95 17.97L4 14.35A1.9 1.9 0 0 1 2.75 12.57z",
    ],
    line: "M6.6 15.2l0.7 3.6a2 2 0 0 0 3.95-0.35v-1.4",
    peak: "M20.4 9v4.5",
    motion: "draw",
  },
  translate: {
    means: "Put it in another language",
    words: ["translation"],
    line: "M3 5.6h10.25M8.1 3.25v2.35M11.4 5.6c-0.7 3.9-3.6 7.1-7.9 8.65M5.2 8.9c1 2.2 2.3 3.7 4.4 4.8",
    peak: "M12.25 20.5l4.4-9.75 4.4 9.75M13.7 17.5h5.9",
    motion: "rise",
  },
  language: {
    means: "Choose the language",
    words: ["locale"],
    body: [
      "M7 3.5h10a4.25 4.25 0 0 1 4.25 4.25v5.5A4.25 4.25 0 0 1 17 17.5h-4.3l-4.1 3.2a0.9 0.9 0 0 1-1.45-0.7v-2.5H7a4.25 4.25 0 0 1-4.25-4.25v-5.5A4.25 4.25 0 0 1 7 3.5z",
    ],
    peak: "M9 13.4l3-6.65 3 6.65M10.1 11.25h3.8",
    motion: "draw",
  },
  "emoji-add": {
    means: "Add a reaction",
    words: ["react", "emoji"],
    body: ["M2.75 13.25a8 8 0 1 0 16 0 8 8 0 1 0-16 0z"],
    detail: "M8.25 11.4v0.4M13.25 11.4v0.4M7.6 15.6a4 4 0 0 0 6.3 0",
    peak: "M18.75 2.75v5.5M16 5.5h5.5",
    motion: "pop",
    origin: [18.75, 5.5],
  },
  mute: {
    means: "Stop hearing from this",
    words: ["silence"],
    body: [
      "M7 3.5h10a4.25 4.25 0 0 1 4.25 4.25v5.5A4.25 4.25 0 0 1 17 17.5h-4.3l-4.1 3.2a0.9 0.9 0 0 1-1.45-0.7v-2.5H7a4.25 4.25 0 0 1-4.25-4.25v-5.5A4.25 4.25 0 0 1 7 3.5z",
    ],
    peak: "M3.5 3.5l17 17",
    motion: "draw",
  },
  thread: {
    means: "Replies kept together",
    words: ["replies", "nested"],
    body: [
      "M6.25 3.25h11.5a3 3 0 0 1 3 3v0.75a3 3 0 0 1-3 3h-11.5a3 3 0 0 1-3-3v-0.75a3 3 0 0 1 3-3z",
    ],
    line: "M6.25 10v3.75a3.5 3.5 0 0 0 3.5 3.5h0.25",
    spots: [
      "M15.85 13.9h2.3a2.6 2.6 0 0 1 2.6 2.6v1.55a2.6 2.6 0 0 1-2.6 2.6h-2.3a2.6 2.6 0 0 1-2.6-2.6v-1.55a2.6 2.6 0 0 1 2.6-2.6z",
    ],
    motion: "slide",
  },
} satisfies Drawings;
