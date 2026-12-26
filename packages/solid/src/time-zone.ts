import { isServer } from "@solidjs/web";
import { createSignal, onSettled } from "solid-js";
import { sharedConfig } from "solid-js/internal";

const localZone = () => new Intl.DateTimeFormat().resolvedOptions().timeZone;

export const createTimeZone = (given: () => string | undefined) => {
  const [own, setOwn] = createSignal(sharedConfig.hydrating || isServer ? "UTC" : localZone());
  onSettled(() => {
    setOwn(localZone());
  });
  return () => given() ?? own();
};
