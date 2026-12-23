import { expect, it } from "vitest";
import { reactionsMessages } from "./messages/reactions.ts";
import {
  describeReaction,
  isSameEmoji,
  reactionChoices,
  reactionCount,
  reactionPurposes,
} from "./reactions.ts";
import { translateGroup } from "./translate.ts";

const t = translateGroup(reactionsMessages, "en");

it("names a reaction by its purpose and says who reacted", () => {
  expect(describeReaction({ emoji: "👍", by: ["Ada", "Ben"], mine: true }, t, "en")).toEqual({
    name: "OK, 3: You, Ada, and Ben",
    hint: "OK: You, Ada, and Ben",
  });
});

it("counts the people whose names it was not given", () => {
  const reaction = { emoji: "🎉", label: "Hooray", by: ["Ada"], count: 12 };
  expect(reactionCount(reaction)).toBe(12);
  expect(describeReaction(reaction, t, "en").name).toBe("Hooray, 12: Ada and 11 more");
  expect(describeReaction({ emoji: "🎉", by: [], count: 4 }, t, "en")).toEqual({
    name: "🎉, 4",
    hint: "🎉",
  });
});

it("knows an emoji sent without its variation selector", () => {
  expect(isSameEmoji("\u2764", reactionPurposes.thanks)).toBe(true);
  expect(isSameEmoji("\u2764", reactionPurposes.ok)).toBe(false);
  expect(describeReaction({ emoji: "\u2764", by: ["Ada"] }, t, "en").hint).toBe("Thanks: Ada");
});

it("offers one emoji with a name for each purpose", () => {
  const choices = reactionChoices(t);
  expect(choices.map(({ emoji }) => emoji)).toEqual(Object.values(reactionPurposes));
  expect(new Set(choices.map(({ label }) => label)).size).toBe(choices.length);
});
