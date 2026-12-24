import type { KeyboardEvent } from "react";

export const ignoreHeldEnter = (event: KeyboardEvent) => {
  if (event.repeat && event.key === "Enter") event.preventDefault();
};
