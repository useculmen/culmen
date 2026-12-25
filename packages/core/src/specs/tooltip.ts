import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Tooltip",
  category: "overlays",
  status: "beta",
  since: "0.1",
  summary:
    "Names or describes a control in a few words of plain text, shown on hover and on keyboard focus.",
  parts: {
    root: { element: "div" },
    trigger: { element: "button" },
  },
  props: {
    side: { type: ["top", "bottom", "left", "right"], default: "top" },
    align: { type: ["center", "start", "end"], default: "center" },
  },
  markup: {
    html: '<div class="culmen-tooltip" id="tooltip" role="tooltip" popover="manual"></div>',
    slots: { children: ".culmen-tooltip" },
    attributes: { side: "data-side", align: "data-align" },
  },
  dataAttributes: ["data-side", "data-align", "data-open"],
  cssVars: ["--culmen-tooltip-bg", "--culmen-tooltip-fg", "--culmen-tooltip-max-width"],
  keyboard: {
    Tab: "show the tooltip when focus reaches the trigger and hide it when focus leaves",
    Escape: "hide the tooltip and keep focus on the trigger",
  },
  a11y: { role: "tooltip", wcag: ["1.3.1", "1.4.3", "1.4.13", "2.1.1", "4.1.2"] },
  searchWords: ["hint", "hover text", "info tip"],
  useWhen: [
    "A control needs a short name or hint, such as the label of a button that shows only an icon",
  ],
  doNotUseWhen: [
    "The content has links, buttons or fields: use Popover",
    "A part is new and the person has not seen it yet: use Coachmark",
    "The information is essential to complete a task: show it on the page",
  ],
});
