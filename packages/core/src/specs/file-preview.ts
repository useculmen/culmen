import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "FilePreview",
  category: "data-display",
  status: "beta",
  since: "0.4",
  summary:
    "A small square that shows the picture in an image file, or the file type icon of any other file, next to the file's name.",
  behavior: [
    "It takes an address or the file itself. A file is read in the browser only while its preview is shown, so nothing has to be uploaded first.",
    "A picture that does not load, or that the browser cannot show, gives way to the file's icon in the same space.",
    "It is hidden from assistive technology, because the name beside it says which file it is.",
  ],
  parts: {
    root: { element: "span" },
    image: { element: "img" },
  },
  props: {},
  other: {
    fileName: "The file name, whose extension picks the icon",
    src: "The image to show, as an address or a Blob; without one, or when it does not load, the file type's icon shows",
  },
  markup: {
    html: '<span class="culmen-file-preview" aria-hidden="true"><svg class="culmen-icon" data-size="lg" aria-hidden="true"><use href="#file-type-pdf"></use></svg></span>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-file-preview-size", "--culmen-file-preview-bg"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.1.1"] },
  searchWords: ["file icon", "thumbnail"],
  useWhen: ["A row or chip for a file that may be an image, with its name beside it"],
  doNotUseWhen: [
    "The files are never images: use Icon with fileTypeIcon",
    "The picture is the content: use an image with alternative text",
    "A picture of a person: use Avatar",
  ],
});
