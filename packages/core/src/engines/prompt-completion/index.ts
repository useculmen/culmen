import { isComposingKey } from "../../composing.ts";
import type { TokenInputController } from "@ui-sdk/core/token-input";
import type { TriggerMenuController } from "@ui-sdk/core/trigger-menu";
import { createInlineCompletion, type InlineCompletionProvider } from "../../completion.ts";
import { hasCommandKey } from "../../prompt-keys.ts";
import { promptLength, type PromptValue } from "../../prompt.ts";

export interface InlineCompletionHost {
  box: HTMLElement;
  editor: HTMLElement;
  controller: TokenInputController;
  menu: TriggerMenuController;
  complete: InlineCompletionProvider;
  delay: number | undefined;
  value: () => PromptValue;
  disabled: () => boolean;
  onChange: (text: string) => void;
  onAccept: (text: string) => void;
}

const copied = [
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "font-stretch",
  "font-variant",
  "font-kerning",
  "font-feature-settings",
  "font-variation-settings",
  "line-height",
  "letter-spacing",
  "word-spacing",
  "tab-size",
  "direction",
  "text-transform",
  "word-break",
];

const wordKey = (event: KeyboardEvent) =>
  event.key === "ArrowRight" && !event.shiftKey && !event.altKey && hasCommandKey(event);

export function attachInlineCompletion(host: InlineCompletionHost) {
  const { box: outer, editor, controller } = host;
  const inline = createInlineCompletion(
    host.complete,
    host.delay === undefined ? {} : { delay: host.delay },
  );
  const clip = document.createElement("div");
  const ghost = clip.appendChild(document.createElement("div"));
  clip.className = "culmen-prompt-editor__completion";
  clip.setAttribute("aria-hidden", "true");
  ghost.className = "culmen-prompt-editor__completion-text";
  let added = 0;

  const pad = (extra: number) => {
    if (extra === added) return;
    if (extra) editor.style.setProperty("--culmen-prompt-editor-completion-extent", `${extra}px`);
    else editor.style.removeProperty("--culmen-prompt-editor-completion-extent");
    added = extra;
  };

  const place = () => {
    if (!clip.isConnected) return;
    const range = controller.editor.selection();
    const caret = range && controller.editor.rectAt(range.end);
    if (!caret) return;
    const style = getComputedStyle(editor);
    for (const name of copied) ghost.style.setProperty(name, style.getPropertyValue(name));
    const box = editor.getBoundingClientRect();
    const frame = outer.getBoundingClientRect();
    const left = box.left + editor.clientLeft;
    const top = box.top + editor.clientTop;
    const start = parseFloat(style.paddingLeft);
    const end = parseFloat(style.paddingRight);
    const line = parseFloat(style.lineHeight) || caret.height;
    const newline = controller.editor.textBefore(1)?.text === "\n";
    const indent = newline
      ? 0
      : style.direction === "rtl"
        ? left + editor.clientWidth - end - caret.x
        : caret.x - left - start;
    const target = caret.y + (newline ? line : 0) - top;
    Object.assign(clip.style, {
      top: `${top - frame.top - outer.clientTop}px`,
      left: `${left - frame.left - outer.clientLeft}px`,
      width: `${editor.clientWidth}px`,
    });
    Object.assign(ghost.style, {
      top: `${target}px`,
      left: `${start}px`,
      width: `${editor.clientWidth - start - end}px`,
      textIndent: `${indent}px`,
    });
    const probe = document.createRange();
    probe.setStart(ghost.firstChild!, 0);
    const first = probe.getBoundingClientRect();
    ghost.style.top = `${2 * target - (first.y - top)}px`;
    const drift = newline ? 0 : first.x - caret.x;
    if (drift)
      ghost.style.textIndent = `${indent + (style.direction === "rtl" ? drift : -drift)}px`;
    pad((Math.round(ghost.getBoundingClientRect().height / line) - 1) * line);
    clip.style.height = `${editor.clientHeight}px`;
  };

  const allowed = () => {
    const range = controller.editor.selection();
    return (
      !!range &&
      range.start === range.end &&
      range.end === promptLength(host.value()) &&
      !controller.editor.composing() &&
      !host.menu.getMatch() &&
      !host.disabled()
    );
  };

  const sync = () => inline.update(host.value(), allowed());

  const onKeyDown = (event: KeyboardEvent) => {
    if (!inline.current() || event.defaultPrevented || isComposingKey(event)) return;
    const plain = !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey;
    if (event.key === "Tab" && plain) host.onAccept(inline.accept());
    else if (wordKey(event)) host.onAccept(inline.acceptWord());
    else if (event.key === "Escape" && plain) inline.dismiss();
    else return;
    event.preventDefault();
  };

  const resize = new ResizeObserver(place);
  inline.subscribe((text) => {
    ghost.textContent = text;
    if (!text) {
      clip.remove();
      pad(0);
    } else {
      if (!clip.isConnected) outer.append(clip);
      place();
    }
    host.onChange(text);
  });
  const unwatch = controller.editor.subscribe(sync);
  resize.observe(editor);
  resize.observe(outer);
  editor.addEventListener("keydown", onKeyDown);
  editor.addEventListener("scroll", place);
  sync();

  return {
    sync,
    dispose() {
      unwatch();
      resize.disconnect();
      editor.removeEventListener("keydown", onKeyDown);
      editor.removeEventListener("scroll", place);
      inline.dispose();
      clip.remove();
      pad(0);
    },
  };
}
