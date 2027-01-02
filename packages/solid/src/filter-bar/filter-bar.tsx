import { isComposingKey } from "@culmen/core/controls";
import { createMemo, createSignal, For, Match, merge, omit, Show, Switch, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  filterFieldOperators,
  filterFieldOptions,
  filterFieldType,
  filterText,
  isFilledFilter,
  operatorText,
  withFilter,
  withOperator,
  type FilterField,
  type FilterOperator,
  type GridFilter,
} from "@culmen/core/filter";
import { filterMessages, filterBarMessages, type ChangeDetails } from "@culmen/core";
import { addIcon, closeIcon } from "@culmen/icons";
import { changeFrom } from "../change.ts";
import { Button } from "../button/button.tsx";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Popover } from "../popover/popover.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { createSpeaker } from "../speaker.ts";

const messages = { ...filterMessages, ...filterBarMessages };

export interface FilterBarProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  fields: readonly FilterField[];
  filters?: readonly GridFilter[];
  defaultFilters?: readonly GridFilter[];
  onFiltersChange?: (filters: GridFilter[], details: ChangeDetails) => void;
  resultCount?: number | undefined;
}

interface FieldFilterProps {
  field: FilterField;
  filter: GridFilter | undefined;
  onChange: (next: GridFilter | null, details: ChangeDetails) => void;
}

function FieldFilter(props: FieldFilterProps) {
  const { locale, t } = useMessages(messages);
  const [open, setOpen] = createSignal(false);
  const [draft, setDraft] = createSignal<GridFilter | null>(null);
  let trigger: HTMLElement | undefined;
  const type = () => filterFieldType(props.field);
  const operators = () => filterFieldOperators(props.field);
  const current = createMemo(
    (): GridFilter =>
      draft() ?? props.filter ?? { key: props.field.key, operator: operators()[0], values: [] },
  );
  const inputs = createMemo(() =>
    current().operator === "between"
      ? (["from", "to"] as const)
      : current().operator === "empty" || current().operator === "not-empty"
        ? []
        : (["value"] as const),
  );

  const edit = (next: GridFilter, details: ChangeDetails) => {
    if (isFilledFilter(next)) props.onChange(next, details);
    else if (untrack(() => props.filter)) props.onChange(null, details);
    if (!details.canceled) setDraft(next);
  };
  const close = () => {
    setOpen(false);
    setDraft(null);
  };
  const toggleOpen = (next: boolean, event?: Event) => {
    if (!next) return close();
    setOpen(true);
    if (!props.filter && isFilledFilter(current()))
      props.onChange(current(), changeFrom("trigger-press", event));
  };
  const choose = (value: string, chosen: boolean, details: ChangeDetails) => {
    const values = current().values.filter((entry) => entry !== value);
    edit({ ...current(), values: chosen ? [...values, value] : values }, details);
  };
  const write = (at: number, value: string, details: ChangeDetails) =>
    edit(
      {
        ...current(),
        values: inputs().map((_, index) =>
          index === at ? value : (current().values[index] ?? ""),
        ),
      },
      details,
    );

  return (
    <li class="culmen-filter-bar__item" data-active={props.filter ? "" : undefined}>
      <Popover.Root open={open()} onOpenChange={(next, details) => toggleOpen(next, details.event)}>
        <Popover.Trigger
          ref={(element: HTMLElement) => {
            trigger = element;
          }}
          class="culmen-filter-bar__trigger"
          variant="outline"
          size="sm"
        >
          <Show when={!props.filter}>
            <Icon icon={addIcon} size="sm" decorative />
          </Show>
          <span class="culmen-filter-bar__text">
            {props.filter ? filterText(props.filter, props.field, t, locale()) : props.field.label}
          </span>
        </Popover.Trigger>
        <Popover.Content class="culmen-filter-bar__editor" align="start">
          <Popover.Title>{props.field.label}</Popover.Title>
          <Show when={operators().length > 1}>
            <NativeSelect
              label={t("filterBar.condition")}
              size="sm"
              value={current().operator}
              items={operators().map((operator) => ({
                value: operator,
                label: operatorText(operator, type(), t),
              }))}
              onValueChange={(operator, details) =>
                edit(withOperator(current(), operator as FilterOperator, props.field), details)
              }
            />
          </Show>
          <Switch>
            <Match when={inputs().length > 0 && type() === "choice"}>
              <div class="culmen-filter-bar__options" role="group" aria-label={props.field.label}>
                <For each={filterFieldOptions(props.field)} keyed={(option) => option.value}>
                  {(option) => (
                    <Checkbox
                      checked={current().values.includes(option().value)}
                      onCheckedChange={(chosen, details) => choose(option().value, chosen, details)}
                    >
                      {option().label}
                    </Checkbox>
                  )}
                </For>
              </div>
            </Match>
            <Match when={type() !== "choice"}>
              <For each={inputs()}>
                {(name, at) => (
                  <TextField
                    label={t(`filterBar.${name}`)}
                    size="sm"
                    type={type()}
                    step="any"
                    defaultValue={untrack(() => current().values[at()] ?? "")}
                    onValueChange={(value, details) => write(at(), value, details)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" || isComposingKey(event)) return;
                      event.preventDefault();
                      close();
                    }}
                  />
                )}
              </For>
            </Match>
          </Switch>
        </Popover.Content>
      </Popover.Root>
      <Show when={props.filter}>
        <IconButton
          class="culmen-filter-bar__remove"
          icon={closeIcon}
          variant="outline"
          size="sm"
          aria-label={t("filterBar.remove", { field: props.field.label })}
          onClick={(event) => {
            const details = changeFrom("remove-press", event);
            props.onChange(null, details);
            if (!details.canceled) trigger?.focus();
          }}
        />
      </Show>
    </li>
  );
}

