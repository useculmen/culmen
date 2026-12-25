import { isFocusLost } from "./controls.ts";

const notTyped = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

const isTyping = () => {
  if (isFocusLost()) return false;
  const active = document.activeElement as HTMLElement;
  if (active instanceof HTMLInputElement) return !notTyped.has(active.type);
  return active instanceof HTMLTextAreaElement || active.isContentEditable;
};

export function focusHeading(within: ParentNode = document): boolean {
  const heading = within.querySelector("h1");
  if (!heading) return false;
  if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  return document.activeElement === heading;
}

const pageOf = (address: string) => {
  const { pathname, search, hash } = new URL(address);
  return pathname + search + (/^#[/!]/.test(hash) ? hash : "");
};

const openedPage = () => {
  const [opened] = performance.getEntriesByType("navigation");
  return opened && pageOf(opened.name);
};

const arrived = new WeakSet<ParentNode>();
let lastPage: string | undefined;

export function arriveAtPage(
  header: ParentNode,
  { moveFocus, isFromServer }: { moveFocus: boolean; isFromServer: boolean },
): () => void {
  const timer = setTimeout(() => {
    const page = pageOf(location.href);
    const isMounting = !arrived.has(header);
    const isOpening = lastPage === undefined && page === openedPage();
    const isNewPage = isMounting ? !isOpening && !isFromServer : page !== lastPage;
    arrived.add(header);
    lastPage = page;
    if (isNewPage && moveFocus && !isTyping()) focusHeading(header);
  });
  return () => clearTimeout(timer);
}
