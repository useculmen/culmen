import { createMemo, createSignal, flush, For, Show } from "solid-js";
import {
  canTurnPeriods,
  choosePeriodText,
  clampPeriod,
  datePickerMessages,
  isOutsidePeriods,
  movePeriod,
  periodHeading,
  periodRows,
  tabStopOf,
  turnPeriodsText,
  yearFor,
  yearsShown,
  type ChangeDetails,
  type PeriodRules,
  type PeriodWords,
} from "@culmen/core";
import { chevronLeftIcon, chevronRightIcon } from "@culmen/icons";
import { changeFrom } from "../change.ts";
import type { DatePreset } from "../date-picker/date-popup.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Popover } from "../popover/popover.tsx";

interface PeriodGridProps {
  rules: PeriodRules;
  words: PeriodWords;
  value: string | null;
  today: string;
  year: number | undefined;
  defaultYear: number | undefined;
  onYearChange: ((year: number, details: ChangeDetails) => void) | undefined;
  onPick: (value: string, reason: string, event: Event) => void;
}

export interface PeriodPanelProps extends PeriodGridProps {
  anchor: HTMLElement;
  trigger: HTMLElement;
  open: boolean;
  onOpenChange: (open: boolean, details: ChangeDetails) => void;
  presets: readonly DatePreset<string>[];
}

const tabStop = '[role="gridcell"][tabindex="0"]';

const optionAt = (target: EventTarget | null) =>
  (target as Element).closest<HTMLElement>('[role="gridcell"]')?.dataset["value"];

