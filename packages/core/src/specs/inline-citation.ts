import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "InlineCitation",
  category: "conversation",
  status: "beta",
  summary:
    "A small numbered link inside an answer that points to the source a sentence came from in the Sources list.",
  behavior: [
    "Given the source, scripted bindings preview its title, site and supporting passage in a HoverCard on hover and keyboard focus.",
  ],
  parts: {
    root: { element: "a" },
    title: { element: "span" },
    host: { element: "span" },
    quote: { element: "q" },
  },
  props: {},
  markup: {
    html: '<a class="culmen-citation"></a>',
    slots: { children: ".culmen-citation" },
    attributes: {},
    forward: ".culmen-citation",
  },
  dataAttributes: [],
  cssVars: ["--culmen-citation-bg", "--culmen-citation-fg"],
  keyboard: {
    Tab: "preview the source after keyboard focus rests on the link",
    Enter: "go to the source in the Sources list",
    Escape: "close the preview and keep focus on the link",
  },
  a11y: { role: "link", wcag: ["1.3.1", "1.4.13", "2.4.4", "2.4.7", "2.5.8"] },
  useWhen: ["Linking one claim in an answer to the source it came from"],
  doNotUseWhen: [
    "Listing every source of an answer: use Sources",
    "Linking to a page in the app: use Link",
  ],
});
