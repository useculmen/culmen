import { onSettled } from "solid-js";
import { announceChanges, announceContents, type RegionOptions } from "@culmen/core";

export function createSpeaker(
  options: () => RegionOptions = () => ({}),
  text?: () => string | undefined,
) {
  let region: HTMLElement | undefined;
  onSettled(() => region && announceChanges(region, options, text));
  return (element: HTMLElement) => {
    region = element;
  };
}

export function createNotice(
  options: () => RegionOptions = () => ({ level: "quiet" }),
  text?: () => string | undefined,
) {
  let region: HTMLElement | undefined;
  onSettled(() => region && announceContents(region, options, text));
  return (element: HTMLElement) => {
    region = element;
  };
}
