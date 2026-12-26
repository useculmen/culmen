import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Scene",
  category: "foundations",
  status: "beta",
  since: "0.5",
  summary:
    "A flat drawing of one situation, such as nothing yet or no results, for the space above the title of an empty screen.",
  behavior: [
    "Import a scene from @culmen/icons/scenes and pass it as scene. The app ships only the scenes it imports.",
    "A scene is always decorative and hidden from assistive technology, so say what happened in the text beside it.",
    "A scene holds no colors. It takes them from the theme, so it follows light and dark mode and an accent color of your own.",
    "Set --culmen-scene-size to change its width. It keeps its shape, and shrinks to fit a narrower space.",
  ],
  parts: { root: { element: "svg" } },
  props: {},
  other: {
    scene: "The drawing to show, such as nothingYetScene from @culmen/icons",
  },
  markup: {
    html: '<svg class="culmen-scene" viewBox="0 0 200 150" aria-hidden="true"><path d="M38 134a62 6 0 1 0 124 0a62 6 0 1 0-124 0z" data-fill="ground"></path><path d="M77.91 21.73l65.36 9.18a13 13 0 0 1 11.07 14.69l-5.57 39.61a13 13 0 0 1-14.68 11.06l-65.36-9.18a13 13 0 0 1-11.07-14.69l5.57-39.61a13 13 0 0 1 14.68-11.06z" data-fill="quiet" data-stroke="line"></path><path d="M56 44h76a14 14 0 0 1 14 14v46a14 14 0 0 1-14 14H56a14 14 0 0 1-14-14V58a14 14 0 0 1 14-14z" data-fill="body" data-stroke="line"></path><path d="M60 66h30M60 82h50" data-stroke="line"></path><path d="M123 110a23 23 0 1 0 46 0a23 23 0 1 0-46 0z" data-fill="surface"></path><path d="M127 110a19 19 0 1 0 38 0a19 19 0 1 0-38 0z" data-fill="peak"></path><path d="M146 101v18M137 110h18" data-stroke="mark" stroke-width="4"></path></svg>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-scene-size"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.1.1"] },
  searchWords: ["illustration"],
  useWhen: [
    "Showing at a glance why a page, list or panel is empty, in the media of Empty",
    "Marking a finished or interrupted moment that fills a whole panel, such as a lost connection",
  ],
  doNotUseWhen: [
    "A small mark beside text or in a control: use Icon",
    "A picture that carries information of its own: use an img with alt text",
    "Onboarding and marketing: use a 3D picture from @culmen/icons/3d",
  ],
});
