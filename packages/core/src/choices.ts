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
