export const isScrolledToEnd = (viewport: HTMLElement, tolerance = 2): boolean =>
  viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= tolerance;

export const scrollToEnd = (viewport: HTMLElement, behavior: ScrollBehavior = "instant"): void =>
  viewport.scrollTo({ top: viewport.scrollHeight, behavior });

export function followScroll(
  viewport: HTMLElement,
  content: HTMLElement,
  onFollowingChange: (following: boolean) => void,
  { appendOnly = false, isReleased = (): boolean => false } = {},
): () => void {
  let following = true;
  const update = (next: boolean) => {
    if (next === following) return;
    following = next;
    onFollowingChange(next);
  };
  let top = viewport.scrollTop;
  let height = viewport.scrollHeight;
  const settle = () => {
    top = viewport.scrollTop;
    height = viewport.scrollHeight;
  };
  const onScroll = () => {
    const grown = viewport.scrollHeight - height;
    const pushed = appendOnly ? Math.max(-grown, 0) : Math.abs(grown);
    const reflowed = grown !== 0 && viewport.scrollTop >= top - pushed;
    if (isReleased()) update(isScrolledToEnd(viewport));
    else if (isScrolledToEnd(viewport)) update(true);
    else if (following && reflowed) scrollToEnd(viewport);
    else update(false);
    settle();
  };
  const observer = new ResizeObserver(() => {
    if (isReleased()) return settle();
    const { clientHeight, scrollHeight } = viewport;
    if (clientHeight > 0 && scrollHeight <= clientHeight) update(true);
    if (following) scrollToEnd(viewport);
    settle();
  });
  scrollToEnd(viewport);
  settle();
  viewport.addEventListener("scroll", onScroll, { passive: true });
  observer.observe(content);
  observer.observe(viewport);
  return () => {
    viewport.removeEventListener("scroll", onScroll);
    observer.disconnect();
  };
}
