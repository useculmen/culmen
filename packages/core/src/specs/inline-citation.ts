import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "InlineCitation",
  category: "conversation",
  status: "beta",
  since: "0.2",
  summary:
    "A small numbered link inside a response that points to the source a sentence came from in the Sources list.",
  behavior: [
    "Given the source, scripted bindings preview its title, site and supporting passage in a HoverCard on hover and keyboard focus.",
    "`onClick` runs first. Call `preventDefault` in it to open the source yourself, such as at the cited passage in PdfViewer.",
  ],
  parts: {
    root: { element: "a" },
    title: { element: "span" },
    host: { element: "span" },
    quote: { element: "q" },
  },
  props: {},
  other: {
    href: "A # and the id of its source in Sources; pressing opens that list and moves focus to the source",
    source:
      "The source to preview in a card on hover and keyboard focus, with no card when left out",
  },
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
  searchWords: ["footnote", "reference", "source link"],
  useWhen: ["Linking one claim in a response to the source it came from"],
  doNotUseWhen: [
    "Listing every source of a response: use Sources",
    "Linking to a page in the app: use Link",
  ],
});
