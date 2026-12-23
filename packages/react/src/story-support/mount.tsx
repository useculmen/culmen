import { useState, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

export const mount = (element: ReactNode, container: Element) => {
  const root = createRoot(document.createElement("div"));
  flushSync(() => root.render(createPortal(element, container)));
  return () => flushSync(() => root.unmount());
};

export function mountWith<T>(first: T, view: (given: T) => ReactNode, container: Element) {
  let change: ((next: T) => void) | undefined;
  const Changing = () => {
    const [{ given }, set] = useState({ given: first });
    change = (next) => set({ given: next });
    return view(given);
  };
  const dispose = mount(<Changing />, container);
  return { dispose, set: (next: T) => flushSync(() => change?.(next)) };
}
