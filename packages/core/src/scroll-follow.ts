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
  const onScroll = () => update(isScrolledToEnd(viewport));
  const observer = new ResizeObserver(() => {
    if (following) scrollToEnd(viewport);
  });
  scrollToEnd(viewport);
  viewport.addEventListener("scroll", onScroll, { passive: true });
  observer.observe(content);
  observer.observe(viewport);
  return () => {
    viewport.removeEventListener("scroll", onScroll);
    observer.disconnect();
  };
}
