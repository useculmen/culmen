import { clearAction } from "../action-data.ts";
import { fieldData, nameData } from "../field-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "FileUpload",
  category: "forms",
  status: "beta",
  since: "0.3",
  summary:
    "A file control inside a Field: a zone that takes dropped or pasted files, a button that opens the file picker and a list of the chosen files, each with a remove button.",
  behavior: [
    "It checks type, size and count, and submits the files with a form. Sending them to a server is left to the app. A chosen picture shows a small preview.",
    "Give it a status for each file, and it shows how far the upload is, or what went wrong with a button to retry.",
    "savedFiles lists files that are already stored, apart from the newly chosen ones, and one of them is enough for a required field. With directory, a person picks or drops a whole folder.",
  ],
  parts: {
    root: { element: "div" },
    label: { element: "label" },
    control: { element: "div" },
    dropzone: { element: "div" },
    icon: { element: "svg" },
    dropLabel: { element: "p" },
    trigger: { element: "button" },
    list: { element: "div" },
    item: { element: "div" },
    fileIcon: { element: "svg" },
    name: { element: "span" },
    size: { element: "span" },
    remove: { element: "button" },
    progress: { element: "progress" },
    problem: { element: "span" },
    description: { element: "p" },
    error: { element: "p" },
  },
  props: {
    required: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: {
    ...fieldData,
    ...nameData,
    accept: {
      type: "list",
      of: "string",
      single: true,
      holds: "The accepted file types, such as image/* or .pdf",
    },
    multiple: { type: "boolean", holds: "Whether more than one file can be chosen" },
    directory: { type: "boolean", holds: "Whether a person picks a whole folder" },
    maxFiles: { type: "number", holds: "The most files that can be chosen" },
    minFileSize: { type: "number", holds: "The smallest file size, in bytes" },
    maxFileSize: { type: "number", holds: "The largest file size, in bytes" },
  },
  actions: clearAction,
  other: {
    value: "The chosen files",
    defaultValue: "The files chosen at first, when value is not set",
    onValueChange: "Runs with all the chosen files when a person adds or removes one",
    status: "Returns a chosen file's progress from 0 to 1, which shows a bar until 1, or its error",
    onRetry:
      "Runs with the file when Retry is pressed; adds that button to files whose status has an error",
    savedFiles:
      "Files the app already has, listed before the chosen ones; any of them satisfies required",
    onRemoveSavedFile:
      "Runs with the id of a saved file to remove; adds the remove button, and the app takes it out of savedFiles",
    onReject: "Runs with the files refused for their type, size or number, each with its reasons",
    dropLabel: 'The text in the drop zone; default "Drag and drop files here"',
    browseLabel: 'The text of the button that opens the file dialog; default "Browse files"',
    filesLabel: 'The name of the list of chosen files; default "Files"',
    removeLabel: 'Returns the name of the remove button of a file; default "Remove {name}"',
  },
  spoken: {
    "A file is not sent": {
      says: { holds: "The name of the file and the problem" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-field"><label class="culmen-field__label" id="label" for="input"></label><div class="culmen-file-upload"><div class="culmen-file-upload__dropzone"><svg class="culmen-icon culmen-file-upload__icon" data-size="md" aria-hidden="true"><use href="#upload"></use></svg><p class="culmen-file-upload__drop-label">Drag and drop files here</p><button class="culmen-button culmen-file-upload__trigger" data-variant="outline" data-size="sm" type="button" id="input" aria-labelledby="label input" aria-describedby="description error">Browse files</button></div><div class="culmen-file-upload__list" role="list" aria-label="Files"><div class="culmen-file-upload__item" role="listitem" tabindex="0"><svg class="culmen-icon culmen-file-upload__file-icon" data-size="md" aria-hidden="true"><use href="#file-type-pdf"></use></svg><span class="culmen-file-upload__name">lease-2026.pdf</span><span class="culmen-file-upload__size">184 kB</span><button class="culmen-file-upload__remove" type="button" tabindex="-1" aria-label="Remove lease-2026.pdf"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"></path></svg></button></div></div></div><p class="culmen-field__description" id="description"></p><p class="culmen-field__error" id="error"></p></div>',
    slots: {
      label: ".culmen-field__label",
      description: ".culmen-field__description",
      error: ".culmen-field__error",
    },
    attributes: {
      required: "data-required",
      disabled: [
        "data-disabled",
        { on: ".culmen-file-upload__trigger", name: "disabled" },
        { on: ".culmen-file-upload__remove", name: "disabled" },
      ],
      invalid: ["data-invalid", { on: ".culmen-file-upload__trigger", name: "aria-invalid" }],
    },
  },
  dataAttributes: [
    "data-required",
    "data-disabled",
    "data-invalid",
    "data-dragging",
    "data-drag-accept",
    "data-drag-reject",
  ],
  cssVars: [
    "--culmen-file-upload-bg",
    "--culmen-file-upload-border",
    "--culmen-field-gap",
    "--culmen-field-error-fg",
  ],
  keyboard: {
    "Enter / Space": "open the file picker from the button",
    Tab: "move to the button, then to the list of files",
    "ArrowDown / ArrowUp": "move between files in the list",
    "Home / End": "move to the first or last file",
    "Delete / Backspace": "remove the focused file",
  },
  a11y: {
    role: "button",
    wcag: [
      "1.3.1",
      "1.4.3",
      "1.4.11",
      "2.1.1",
      "2.4.7",
      "2.5.7",
      "2.5.8",
      "3.3.1",
      "3.3.2",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["dropzone", "file input", "upload", "drag and drop files"],
  useWhen: [
    "A form asks for one or more files, such as a document, a photo or a spreadsheet to import",
  ],
  doNotUseWhen: [
    "Files are attached to a chat message: use PromptInput with attachments",
    "The user picks from files that are already stored: use Tree or DataTable",
  ],
});
