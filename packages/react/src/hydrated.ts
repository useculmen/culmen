import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

export const textKeptByHydration = (text: string): string | readonly string[] =>
  text.startsWith("\n") ? text : [text];
