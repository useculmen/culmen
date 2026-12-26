import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Avatar",
  category: "data-display",
  status: "beta",
  since: "0.2",
  summary:
    "A round picture of a person or team that shows initials until the image loads, or if it fails.",
  behavior: [
    "Avatar draws a whole avatar from a name and a picture, and makes the initials from the name. Compose the parts for any other layout.",
    "Its presence says whether the person is online, away, busy or offline. Each has its own shape, and the accessible name says it in words.",
  ],
  parts: {
    root: { element: "span" },
    image: { element: "img" },
    fallback: { element: "span" },
    presence: { element: "span" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
  },
  data: {
    name: {
      type: "string",
      required: true,
      holds: "The name of the person or team, which gives the initials",
    },
    src: { type: "url", loads: "image", holds: "The picture" },
    presence: {
      type: "option",
      options: ["online", "away", "busy", "offline"],
      holds: "Whether the person can be reached now",
    },
  },
  markup: {
    html: '<span class="culmen-avatar" role="img" aria-label="Ada Lovelace"><span class="culmen-avatar__fallback">AL</span></span>',
    slots: {},
    attributes: { size: "data-size" },
  },
  dataAttributes: ["data-size", "data-loading-status", "data-presence"],
  cssVars: ["--culmen-avatar-size", "--culmen-avatar-bg", "--culmen-avatar-ring"],
  keyboard: {},
  a11y: { role: "img", wcag: ["1.1.1", "1.4.1", "1.4.3"] },
  searchWords: ["profile picture", "user image", "initials"],
  useWhen: [
    "Showing who wrote a message, owns a task or is signed in",
    "A list of people where a face or initials help scanning",
  ],
  doNotUseWhen: [
    "A product or file icon: use an icon",
    "The person's name is the only content: show the name as text",
  ],
});
