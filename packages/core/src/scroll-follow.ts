export const isScrolledToEnd = (viewport: HTMLElement, tolerance = 2): boolean =>
  viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= tolerance;

export const scrollToEnd = (viewport: HTMLElement, behavior: ScrollBehavior = "instant"): void =>
  viewport.scrollTo({ top: viewport.scrollHeight, behavior });

export function followScroll(
  viewport: HTMLElement,
  content: HTMLElement,
  onFollowingChange: (following: boolean) => void,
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
    const reflowed = grown !== 0 && viewport.scrollTop >= top - Math.abs(grown);
    if (isScrolledToEnd(viewport)) update(true);
    else if (following && reflowed) scrollToEnd(viewport);
    else update(false);
    settle();
  };
  const observer = new ResizeObserver(() => {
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
