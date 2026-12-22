import type { JSX } from "@solidjs/web";

export const isShown = (content: JSX.Element): boolean =>
  Array.isArray(content)
    ? content.some(isShown)
    : content !== undefined && content !== null && typeof content !== "boolean" && content !== "";
