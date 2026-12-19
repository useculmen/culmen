import { translate, type Translate } from "./messages.ts";

export const reasoningLabel = (
  streaming: boolean,
  seconds?: number,
  t: Translate = translate,
): string => {
  if (streaming || seconds === undefined) return t("reasoning.active");
  if (seconds < 1) return t("reasoning.underOneSecond");
  return t("reasoning.seconds", { count: Math.round(seconds) });
};
