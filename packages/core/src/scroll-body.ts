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
  return () => {
    sizes.disconnect();
    children.disconnect();
  };
}
