import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Carousel",
  category: "data-display",
  status: "beta",
  since: "0.2",
  summary:
    "A row of slides shown a page at a time, paged with buttons, indicators, swipes, scrolling or the arrow keys.",
  parts: {
    root: { element: "div" },
    viewport: { element: "div" },
    content: { element: "div" },
    item: { element: "div" },
    previous: { element: "button" },
    next: { element: "button" },
    indicators: { element: "div" },
    indicator: { element: "button" },
    playToggle: { element: "button" },
  },
  props: {
    orientation: { type: ["horizontal", "vertical"], default: "horizontal" },
    loop: { type: "boolean", default: false },
  },
  state: {
    page: { type: "number", holds: "The current page, counting from 1" },
  },
  markup: {
    html: '<div class="culmen-carousel" role="region" aria-roledescription="carousel" aria-label="Featured"><div class="culmen-carousel__viewport" tabindex="0"><div class="culmen-carousel__content" id="slides" aria-live="polite"><div class="culmen-carousel__item" role="group" aria-roledescription="slide" aria-label="1 of 3">Mountains</div><div class="culmen-carousel__item" role="group" aria-roledescription="slide" aria-label="2 of 3">Coast</div><div class="culmen-carousel__item" role="group" aria-roledescription="slide" aria-label="3 of 3">Forest</div></div></div><button class="culmen-carousel__previous" type="button" aria-label="Previous slide" aria-controls="slides" aria-disabled="true" data-disabled></button><button class="culmen-carousel__next" type="button" aria-label="Next slide" aria-controls="slides"></button><div class="culmen-carousel__indicators" role="tablist" aria-label="Choose a slide"><button class="culmen-carousel__indicator" role="tab" type="button" aria-label="Mountains" aria-selected="true" tabindex="0" data-selected></button><button class="culmen-carousel__indicator" role="tab" type="button" aria-label="Coast" aria-selected="false" tabindex="-1"></button><button class="culmen-carousel__indicator" role="tab" type="button" aria-label="Forest" aria-selected="false" tabindex="-1"></button></div></div>',
    slots: {},
    attributes: { orientation: "data-orientation" },
  },
  dataAttributes: ["data-orientation", "data-selected", "data-disabled"],
  cssVars: [
    "--culmen-carousel-per-view",
    "--culmen-carousel-gap",
    "--culmen-carousel-control-size",
  ],
  keyboard: {
    ArrowRight: "next page from the viewport, or the next indicator, when horizontal",
    ArrowLeft: "previous page from the viewport, or the previous indicator, when horizontal",
    ArrowDown: "next page from the viewport, or the next indicator, when vertical",
    ArrowUp: "previous page from the viewport, or the previous indicator, when vertical",
    Home: "first page",
    End: "last page",
    Enter: "press Previous, Next, an indicator or the play toggle",
    Space: "press Previous, Next, an indicator or the play toggle",
  },
  a11y: { role: "region", wcag: ["1.3.1", "1.4.11", "2.1.1", "2.2.2", "2.4.7", "2.5.8", "4.1.2"] },
  searchWords: ["slider", "slideshow", "gallery"],
  useWhen: [
    "Browsing a set of peer items, such as photos or featured products, one page at a time in limited space",
  ],
  doNotUseWhen: [
    "Content every user must see: show it on the page",
    "Switching between views of one subject: use Tabs",
    "A long list the user scans or compares: use a list or a grid",
  ],
});
