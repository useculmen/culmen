import { useSyncExternalStore } from "react";

const isWide = () => false;

export const createUseNarrow = (breakpoint: string) => {
  const query = `(width < ${breakpoint})`;
  const watch = (listener: () => void) => {
    const list = matchMedia(query);
    list.addEventListener("change", listener);
    return () => list.removeEventListener("change", listener);
  };
  const isNarrow = () => matchMedia(query).matches;
  return () => useSyncExternalStore(watch, isNarrow, isWide);
};