function PeriodGrid(props: PeriodGridProps) {
  const [turned, setTurned] = createSignal<number>();
  const [focused, setFocused] = createSignal<string>();
  const unit = () => props.rules.unit;
  const year = createMemo(
    () =>
      props.year ??
      turned() ??
      (props.value === null
        ? (props.defaultYear ?? yearFor(clampPeriod(props.today, props.rules), unit()))
        : yearFor(props.value, unit(), props.defaultYear)),
  );
  const rows = createMemo(() => periodRows(year(), unit(), props.words));
  const stop = () => tabStopOf(rows().flat(), [focused(), props.value, props.today], props.rules);
  let grid!: HTMLDivElement;

  const turnTo = (next: number, reason: string, event: Event) => {
    const details = changeFrom(reason, event);
    props.onYearChange?.(next, details);
    if (!details.canceled) setTurned(next);
    return !details.canceled;
  };

  const turn = (by: -1 | 1) => ({
    "aria-label": turnPeriodsText(unit(), by, props.words),
    "aria-disabled": canTurnPeriods(year(), by, props.rules) ? undefined : ("true" as const),
    "data-disabled": canTurnPeriods(year(), by, props.rules) ? undefined : "",
  });

  const step = (by: -1 | 1, event: Event) => {
    if (canTurnPeriods(year(), by, props.rules))
      turnTo(year() + by * yearsShown(unit()), by < 0 ? "previous-press" : "next-press", event);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const from = optionAt(event.target);
    if (from === undefined) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!isOutsidePeriods(from, props.rules)) props.onPick(from, "item-press", event);
      return;
    }
    const isRightToLeft = getComputedStyle(grid).direction === "rtl";
    const to = movePeriod(event, from, rows().flat(), props.rules, isRightToLeft);
    if (to === undefined) return;
    event.preventDefault();
    const next = yearFor(to, unit(), year());
    if (next !== year() && !turnTo(next, "list-navigation", event)) return;
    setFocused(to);
    flush();
    grid.querySelector<HTMLElement>(tabStop)?.focus();
  };

  return (
    <div class="culmen-calendar">
      <div class="culmen-calendar__header">
        <button
          class="culmen-button culmen-calendar__previous"
          type="button"
          data-variant="ghost"
          data-size="sm"
          {...turn(-1)}
          onClick={(event) => step(-1, event)}
        >
          <Icon icon={chevronLeftIcon} class="culmen-calendar__icon" decorative />
        </button>
        <h2 class="culmen-calendar__heading" aria-live="polite">
          {periodHeading(year(), unit())}
        </h2>
        <button
          class="culmen-button culmen-calendar__next"
          type="button"
          data-variant="ghost"
          data-size="sm"
          {...turn(1)}
          onClick={(event) => step(1, event)}
        >
          <Icon icon={chevronRightIcon} class="culmen-calendar__icon" decorative />
        </button>
      </div>
      <div
        ref={grid}
        class="culmen-period-picker__grid"
        role="grid"
        aria-label={periodHeading(year(), unit())}
        data-unit={unit()}
        onKeyDown={onKeyDown}
        onFocusIn={(event) => setFocused(optionAt(event.target))}
        onMouseDown={(event) => {
          if (isOutsidePeriods(optionAt(event.target) ?? "", props.rules)) event.preventDefault();
        }}
        onClick={(event) => {
          const value = optionAt(event.target);
          if (value !== undefined && !isOutsidePeriods(value, props.rules))
            props.onPick(value, "item-press", event);
        }}
      >
        <For each={rows()} keyed={(row) => row[0]!.value}>
          {(row) => (
            <div class="culmen-period-picker__row" role="row">
              <For each={row()} keyed={(option) => option.value}>
                {(option) => {
                  const isOutside = () => isOutsidePeriods(option().value, props.rules);
                  const isSelected = () => option().value === props.value;
                  const isToday = () => option().value === props.today;
                  return (
                    <div
                      class="culmen-calendar__day culmen-period-picker__option"
                      role="gridcell"
                      tabindex={option().value === stop() ? "0" : isOutside() ? undefined : "-1"}
                      aria-label={option().name}
                      aria-selected={isSelected() ? "true" : "false"}
                      aria-disabled={isOutside() ? "true" : undefined}
                      aria-current={isToday() ? "date" : undefined}
                      data-value={option().value}
                      data-selected={isSelected() ? "" : undefined}
                      data-today={isToday() ? "" : undefined}
                      data-disabled={isOutside() ? "" : undefined}
                    >
                      {option().text}
                    </div>
                  );
                }}
              </For>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

export function PeriodPanel(props: PeriodPanelProps) {
  const { t } = useMessages(datePickerMessages);
  let content!: HTMLElement;
  return (
    <Popover.Root
      open={props.open}
      onOpenChange={(open, details) => {
        const { event, cancel } = details;
        if (event?.type !== "keydown" && props.trigger.contains(event?.target as Node | null))
          cancel();
        else props.onOpenChange(open, details);
      }}
    >
      <Popover.Content
        ref={(element: HTMLElement) => {
          content = element;
        }}
        class="culmen-date-picker__content culmen-period-picker__content"
        anchor={props.anchor}
        align="start"
        sideOffset={4}
        initialFocus={() => content.querySelector<HTMLElement>(tabStop)}
        finalFocus={() => props.trigger}
        aria-label={choosePeriodText(props.rules.unit, props.words)}
      >
        <Show when={props.presets.length > 0}>
          <div
            class="culmen-date-picker__presets"
            role="group"
            aria-label={t("datePicker.presets")}
          >
            <For each={props.presets} keyed={(preset) => preset.label}>
              {(preset) => (
                <button
                  class="culmen-button"
                  type="button"
                  data-variant="ghost"
                  data-size="sm"
                  aria-pressed={preset().value === props.value ? "true" : "false"}
                  data-selected={preset().value === props.value ? "" : undefined}
                  disabled={isOutsidePeriods(preset().value, props.rules)}
                  onClick={(event) => props.onPick(preset().value, "preset-press", event)}
                >
                  {preset().label}
                </button>
              )}
            </For>
          </div>
        </Show>
        <PeriodGrid
          rules={props.rules}
          words={props.words}
          value={props.value}
          today={props.today}
          year={props.year}
          defaultYear={props.defaultYear}
          onYearChange={props.onYearChange}
          onPick={props.onPick}
        />
      </Popover.Content>
    </Popover.Root>
  );
}
