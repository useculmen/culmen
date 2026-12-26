import type { Token } from "@ui-sdk/core/token-input";
import type { TriggerDefinition } from "@ui-sdk/core/trigger-menu";
import { searchEmoji, type EmojiGroup } from "../../emoji-picker.ts";
import type { promptEditorMessages } from "../../messages/prompt-editor.ts";
import { matchesPromptOption, type PromptOption } from "../../prompt.ts";
import type { TranslateGroup } from "../../translate.ts";
import { hasPromptList, shownOptions, type PromptList, type PromptListSources } from "./list.ts";
import type { PromptOptionSource } from "./types.ts";

type Translate = TranslateGroup<typeof promptEditorMessages>;

export const promptListName = (trigger: string | null, hasCommands: boolean) => {
  if (trigger === ":") return "promptEditor.emoji";
  if (trigger !== "/") return "promptEditor.mentions";
  return hasCommands ? "promptEditor.commands" : "promptEditor.templates";
};

export const loadPromptEmoji = (
  emoji: boolean | (() => Promise<readonly EmojiGroup[]>),
): Promise<readonly EmojiGroup[]> =>
  typeof emoji === "function"
    ? emoji()
    : import("../../emoji.ts").then(({ englishEmoji }) => englishEmoji);

const rule = (
  char: string,
  type: string,
  sources: PromptTriggerSources,
  source: PromptOptionSource | undefined,
): TriggerDefinition =>
  hasPromptList(char, sources)
    ? {
        char,
        type,
        filter: ({ value }, query) => sources.offers?.(char, value, query) ?? false,
      }
    : {
        char,
        type,
        maxVisible: shownOptions,
        filter: (item, query) => matchesPromptOption(item, query),
        items: typeof source === "function" ? [] : [...(source ?? [])],
      };

const emojiRule = (load: () => Promise<readonly EmojiGroup[]>): TriggerDefinition => {
  const find = async (query: string): Promise<PromptOption[]> =>
    searchEmoji(await load(), query)
      .filter(({ image }) => image === undefined)
      .slice(0, shownOptions)
      .map(({ character, name }) => ({ value: character, label: name }));
  return {
    char: ":",
    items: (query) => (query.length < 2 ? [] : find(query)),
    insert: (item) => item.value,
  };
};

export interface PromptTriggerSources extends PromptListSources {
  offers?: PromptList["offers"];
  loadEmoji?: (() => Promise<readonly EmojiGroup[]>) | undefined;
}

export const promptTriggers = (sources: PromptTriggerSources): TriggerDefinition[] => {
  const { mentions, commands, templates, loadEmoji } = sources;
  return [
    ...(mentions ? [rule("@", "mention", sources, mentions)] : []),
    ...(commands || templates
      ? [{ ...rule("/", "command", sources, commands), boundary: "line" as const }]
      : []),
    ...(loadEmoji ? [emojiRule(loadEmoji)] : []),
  ];
};

export const describePromptToken = (token: Token, t: Translate): string => {
  const type =
    token.type === "mention" || token.type === "command"
      ? t(`promptEditor.${token.type}`)
      : token.type;
  if (token.status === "pending") return t("promptEditor.pendingToken", { type });
  if (token.status === "unresolved") return t("promptEditor.unresolvedToken", { type });
  return type;
};
