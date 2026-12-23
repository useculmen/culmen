import type { ChoiceGroup, Choice } from "./choices.ts";
import { groupChoices } from "./choices.ts";

export interface Model {
  value: string;
  label: string;
  provider?: string;
  description?: string;
  abilities?: readonly string[];
  disabled?: boolean;
}

export const searchableModels = 7;

export const modelChoices = (models: readonly Model[]): (Choice | ChoiceGroup)[] =>
  groupChoices(
    models.map(({ value, label, provider, description, abilities = [], disabled = false }) => ({
      value,
      label,
      disabled,
      keywords: [provider, description, ...abilities].filter((word) => word !== undefined),
      ...(provider === undefined ? {} : { group: provider }),
    })),
  );
