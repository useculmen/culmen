export interface MediaItem {
  id: string;
  src: string;
  alt: string;
  type?: "image" | "video";
  name?: string;
  poster?: string;
  captions?: string;
}

const swipeDistance = 48;

export const swipeStep = (x: number, y: number) =>
  Math.abs(x) < swipeDistance || Math.abs(x) < Math.abs(y) * 1.5 ? 0 : x < 0 ? 1 : -1;

export const mediaName = (item: MediaItem) => item.name ?? item.alt;

const isMirrored = (element: Element) => getComputedStyle(element).direction === "rtl";

export const mediaKeyTarget = (
  key: string,
  { at, count }: { at: number; count: number },
  viewer: Element,
) => {
  const step = isMirrored(viewer) ? -1 : 1;
  return { ArrowRight: at + step, ArrowLeft: at - step, Home: 0, End: count - 1 }[key];
};

export const swipeTarget = (at: number, x: number, y: number, stage: Element) => {
  const step = swipeStep(x, y);
  return step === 0 ? undefined : at + (isMirrored(stage) ? -step : step);
};

export const preloadBeside = (items: readonly MediaItem[], at: number) => {
  for (const near of [items[at - 1], items[at + 1]])
    if (near && near.type !== "video") new Image().src = near.src;
};

export const centerScroll = (stage: Element) =>
  stage.scrollTo({
    left: (stage.scrollWidth - stage.clientWidth) / 2,
    top: (stage.scrollHeight - stage.clientHeight) / 2,
  });
