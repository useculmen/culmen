import type { Token } from "@ui-sdk/core/token-input";
import type { TriggerDefinition } from "@ui-sdk/core/trigger-menu";
import { searchEmoji, type EmojiGroup } from "../../emoji-picker.ts";
import type { promptEditorMessages } from "../../messages/prompt-editor.ts";
import { matchesPromptOption, type PromptOption } from "../../prompt.ts";
import type { TranslateGroup } from "../../translate.ts";
import type { PromptOptionSource } from "./types.ts";

type Translate = TranslateGroup<typeof promptEditorMessages>;

const shown = 8;

export const promptListNames: Readonly<
  Record<string, "promptEditor.mentions" | "promptEditor.commands" | "promptEditor.emoji">
> = { "@": "promptEditor.mentions", "/": "promptEditor.commands", ":": "promptEditor.emoji" };

export const loadPromptEmoji = (
  emoji: boolean | (() => Promise<readonly EmojiGroup[]>),
): Promise<readonly EmojiGroup[]> =>
  typeof emoji === "function"
    ? emoji()
    : import("../../emoji.ts").then(({ englishEmoji }) => englishEmoji);

const rule = (char: string, type: string, source: PromptOptionSource): TriggerDefinition => ({
  char,
  type,
  maxVisible: shown,
  filter: (item, query) => matchesPromptOption(item, query),
  items:
    typeof source === "function"
      ? (query, { signal }) => source(query, signal).then((options) => [...options])
      : [...source],
});

const emojiRule = (load: () => Promise<readonly EmojiGroup[]>): TriggerDefinition => {
  const find = async (query: string): Promise<PromptOption[]> =>
    searchEmoji(await load(), query)
      .filter(({ image }) => image === undefined)
      .slice(0, shown)
      .map(({ character, name }) => ({ value: character, label: name }));
  return {
    char: ":",
    items: (query) => (query.length < 2 ? [] : find(query)),
    insert: (item) => item.value,
  };
};

export interface PromptTriggerSources {
  mentions?: PromptOptionSource | undefined;
  commands?: PromptOptionSource | undefined;
  loadEmoji?: (() => Promise<readonly EmojiGroup[]>) | undefined;
}

export const promptTriggers = ({
  mentions,
  commands,
  loadEmoji,
}: PromptTriggerSources): TriggerDefinition[] => [
  ...(mentions ? [rule("@", "mention", mentions)] : []),
  ...(commands ? [{ ...rule("/", "command", commands), boundary: "line" as const }] : []),
  ...(loadEmoji ? [emojiRule(loadEmoji)] : []),
];

export const describePromptToken = (token: Token, t: Translate): string => {
  const type =
    token.type === "mention" || token.type === "command"
      ? t(`promptEditor.${token.type}`)
      : token.type;
  if (token.status === "pending") return t("promptEditor.pendingToken", { type });
  if (token.status === "unresolved") return t("promptEditor.unresolvedToken", { type });
  return type;
};
