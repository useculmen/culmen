import { pressAction } from "../action-data.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "CopyButton",
  category: "actions",
  status: "beta",
  since: "0.7",
  summary:
    "A button that puts a text on the clipboard, turns its icon to a check once copied, and says so when the browser refuses.",
  behavior: [
    "It shows an icon alone, named by label, which is Copy when not given. With text it is a button with the icon at its start, named by that text, and the text stays as it is.",
    "The check shows for two seconds, and a second press starts them again. It goes back at once when value changes.",
    "A browser that refuses to write, or has no clipboard, such as on a plain http page, leaves an error icon and says Not copied. onCopied is called only after a write that worked.",
    "It is always a button of type button, so it never sends a form. An app that hides it at rest does so in its own stylesheet.",
  ],
  parts: {
    root: { element: "button" },
    label: { element: "span" },
    icon: { element: "svg" },
  },
  props: {
    variant: { type: ["solid", "outline", "ghost"], default: "ghost" },
    size: { type: ["sm", "md", "lg"], default: "md" },
    disabled: { type: "boolean", default: false },
  },
  data: {
    value: { type: "string", required: true, holds: "The text to copy, exactly as it is pasted" },
    label: { type: "string", holds: "The name of the action. Copy when not given" },
    children: { type: "content", holds: "Text on the button. An icon alone when not given" },
  },
  actions: pressAction,
  other: {
    copiedLabel: 'What screen readers hear after a copy succeeds; default "Copied"',
    onCopied: "Runs with the value after it is on the clipboard; not when copying fails",
  },
  spoken: {
    "The text is copied": { says: "copyButton.copied", priority: "next", level: "brief" },
    "The browser refuses to copy": { says: "copyButton.failed", priority: "now", level: "quiet" },
  },
  markup: {
    html: '<button class="culmen-button culmen-icon-button culmen-copy-button" type="button" aria-label="Copy" data-variant="ghost" data-size="md"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use href="#copy"></use></svg></span></button>',
    slots: {},
    attributes: {
      variant: "data-variant",
      size: "data-size",
      disabled: "disabled",
    },
  },
  dataAttributes: ["data-variant", "data-size"],
  cssVars: ["--culmen-button-height"],
  keyboard: { Enter: "copy", Space: "copy" },
  a11y: { role: "button", wcag: ["1.1.1", "2.1.1", "2.4.7", "2.5.8", "4.1.2", "4.1.3"] },
  useWhen: [
    "Offering a value the person will paste elsewhere, such as a key, a link, an address or a command",
  ],
  doNotUseWhen: [
    "A block of code: CodeBlock has its own copy button",
    "The text of a chat message: use MessageActions",
    "Sharing a page through the device's own share sheet: use a Button and call it from the app",
  ],
});
