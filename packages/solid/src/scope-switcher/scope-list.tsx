import {
  createSelectController,
  Select as UiSelect,
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectGroupLabel,
  SelectInput,
  SelectItem,
  SelectList,
  SelectSeparator,
} from "@ui-sdk/solid/select";
import {
  choiceScore,
  attributeChange,
  scopeChoices,
  scopeSwitcherMessages,
  searchableScopes,
  type ChangeDetails,
  type Choice,
  type ChoiceGroup,
  type Scope,
} from "@culmen/core";
import { addIcon } from "@culmen/icons";
import { createEffect, createMemo, For, Show } from "solid-js";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ScopeLabel } from "./scope-label.tsx";

export interface ScopeListProps {
  anchor: HTMLElement;
  label: string;
  scopes: readonly Scope[];
  current: string | null;
  createLabel: string | undefined;
  open: boolean;
  onClose: () => void;
  onPick: (value: string, details: ChangeDetails) => void;
  onCreate: (() => void) | undefined;
}

const create = "culmen:create";

const score = (
  item: { value: string; label: string; keywords?: readonly string[] | undefined },
  query: string,
) => (item.value === create ? 0 : choiceScore(item, query));

function ScopeOption(props: { scope: Scope | undefined }) {
  return (
    <Show when={props.scope}>
      {(scope) => (
        <SelectItem
          class="culmen-select__item culmen-scope-switcher__item"
          value={scope().value}
          label={scope().label}
          disabled={scope().disabled ?? false}
        >
          <ScopeLabel scope={scope()} />
        </SelectItem>
      )}
    </Show>
  );
}

export function ScopeList(props: ScopeListProps) {
  const { t } = useMessages(scopeSwitcherMessages);
  const controller = createSelectController();
  const createLabel = () => props.createLabel ?? t("scopeSwitcher.create");
  const entries = createMemo(() => scopeChoices(props.scopes));
  const items = createMemo(() =>
    props.onCreate ? [...entries(), { value: create, label: createLabel() }] : entries(),
  );
  const scopes = createMemo(() => new Map(props.scopes.map((scope) => [scope.value, scope])));
  createEffect(
    () => props.open,
    (open) => {
      if (open) controller.open();
      else controller.close();
    },
  );
  const find = (entry: Choice | ChoiceGroup) =>
    "type" in entry ? undefined : scopes().get(entry.value);
  const options = (shown: () => readonly (Choice | ChoiceGroup)[]) => (
    <>
      <For
        each={shown()}
        keyed={(entry) => ("type" in entry ? `group ${entry.label}` : entry.value)}
      >
        {(entry) => (
          <Show when={"type" in entry()} fallback={<ScopeOption scope={find(entry())} />}>
            <SelectGroup class="culmen-select__group">
              <SelectGroupLabel class="culmen-select__group-label">
                {entry().label}
              </SelectGroupLabel>
              <For each={(entry() as ChoiceGroup).items} keyed={(item) => item.value}>
                {(item) => <ScopeOption scope={find(item())} />}
              </For>
            </SelectGroup>
          </Show>
        )}
      </For>
      <Show when={props.onCreate}>
        <SelectSeparator class="culmen-scope-switcher__separator" />
        <SelectItem
          class="culmen-select__item culmen-scope-switcher__create"
          value={create}
          label={createLabel()}
        >
          <Icon icon={addIcon} decorative />
          {createLabel()}
        </SelectItem>
      </Show>
    </>
  );
  return (
    <UiSelect<string>
      controller={controller}
      items={items()}
      filter={score}
      value={props.current}
      onOpenChange={(open) => !open && props.onClose()}
      onValueChange={(value: string | null, details: ChangeDetails) => {
        if (value === create) {
          details.cancel();
          props.onClose();
          props.onCreate?.();
        } else if (value !== null) props.onPick(value, attributeChange(details));
      }}
    >
      <SelectContent
        class="culmen-select__content culmen-scope-switcher__content"
        anchor={props.anchor}
        align="start"
        finalFocus={() => props.anchor}
        aria-label={props.label}
      >
        <Show when={props.scopes.length > searchableScopes} fallback={options(entries)}>
          <SelectInput
            class="culmen-select__search"
            aria-label={t("scopeSwitcher.search")}
            placeholder={t("scopeSwitcher.search")}
          />
          <SelectList aria-label={props.label}>
            {(list) =>
              options(() =>
                (list.items as (Choice | ChoiceGroup)[]).filter(
                  (entry) => "type" in entry || entry.value !== create,
                ),
              )
            }
          </SelectList>
          <SelectEmpty class="culmen-select__empty">{t("scopeSwitcher.empty")}</SelectEmpty>
        </Show>
      </SelectContent>
    </UiSelect>
  );
}
