import {
  announce,
  announceChanges,
  announceContents,
  readableText,
  type SpeechOptions,
} from "@culmen/core";
import { useEffect, useLayoutEffect, useRef } from "react";

export const speakQuietly = (element: HTMLElement | null) =>
  element ? announceChanges(element, () => ({ level: "quiet" })) : undefined;

export function useSpeaker<E extends HTMLElement>(
  options: (element: E) => SpeechOptions,
  text: (element: E) => string = readableText,
) {
  const region = useRef<E>(null);
  const latest = useRef({ options, text });
  const shown = useRef<string | null>(null);
  useLayoutEffect(() => {
    latest.current = { options, text };
  });
  useLayoutEffect(() => {
    const element = region.current!;
    const choose = () => latest.current.options(element);
    const read = () => latest.current.text(element);
    const stop = announceChanges(element, choose, read);
    if (shown.current !== null && shown.current !== element.textContent)
      announce(read(), { topic: element, from: element, ...choose() });
    return () => {
      shown.current = element.textContent;
      stop();
    };
  }, []);
  return region;
}

export function useNotice<E extends HTMLElement>(text: (element: E) => string = readableText) {
  const region = useRef<E>(null);
  const latest = useRef(text);
  useLayoutEffect(() => {
    latest.current = text;
  });
  useEffect(() => {
    const element = region.current!;
    return announceContents(
      element,
      () => ({ level: "quiet" }),
      () => latest.current(element),
    );
  }, []);
  return region;
}
