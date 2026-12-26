import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "AudioClip",
  category: "data-display",
  status: "beta",
  since: "0.5",
  summary:
    "Plays a short recording, such as a voice message, with its waveform, the time, the speed and a transcript.",
  behavior: [
    "The waveform is drawn from the loudness values that the app gives. Without them, it is a plain bar. Either one moves the recording when dragged.",
    "Given the length, the browser fetches nothing until the recording plays, so a long list of messages stays light.",
    "Starting one recording pauses the other one that plays.",
    "The speed button goes through 1, 1.5 and 2, and people can hear the same pitch at each.",
    "A recording that the browser cannot play says so, and the transcript stays. Pressing Play tries again.",
    "Give a transcript whenever there is one. People who cannot hear the recording have no other way to it.",
  ],
  parts: {
    root: { element: "div" },
    player: { element: "div" },
    play: { element: "button" },
    track: { element: "div" },
    wave: { element: "svg" },
    played: { element: "path" },
    position: { element: "input" },
    time: { element: "span" },
    speed: { element: "button" },
    error: { element: "p" },
    transcript: { element: "details" },
    summary: { element: "summary" },
  },
  props: {},
  data: {
    "aria-label": { type: "string", required: true, holds: "What the recording is" },
    src: { type: "url", required: true, loads: "audio", holds: "The address of the recording" },
    duration: { type: "number", holds: "The length in seconds" },
    peaks: { type: "list", of: "number", holds: "Loudness from 0 to 1, evenly spaced over time" },
    transcript: { type: "content", holds: "What is said" },
  },
  spoken: {
    "The sound cannot be played": {
      says: "audioClip.failed",
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-audio-clip" role="group" aria-label="Voice message" style="--culmen-audio-clip-percent: 0%;"><audio src="/voice-message.mp3" preload="none"></audio><div class="culmen-audio-clip__player"><button class="culmen-button culmen-icon-button culmen-audio-clip__play" type="button" aria-label="Play" data-variant="solid" data-size="md"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use href="#play"></use></svg></span></button><div class="culmen-audio-clip__track"><input class="culmen-audio-clip__position" type="range" min="0" max="42" step="any" aria-label="Position" aria-valuetext="0:00 of 0:42"></div><span class="culmen-audio-clip__time">0:42</span><button class="culmen-button culmen-audio-clip__speed" type="button" aria-label="Speed, 1×" data-variant="ghost" data-size="sm"><span class="culmen-button__label">1×</span></button></div><details class="culmen-audio-clip__transcript"><summary class="culmen-audio-clip__summary">Transcript</summary>The second wait is still too short.</details></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-playing"],
  cssVars: ["--culmen-audio-clip-played", "--culmen-audio-clip-rest"],
  keyboard: {
    "Enter / Space": "play or pause from the button, or change the speed",
    "ArrowRight / ArrowLeft": "from the waveform, move 5 seconds on or back",
    "Home / End": "from the waveform, move to the start or the end",
  },
  a11y: {
    role: "group",
    wcag: ["1.1.1", "1.2.1", "1.4.2", "1.4.11", "2.1.1", "2.4.7", "2.5.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["audio player", "voice message"],
  useWhen: [
    "A message or a note holds a short recording",
    "A response can be heard as well as read",
  ],
  doNotUseWhen: [
    "Recording what a person says: use the voice input of the prompt",
    "The recording is a file to keep, not to hear: use Attachments",
  ],
});
