import { createMemo, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { segmentedBarMessages, type SpecProps } from "@culmen/core";
import { chartSlots } from "@culmen/core/chart";
import type spec from "@culmen/core/specs/segmented-bar";
import { useMessages } from "../locale/locale.tsx";

type SegmentedBarSpecProps = SpecProps<typeof spec>;

export type SegmentedBarSize = NonNullable<SegmentedBarSpecProps["size"]>;

export interface SegmentedBarSegment {
  label: string;
  value: number;
}

export interface SegmentedBarProps
  extends
    SegmentedBarSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof SegmentedBarSpecProps | "children" | "aria-label"> {
  "aria-label": string;
  segments: readonly SegmentedBarSegment[];
  max?: number;
  remainderLabel?: string;
  format?: Intl.NumberFormatOptions;
}

export function SegmentedBar(props: SegmentedBarProps) {
  const { locale, t } = useMessages(segmentedBarMessages);
  const merged = merge({ size: "md" } as const, props);
  const rest = omit(merged, "size", "segments", "max", "remainderLabel", "format", "class");
  const bar = createMemo(() => {
    if (merged.segments.length > chartSlots)
      throw new RangeError(
        `A segmented bar shows at most ${chartSlots} parts. Group the smallest into Other.`,
      );
    const amounts = merged.segments.map(({ value }) =>
      Number.isFinite(value) ? Math.max(value, 0) : 0,
    );
    const used = amounts.reduce((sum, amount) => sum + amount, 0);
    const total = Math.max(used, merged.max ?? 0);
    const number = new Intl.NumberFormat(locale(), merged.format);
    const parts = merged.segments.map(({ label, value }, index) => ({
      label,
      series: index + 1,
      share: total === 0 ? 0 : (amounts[index]! / total) * 100,
      text: Number.isFinite(value) ? number.format(value) : t("segmentedBar.unknown"),
    }));
    return { parts, remainder: number.format(total - used) };
  });
  return (
    <figure {...rest} class={["culmen-segmented-bar", merged.class]} data-size={merged.size}>
      <div class="culmen-segmented-bar__track" aria-hidden="true">
        <For each={bar().parts} keyed={false}>
          {(part) => (
            <Show when={part().share > 0}>
              <div
                class="culmen-segmented-bar__segment"
                data-series={part().series}
                style={{ "inline-size": `${part().share}%` }}
              />
            </Show>
          )}
        </For>
      </div>
      <ul class="culmen-segmented-bar__legend" role="list">
        <For each={bar().parts} keyed={false}>
          {(part) => (
            <li class="culmen-segmented-bar__item" data-series={part().series}>
              <span class="culmen-segmented-bar__label">{part().label}</span>
              <span class="culmen-segmented-bar__value">{part().text}</span>
            </li>
          )}
        </For>
        <Show when={merged.max !== undefined && merged.remainderLabel}>
          {(label) => (
            <li class="culmen-segmented-bar__item" data-remainder="">
              <span class="culmen-segmented-bar__label">{label()}</span>
              <span class="culmen-segmented-bar__value">{bar().remainder}</span>
            </li>
          )}
        </Show>
      </ul>
    </figure>
  );
}
