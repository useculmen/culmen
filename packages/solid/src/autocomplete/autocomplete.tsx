import { createMemo, For, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  Autocomplete as UiAutocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemText,
  AutocompleteList,
} from "@ui-sdk/solid/autocomplete";
import { useAsyncOptions } from "@ui-sdk/solid/async-options";
import {
  attributeChange,
  autocompleteMessages,
  groupChoices,
  toChoice,
  type ChangeDetails,
  type Choice,
  type Choices,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/autocomplete";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";

type AutocompleteSpecProps = SpecProps<typeof spec>;

export type AutocompleteSize = NonNullable<AutocompleteSpecProps["size"]>;

export interface AutocompleteProps
  extends
    AutocompleteSpecProps,
    Omit<
      JSX.InputHTMLAttributes<HTMLInputElement>,
      | keyof AutocompleteSpecProps
      | "class"
      | "name"
      | "value"
      | "children"
      | "style"
      | "autocomplete"
      | "readonly"
    > {
  style?: string | JSX.CSSProperties;
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  items?: Choices;
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
  search?: (text: string, options: { signal: AbortSignal }) => Promise<Choices>;
  emptyMessage?: JSX.Element;
}

function Suggestion(props: { item: Choice }) {
  return (
    <AutocompleteItem
      class="culmen-combobox__item"
      value={props.item.value}
      label={props.item.label}
      keywords={props.item.keywords ?? []}
      disabled={props.item.disabled ?? false}
    >
      <AutocompleteItemText class="culmen-autocomplete__text">
        {props.item.label}
      </AutocompleteItemText>
    </AutocompleteItem>
  );
}

export function Autocomplete(props: AutocompleteProps) {
  const { t } = useMessages(autocompleteMessages);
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
    "items",
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "search",
    "emptyMessage",
  );
  const found = useAsyncOptions(
    async (text: string, { signal }: { signal: AbortSignal }) => [
      ...((await merged.search?.(text, { signal })) ?? []),
    ],
    { minLength: 1 },
  );
  const searching = () => merged.search !== undefined && found.query.trim() !== "";
  const entries = createMemo(() => {
    if (!searching()) return groupChoices(merged.items ?? []);
    return found.status === "error" ? [] : groupChoices(found.items.map(toChoice));
  });
  const state = (): { value?: string; defaultValue?: string; name?: string } => ({
    ...(merged.value === undefined
      ? { defaultValue: merged.defaultValue ?? "" }
      : { value: merged.value }),
    ...(merged.name === undefined ? {} : { name: merged.name }),
  });
  let input: HTMLInputElement | undefined;
  const onOpenChange = (open: boolean, details: { cancel: () => void }) => {
    if (!open || !merged.search || !input) return;
    if (input.value !== found.query) found.setQuery(input.value);
    if (input.value.trim() === "" && !merged.items?.length) details.cancel();
  };
  const message = (empty: boolean) => {
    if (searching() && found.status === "loading") return t("autocomplete.loading");
    if (searching() && found.status === "error") return t("autocomplete.error");
    if (merged.search && !searching()) return null;
    return empty ? (merged.emptyMessage ?? t("autocomplete.empty")) : null;
  };
  return (
    <Field
      class={merged.class}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <UiAutocomplete
          {...state()}
          items={entries()}
          filter={merged.search ? false : "contains"}
          status={searching() ? found.status : "idle"}
          required={merged.required}
          disabled={merged.disabled}
          onOpenChange={onOpenChange}
          onValueChange={(value, details) => {
            merged.onValueChange?.(value, attributeChange(details));
            if (merged.search && !details.canceled) found.setQuery(value, details);
          }}
        >
          <AutocompleteInput
            {...rest}
            {...control}
            ref={[merged.ref, (element) => (input = element)]}
            class="culmen-text-field culmen-autocomplete"
            data-size={merged.size}
          />
          <AutocompleteContent class="culmen-combobox__content">
            <AutocompleteList>
              <For each={entries()}>
                {(entry) =>
                  "type" in entry ? (
                    <AutocompleteGroup class="culmen-combobox__group">
                      <AutocompleteGroupLabel class="culmen-combobox__group-label">
                        {entry.label}
                      </AutocompleteGroupLabel>
                      <For each={entry.items}>{(item) => <Suggestion item={item} />}</For>
                    </AutocompleteGroup>
                  ) : (
                    <Suggestion item={entry} />
                  )
                }
              </For>
            </AutocompleteList>
            <AutocompleteEmpty class="culmen-combobox__empty">
              {(list) => message(list.empty)}
            </AutocompleteEmpty>
          </AutocompleteContent>
        </UiAutocomplete>
      )}
    </Field>
  );
}
