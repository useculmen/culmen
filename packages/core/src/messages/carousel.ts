import type { MessageGroup } from "../translate.ts";

export const carouselMessages = {
  "carousel.previous": "Previous slide",
  "carousel.next": "Next slide",
  "carousel.play": "Play",
  "carousel.pause": "Pause",
} as const satisfies MessageGroup;
