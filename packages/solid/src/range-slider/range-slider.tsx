import { children, createSignal, createUniqueId, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { rangeSliderMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/range-slider";
import { useMessages } from "../locale/locale.tsx";
import { changeFrom } from "../change.ts";

type RangeSliderSpecProps = SpecProps<typeof spec>;

export type RangeSliderValue = [number, number];

export interface RangeSliderProps
  extends
    RangeSliderSpecProps,
    Omit<
      JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>,
      keyof RangeSliderSpecProps | "children" | "onInput"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  name?: string;
  min?: number;
  max?: number;
  step?: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  startLabel?: string;
  endLabel?: string;
  value?: readonly [number, number];
  defaultValue?: readonly [number, number];
  onValueChange?: (value: RangeSliderValue, details: ChangeDetails) => void;
}

const pixels = (length: string) =>
  Number.parseFloat(length) *
  (length.trim().endsWith("rem")
    ? Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
    : 1);

export function RangeSlider(props: RangeSliderProps) {
  const { locale, t } = useMessages(rangeSliderMessages);
  const merged = merge(
    {
      disabled: false,
      invalid: false,
      min: 0,
      max: 100,
      step: 1,
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "class",
    "name",
    "min",
    "max",
    "step",
    "format",
    "locale",
    "startLabel",
    "endLabel",
    "value",
    "defaultValue",
    "onValueChange",
  );
  const id = createUniqueId();
  const description = children(() => merged.description);
  const error = children(() => merged.error);
  const [moved, setMoved] = createSignal<readonly [number, number]>(
    () => merged.defaultValue ?? [merged.min, merged.max],
  );
  const current = () => merged.value ?? moved();
  const formatter = () => new Intl.NumberFormat(merged.locale ?? locale(), merged.format);
  const percent = (value: number) =>
    `${((value - merged.min) / (merged.max - merged.min || 1)) * 100}%`;
  const describedBy = () => {
    const ids = [
      description() === undefined ? [] : `${id}-description`,
      error() === undefined ? [] : `${id}-error`,
    ].flat();
    return ids.length === 0 ? undefined : ids.join(" ");
  };
  const inputs: HTMLInputElement[] = [];

  const commit = (
    index: 0 | 1,
    wanted: number,
    reason: "input-change" | "track-press",
    event: Event,
  ) => {
    const [start, end] = current();
    const next: RangeSliderValue =
      index === 0 ? [Math.min(wanted, end), end] : [start, Math.max(wanted, start)];
    const details = changeFrom(reason, event);
    if (next[0] !== start || next[1] !== end) {
      merged.onValueChange?.(next, details);
      if (!details.canceled) setMoved(next);
    }
    const shown = merged.value ?? (details.canceled ? [start, end] : next);
    for (const [position, input] of inputs.entries()) input.value = String(shown[position]);
  };

  const press = (event: PointerEvent & { currentTarget: HTMLDivElement }) => {
    const track = event.currentTarget;
    if (event.target !== track || merged.disabled || event.button !== 0) return;
    const { left, width } = track.getBoundingClientRect();
    const inset =
      pixels(getComputedStyle(track).getPropertyValue("--culmen-range-slider-thumb-size")) / 2;
    const fraction = Math.min(Math.max((event.clientX - left - inset) / (width - inset * 2), 0), 1);
    const ratio = getComputedStyle(track).direction === "rtl" ? 1 - fraction : fraction;
    const steps = Math.round((ratio * (merged.max - merged.min)) / merged.step);
    const wanted = Math.min(merged.min + steps * merged.step, merged.max);
    const [start, end] = current();
    const index = wanted <= end && Math.abs(wanted - start) <= Math.abs(wanted - end) ? 0 : 1;
    event.preventDefault();
    inputs[index]!.focus();
    commit(index, wanted, "track-press", event);
  };

  const thumb = (index: 0 | 1) => (
    <input
      ref={(element) => {
        inputs[index] = element;
      }}
      class="culmen-range-slider__input"
      type="range"
      name={merged.name}
      min={props.min}
      max={props.max}
      step={props.step}
      value={current()[index]}
      aria-label={
        index === 0
          ? (merged.startLabel ?? t("rangeSlider.start"))
          : (merged.endLabel ?? t("rangeSlider.end"))
      }
      aria-invalid={merged.invalid ? "true" : undefined}
      aria-valuetext={
        merged.format === undefined ? undefined : formatter().format(current()[index])
      }
      onInput={(event) => commit(index, event.currentTarget.valueAsNumber, "input-change", event)}
    />
  );

  return (
    <fieldset
      {...rest}
      class={["culmen-range-slider", merged.class]}
      aria-labelledby={`${id}-label`}
      aria-describedby={describedBy()}
      disabled={merged.disabled}
      data-disabled={merged.disabled ? "" : undefined}
      data-invalid={merged.invalid ? "" : undefined}
    >
      <legend class="culmen-range-slider__label" id={`${id}-label`}>
        {merged.label}
      </legend>
      <Show when={description() !== undefined}>
        <p class="culmen-range-slider__description" id={`${id}-description`}>
          {description()}
        </p>
      </Show>
      <div class="culmen-range-slider__control">
        <div
          class="culmen-range-slider__track"
          style={{
            "--culmen-range-slider-start": percent(current()[0]),
            "--culmen-range-slider-end": percent(current()[1]),
          }}
          onPointerDown={press}
        >
          {thumb(0)}
          {thumb(1)}
        </div>
        <output class="culmen-range-slider__value">
          {formatter().formatRange(current()[0], current()[1])}
        </output>
      </div>
      <Show when={error() !== undefined}>
        <p class="culmen-range-slider__error" id={`${id}-error`}>
          {error()}
        </p>
      </Show>
    </fieldset>
  );
}
