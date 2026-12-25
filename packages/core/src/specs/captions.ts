import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Captions",
  category: "conversation",
  status: "beta",
  since: "0.6",
  summary:
    "Shows the newest words of a spoken conversation in large text: what the person said and what the agent is saying.",
  behavior: [
    "It shows the last two messages that have text, one for each turn. A long one keeps its newest lines in view, and Conversation holds the whole text.",
    "Captions are not announced, because a screen reader would talk over the voice. A person reads them at their own pace in Conversation.",
    "Give it the messages of a voice session's run. They follow the sound that was played and never show the whole answer ahead of the voice. They are exact when the voice service sends the time of each word, and otherwise can be a word or two early or late.",
  ],
  parts: {
    root: { element: "div" },
    line: { element: "p" },
    name: { element: "span" },
    text: { element: "span" },
  },
  props: {},
  other: {
    messages: "The messages of the conversation, oldest first; the last two that have text show",
  },
  markup: {
    html: '<div class="culmen-captions" role="group" aria-label="Captions"><p class="culmen-captions__line" data-from="user"><span class="culmen-captions__name">You</span><span class="culmen-captions__text"><span>Which invoices are still open?</span></span></p><p class="culmen-captions__line" data-from="assistant"><span class="culmen-captions__name">Agent</span><span class="culmen-captions__text"><span>Three invoices are open. The oldest one is from March.</span></span></p></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-from"],
  cssVars: ["--culmen-captions-lines"],
  keyboard: {},
  a11y: { role: "group", wcag: ["1.2.4", "1.4.3", "1.4.4", "1.4.12"] },
  searchWords: ["subtitles", "live transcript"],
  useWhen: ["A person and an agent talk, and the words must be readable while they are spoken"],
  doNotUseWhen: [
    "Showing the whole conversation: use Conversation with Message",
    "A sound file with a transcript: use AudioClip",
    "A voice conversation that VoiceSession already shows: it has captions",
  ],
});
