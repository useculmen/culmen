import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "MediaViewer",
  category: "data-display",
  status: "beta",
  since: "0.5",
  summary: "Shows one image or video as large as its space allows, and steps through the others.",
  behavior: [
    "Put it in a Dialog to fill the screen, or in ArtifactPanel to look at a picture beside the chat.",
    "An image opens whole. Zooming in shows it at twice the size that fits, and people scroll to the part they want. A double press zooms too.",
    "Arrow keys and a sideways swipe step through the items. While an image is zoomed in, they move over the image instead.",
    "The images on both sides load ahead, so a step shows at once. A video loads only its first frame until it plays, and stops when people step away.",
    "The name and the position are announced after a step.",
  ],
  parts: {
    root: { element: "div" },
    bar: { element: "div" },
    caption: { element: "p" },
    name: { element: "span" },
    position: { element: "span" },
    actions: { element: "div" },
    stage: { element: "div" },
    media: { element: "img" },
    error: { element: "p" },
    previous: { element: "button" },
    next: { element: "button" },
  },
  props: {},
  data: {
    "aria-label": { type: "string", required: true, holds: "What the images and videos are" },
    items: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "A stable id" },
        src: { type: "url", required: true, loads: "image", holds: "The address of the image" },
        alt: { type: "string", required: true, holds: "What the image shows" },
        name: { type: "string", holds: "A name to show above it, such as the file's name" },
      },
      holds: "The images, in order",
    },
  },
  state: { value: { type: "string", holds: "The id of the item that shows" } },
  other: {
    actions: "Draws more controls for the item that is shown",
  },
  spoken: {
    "A person moves to another item": {
      says: { holds: "The name and the position" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-media-viewer" role="group" aria-label="Photos"><div class="culmen-media-viewer__bar"><p class="culmen-media-viewer__caption" role="status"><span class="culmen-media-viewer__name">Launch chart</span><span class="culmen-media-viewer__position">1 of 2</span></p><div class="culmen-media-viewer__actions"><button class="culmen-button culmen-icon-button" type="button" aria-label="Zoom in" aria-pressed="false" data-variant="ghost" data-size="md"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use href="#zoom-in"></use></svg></span></button></div></div><div class="culmen-media-viewer__stage"><img class="culmen-media-viewer__media" src="/launch-chart.webp" alt="Uploads rise after the launch"></div><button class="culmen-button culmen-icon-button culmen-media-viewer__previous" type="button" aria-label="Previous" disabled data-variant="outline" data-size="md"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use href="#chevron-left"></use></svg></span></button><button class="culmen-button culmen-icon-button culmen-media-viewer__next" type="button" aria-label="Next" data-variant="outline" data-size="md"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use href="#chevron-right"></use></svg></span></button></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-zoomed"],
  cssVars: ["--culmen-media-viewer-height"],
  keyboard: {
    "ArrowRight / ArrowLeft":
      "show the next or previous item, or move over an image that is zoomed in",
    "Home / End": "show the first or last item",
    "Enter / Space": "press a button, or play a video",
  },
  a11y: {
    role: "group",
    wcag: ["1.1.1", "1.2.2", "1.4.3", "2.1.1", "2.4.7", "2.5.1", "2.5.8", "4.1.2", "4.1.3"],
  },
  searchWords: ["lightbox", "image viewer", "video player", "image gallery"],
  useWhen: [
    "People open a picture or a video from a message, a record or a list of files",
    "An agent made several images, and people look through them",
  ],
  doNotUseWhen: [
    "Several cards or images show in a row at their normal size: use Carousel",
    "A small picture stands for a file: use FilePreview",
    "People mark a place on an image or crop it: this only shows it",
  ],
});
