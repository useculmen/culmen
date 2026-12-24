import type { reactionsMessages } from "./messages/reactions.ts";
import type { TranslateGroup } from "./translate.ts";

export interface Reaction {
  emoji: string;
  label?: string;
  by: readonly string[];
  mine?: boolean;
  count?: number;
}

export interface ReactionChoice {
  emoji: string;
  label: string;
}

export interface ReactionChange {
  emoji: string;
  label?: string;
  reacted: boolean;
}

type Translate = TranslateGroup<typeof reactionsMessages>;

export const reactionPurposes = {
  ok: "👍",
  no: "👎",
  thanks: "❤️",
  question: "❓",
  seen: "👀",
  running: "⏳",
  done: "✅",
} as const;

export type ReactionPurpose = keyof typeof reactionPurposes;

const purposes = Object.keys(reactionPurposes) as ReactionPurpose[];

const withoutVariation = (emoji: string) => emoji.replaceAll("\uFE0F", "");

export const isSameEmoji = (one: string, other: string): boolean =>
  withoutVariation(one) === withoutVariation(other);

export const reactionChoices = (t: Translate): ReactionChoice[] =>
  purposes.map((purpose) => ({
    emoji: reactionPurposes[purpose],
    label: t(`reactions.${purpose}`),
  }));

export const reactionCount = ({ by, mine, count }: Reaction): number =>
  count ?? by.length + (mine ? 1 : 0);

export const describeReaction = (
  reaction: Reaction,
  t: Translate,
  locale?: string,
): { name: string; hint: string } => {
  const { emoji, label, by, mine } = reaction;
  const purpose = purposes.find((key) => isSameEmoji(reactionPurposes[key], emoji));
  const name = label ?? (purpose ? t(`reactions.${purpose}`) : emoji);
  const count = reactionCount(reaction);
  const known = [...(mine ? [t("reactions.you")] : []), ...by];
  const rest = count - known.length;
  if (known.length === 0) return { name: t("reactions.count", { name, count }), hint: name };
  const people = new Intl.ListFormat(locale, { type: "conjunction" }).format([
    ...known,
    ...(rest > 0 ? [t("reactions.more", { count: rest })] : []),
  ]);
  return {
    name: t("reactions.reaction", { name, count, people }),
    hint: t("reactions.hint", { name, people }),
  };
};
