import { tabbable } from "./tabbable.ts";

export function updateScrollBody(body: HTMLElement) {
  const isScroller = getComputedStyle(body).overflowY !== "visible";
  const needsFocus =
    isScroller && body.scrollHeight > body.clientHeight + 1 && tabbable(body).length === 0;
  if (needsFocus) body.tabIndex = 0;
  else if (document.activeElement !== body) body.removeAttribute("tabindex");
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
