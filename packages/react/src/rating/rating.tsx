"use client";

import { ratingMessages } from "@culmen/core";
import {
  createRef,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { classes } from "../classes.ts";
import { useFormReset } from "../form-reset.ts";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { useRadioChoice, type RadioChoiceValue } from "../radio-choice.ts";
import { mergeRefs } from "../refs.ts";
import type { RatingProps } from "./types.ts";

const toText = (value: number | null | undefined) => (value == null ? value : String(value));

interface Place {
  form: HTMLFormElement | null;
}

const placeIn = (place: RefObject<Place | null>) => (element: HTMLElement | null) => {
  place.current = element && { form: element.closest("form") };
};

interface PartProps {
  root: HTMLAttributes<HTMLElement> & { "data-size": string };
  outerRef: Ref<HTMLElement> | undefined;
  id: string;
  label: ReactNode;
  description: ReactNode;
  max: number;
}

interface ScoreProps extends PartProps {
  value: number;
  onReset: () => void;
}

function Score({ root, outerRef, id, label, description, max, value, onReset }: ScoreProps) {
  const { t } = useMessages(ratingMessages);
  const [place] = useState(createRef<Place>);
  const attach = useMemo(
    () => mergeRefs<HTMLDivElement>(outerRef as Ref<HTMLDivElement>, placeIn(place)),
    [outerRef, place],
  );
  useFormReset(place, onReset);
  const score = Math.max(0, Math.min(value, max));
  return (
    <div {...root} ref={attach}>
      <span className="culmen-rating__label" id={`${id}-label`}>
        {label}
      </span>
      {description}
      <span
        className="culmen-rating__score"
        id={`${id}-score`}
        role="img"
        aria-label={t("rating.score", { value: score, max })}
        aria-labelledby={`${id}-label ${id}-score`}
        style={{ "--culmen-rating-max": max, "--culmen-rating-value": score } as CSSProperties}
      />
    </div>
  );
}

interface StarsProps
  extends
    PartProps,
    Pick<RatingProps, "error" | "name" | "value" | "defaultValue" | "onValueChange"> {
  describedBy: string | undefined;
  required: boolean;
  disabled: boolean;
  invalid: boolean;
  kept: RadioChoiceValue;
  onKeptChange: (kept: RadioChoiceValue) => void;
}

function Stars({
  root,
  outerRef,
  id,
  label,
  description,
  describedBy,
  error,
  max,
  required,
  disabled,
  invalid,
  name = id,
  value,
  defaultValue,
  onValueChange,
  kept,
  onKeptChange,
}: StarsProps) {
  const { t } = useMessages(ratingMessages);
  const own = useRef<HTMLFieldSetElement>(null);
  const attach = useMemo(
    () => mergeRefs<HTMLFieldSetElement>(own, outerRef as Ref<HTMLFieldSetElement>),
    [outerRef],
  );
  const held = useRef<string>(undefined);
  const choice = useRadioChoice({
    root: own,
    drawn: max,
    value: toText(value),
    defaultValue: toText(defaultValue),
    onValueChange: (next, details) => onValueChange?.(next === null ? null : Number(next), details),
    kept,
    onKeptChange,
  });
  const canClear = (star: string) => !required && choice.current() === star;
  const release = (event: KeyboardEvent, star: string) => {
    if (event.key !== " " || held.current !== star) return;
    held.current = undefined;
    event.preventDefault();
    if (canClear(star)) choice.pick(null, event.nativeEvent);
  };
  return (
    <fieldset
      {...root}
      ref={attach}
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      aria-describedby={describedBy}
      aria-required={required ? "true" : undefined}
      aria-invalid={invalid ? "true" : undefined}
      disabled={disabled}
      data-required={required ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
    >
      <legend className="culmen-rating__label" id={`${id}-label`}>
        {label}
      </legend>
      {description}
      <div className="culmen-rating__items">
        {Array.from({ length: max }, (_, index) => {
          const star = String(index + 1);
          return (
            <input
              key={star}
              className="culmen-rating__star"
              type="radio"
              name={name}
              value={star}
              aria-label={t("rating.star", { count: index + 1 })}
              required={required}
              aria-invalid="false"
              {...choice.given(star)}
              onClick={(event) => {
                if (event.isTrusted && event.detail < 2 && canClear(star))
                  choice.pick(null, event.nativeEvent);
              }}
              onKeyDown={(event) => {
                if (event.key === " " && !event.repeat)
                  held.current = canClear(star) ? star : undefined;
              }}
              onKeyUp={(event) => release(event, star)}
              onChange={(event) => choice.pick(star, event.nativeEvent)}
            />
          );
        })}
      </div>
      {present(error) && (
        <p className="culmen-rating__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function Rating({
  size = "md",
  labelHidden = false,
  required = false,
  disabled = false,
  invalid = false,
  readOnly = false,
  max = 5,
  label,
  description,
  error,
  className,
  name,
  value,
  defaultValue,
  onValueChange,
  ref,
  ...rest
}: RatingProps) {
  const id = useId();
  const [kept, setKept] = useState<RadioChoiceValue>();
  const isDescribed = present(description);
  const part: PartProps = {
    root: {
      ...rest,
      className: classes("culmen-rating", className),
      "data-size": size,
      ...(labelHidden && { "data-label-hidden": "" }),
    },
    outerRef: ref,
    id,
    label,
    description: isDescribed && (
      <p className="culmen-rating__description" id={`${id}-description`}>
        {description}
      </p>
    ),
    max,
  };
  if (readOnly) {
    const chosen = kept === undefined ? defaultValue : kept;
    const score = Number((value === undefined ? chosen : value) ?? 0);
    return <Score {...part} value={score} onReset={() => setKept(undefined)} />;
  }
  const describedBy = classes(
    isDescribed ? `${id}-description` : undefined,
    present(error) ? `${id}-error` : undefined,
    rest["aria-describedby"],
  );
  return (
    <Stars
      {...part}
      describedBy={describedBy || undefined}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
      {...(name !== undefined && { name })}
      {...(value !== undefined && { value })}
      {...(defaultValue !== undefined && { defaultValue })}
      {...(onValueChange && { onValueChange })}
      kept={kept}
      onKeptChange={setKept}
    />
  );
}
