import type { ChangeDetails } from "../../change.ts";
import type { Field, FieldValueOf } from "./fields.ts";

export interface FormControlItem {
  value: string;
  label: string;
  description?: string;
}

interface ControlBase {
  readonly label: string;
  readonly description: string | undefined;
  readonly error: string | undefined;
  readonly invalid: boolean;
  readonly required: boolean;
  readonly disabled: boolean;
}

interface Named extends ControlBase {
  readonly name: string;
}

interface Changes<Shown, Given = Shown> {
  readonly value: Shown;
  readonly onValueChange: (value: Given, details?: ChangeDetails) => void;
}

type KnownControl<One> = One extends { readonly type: "date-range" }
  ? ControlBase & { readonly startName: string; readonly endName: string } & Changes<
        readonly [string, string] | null
      >
  : One extends { readonly type: "choice" }
    ? Named & { readonly items: FormControlItem[]; readonly placeholder?: string } & Changes<
          FieldValueOf<One> | null,
          string | null
        >
    : One extends { readonly type: "choices" }
      ? Named & { readonly items: FormControlItem[] } & Changes<
            FieldValueOf<One>[number][],
            readonly string[]
          >
      : One extends { readonly type: "number" | "integer" }
        ? Named & {
            readonly min?: number;
            readonly max?: number;
            readonly placeholder?: string;
          } & Changes<number | null>
        : One extends { readonly type: "date" | "date-time" }
          ? Named & Changes<string | null>
          : One extends { readonly type: "boolean" }
            ? Named & Changes<boolean>
            : One extends { readonly type: "text" | "email" | "url" | "password" }
              ? Named & { readonly placeholder?: string } & Changes<string>
              : Named & {
                  readonly value?: FieldValueOf<One>;
                  readonly onValueChange: (
                    value: FieldValueOf<One> | undefined,
                    details?: ChangeDetails,
                  ) => void;
                };

export type FormControl<One = Field> = KnownControl<One>;

type NamedFields<F> = F extends readonly (infer One)[]
  ? One extends { readonly name: infer Name extends string }
    ? | [Name, One]
      | (One extends { readonly type: "list"; readonly fields: readonly (infer Cell)[] }
          ? Cell extends { readonly name: infer Own extends string }
            ? [`${Name}.${Own}`, Cell]
            : never
          : never)
    : never
  : never;

type FieldAt<F, Name> = Extract<NamedFields<F>, readonly [Name, unknown]>[1];

export type FormControlsOf<F extends readonly Field[], Drawn> = {
  readonly [Name in NamedFields<F>[0]]?:
    | ((control: FormControl<FieldAt<F, Name>>) => Drawn)
    | undefined;
};
