import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Popover",
  category: "overlays",
  status: "beta",
  since: "0.1",
  summary:
    "Shows a small task or details beside the control that opened it, and closes when focus or a press leaves it.",
  behavior: [
    "Without a script, it opens beside its button in browsers released since March 2026, and in the middle of the screen in older ones.",
  ],
  parts: {
    root: { element: "div" },
    title: { element: "h2" },
    description: { element: "p" },
    trigger: { element: "button" },
    close: { element: "button" },
  },
  props: {
    side: { type: ["bottom", "top", "left", "right"], default: "bottom" },
    align: { type: ["center", "start", "end"], default: "center" },
  },
  state: {
    open: { type: "boolean", holds: "Whether the popover is open" },
  },
  markup: {
    html: '<div class="culmen-popover" id="popover" role="dialog" popover="auto" aria-labelledby="popover-title" aria-describedby="popover-description"><h2 class="culmen-popover__title" id="popover-title"></h2><p class="culmen-popover__description" id="popover-description"></p></div>',
    withoutScript:
      '<button class="culmen-button" type="button" popovertarget="details"><span class="culmen-button__label">Details</span></button><div class="culmen-popover" id="details" role="dialog" popover data-side="bottom" data-align="start" aria-labelledby="details-title"><h2 class="culmen-popover__title" id="details-title">Details</h2><p class="culmen-popover__description">Changed by Ana today.</p></div>',
    slots: { title: ".culmen-popover__title", description: ".culmen-popover__description" },
    attributes: { side: "data-side", align: "data-align" },
  },
  dataAttributes: ["data-side", "data-align", "data-open"],
  cssVars: [
    "--culmen-popover-width",
    "--culmen-popover-bg",
    "--culmen-popover-fg",
    "--culmen-popover-border",
    "--culmen-popover-shadow",
  ],
  keyboard: {
    Escape: "close and return focus to the trigger",
    Tab: "move through the popover, closing it when focus leaves",
  },
  a11y: { role: "dialog", wcag: ["1.3.1", "1.4.3", "1.4.13", "2.1.1", "2.4.3", "2.4.7", "4.1.2"] },
  searchWords: ["popup", "floating panel"],
  useWhen: [
    "The user edits or reads something that belongs to one control, such as a filter or the details of a field",
  ],
  doNotUseWhen: [
    "The task needs the user's full attention: use Dialog",
    "Offering a list of actions: use Menu",
    "Showing a short, non-interactive hint: use Tooltip",
  ],
});
