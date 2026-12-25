import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "ImageCropper",
  category: "forms",
  status: "beta",
  since: "0.5",
  summary:
    "Lets the person choose the part of a picture to keep, by moving and resizing a selection or by moving the picture under a fixed frame.",
  behavior: [
    "A box is moved and resized over the whole picture. A circle is a fixed frame, for a profile photo, and the person moves and zooms the picture under it.",
    "The crop is reported in the picture's own pixels. Pass it to cropImage, exported beside the component, to get a file.",
    "Zoom, rotate and flip sit under the picture. The wheel and a pinch zoom too.",
    "Load it with import() from the dialog or page that needs it, because the cropping code is large.",
  ],
  parts: {
    root: { element: "div" },
    viewport: { element: "div" },
    image: { element: "img" },
    selection: { element: "div" },
    grid: { element: "div" },
    handle: { element: "div" },
    toolbar: { element: "div" },
    error: { element: "p" },
  },
  props: {
    shape: { type: ["box", "circle"], default: "box" },
    disabled: { type: "boolean", default: false },
  },
  data: {
    label: { type: "string", required: true, holds: "The name of the cropper, read out" },
    src: { type: "url", loads: "image", required: true, holds: "The address of the picture" },
    alt: { type: "string", required: true, holds: "What the picture shows" },
    aspectRatio: { type: "number", holds: "The width of the crop divided by its height" },
    maxZoom: { type: "number", holds: "How far the picture can be zoomed" },
  },
  state: {
    crop: { type: "ImageCrop | null", holds: "The part to keep, in the picture's own pixels" },
  },
  needsApp: true,
  spoken: {
    "The picture cannot be read": {
      says: "imageCropper.failed",
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-image-cropper" role="group" aria-label="Photo"><div class="culmen-image-cropper__viewport"><img class="culmen-image-cropper__image" alt=""></div></div>',
    slots: {},
    attributes: { shape: "data-shape", disabled: "data-disabled" },
  },
  dataAttributes: ["data-shape", "data-disabled", "data-loading", "data-error", "data-dragging"],
  cssVars: ["--culmen-image-cropper-shade", "--culmen-image-cropper-line"],
  keyboard: {
    ArrowRight: "move the selection, or the edges of a focused handle",
    "Shift+ArrowRight": "move ten times as far",
    "+": "zoom in",
    "-": "zoom out",
    r: "rotate the picture a quarter turn",
    Escape: "put the crop back during a drag",
  },
  a11y: {
    role: "group",
    wcag: ["1.1.1", "1.4.3", "1.4.11", "2.1.1", "2.4.7", "2.5.1", "2.5.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["crop", "avatar crop"],
  useWhen: ["The person chooses which part of a picture to keep, such as a profile photo"],
  doNotUseWhen: ["The picture only has to fit its place: use CSS object-fit"],
});
