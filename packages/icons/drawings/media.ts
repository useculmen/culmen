import type { Drawings } from "../scripts/draw.ts";

export default {
  image: {
    means: "A picture",
    words: ["photo", "picture"],
    body: [
      "M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z",
    ],
    detail: "M5.4 16.4l3-3a2.4 2.4 0 0 1 3.4 0l4.2 4.2",
    spots: ["M14 8.9a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 1 0-3.8 0z"],
    motion: "rise",
  },
  camera: {
    means: "Take a picture",
    words: ["photo", "capture"],
    body: [
      "M6 7h1.1a2 2 0 0 0 1.7-0.95l0.75-1.2A2 2 0 0 1 11.25 3.9h1.5a2 2 0 0 1 1.7 0.95l0.75 1.2a2 2 0 0 0 1.7 0.95H18a3.25 3.25 0 0 1 3.25 3.25v6.5A3.25 3.25 0 0 1 18 20H6a3.25 3.25 0 0 1-3.25-3.25v-6.5A3.25 3.25 0 0 1 6 7z",
    ],
    spots: ["M8.9 13.2a3.1 3.1 0 1 0 6.2 0 3.1 3.1 0 1 0-6.2 0z"],
    motion: "pop",
    origin: [12, 13.2],
  },
  video: {
    means: "Moving pictures",
    words: ["clip", "recording"],
    body: ["M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z"],
    spots: [
      "M10 9.4v5.2a0.85 0.85 0 0 0 1.3 0.72l4.1-2.6a0.85 0.85 0 0 0 0-1.44l-4.1-2.6a0.85 0.85 0 0 0-1.3 0.72z",
    ],
    motion: "pop",
    origin: [12.4, 12],
  },
  "video-off": {
    means: "The camera is off",
    words: ["no video"],
    body: ["M6.75 4.5h10.5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z"],
    peak: "M3.5 3.5l17 17",
    motion: "draw",
  },
  microphone: {
    means: "Speak or record",
    words: ["mic", "voice", "dictate"],
    body: [
      "M12 2.75h0a3.5 3.5 0 0 1 3.5 3.5v4.5a3.5 3.5 0 0 1-3.5 3.5h0a3.5 3.5 0 0 1-3.5-3.5v-4.5a3.5 3.5 0 0 1 3.5-3.5z",
    ],
    peak: "M4.75 11a7.25 7.25 0 0 0 14.5 0M12 18.4v2.6",
    motion: "dip",
  },
  "microphone-off": {
    means: "The microphone is off",
    words: ["muted", "no mic"],
    body: [
      "M12 2.75h0a3.5 3.5 0 0 1 3.5 3.5v4.5a3.5 3.5 0 0 1-3.5 3.5h0a3.5 3.5 0 0 1-3.5-3.5v-4.5a3.5 3.5 0 0 1 3.5-3.5z",
    ],
    line: "M4.75 11a7.25 7.25 0 0 0 14.5 0M12 18.4v2.6",
    peak: "M3.5 3.5l17 17",
    motion: "draw",
  },
  volume: {
    means: "Sound is on",
    words: ["speaker", "sound"],
    body: [
      "M3 10.5A1.75 1.75 0 0 1 4.75 8.75h2.1L11 5.2a0.95 0.95 0 0 1 1.55 0.75v12.1a0.95 0.95 0 0 1-1.55 0.75l-4.15-3.55h-2.1A1.75 1.75 0 0 1 3 13.5z",
    ],
    peak: "M16 9a4.6 4.6 0 0 1 0 6M19 6.25a8.4 8.4 0 0 1 0 11.5",
    motion: "draw",
  },
  "volume-off": {
    means: "Sound is off",
    words: ["mute", "silent"],
    body: [
      "M3 10.5A1.75 1.75 0 0 1 4.75 8.75h2.1L11 5.2a0.95 0.95 0 0 1 1.55 0.75v12.1a0.95 0.95 0 0 1-1.55 0.75l-4.15-3.55h-2.1A1.75 1.75 0 0 1 3 13.5z",
    ],
    peak: "M16 9.5l5 5M21 9.5l-5 5",
    motion: "pop",
    origin: [18.5, 12],
  },
  headphones: {
    means: "Listen in private",
    words: ["headset", "audio"],
    line: "M3.75 14.5V12a8.25 8.25 0 0 1 16.5 0v2.5",
    spots: [
      "M5.35 13.4h0.4a1.75 1.75 0 0 1 1.75 1.75v3.1a1.75 1.75 0 0 1-1.75 1.75h-0.4a1.75 1.75 0 0 1-1.75-1.75v-3.1a1.75 1.75 0 0 1 1.75-1.75z",
      "M18.25 13.4h0.4a1.75 1.75 0 0 1 1.75 1.75v3.1a1.75 1.75 0 0 1-1.75 1.75h-0.4a1.75 1.75 0 0 1-1.75-1.75v-3.1a1.75 1.75 0 0 1 1.75-1.75z",
    ],
    motion: "pop",
    origin: [12, 16],
    overlap: "line",
  },
  music: {
    means: "A song",
    words: ["audio", "note"],
    line: "M9.25 17.4V6.6a1.75 1.75 0 0 1 1.35-1.7l7.4-1.75a1 1 0 0 1 1.25 1V15",
    spots: [
      "M3.5 17.6a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
      "M13.5 15.4a2.9 2.9 0 1 0 5.8 0 2.9 2.9 0 1 0-5.8 0z",
    ],
    motion: "rise",
    overlap: "line",
  },
  movie: {
    means: "A film",
    words: ["film", "cinema"],
    body: [
      "M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z",
    ],
    detail: "M7.5 3.75v16.5M2.75 9.25H7.5M2.75 14.75H7.5",
    peak: "M12.25 9.25v5.5l4.5-2.75z",
    motion: "pop",
    origin: [14, 12],
  },
  play: {
    means: "Start the sound or video",
    words: ["start"],
    spots: [
      "M5.9 6.49A1.6 1.6 0 0 1 8.35 5.13L17.17 10.64A1.6 1.6 0 0 1 17.17 13.36L8.35 18.87A1.6 1.6 0 0 1 5.9 17.51z",
    ],
    motion: "pop",
    origin: [11, 12],
  },
  pause: {
    means: "Stop for a moment",
    words: ["hold"],
    spots: [
      "M7 4h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z",
      "M16 4h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2z",
    ],
    motion: "pop",
    origin: [12, 12],
  },
  stop: {
    means: "End it",
    words: ["halt", "end"],
    spots: [
      "M8 4.5h8a3.5 3.5 0 0 1 3.5 3.5v8a3.5 3.5 0 0 1-3.5 3.5h-8a3.5 3.5 0 0 1-3.5-3.5v-8a3.5 3.5 0 0 1 3.5-3.5z",
    ],
    motion: "pop",
    origin: [12, 12],
  },
  record: {
    means: "Save the sound or video",
    words: ["capture"],
    body: ["M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z"],
    spots: ["M7.4 12a4.6 4.6 0 1 0 9.2 0 4.6 4.6 0 1 0 -9.2 0z"],
    motion: "pop",
    origin: [12, 12],
    filled: true,
  },
  "skip-next": {
    means: "Go to the next track",
    words: ["next"],
    line: "M19.25 5.25v13.5",
    spots: [
      "M4.5 7.99A1.6 1.6 0 0 1 6.95 6.63L13.37 10.64A1.6 1.6 0 0 1 13.37 13.36L6.95 17.37A1.6 1.6 0 0 1 4.5 16.01z",
    ],
    motion: "slide",
  },
  "skip-previous": {
    means: "Go to the track before",
    words: ["previous"],
    line: "M4.75 5.25v13.5",
    spots: [
      "M17.05 6.64A1.6 1.6 0 0 1 19.5 7.99L19.5 16.01A1.6 1.6 0 0 1 17.05 17.36L10.66 13.36A1.6 1.6 0 0 1 10.66 10.64z",
    ],
    motion: "pop",
    origin: [14, 12],
  },
  "fast-forward": {
    means: "Move ahead quickly",
    words: ["ahead", "speed"],
    body: [
      "M2.9 8.19A1.5 1.5 0 0 1 5.23 6.94L11 10.75A1.5 1.5 0 0 1 11 13.25L5.23 17.06A1.5 1.5 0 0 1 2.9 15.81z",
    ],
    spots: [
      "M12.4 8.19A1.5 1.5 0 0 1 14.73 6.94L20.5 10.75A1.5 1.5 0 0 1 20.5 13.25L14.73 17.06A1.5 1.5 0 0 1 12.4 15.81z",
    ],
    motion: "slide",
  },
  rewind: {
    means: "Move back quickly",
    words: ["back"],
    body: [
      "M21.1 15.81A1.5 1.5 0 0 1 18.77 17.06L13 13.25A1.5 1.5 0 0 1 13 10.75L18.77 6.94A1.5 1.5 0 0 1 21.1 8.19z",
    ],
    spots: [
      "M11.6 15.81A1.5 1.5 0 0 1 9.27 17.06L3.5 13.25A1.5 1.5 0 0 1 3.5 10.75L9.27 6.94A1.5 1.5 0 0 1 11.6 8.19z",
    ],
    motion: "pop",
    origin: [7, 12],
  },
  repeat: {
    means: "Play it again and again",
    words: ["loop"],
    line: "M20.5 12.5v1a4 4 0 0 1-4 4H4M7.5 14l-3.5 3.5L7.5 21",
    peak: "M3.5 11.5v-1a4 4 0 0 1 4-4H20M16.5 3l3.5 3.5L16.5 10",
    motion: "slide",
  },
  shuffle: {
    means: "Play in a mixed order",
    words: ["random", "mix"],
    line: "M3 6.75h2.4a5 5 0 0 1 4.1 2.15l4.4 6.2a5 5 0 0 0 4.1 2.15h2.75M17.75 14.25l3 3-3 3",
    peak: "M3 17.25h2.4a5 5 0 0 0 4.1-2.15l4.4-6.2A5 5 0 0 1 18 6.75h2.75M17.75 3.75l3 3-3 3",
    motion: "draw",
  },
  caption: {
    means: "Words shown with the video",
    words: ["subtitles", "cc"],
    body: [
      "M6.75 3.75h10.5a4 4 0 0 1 4 4v8.5a4 4 0 0 1-4 4h-10.5a4 4 0 0 1-4-4v-8.5a4 4 0 0 1 4-4z",
    ],
    peak: "M6.5 12h4.25M14 12h3.5M6.5 15.75h2.25M12 15.75h5.5",
    motion: "draw",
  },
  "screen-share": {
    means: "Show others this screen",
    words: ["present", "cast"],
    body: [
      "M6.5 3.5h11a3.75 3.75 0 0 1 3.75 3.75v5.75a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.75a3.75 3.75 0 0 1 3.75-3.75z",
    ],
    line: "M8 20.5h8",
    peak: "M12 13.1V7.2M9.4 9.6L12 7l2.6 2.6",
    motion: "rise",
  },
  desktop: {
    means: "A computer screen",
    words: ["monitor", "computer"],
    body: [
      "M6.5 3.5h11a3.75 3.75 0 0 1 3.75 3.75v5.75a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.75a3.75 3.75 0 0 1 3.75-3.75z",
    ],
    peak: "M8 20.5h8",
    motion: "draw",
  },
  mobile: {
    means: "A phone screen",
    words: ["phone", "smartphone"],
    body: [
      "M9.5 2.75h5a3.5 3.5 0 0 1 3.5 3.5v11.5a3.5 3.5 0 0 1-3.5 3.5h-5a3.5 3.5 0 0 1-3.5-3.5v-11.5a3.5 3.5 0 0 1 3.5-3.5z",
    ],
    peak: "M10.75 17.25h2.5",
    motion: "draw",
  },
  tablet: {
    means: "A tablet screen",
    words: ["device"],
    body: [
      "M7.5 2.75h9a3.75 3.75 0 0 1 3.75 3.75v11a3.75 3.75 0 0 1-3.75 3.75h-9a3.75 3.75 0 0 1-3.75-3.75v-11a3.75 3.75 0 0 1 3.75-3.75z",
    ],
    peak: "M10 17.25h4",
    motion: "draw",
  },
  keyboard: {
    means: "Type or use shortcuts",
    words: ["keys", "typing"],
    body: [
      "M6.5 5.5h11a3.75 3.75 0 0 1 3.75 3.75v5.5a3.75 3.75 0 0 1-3.75 3.75h-11a3.75 3.75 0 0 1-3.75-3.75v-5.5a3.75 3.75 0 0 1 3.75-3.75z",
    ],
    detail: "M6.75 9.75h0.01M10.25 9.75h0.01M13.75 9.75h0.01M17.25 9.75h0.01",
    peak: "M8 14.4h8",
    motion: "draw",
  },
  wifi: {
    means: "Connected",
    words: ["online", "network"],
    line: "M2.75 9.75a13.2 13.2 0 0 1 18.5 0M6.1 13.4a8.4 8.4 0 0 1 11.8 0",
    spots: ["M10.25 18.25a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z"],
    motion: "pop",
    origin: [12, 18.25],
  },
  "wifi-off": {
    means: "Not connected",
    words: ["offline", "no network"],
    body: [],
    line: "M2.75 9.75a13.2 13.2 0 0 1 18.5 0M6.1 13.4a8.4 8.4 0 0 1 11.8 0M11.5 18.4a0.5 0.5 0 1 0 1 0 0.5 0.5 0 1 0-1 0z",
    peak: "M3.5 3.5l17 17",
    motion: "draw",
  },
  power: {
    means: "Turn it on or off",
    words: ["on", "off", "shut down"],
    line: "M7.2 5.7a8.4 8.4 0 1 0 9.6 0",
    peak: "M12 2.75v8.5",
    motion: "dip",
  },
  battery: {
    means: "How much charge is left",
    words: ["charge", "energy"],
    body: [
      "M6.25 6.5h8.75a3.5 3.5 0 0 1 3.5 3.5v4a3.5 3.5 0 0 1-3.5 3.5h-8.75a3.5 3.5 0 0 1-3.5-3.5v-4a3.5 3.5 0 0 1 3.5-3.5z",
    ],
    line: "M21.4 10.75v2.5",
    spots: [
      "M7.05 9.5h3.4a1.3 1.3 0 0 1 1.3 1.3v2.4a1.3 1.3 0 0 1-1.3 1.3h-3.4a1.3 1.3 0 0 1-1.3-1.3v-2.4a1.3 1.3 0 0 1 1.3-1.3z",
    ],
    motion: "slide",
    filled: true,
  },
} satisfies Drawings;
