import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "EmojiPicker",
  category: "forms",
  status: "beta",
  since: "0.5",
  summary:
    "A small button that opens a searchable grid of emoji, with skin tones, the emoji used recently and the app's own.",
  behavior: [
    "Search matches the start of each word in an emoji's name and in its other words, so tada finds the party popper. Matches in the name come first.",
    "The app gets the emoji that was picked, in the chosen skin tone, and puts it where it belongs. It also keeps the recent ones and the skin tone. The recent ones show in the skin tone chosen now.",
    "The grid and the English names load when the pointer or focus first reaches the button. For another language, give `load`, which returns groups of emoji with their names.",
    "Emoji newer than version 15.1 are left out, because many devices show them as an empty box.",
    "Only the rows in view are in the page, so 1,800 emoji open as fast as a few.",
    "An app's own emoji has an image, and its `character` is the text that stands for it, such as :ship-it:.",
    "On a touch screen the search field does not take focus, so the keyboard stays closed until the person wants it.",
  ],
  parts: {
    root: { element: "button" },
    panel: { element: "div" },
    search: { element: "input" },
    groups: { element: "div" },
    group: { element: "button" },
    grid: { element: "div" },
    row: { element: "div" },
    label: { element: "div" },
    cell: { element: "div" },
    image: { element: "img" },
    empty: { element: "p" },
    footer: { element: "div" },
    name: { element: "span" },
    tones: { element: "div" },
    tone: { element: "button" },
  },
  props: {
    size: { type: ["sm", "md"], default: "md" },
    disabled: { type: "boolean", default: false },
  },
  data: {
    recent: { type: "list", of: "string", holds: "The emoji used recently, newest first" },
    custom: {
      type: "list",
      of: {
        character: { type: "string", required: true, holds: "The text that stands for the emoji" },
        name: { type: "string", required: true, holds: "What the emoji is called" },
        words: { type: "string", holds: "More words that find it, with spaces between them" },
        image: { type: "url", loads: "image", holds: "The address of its image" },
      },
      holds: "The app's own emoji",
    },
  },
  state: {
    skinTone: { type: "number", holds: "The skin tone, from 0 for none to 5 for dark" },
  },
  needsApp: true,
  other: {
    icon: "The icon of the button that opens the picker, in place of the default one",
    load: "Loads the emoji groups when the picker is first needed; default the English list",
    onSelect: "Runs with the chosen emoji, in the chosen skin tone, and the picker closes",
  },
  spoken: {
    "A search finds nothing": {
      says: { holds: "That nothing was found" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<button class="culmen-button culmen-icon-button culmen-emoji-picker" type="button" aria-label="Add an emoji" aria-haspopup="dialog" aria-expanded="false" data-variant="ghost" data-size="md"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use href="#emoji-add"></use></svg></span></button>',
    slots: {},
    attributes: { size: ["data-size", { on: "svg", name: "data-size" }], disabled: "disabled" },
  },
  dataAttributes: ["data-size"],
  cssVars: [],
  keyboard: {
    "Enter / Space": "open the picker from the button",
    "Printable characters": "search",
    "ArrowDown / ArrowUp": "move to the row below or above",
    "ArrowLeft / ArrowRight": "after an arrow moved into the grid, move to the emoji beside it",
    Enter: "pick the marked emoji, which is the first match after a search",
    Tab: "move to the groups, then to the skin tones",
    Escape: "close the picker and return to the button",
  },
  a11y: {
    role: "dialog",
    wcag: ["1.1.1", "1.3.1", "1.4.3", "2.1.1", "2.4.3", "2.4.7", "2.5.8", "4.1.2", "4.1.3"],
  },
  searchWords: ["emoji selector"],
  useWhen: [
    "People add emoji to a message, or react to one with any emoji",
    "A page, a project or a channel gets an emoji as its icon",
  ],
  doNotUseWhen: [
    "A few reactions with a fixed meaning are enough: use Reactions",
    "Choosing one of a few drawn options: use ToggleGroup",
  ],
});
