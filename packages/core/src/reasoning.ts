import { reasoningMessages } from "./messages/reasoning.ts";
import { translateGroup, type TranslateGroup } from "./translate.ts";

export const reasoningLabel = (
  streaming: boolean,
  seconds?: number,
  t: TranslateGroup<typeof reasoningMessages> = translateGroup(reasoningMessages),
): string => {
  if (streaming || seconds === undefined) return t("reasoning.active");
  if (seconds < 1) return t("reasoning.underOneSecond");
  return t("reasoning.seconds", { count: Math.round(seconds) });
};
