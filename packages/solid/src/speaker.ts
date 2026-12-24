import { onSettled } from "solid-js";
import { announceChanges, type SpeechOptions } from "@culmen/core";

export function createSpeaker(options: () => SpeechOptions = () => ({})) {
  let region: HTMLElement | undefined;
  onSettled(() => region && announceChanges(region, options));
  return (element: HTMLElement) => {
    region = element;
  };
}
