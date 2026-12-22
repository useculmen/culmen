import type { typingIndicatorMessages } from "./messages/typing-indicator.ts";
import type { TranslateGroup } from "./translate.ts";

const mostNamed = 3;

export const describeTyping = (
  names: readonly string[],
  t: TranslateGroup<typeof typingIndicatorMessages>,
  locale?: string,
): string => {
  if (names.length === 0) return "";
  if (names.length > mostNamed) return t("typingIndicator.several");
  return t(names.length === 1 ? "typingIndicator.one" : "typingIndicator.some", {
    names: new Intl.ListFormat(locale, { type: "conjunction" }).format(names),
  });
};

export interface TypingAnnouncer {
  update: (text: string) => void;
  dispose: () => void;
}

export function createTypingAnnouncer(
  announce: (text: string) => void,
  { quiet = 30_000, shown = 1000 } = {},
): TypingAnnouncer {
  let isTyping: boolean | undefined;
  let lastAt = Number.NEGATIVE_INFINITY;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    update(text) {
      const started = text !== "" && isTyping === false;
      isTyping = text !== "";
      const now = performance.now();
      if (!started || now - lastAt < quiet) return;
      lastAt = now;
      announce(text);
      clearTimeout(timer);
      timer = setTimeout(announce, shown, "");
    },
    dispose: () => clearTimeout(timer),
  };
}
