import { groupChoices, type Choice, type ChoiceGroup } from "./choices.ts";

export interface Scope {
  value: string;
  label: string;
  description?: string;
  image?: string;
  group?: string;
  disabled?: boolean;
}

export const searchableScopes = 7;

export const scopeChoices = (scopes: readonly Scope[]): (Choice | ChoiceGroup)[] =>
  groupChoices(
    scopes.map(({ value, label, description, group, disabled = false }) => ({
      value,
      label,
      disabled,
      keywords: [description, group].filter((word) => word !== undefined),
      ...(group === undefined ? {} : { group }),
    })),
  );
