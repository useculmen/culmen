import { announce, muteLiveRegion, readableText } from "./announce.ts";
import type { conversationMessages } from "./messages/conversation.ts";
import type { TranslateGroup } from "./translate.ts";

const briefLength = 200;
const longestSentence = 400;

const spokenAtOnce = 3;

const selector = ".culmen-message";

const unread = "button, details, section, pre, [aria-hidden='true'], [hidden]";

const wordCount = (text: string, locale?: string) =>
  [...new Intl.Segmenter(locale, { granularity: "word" }).segment(text)].filter(
    ({ isWordLike }) => isWordLike,
  ).length;

export const shortenSpeech = (
  text: string,
  t: TranslateGroup<typeof conversationMessages>,
  locale?: string,
): string => {
  const lastBefore = (granularity: "sentence" | "word", from: number) =>
    [...new Intl.Segmenter(locale, { granularity }).segment(text)].find(
      ({ index, segment }) => index >= from && index + segment.length > briefLength,
    )?.index;
  const end = lastBefore("sentence", 1) ?? text.length;
  const index = end > longestSentence ? lastBefore("word", 1)! : end;
  if (index === text.length) return text;
  const count = wordCount(text.slice(index), locale);
  return `${text.slice(0, index).trim()} ${t("conversation.more", { count })}`;
};

const messageOf = (nodes: Iterable<Node>) =>
  [...nodes].flatMap((node) =>
    node instanceof HTMLElement
      ? [...(node.matches(selector) ? [node] : []), ...node.querySelectorAll<HTMLElement>(selector)]
      : [],
  );

const isBusy = (message: Element) => message.ariaBusy === "true";

export const announceMessages = (
  content: HTMLElement,
  t: TranslateGroup<typeof conversationMessages>,
  locale: () => string | undefined,
) => {
  const log = content.closest("[role='log']");
  if (log) muteLiveRegion(log);
  const speak = (message: HTMLElement) => {
    const body = message.querySelector(".culmen-message__content");
    if (!body) return;
    const text =
      readableText(body, unread).replaceAll(/\s+/g, " ").trim() ||
      (body.querySelector("pre") ? t("conversation.code") : "");
    if (text === "") return;
    const author = message.querySelector(".culmen-message__author")?.textContent;
    const say = (words: string) => (author ? `${author}: ${words}` : words);
    announce(say(shortenSpeech(text, t, locale())), {
      full: say(text),
      topic: message,
      from: message,
    });
  };
  const observer = new MutationObserver((records) => {
    const added = new Set(messageOf(records.flatMap(({ addedNodes }) => [...addedNodes])));
    const replaced = new Set(
      messageOf(records.flatMap(({ removedNodes }) => [...removedNodes]))
        .filter((message) => !message.isConnected && !isBusy(message))
        .map((message) => message.textContent),
    );
    const finished = new Set<Node>(
      records.filter(({ type }) => type === "attributes").map(({ target }) => target),
    );
    const all = [...content.querySelectorAll<HTMLElement>(selector)];
    const lastKnown = all.findLastIndex((message) => !added.has(message));
    const arrived = all.filter(
      (message, index) =>
        index > lastKnown && added.has(message) && !replaced.has(message.textContent),
    );
    const isHistory = arrived.length > spokenAtOnce;
    for (const message of all)
      if (
        !isBusy(message) &&
        message.dataset["from"] !== "user" &&
        (finished.has(message) ||
          (isHistory ? message === arrived.at(-1) : arrived.includes(message)))
      )
        speak(message);
  });
  observer.observe(content, {
    attributeFilter: ["aria-busy"],
    childList: true,
    subtree: true,
  });
  return () => observer.disconnect();
};
