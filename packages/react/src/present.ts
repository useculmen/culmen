import type { ReactNode } from "react";

export const present = (content: ReactNode): boolean =>
  Array.isArray(content)
    ? content.some(present)
    : content !== undefined && content !== null && typeof content !== "boolean" && content !== "";
