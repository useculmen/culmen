interface Place {
  top: number;
  left: number;
}

const start: Place = { top: 0, left: 0 };
const tolerance = 2;
const reached = (a: Place, b: Place) =>
  Math.abs(a.top - b.top) <= tolerance && Math.abs(a.left - b.left) <= tolerance;

const byHand = ["wheel", "touchmove", "pointerdown", "keydown"] as const;

export function createScrollPlaces() {
  const places = new Map<string, Place>();
  let shown: string | undefined;
  let viewport: HTMLElement | undefined;
  let target: Place | undefined;

  const now = (): Place =>
    viewport ? { top: viewport.scrollTop, left: viewport.scrollLeft } : start;

  const restore = () => {
    if (!viewport || !target) return;
    viewport.scrollTo({ ...target, behavior: "instant" });
    if (reached(now(), target)) target = undefined;
  };

  const release = () => {
    target = undefined;
  };

  const save = () => {
    if (shown !== undefined && !target) places.set(shown, now());
  };

  return {
    attach: (element: HTMLElement, content: HTMLElement) => {
      viewport = element;
      target = shown === undefined ? undefined : places.get(shown);
      restore();
      const observer = new ResizeObserver(restore);
      observer.observe(content);
      element.addEventListener("scroll", save, { passive: true });
      for (const type of byHand) element.addEventListener(type, release, { passive: true });
      return () => {
        observer.disconnect();
        element.removeEventListener("scroll", save);
        for (const type of byHand) element.removeEventListener(type, release);
        viewport = undefined;
      };
    },
    show: (key: string) => {
      if (key === shown) return;
      shown = key;
      target = places.get(key) ?? start;
      restore();
    },
    isAway: (key: string) => {
      const place = key === shown && viewport ? (target ?? now()) : places.get(key);
      return (place ?? start).top > tolerance;
    },
  };
}
