import type {
  BooleanField,
  ChoiceField,
  ChoicesField,
  DayField,
  NumericField,
  PlainTextField,
  ShortTextField,
} from "../form/fields.ts";

export type ImportField = (
  | PlainTextField
  | ShortTextField
  | NumericField
  | DayField
  | BooleanField
  | ChoiceField
  | ChoicesField
) & {
  readonly aliases?: readonly string[];
  readonly example?: string;
  readonly unique?: boolean;
};
