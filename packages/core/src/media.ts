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
