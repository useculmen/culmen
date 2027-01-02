import { defineSpec } from "../spec.ts";

const response = (
  name: string,
  description: string,
  shown: boolean,
  primary: boolean,
  text: string,
) =>
  `<div class="culmen-response-compare__response" role="group" aria-label="${name}"${shown ? ' data-shown=""' : ""}${primary ? ' data-primary=""' : ""}><div class="culmen-response-compare__header"><span class="culmen-response-compare__name">${name}</span><span class="culmen-response-compare__description">${description}</span><button class="culmen-button culmen-response-compare__use" type="button" aria-label="${primary ? "In use" : "Use this response"}: ${name}" aria-pressed="${primary}" data-variant="ghost" data-size="sm"><span class="culmen-button__label">${primary ? "In use" : "Use this response"}</span></button></div><div class="culmen-response-compare__body">${text}</div></div>`;

const choice = (name: string, shown: boolean) =>
  `<button class="culmen-response-compare__choice" type="button" aria-pressed="${shown}">${name}</button>`;

export default defineSpec({
  name: "ResponseCompare",
  category: "conversation",
  status: "beta",
  since: "0.5",
  summary:
    "Shows several responses to one prompt side by side, and lets the person pick the one the chat goes on with. Where there is no room for two columns, it shows one response at a time.",
  behavior: [
    "It follows the space it gets, not the size of the screen. From 40rem wide the responses stand in columns of at least 18rem. In less space, buttons above the responses switch between them.",
    "Its parent needs a width of its own. In a parent that shrinks to its content, such as an inline block, it has no width.",
    "Every response stays in the page while another one shows, so all of them can stream at once.",
    "The response in use is marked with text and a border, not by color alone. Pressing its button again reports `null`.",
    "The app holds the response in use. Without `onPrimaryChange` the responses are only shown.",
  ],
  parts: {
    root: { element: "div" },
    switch: { element: "div" },
    choice: { element: "button" },
    responses: { element: "div" },
    response: { element: "div" },
    header: { element: "div" },
    name: { element: "span" },
    description: { element: "span" },
    use: { element: "button" },
    body: { element: "div" },
  },
  props: {},
  data: {
    "aria-label": { type: "string", required: true, holds: "The prompt that the responses are to" },
    responses: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "Names the response" },
        label: {
          type: "string",
          required: true,
          holds: "Who gave the response, such as the name of the model",
        },
        description: { type: "string", holds: "A short note, such as the time it took" },
      },
      holds: "The responses, in order",
    },
  },
  state: {
    primary: { type: "string | null", holds: "The id of the response the chat goes on with" },
  },
  needsApp: true,
  markup: {
    html: `<div class="culmen-response-compare" role="group"><div class="culmen-response-compare__switch" role="group" aria-label="Response to show">${choice("Swift", false)}${choice("Deep", true)}</div><div class="culmen-response-compare__responses">${response("Swift", "1.2 s", false, false, "Yes.")}${response("Deep", "8 s", true, true, "Yes, because it is anchored.")}</div></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-shown", "data-primary"],
  cssVars: ["--culmen-response-compare-gap", "--culmen-response-compare-column"],
  keyboard: {
    Tab: "move to the next button",
    "Enter / Space": "show a response, or use it and stop using it",
  },
  a11y: { role: "group", wcag: ["1.3.1", "1.3.2", "1.4.1", "1.4.10", "2.1.1", "2.5.8", "4.1.2"] },
  searchWords: ["side by side", "ab test", "compare models"],
  useWhen: [
    "One prompt went to several models and the person compares the responses",
    "The person picks which of several drafts of a response the chat goes on with",
  ],
  doNotUseWhen: [
    "Moving between earlier versions of one response: use MessageVersions",
    "Reviewing what changed between two texts: use DiffView",
    "Separate views that nobody compares: use Tabs",
  ],
});
