import { sameValue } from "../../same-value.ts";

export const sentAfter = <T>(sent: readonly T[], arrived: T): readonly T[] | null => {
  const at = sent.findIndex((entry) => sameValue(entry, arrived));
  return at < 0 ? null : sent.slice(at + 1);
};
