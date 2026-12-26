import { placePassageControl, watchPassages } from "../../annotations.ts";
import { passageOf, type Passage } from "../../passages.ts";
import { quoteToMarkdown } from "./markdown.ts";

export { quoteToMarkdown } from "./markdown.ts";

export interface SelectedMessage {
  content: HTMLElement;
  range: Range;
  passage: Passage;
}

const message = ".culmen-message";
const messageContent = ".culmen-message__content";
const editable = "input, textarea, [contenteditable]:not([contenteditable='false'])";

const elementOf = (node: Node) => (node instanceof Element ? node : node.parentElement);

const partOf = (range: Range, content: HTMLElement): SelectedMessage | null => {
  if (!range.intersectsNode(content)) return null;
  const part = range.cloneRange();
  if (!content.contains(range.startContainer)) part.setStart(content, 0);
  if (!content.contains(range.endContainer)) part.setEnd(content, content.childNodes.length);
  const passage = passageOf(content, part);
  return passage && { content, range: part, passage };
};

const hasTextOutside = (range: Range, element: Element) => {
  const before = range.cloneRange();
  before.setEndBefore(element);
  const after = range.cloneRange();
  after.setStartAfter(element);
  return `${before}${after}`.trim() !== "";
};

export const selectedMessage = (log: Element): SelectedMessage | null => {
  const selection = getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  const around = elementOf(range.commonAncestorContainer);
  if (!around || around.closest(editable)) return null;
  const inside = around.closest(message);
  const messages = inside ? [inside] : log.querySelectorAll(message);
  let found: SelectedMessage | null = null;
  for (const each of messages) {
    const content = each.querySelector<HTMLElement>(messageContent);
    const part = content && log.contains(content) && partOf(range, content);
    if (!part) continue;
    if (found || each.hasAttribute("data-streaming") || hasTextOutside(range, each)) return null;
    found = part;
  }
  return found;
};

export interface QuoteWatchOptions {
  log: HTMLElement;
  origin: HTMLElement;
  control: () => HTMLElement | undefined;
  onShow: (isShown: boolean) => void;
}

export interface QuoteWatch {
  place: () => void;
  read: () => string | undefined;
  finish: () => void;
  stop: () => void;
}

export const watchQuotes = ({ log, origin, control, onShow }: QuoteWatchOptions): QuoteWatch => {
  let picked: (SelectedMessage & { text: string }) | undefined;

  const place = () => {
    const button = control();
    if (picked && button)
      placePassageControl(button, picked.content, origin, picked.passage, { log });
  };

  const hide = () => {
    if (!picked) return;
    picked = undefined;
    if (control()?.contains(document.activeElement)) log.focus({ preventScroll: true });
    onShow(false);
  };

  const follow = () => {
    const next = selectedMessage(log);
    if (!next) return hide();
    picked = { ...next, text: next.content.textContent };
    onShow(true);
    place();
  };

  const watch = watchPassages(log, {
    isControl: (target) => control()?.contains(target) ?? false,
    onText: () => {
      if (picked && (!picked.content.isConnected || picked.content.textContent !== picked.text))
        hide();
    },
    onMeasure: place,
    onSelection: follow,
  });
  follow();

  return {
    place,
    read: () => {
      watch.release();
      return picked && (quoteToMarkdown(picked.range) || picked.passage.quote);
    },
    finish: () => {
      hide();
      const selection = getSelection();
      if (selection?.anchorNode && log.contains(selection.anchorNode)) selection.removeAllRanges();
    },
    stop: watch.stop,
  };
};
