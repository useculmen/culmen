import { For, merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import { TimeInput, TimeInputSegment } from "@ui-sdk/solid/time-input";
import { attributeChange, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/time-field";
import { Field, type FieldControlIds } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";

type TimeFieldSpecProps = SpecProps<typeof spec>;

export type TimeFieldSize = NonNullable<TimeFieldSpecProps["size"]>;

export interface TimeFieldProps
  extends
    TimeFieldSpecProps,
    FieldControlIds,
    Omit<
      JSX.HTMLAttributes<HTMLDivElement>,
      keyof TimeFieldSpecProps | keyof FieldControlIds | "children"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  name?: string;
  min?: string;
  max?: string;
  granularity?: "hour" | "minute" | "second";
  hourCycle?: 12 | 24;
  locale?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
}

export function TimeField(props: TimeFieldProps) {
  const { locale } = useMessages({});
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "required",
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "class",
    "id",
    "aria-describedby",
    "name",
    "min",
    "max",
    "granularity",
    "hourCycle",
    "locale",
    "value",
    "defaultValue",
    "onValueChange",
  );
  const options = () => ({
    ...Object.fromEntries(
      Object.entries({
        name: merged.name,
        min: merged.min,
        max: merged.max,
        granularity: merged.granularity,
        hourCycle: merged.hourCycle,
        locale: merged.locale ?? locale(),
      }).filter(([, value]) => value !== undefined),
    ),
    ...(merged.value === undefined
      ? { defaultValue: merged.defaultValue ?? null }
      : { value: merged.value }),
  });
  return (
    <Field
      class={merged.class}
      control={merged}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <TimeInput
          {...(rest as ComponentProps<typeof TimeInput>)}
          {...options()}
          id={control.id}
          aria-labelledby={control["aria-labelledby"]}
          aria-describedby={control["aria-describedby"]}
          class="culmen-time-field"
          data-size={merged.size}
          required={merged.required}
          disabled={merged.disabled}
          onValueChange={(value: string | null, details: ChangeDetails) =>
            merged.onValueChange?.(value, attributeChange(details))
          }
        >
          {(state) => (
            <For each={state.segments} keyed={(segment) => segment.key}>
              {(segment) => (
                <TimeInputSegment
                  segment={segment()}
                  class={
                    segment().editable ? "culmen-time-field__segment" : "culmen-time-field__literal"
                  }
                  aria-invalid={segment().editable ? control["aria-invalid"] : undefined}
                />
              )}
            </For>
          )}
        </TimeInput>
      )}
    </Field>
  );
}
