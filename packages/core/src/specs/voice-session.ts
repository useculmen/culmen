import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "VoiceSession",
  category: "conversation",
  status: "beta",
  since: "0.6",
  summary:
    "A live spoken conversation with an agent: one button starts and ends it, and captions show the words as they are heard.",
  behavior: [
    "`transport` connects to a realtime voice service. Give a function that imports it, and its code loads on the first press.",
    "What both sides say goes into `log` as messages of the run, so Conversation shows a spoken turn like a typed one.",
    "When the person speaks over the agent, or presses Stop speaking, the message keeps only the words that were played. The transport tells the service where the agent was cut off.",
    "Captions are most accurate when the voice service sends the time of each word. Without those times the words are worked out from the pauses in the sound, and a cut can be a word or two early or late.",
    "Escape stops the agent from speaking and does not end the conversation.",
    "`operateByVoice` from @culmen/core/engines/voice-operator wraps a transport, so the agent can use the actions that the app offers its operator. With `createPointing` the agent also learns what the person pointed at while they said this, these or that. The caption names those things in brackets and they get a dashed outline, so the person sees what was understood. This is in beta and can misread what a person points at, so every change must wait until the person keeps it, for example in ChangeReview. An app must not turn that off.",
    "A change that is still running stops when the person speaks again.",
    "A spoken word never answers an approval. Show it in RequestInbox or ApprovalRequest, where a person presses the answer.",
    "`microphone` is the id of the microphone to use. When it is not connected, the browser takes the default one. A change counts from the next conversation. `watchMicrophones` from @culmen/core gives the app the ids and names for its own Select, and again when one is plugged in or out. It never asks for the microphone, so the list is empty until the person has allowed it once.",
    "Muting stops the sound of the microphone at once. The agent goes on speaking.",
    "Removing the component ends the conversation and lets go of the microphone. The run itself goes on.",
    "The words are not announced, because a screen reader would talk over the voice. The status says when the conversation is connected, over or cut off. Other announcements wait while someone speaks.",
  ],
  parts: {
    root: { element: "div" },
    bar: { element: "div" },
    toggle: { element: "button" },
    speaker: { element: "span" },
    level: { element: "span" },
    controls: { element: "div" },
    status: { element: "span" },
  },
  props: { disabled: { type: "boolean", default: false } },
  needsApp: true,
  state: { captions: { type: "boolean", holds: "Whether the captions show" } },
  other: {
    transport:
      "The connection to the voice service, or a function that loads it when the person starts",
    log: "The run log that the conversation is reported into and captions are read from",
    runId: "Id of the run in log that the conversation belongs to",
    agent: "Name of the agent, shown while it speaks and on its captions, Agent by default",
    onStatusChange:
      "Runs with the new status each time the session changes between idle, preparing, running, done and failed",
    microphone: "The id of the microphone to use; default the browser's own choice",
  },
  spoken: {
    "The conversation starts, ends or is cut off": {
      says: { holds: "The status, after anyone who is speaking" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-voice-session" role="group" aria-label="Voice conversation" data-status="idle"><div class="culmen-voice-session__bar"><button type="button" class="culmen-button culmen-voice-session__toggle" data-variant="solid" data-size="md"><svg class="culmen-icon culmen-button__icon" data-size="md" aria-hidden="true"><use href="#microphone"></use></svg><span class="culmen-button__label">Start talking</span></button><span class="culmen-voice-session__status" role="status"></span></div></div>',
    slots: {},
    attributes: { disabled: { on: ".culmen-voice-session__toggle", name: "disabled" } },
  },
  dataAttributes: ["data-status", "data-speaker", "data-muted"],
  cssVars: ["--culmen-voice-session-level", "--culmen-voice-session-color"],
  keyboard: {
    Enter: "start or end the conversation",
    Escape: "stop the agent from speaking",
  },
  a11y: {
    role: "group",
    wcag: ["1.2.4", "1.4.1", "1.4.2", "2.1.1", "2.4.3", "2.5.8", "4.1.2", "4.1.3"],
  },
  searchWords: ["voice call", "voice mode", "voice assistant"],
  useWhen: [
    "A person wants to talk with an agent and hear it answer at once",
    "The person's hands or eyes are busy, and the app has a realtime voice service",
  ],
  doNotUseWhen: [
    "Speech only fills in a field: use VoiceInput",
    "Playing a sound the agent made: use AudioClip",
    "Speaking is the only way to use the agent: always offer a PromptInput too",
  ],
});
