import type { ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

export const mount = (element: ReactNode, container: Element) => {
  const root = createRoot(document.createElement("div"));
  flushSync(() => root.render(createPortal(element, container)));
  return () => flushSync(() => root.unmount());
};
