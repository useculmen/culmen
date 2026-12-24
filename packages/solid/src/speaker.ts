import { onSettled } from "solid-js";
import { announceChanges, type SpeechOptions } from "@culmen/core";

export function createSpeaker(options: () => SpeechOptions = () => ({}), text?: () => string) {
  let region: HTMLElement | undefined;
  onSettled(() => region && announceChanges(region, options, text));
  return (element: HTMLElement) => {
    region = element;
  };
}
