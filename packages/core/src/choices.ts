import { fuzzyScore } from "@ui-sdk/core/text-match";

export interface Choice {
  value: string;
  label: string;
  keywords?: string[];
  group?: string;
  disabled?: boolean;
}

export type Choices = readonly (string | Choice)[];

export interface ChoiceGroup {
  type: "group";
  label: string;
  items: Choice[];
}

export const toChoice = (choice: string | Choice): Choice =>
  typeof choice === "string" ? { value: choice, label: choice } : choice;

export const groupChoices = (choices: Choices): (Choice | ChoiceGroup)[] => {
  const groups = new Map<string, ChoiceGroup>();
  return choices.map(toChoice).flatMap((choice) => {
    if (choice.group === undefined) return choice;
    const known = groups.get(choice.group);
    if (known) {
      known.items.push(choice);
      return [];
    }
    const group: ChoiceGroup = { type: "group", label: choice.group, items: [choice] };
    groups.set(choice.group, group);
    return group;
  });
};

const exact = 1;
const prefix = 0.9;
const inside = 0.6;
const lettersToGuess = 3;

const closeness = (text: string, query: string, mayGuess: boolean) => {
  const score = fuzzyScore(text, query);
  if (score >= exact) return exact;
  if (score >= prefix) return prefix;
  if (score >= inside) return inside;
  return mayGuess ? score : 0;
};

export const choiceScore = (
  { label, keywords = [] }: { label: string; keywords?: readonly string[] | undefined },
  query: string,
) =>
  Math.max(
    closeness(label, query, [...query.trim()].length >= lettersToGuess),
    ...keywords.map((keyword) => 0.9 * closeness(keyword, query, false)),
  );
