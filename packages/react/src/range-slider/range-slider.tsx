"use client";

import { rangeSliderMessages } from "@culmen/core";
import { changeFrom, valueOnTrack } from "@culmen/core/controls";
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { classes } from "../classes.ts";
import { useFormReset } from "../form-reset.ts";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import type { RangeSliderProps, RangeSliderValue } from "./types.ts";

const thumbsIn = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLInputElement>(".culmen-range-slider__input")] as [
    HTMLInputElement,
    HTMLInputElement,
  ];

const place = (root: HTMLElement, value: readonly [number, number]) => {
  for (const [index, thumb] of thumbsIn(root).entries()) thumb.value = String(value[index]);
};

export function RangeSlider({
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  name,
  min,
  max,
  step,
  format,
  locale,
  startLabel,
  endLabel,
  value,
  defaultValue,
  onValueChange,
  ref,
  ...rest
}: RangeSliderProps) {
  const { locale: appLocale, t } = useMessages(rangeSliderMessages);
  const id = useId();
  const descriptionId = present(description) ? `${id}-description` : undefined;
  const errorId = present(error) ? `${id}-error` : undefined;
  const limits = { min: min ?? 0, max: max ?? 100, step: step ?? 1 };
  const [initialStart, initialEnd] = defaultValue ?? [limits.min, limits.max];
  const root = useRef<HTMLFieldSetElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const [moved, setMoved] = useState<RangeSliderValue>([initialStart, initialEnd]);
  const [start, end] = value ?? moved;
  const latest = useRef<RangeSliderValue>([start, end]);
  const accept = (next: RangeSliderValue) => {
    latest.current = next;
    setMoved((before) => (before[0] === next[0] && before[1] === next[1] ? before : next));
  };
  const follow = () => {
    const [first, last] = thumbsIn(root.current!);
    accept([first.valueAsNumber, last.valueAsNumber]);
  };
  useLayoutEffect(follow, [start, end, initialStart, initialEnd, min, max, step]);
  useFormReset(root, () => {
    if (value) place(root.current!, value);
    follow();
  });
  const formatter = new Intl.NumberFormat(locale ?? appLocale, format);
  const percent = (at: number) => `${((at - limits.min) / (limits.max - limits.min || 1)) * 100}%`;

  const commit = (
    index: 0 | 1,
    wanted: number,
    reason: "input-change" | "track-press",
    event: Event,
  ) => {
    const before = latest.current;
    const next: RangeSliderValue =
      index === 0
        ? [Math.min(wanted, before[1]), before[1]]
        : [before[0], Math.max(wanted, before[0])];
    if (next[0] !== before[0] || next[1] !== before[1]) {
      const details = changeFrom(reason, event);
      onValueChange?.(next, details);
      if (!details.canceled && !value) accept(next);
    }
    place(root.current!, latest.current);
  };

  const press = (event: PointerEvent<HTMLDivElement>) => {
    const track = event.currentTarget;
    if (event.target !== track || disabled || event.button !== 0) return;
    const wanted = valueOnTrack(track, event.clientX, "--culmen-range-slider-thumb-size", limits);
    const [first, last] = latest.current;
    const index = wanted <= last && Math.abs(wanted - first) <= Math.abs(wanted - last) ? 0 : 1;
    event.preventDefault();
    thumbsIn(track)[index].focus();
    commit(index, wanted, "track-press", event.nativeEvent);
  };

  const thumb = (index: 0 | 1, at: number, initial: number, text: string) => (
    <input
      className="culmen-range-slider__input"
      type="range"
      name={name}
      min={min}
      max={max}
      step={step}
      {...(value ? { value: at } : { defaultValue: initial })}
      aria-label={text}
      aria-invalid={invalid ? "true" : undefined}
      aria-valuetext={format === undefined ? undefined : formatter.format(at)}
      onInput={(event) =>
        commit(index, event.currentTarget.valueAsNumber, "input-change", event.nativeEvent)
      }
    />
  );

  return (
    <fieldset
      {...rest}
      ref={attach}
      className={classes("culmen-range-slider", className)}
      aria-labelledby={`${id}-label`}
      aria-describedby={classes(descriptionId, errorId, rest["aria-describedby"]) || undefined}
      disabled={disabled}
      data-disabled={disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
    >
      <legend className="culmen-range-slider__label" id={`${id}-label`}>
        {label}
      </legend>
      {descriptionId && (
        <p className="culmen-range-slider__description" id={descriptionId}>
          {description}
        </p>
      )}
      <div className="culmen-range-slider__control">
        <div
          className="culmen-range-slider__track"
          style={
            {
              "--culmen-range-slider-start": percent(start),
              "--culmen-range-slider-end": percent(end),
            } as CSSProperties
          }
          onPointerDown={press}
        >
          {thumb(0, start, initialStart, startLabel ?? t("rangeSlider.start"))}
          {thumb(1, end, initialEnd, endLabel ?? t("rangeSlider.end"))}
        </div>
        <output className="culmen-range-slider__value">{formatter.formatRange(start, end)}</output>
      </div>
      {errorId && (
        <p className="culmen-range-slider__error" id={errorId}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
