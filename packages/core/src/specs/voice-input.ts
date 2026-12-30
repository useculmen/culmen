import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "VoiceInput",
  category: "conversation",
  status: "beta",
  since: "0.4",
  summary:
    "Lets a person speak instead of type: one button records, a second press hands the sound to the app, which turns it into text.",
  behavior: [
    "`onRecord` gets the sound as a Blob and its length in seconds. The app sends it to its own speech service and puts the text in a field the person can still change. No sound leaves the page by itself.",
    "`onListen` gets the sound while the person speaks, as pieces of one recording to join in order, about four each second. They end when the person stops, and the signal aborts when they discard it. When its promise settles first, recording stops. `onRecord` still gets the whole sound at the end, if it is given.",
    "While the promise that `onRecord` or `onListen` returns is open after the person stops, the status says that the text is being written and the button takes no press. A promise that fails shows a message, and the next press starts again.",
    "`disabled` takes no new recording. One that runs can still be stopped or discarded.",
    "Discard, or Escape while it records, drops the sound. So does removing the component.",
    "The browser asks for the microphone on the first press. A second press then stops waiting. The message says when the browser refuses, or when there is no microphone.",
    "`microphone` is the id of the microphone to use. When it is not connected, the browser takes the default one. A change counts from the next recording. `watchMicrophones` from @culmen/core gives the app the ids and names for its own Select, and again when one is plugged in or out. It never asks for the microphone, so the list is empty until the person has allowed it once.",
    "Recording stops by itself after `maxDuration` seconds, and when the microphone is unplugged. The app still gets what was said.",
    "The code that records loads on the first press. The bars follow the voice without a change to the page's layout.",
  ],
  parts: {
    root: { element: "div" },
    toggle: { element: "button" },
    level: { element: "span" },
    time: { element: "span" },
    discard: { element: "button" },
    status: { element: "span" },
  },
  props: { disabled: { type: "boolean", default: false } },
  needsApp: true,
  data: {
    maxDuration: { type: "number", holds: "The seconds after which recording stops by itself" },
    microphone: {
      type: "string",
      holds: "The id of the microphone to use. The browser's default one when not given",
    },
  },
  other: {
    onRecord:
      "Runs when a recording is stopped, with the sound and its length in seconds; a returned promise shows Writing it down until it is done",
    onListen:
      "Runs when recording starts, with the sound in pieces; resolving ends the recording, and the signal aborts on discard",
  },
  spoken: {
    "The recording starts, ends or fails": {
      says: { holds: "The status line" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-voice-input" role="group" aria-label="Voice input" data-status="idle"><button aria-label="Speak" type="button" class="culmen-button culmen-icon-button culmen-voice-input__toggle" data-variant="ghost" data-size="md"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use href="#microphone"></use></svg></span></button><span class="culmen-voice-input__status" role="status"></span></div>',
    slots: {},
    attributes: { disabled: { on: ".culmen-voice-input__toggle", name: "disabled" } },
  },
  dataAttributes: ["data-status"],
  cssVars: ["--culmen-voice-input-level", "--culmen-voice-input-color"],
  keyboard: {
    Enter: "start, or stop and use the sound",
    Escape: "discard the sound while it records",
  },
  a11y: { role: "group", wcag: ["1.4.1", "2.1.1", "2.4.3", "2.5.8", "4.1.2", "4.1.3"] },
  searchWords: ["dictation", "microphone", "speech to text", "voice recorder"],
  useWhen: [
    "A person writes to an agent on a phone, or has their hands full, and typing is slow",
    "Beside a PromptInput, so that the person can read and change the text before they send it",
  ],
  doNotUseWhen: [
    "The app has no speech service: the browser's own keyboard already offers dictation",
    "The person sends a sound file: use FileUpload",
    "Speaking is the only way to give the answer: always offer a field too",
  ],
});
