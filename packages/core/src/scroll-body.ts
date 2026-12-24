import { tabbable } from "./tabbable.ts";

const madeFocusable = new WeakSet<HTMLElement>();

export function updateScrollBody(body: HTMLElement) {
  if (body.hasAttribute("tabindex") && !madeFocusable.has(body)) return;
  const isScroller = getComputedStyle(body).overflowY !== "visible";
  const needsFocus =
    isScroller && body.scrollHeight > body.clientHeight + 1 && tabbable(body).length === 0;
  if (needsFocus) {
    body.tabIndex = 0;
    madeFocusable.add(body);
  } else if (document.activeElement !== body) {
    body.removeAttribute("tabindex");
    madeFocusable.delete(body);
  }
}

const sheetMargin = 16;

function refuseSheetReveal(body: HTMLElement) {
  body.scrollBy = (...move: unknown[]) => {
    const { top = 0 } = (move[0] ?? {}) as ScrollToOptions;
    const { bottom } = body.getBoundingClientRect();
    const { offsetTop, height } = visualViewport!;
    const sheetReveal = bottom + sheetMargin - Math.min(bottom, offsetTop + height);
    const isSheetReveal = document.activeElement === body && Math.abs(top - sheetReveal) < 0.01;
    if (!isSheetReveal) Reflect.apply(Element.prototype.scrollBy, body, move);
  };
}

const isOutside = (part: Element, frame: Element) => {
  const inner = part.getBoundingClientRect();
  const outer = frame.getBoundingClientRect();
  return inner.bottom <= outer.top || inner.top >= outer.bottom;
};

function revealFocus(body: HTMLElement) {
  const popup = body.closest<HTMLElement>("[popover]");
  if (!popup) return () => {};
  const reveal = ({ target }: FocusEvent) => {
    if (!(target instanceof Element) || target.closest("[popover]") !== popup) return;
    const isHidden = isOutside(target, popup) || (body.contains(target) && isOutside(target, body));
    if (isHidden) target.scrollIntoView({ block: "nearest" });
  };
  popup.addEventListener("focusin", reveal);
  return () => popup.removeEventListener("focusin", reveal);
}

export function watchScrollBody(body: HTMLElement) {
  const update = () => updateScrollBody(body);
  const sizes = new ResizeObserver(update);
  const observe = () => {
    sizes.disconnect();
    for (const element of [body, ...body.children]) sizes.observe(element);
    update();
  };
  const children = new MutationObserver(observe);
  children.observe(body, { childList: true, subtree: true });
  observe();
  refuseSheetReveal(body);
  const stopRevealing = revealFocus(body);
  return () => {
    stopRevealing();
    sizes.disconnect();
    children.disconnect();
  };
}
