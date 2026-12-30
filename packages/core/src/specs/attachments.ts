import { defineSpec } from "../spec.ts";

const item = (
  id: string,
  status: string,
  icon: string,
  name: string,
  meta: string,
  progress = "",
) =>
  `<li class="culmen-attachments__item" data-status="${status}"><svg class="culmen-icon" data-size="lg" aria-hidden="true"><use href="#${icon}"></use></svg><span class="culmen-attachments__name" id="${id}">${name}</span><span class="culmen-attachments__meta">${meta}</span>${progress && `<progress class="culmen-attachments__progress" aria-labelledby="${id}" value="${progress}"></progress>`}<button class="culmen-button culmen-icon-button culmen-attachments__remove" type="button" aria-label="Remove ${name}" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#close"></use></svg></span></button></li>`;

export default defineSpec({
  name: "Attachments",
  category: "conversation",
  status: "beta",
  since: "0.3",
  summary:
    "A list of files attached to a prompt, each with its kind, name, size and upload status and a remove button. It announces when an upload finishes or fails. Uploading is left to the app.",
  behavior: [
    "An attachment with a `preview`, an address or the image file itself, shows that picture instead of its icon. PromptInput gives the preview of the images a person adds.",
    "Outside a prompt, such as in a message that was sent, leave `onRemove` out. With `onOpen`, pressing a file that is ready opens it, for example in a MediaViewer inside a Dialog.",
    "With `showText`, a file it returns a function for gets a button that puts its text in the field. PromptEditor uses it for pasted text.",
  ],
  parts: {
    root: { element: "div" },
    list: { element: "ul" },
    item: { element: "li" },
    name: { element: "span" },
    open: { element: "button" },
    meta: { element: "span" },
    progress: { element: "progress" },
    showText: { element: "button" },
    remove: { element: "button" },
  },
  props: {
    disabled: { type: "boolean", default: false },
  },
  data: {
    attachments: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "A stable id" },
        name: { type: "string", required: true, holds: "The name of the file" },
        size: { type: "number", required: true, holds: "The size in bytes" },
        type: { type: "string", required: true, holds: "The media type, such as image/png" },
        status: {
          type: "option",
          options: ["uploading", "ready", "failed"],
          holds: "How far the upload is",
        },
        progress: { type: "number", holds: "How much has been sent, from 0 to 1" },
        error: { type: "string", holds: "Why the upload failed" },
        preview: { type: "url", loads: "image", holds: "The picture in the file" },
      },
      holds: "The files, in order",
    },
  },
  other: {
    onOpen:
      "Makes the name of each file that is ready a button, and runs with the file's id when it is pressed",
    showText:
      "Returns a press handler for a file whose text can go back in the text field, which adds a button for it, or undefined",
    onRemove:
      "Adds a remove button to each file and runs when it is pressed, with the file's id; the app drops it from attachments",
    label: "Accessible name of the list, Attachments by default",
    removeLabel:
      "Gets a file name and returns the accessible name of its remove button, Remove {name} by default",
  },
  markup: {
    html: `<div class="culmen-attachments"><ul class="culmen-attachments__list" role="list" aria-label="Attachments">${item("name-1", "ready", "file-type-pdf", "design-brief.pdf", "184 kB")}${item("name-2", "uploading", "file-type-image", "retry-chart.png", "Uploading, 40%", "0.4")}${item("name-3", "failed", "file-type-log", "server.log", "Upload interrupted")}</ul><div class="culmen-live-region" aria-atomic="true" aria-live="polite"></div></div>`,
    slots: {},
    attributes: {
      disabled: { on: ".culmen-attachments__remove", name: "disabled" },
    },
  },
  dataAttributes: ["data-status"],
  cssVars: [
    "--culmen-attachments-bg",
    "--culmen-attachments-border",
    "--culmen-attachments-item-max-width",
  ],
  keyboard: {
    Tab: "move between the files that open and the remove buttons",
    "Enter / Space":
      "open the file, or remove it; focus moves to the next file's remove button, or else the previous one",
  },
  a11y: {
    role: "list",
    wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.11", "2.1.1", "2.4.3", "2.5.8", "4.1.2", "4.1.3"],
  },
  searchWords: ["attached files", "file chips", "attach files"],
  useWhen: [
    "Showing the files a person adds to a message or prompt before sending it",
    "Showing the files in a message that was sent",
  ],
  doNotUseWhen: [
    "A form field that collects files: use FileUpload",
    "Files an agent changed: use FileChanges",
  ],
});
