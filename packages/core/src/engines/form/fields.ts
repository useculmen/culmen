import type { QuestionOption } from "../../agent-progress.ts";
import type { FormProblemName } from "../../request-form.ts";

declare const holds: unique symbol;

export type CustomType<Value> = "custom" & { readonly [holds]?: Value };

export const customType = <Value>(): CustomType<Value> => "custom";

export type FieldProblemName = FormProblemName | "range" | "order";

interface FieldBase {
  readonly name: string;
  readonly label: string;
  readonly description?: string;
  readonly required?: boolean;
  readonly problems?: Partial<Readonly<Record<FieldProblemName, string>>>;
}

interface TextBase extends FieldBase {
  readonly min?: number;
  readonly max?: number;
  readonly pattern?: string;
  readonly autocomplete?: string;
  readonly placeholder?: string;
}

export interface PlainTextField extends TextBase {
  readonly type: "text";
  readonly multiline?: boolean;
  readonly value?: string;
}

export interface ShortTextField extends TextBase {
  readonly type: "email" | "url";
  readonly value?: string;
}

export interface SecretField extends TextBase {
  readonly type: "password";
}

export interface NumericField extends FieldBase {
  readonly type: "number" | "integer";
  readonly min?: number;
  readonly max?: number;
  readonly autocomplete?: string;
  readonly placeholder?: string;
  readonly value?: number;
}

export interface DayField extends FieldBase {
  readonly type: "date" | "date-time";
  readonly autocomplete?: string;
  readonly value?: string;
}

export interface DayRangeField extends FieldBase {
  readonly type: "date-range";
  readonly value?: readonly [string, string];
}

export interface BooleanField extends FieldBase {
  readonly type: "boolean";
  readonly control?: "switch" | "checkbox";
  readonly value?: boolean;
}

export type FieldOption = string | Readonly<QuestionOption>;

export interface ChoiceField extends FieldBase {
  readonly type: "choice";
  readonly control?: "select" | "radio";
  readonly options: readonly FieldOption[];
  readonly autocomplete?: string;
  readonly placeholder?: string;
  readonly value?: string;
}

export interface ChoicesField extends FieldBase {
  readonly type: "choices";
  readonly options: readonly FieldOption[];
  readonly min?: number;
  readonly max?: number;
  readonly value?: readonly string[];
}

export interface CustomField extends FieldBase {
  readonly type: CustomType<unknown>;
}

export type RowField =
  | PlainTextField
  | ShortTextField
  | SecretField
  | NumericField
  | DayField
  | DayRangeField
  | BooleanField
  | ChoiceField
  | ChoicesField
  | CustomField;

export interface ListField extends FieldBase {
  readonly type: "list";
  readonly fields: readonly RowField[];
  readonly rowLabel?: string;
  readonly addLabel?: string;
  readonly min?: number;
  readonly max?: number;
}

export type Field = RowField | ListField;

type OptionValue<Option> = Option extends string
  ? Option
  : Option extends { readonly value: infer Value }
    ? Value
    : never;

type Resolved<T> = { [K in keyof T]: T[K] } & {};

export type FieldValueOf<F> = F extends { readonly type: "list"; readonly fields: infer Fields }
  ? readonly FormValuesOf<Fields>[]
  : F extends { readonly type: "boolean" }
    ? boolean
    : F extends { readonly type: "number" | "integer" }
      ? number
      : F extends { readonly type: "date-range" }
        ? readonly [string, string]
        : F extends { readonly type: "choice"; readonly options: readonly (infer Option)[] }
          ? OptionValue<Option>
          : F extends { readonly type: "choices"; readonly options: readonly (infer Option)[] }
            ? readonly OptionValue<Option>[]
            : F extends { readonly type: { readonly [holds]?: infer Value } & "custom" }
              ? Value
              : string;

type Named = { readonly name: string };

type FieldsOf<F> = F extends readonly (infer One)[] ? Extract<One, Named> : never;

export type FormValuesOf<F> = Resolved<
  {
    [
      One in FieldsOf<F> as One extends { readonly required: true } ? One["name"] : never
    ]: FieldValueOf<One>;
  } & {
    [
      One in FieldsOf<F> as One extends { readonly required: true } ? never : One["name"]
    ]?: FieldValueOf<One>;
  }
>;

export type FieldNameOf<F> = FieldsOf<F>["name"];

type ErrorField<F> = FieldNameOf<F> | `${FieldNameOf<F>}.${string}`;

export interface SaveError<F = readonly Field[]> {
  field?: ErrorField<F> | undefined;
  message: string;
}

export type FormStartOf<F> = {
  readonly [One in FieldsOf<F> as One["name"]]?: FormStartValue<One> | null | undefined;
};

type FormStartValue<F> = F extends { readonly type: "list"; readonly fields: infer Fields }
  ? readonly FormStartOf<Fields>[]
  : F extends { readonly type: "choice" }
    ? FieldValueOf<F> | ""
    : F extends { readonly type: "custom" }
      ? unknown extends FieldValueOf<F>
        ? unknown
        : FieldValueOf<F>
      : FieldValueOf<F>;

const refuseRepeats = (fields: readonly Field[], within: string) => {
  const names = new Set<string>();
  for (const field of fields) {
    if (names.has(field.name))
      throw new Error(`Two fields ${within} have the name "${field.name}".`);
    names.add(field.name);
    if (field.type === "list") refuseRepeats(field.fields, `in "${field.name}"`);
  }
};

export const defineFields = <const F extends readonly Field[]>(fields: F): F => {
  refuseRepeats(fields, "of this form");
  return fields;
};
