import { defineSpec } from "../spec.ts";

const emoji = (text: string) =>
  `<span class="culmen-reactions__emoji" aria-hidden="true">${text}</span>`;

const reaction = (text: string, name: string, pressed: boolean, count = "") =>
  `<button class="culmen-reactions__reaction" type="button" aria-pressed="${pressed}" aria-label="${name}">${emoji(text)}${count && `<span class="culmen-reactions__count" aria-hidden="true">${count}</span>`}</button>`;

export default defineSpec({
  name: "Reactions",
  category: "conversation",
  status: "beta",
  since: "0.4",
  summary:
    "Emoji under a message that say one thing each, such as OK, seen, in progress or done, set by people and by agents. Pressing one adds or removes your own.",
  behavior: [
    "Seven emoji have a meaning and a name: OK, no, thanks, question, seen, in progress and done. An app can offer others, each with a name.",
    "With `anyEmoji`, a last choice opens the whole EmojiPicker. `onReact` then gets the name of the emoji as `label`. Keep it with the reaction, so everyone hears what the emoji is. Pass a function that loads the emoji in another language.",
    "An agent can mark a message as seen, then in progress, then done, which says how far it is without writing a response.",
    "Each reaction is named by its meaning, its count and who reacted. Pointing at it with a mouse or focusing it shows the same. A count of one is not shown.",
    "The button that adds a reaction appears while the pointer is over the element that holds the reactions, or while focus is inside. On a phone or a tablet it is always shown. On a laptop with a touch screen a tap on the message shows it.",
    "The app holds the reactions. Without `onReact` they are only shown and take no focus.",
    "A touch screen has no pointer to show who reacted, and a reaction that is only shown takes no keyboard focus. Where people need the names there, list them in text.",
  ],
  parts: {
    root: { element: "div" },
    reaction: { element: "button" },
    emoji: { element: "span" },
    count: { element: "span" },
    add: { element: "button" },
    choices: { element: "div" },
    choice: { element: "button" },
    any: { element: "button" },
  },
  props: {},
  data: {
    reactions: {
      type: "list",
      required: true,
      of: {
        emoji: { type: "string", required: true, holds: "The emoji" },
        label: { type: "string", holds: "What it means, in a word" },
        by: {
          type: "list",
          of: "string",
          required: true,
          holds: "The names of the others who gave it",
        },
        mine: { type: "boolean", holds: "Whether the person gave it too" },
        count: { type: "number", holds: "How many gave it, when not everyone is named" },
      },
      holds: "The reactions, in order",
    },
  },
  other: {
    choices:
      "The emoji offered by the add button, each with a name, in place of the seven built-in ones",
    anyEmoji:
      "Adds a last choice that opens all emoji; a function loads them, such as in another language",
    onReact:
      "Runs when the person adds or removes a reaction, with the emoji and whether they now react; without it reactions are only shown",
  },
  needsApp: true,
  markup: {
    html: `<div class="culmen-reactions" role="group" aria-label="Reactions">${reaction("👍", "OK, 3: You, Ada Reyes, and Ben Ito", true, "3")}${reaction("👀", "Seen, 1: Docs assistant", false)}<button class="culmen-button culmen-icon-button culmen-reactions__add" type="button" aria-label="Add a reaction" aria-expanded="false" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#emoji-add"></use></svg></span></button></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-reactions-gap", "--culmen-reactions-height"],
  keyboard: {
    Tab: "move to the next reaction, then to the button that adds one",
    "Enter / Space":
      "add or remove your reaction, open and close the choices or open the emoji picker from the last choice",
    Escape: "close the choices or the emoji picker and return to the button that adds a reaction",
  },
  a11y: { role: "group", wcag: ["1.1.1", "1.4.1", "1.4.13", "2.1.1", "2.4.3", "2.5.8", "4.1.2"] },
  searchWords: ["emoji reaction", "like"],
  useWhen: [
    "People or agents respond to a message without writing one, such as OK or thanks",
    "An agent shows that it has seen a message, is working on it or has finished",
  ],
  doNotUseWhen: [
    "Rating a response to improve the agent: use MessageActions",
    "Showing what an agent does right now, outside a message: use AgentStatus",
    "An answer that the agent needs before it carries on: use Question or ApprovalRequest",
  ],
});
