import { announceChanges, readableText, type SpeechOptions } from "@culmen/core";
import { useEffectEvent, useLayoutEffect, useRef } from "react";

export const speakQuietly = (element: HTMLElement | null) =>
  element ? announceChanges(element, () => ({ level: "quiet" })) : undefined;

export function useSpeaker<E extends HTMLElement>(
  options: (element: E) => SpeechOptions,
  text: (element: E) => string = readableText,
) {
  const region = useRef<E>(null);
  const read = useEffectEvent(text);
  const choose = useEffectEvent(options);
  useLayoutEffect(() => {
    const element = region.current!;
    return announceChanges(
      element,
      () => choose(element),
      () => read(element),
    );
  }, []);
  return region;
}
