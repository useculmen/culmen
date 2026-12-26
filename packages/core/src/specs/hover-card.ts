import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "HoverCard",
  category: "overlays",
  status: "beta",
  since: "0.2",
  summary:
    "Previews what a link points to, such as a person or a page, when the pointer rests on the link or keyboard focus stays on it.",
  behavior: ["Following the link still works, so the card only adds to it."],
  parts: {
    root: { element: "div" },
    trigger: { element: "a" },
  },
  props: {
    side: { type: ["bottom", "top", "left", "right"], default: "bottom" },
    align: { type: ["center", "start", "end"], default: "center" },
  },
  markup: {
    html: '<div class="culmen-hover-card" id="hover-card" popover="manual"></div>',
    slots: { children: ".culmen-hover-card" },
    attributes: { side: "data-side", align: "data-align" },
  },
  dataAttributes: ["data-side", "data-align", "data-open"],
  cssVars: [
    "--culmen-hover-card-width",
    "--culmen-hover-card-bg",
    "--culmen-hover-card-fg",
    "--culmen-hover-card-border",
    "--culmen-hover-card-shadow",
  ],
  keyboard: {
    Tab: "open the card after keyboard focus rests on the link",
    Escape: "close the card and keep focus on the link",
  },
  a11y: { role: "none", wcag: ["1.3.1", "1.4.3", "1.4.13", "2.1.1", "2.4.7"] },
  searchWords: ["preview card", "link preview on hover"],
  useWhen: [
    "A link to a person, a page or an issue gains from a preview, such as a profile beside a mention",
  ],
  doNotUseWhen: [
    "The content is needed to complete a task: touch and screen reader users may never see it, so put it on the page or the linked page",
    "The card holds actions or fields: use Popover",
    "A short label for an icon button: use Tooltip",
  ],
});
