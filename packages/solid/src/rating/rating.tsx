import { createUniqueId, merge, omit, Repeat, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { ratingMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/rating";
import { createHelp } from "../help.ts";
import { useMessages } from "../locale/locale.tsx";
import { createRadioChoice } from "../radio-choice.ts";

type RatingSpecProps = SpecProps<typeof spec>;

export type RatingSize = NonNullable<RatingSpecProps["size"]>;

export interface RatingProps
  extends
    RatingSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof RatingSpecProps | "children" | "ref"> {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  max?: number;
  readOnly?: boolean;
  name?: string;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null, details: ChangeDetails) => void;
}

const toText = (value: number | null | undefined) => (value == null ? value : String(value));

export function Rating(props: RatingProps) {
  const { t } = useMessages(ratingMessages);
  const merged = merge(
    {
      size: "md",
      labelHidden: false,
      required: false,
      disabled: false,
      invalid: false,
      readOnly: false,
      max: 5,
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "labelHidden",
    "required",
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "max",
    "readOnly",
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "class",
  );
  const id = createUniqueId();
  const help = createHelp(id, merged);
  let root: HTMLFieldSetElement | undefined;
  const choice = createRadioChoice(
    {
      get value() {
        return toText(merged.value);
      },
      get defaultValue() {
        return toText(merged.defaultValue);
      },
      onValueChange: (value, details) =>
        merged.onValueChange?.(value === null ? null : Number(value), details),
    },
    () => root,
    () => merged.readOnly,
  );
  const score = () => Math.max(0, Math.min(Number(choice.current() ?? 0), merged.max));
  const canClear = (index: number) => !merged.required && choice.current() === String(index + 1);
  let held: number | undefined;
  const Description = () => (
    <Show when={help.description() !== undefined}>
      <p class="culmen-rating__description" id={`${id}-description`}>
        {help.description()}
      </p>
    </Show>
  );
  return (
    <Show
      when={!merged.readOnly}
      fallback={
        <div
          {...rest}
          class={["culmen-rating", merged.class]}
          data-size={merged.size}
          data-label-hidden={merged.labelHidden ? "" : undefined}
        >
          <span class="culmen-rating__label" id={`${id}-label`}>
            {merged.label}
          </span>
          <Description />
          <span
            class="culmen-rating__score"
            id={`${id}-score`}
            role="img"
            aria-label={t("rating.score", { value: score(), max: merged.max })}
            aria-labelledby={`${id}-label ${id}-score`}
            style={{ "--culmen-rating-max": merged.max, "--culmen-rating-value": score() }}
          />
        </div>
      }
    >
      <fieldset
        {...rest}
        ref={root}
        class={["culmen-rating", merged.class]}
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        aria-describedby={help.describedBy()}
        aria-required={merged.required ? "true" : undefined}
        aria-invalid={merged.invalid ? "true" : undefined}
        disabled={merged.disabled}
        data-size={merged.size}
        data-label-hidden={merged.labelHidden ? "" : undefined}
        data-required={merged.required ? "" : undefined}
        data-disabled={merged.disabled ? "" : undefined}
        data-invalid={merged.invalid ? "" : undefined}
      >
        <legend class="culmen-rating__label" id={`${id}-label`}>
          {merged.label}
        </legend>
        <Description />
        <div class="culmen-rating__items">
          <Repeat count={merged.max}>
            {(index) => (
              <input
                class="culmen-rating__star"
                type="radio"
                name={merged.name ?? id}
                value={String(index + 1)}
                aria-label={t("rating.star", { count: index + 1 })}
                required={merged.required}
                aria-invalid="false"
                {...choice.given(String(index + 1))}
                onClick={(event) => {
                  if (event.isTrusted && event.detail < 2 && canClear(index))
                    choice.pick(null, event);
                }}
                onKeyDown={(event) => {
                  if (event.key === " " && !event.repeat)
                    held = canClear(index) ? index : undefined;
                }}
                onKeyUp={(event) => {
                  if (event.key !== " " || held !== index) return;
                  held = undefined;
                  event.preventDefault();
                  if (canClear(index)) choice.pick(null, event);
                }}
                onChange={(event) => choice.pick(String(index + 1), event)}
              />
            )}
          </Repeat>
        </div>
        <Show when={help.error() !== undefined}>
          <p class="culmen-rating__error" id={`${id}-error`}>
            {help.error()}
          </p>
        </Show>
      </fieldset>
    </Show>
  );
}
