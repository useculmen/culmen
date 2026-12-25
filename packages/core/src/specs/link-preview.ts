import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "LinkPreview",
  category: "data-display",
  status: "beta",
  since: "0.5",
  summary:
    "A small card for a link in a message, with the site, title, text and picture of the page it opens.",
  behavior: [
    "The app reads the page and gives what it found. Do that on a server, because a browser may not read other sites, and a page could otherwise learn who looks at the message.",
    "The whole card opens the link.",
    "Without a site, it shows the host in the address, so people see where the link goes. An address with a scheme that can run code is not made into a link.",
    "A picture that does not load leaves no gap. It loads when it comes near the screen and sends no referrer.",
    "The button that removes the preview appears while the pointer is over the card or focus is inside. On a touch screen it is always shown.",
  ],
  parts: {
    root: { element: "div" },
    body: { element: "div" },
    site: { element: "span" },
    title: { element: "a" },
    description: { element: "p" },
    image: { element: "img" },
    remove: { element: "button" },
  },
  props: {},
  data: {
    href: { type: "url", required: true, holds: "The address of the page" },
    title: { type: "string", required: true, holds: "The title of the page" },
    description: { type: "string", holds: "What the page says about itself" },
    site: { type: "string", holds: "The name of the site" },
    image: { type: "url", loads: "image", holds: "The address of a picture from the page" },
  },
  other: {
    target: "Where the title link opens, such as _blank",
    rel: "The rel attribute of the title link",
    onRemove:
      "Runs when the remove button is pressed; adds the button, and the app removes the preview",
  },
  markup: {
    html: '<div class="culmen-link-preview"><div class="culmen-link-preview__body"><span class="culmen-link-preview__site">example.com</span><a class="culmen-link-preview__title" href="https://example.com/guide">Retry uploads safely</a><p class="culmen-link-preview__description">When to try again, how long to wait and when to stop.</p></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-link-preview-bg", "--culmen-link-preview-border"],
  keyboard: { Enter: "open the link, or remove the preview from its button" },
  a11y: {
    role: "generic",
    wcag: ["1.1.1", "1.4.3", "1.4.11", "2.1.1", "2.4.4", "2.4.7", "2.5.8"],
  },
  searchWords: ["unfurl", "link card", "open graph"],
  useWhen: ["A message holds a link, and people should see what it opens before they follow it"],
  doNotUseWhen: [
    "A response cites where it got a fact: use Sources or InlineCitation",
    "A link inside a sentence: use Link",
    "A file that belongs to the message: use Attachments",
  ],
});