export function FilterBar(props: FilterBarProps) {
  const { t } = useMessages(messages);
  const merged = merge(
    {
      get "aria-label"() {
        return t("filterBar.label");
      },
    },
    props,
  );
  const rest = omit(
    merged,
    "fields",
    "filters",
    "defaultFilters",
    "onFiltersChange",
    "resultCount",
    "class",
  );
  const [own, setOwn] = createSignal<readonly GridFilter[]>(
    untrack(() => props.defaultFilters ?? []),
  );
  const filters = () => props.filters ?? own();
  const change = (next: GridFilter[], details: ChangeDetails) => {
    props.onFiltersChange?.(next, details);
    if (!details.canceled) setOwn(next);
  };
  const shown = (key: string) =>
    filters().find((filter) => filter.key === key && isFilledFilter(filter));
  let list: HTMLUListElement | undefined;

  return (
    <div role="group" {...rest} class={["culmen-filter-bar", merged.class]}>
      <ul ref={list} class="culmen-filter-bar__list" role="list">
        <For each={props.fields} keyed={(field) => field.key}>
          {(field) => (
            <FieldFilter
              field={field()}
              filter={shown(field().key)}
              onChange={(next, details) =>
                change(withFilter(filters(), field().key, next), details)
              }
            />
          )}
        </For>
      </ul>
      <Show when={props.fields.some((field) => shown(field.key))}>
        <Button
          class="culmen-filter-bar__clear"
          variant="ghost"
          size="sm"
          onClick={(event) => {
            const details = changeFrom("clear-press", event);
            change(
              filters().filter((filter) => !props.fields.some((field) => field.key === filter.key)),
              details,
            );
            if (details.canceled) return;
            list?.querySelector<HTMLElement>(".culmen-filter-bar__trigger")?.focus();
          }}
        >
          {t("filterBar.clear")}
        </Button>
      </Show>
      <Show when={props.resultCount !== undefined}>
        <span
          class="culmen-filter-bar__count"
          role="status"
          ref={createSpeaker(() => ({ level: "quiet" }))}
        >
          {t("filterBar.results", { count: props.resultCount ?? 0 })}
        </span>
      </Show>
    </div>
  );
}
