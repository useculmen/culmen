import {
  announce,
  announceChanges,
  announceContents,
  muteLiveRegion,
  readableText,
  type RegionOptions,
  type SpeechOptions,
} from "@culmen/core";
import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";

export const speakQuietly = (element: HTMLElement | null) =>
  element ? announceChanges(element, () => ({ level: "quiet" })) : undefined;

export function useSpeaker<E extends HTMLElement>(
  options: (element: E) => SpeechOptions,
  text: (element: E) => string | undefined = readableText,
) {
  const region = useRef<E>(null);
  const shown = useRef<string | null>(null);
  const optionsOf = useEffectEvent(options);
  const textOf = useEffectEvent(text);
  useLayoutEffect(() => {
    const element = region.current!;
    const choose = () => optionsOf(element);
    const read = () => textOf(element);
    const stop = announceChanges(element, choose, read);
    if (shown.current !== null && shown.current !== element.textContent)
      announce(read() ?? "", { topic: element, from: element, ...choose() });
    return () => {
      shown.current = element.textContent;
      stop();
    };
  }, []);
  return region;
}

export function useNotice<E extends HTMLElement>(
  text: (element: E) => string = readableText,
  options: () => RegionOptions = () => ({ level: "quiet" }),
) {
  const region = useRef<E>(null);
  const textOf = useEffectEvent(text);
  const optionsOf = useEffectEvent(options);
  useLayoutEffect(() => muteLiveRegion(region.current!), []);
  useEffect(() => {
    const element = region.current!;
    return announceContents(
      element,
      () => optionsOf(),
      () => textOf(element),
    );
  }, []);
  return region;
}
