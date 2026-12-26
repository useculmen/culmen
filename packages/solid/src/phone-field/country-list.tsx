import {
  createSelectController,
  Select as UiSelect,
  SelectContent,
  SelectEmpty,
  SelectInput,
  SelectItem,
  SelectList,
} from "@ui-sdk/solid/select";
import { attributeChange, phoneFieldMessages, type ChangeDetails } from "@culmen/core";
import { callingCode, countryScore, phoneCountries, type PhoneNumbers } from "@culmen/core/phone";
import { createEffect, createMemo, For } from "solid-js";
import { useMessages } from "../locale/locale.tsx";

export interface CountryListProps {
  anchor: HTMLElement;
  label: string;
  numbers: PhoneNumbers;
  countries: readonly string[] | undefined;
  chosen: string | null;
  open: boolean;
  onClose: () => void;
  onPick: (country: string, details: ChangeDetails) => void;
  finalFocus: () => HTMLElement;
}

export function CountryList(props: CountryListProps) {
  const { t, locale } = useMessages(phoneFieldMessages);
  const controller = createSelectController();
  const items = createMemo(() => phoneCountries(props.numbers, locale(), props.countries));
  createEffect(
    () => props.open,
    (open) => {
      if (open) controller.open();
      else controller.close();
    },
  );
  return (
    <UiSelect<string, false>
      controller={controller}
      items={items()}
      filter={countryScore}
      value={props.chosen}
      onOpenChange={(open) => !open && props.onClose()}
      onValueChange={(country: string | null, details: ChangeDetails) =>
        country !== null && props.onPick(country, attributeChange(details))
      }
    >
      <SelectContent
        class="culmen-select__content culmen-phone-field__content"
        anchor={props.anchor}
        align="start"
        finalFocus={props.finalFocus}
        aria-label={props.label}
      >
        <SelectInput
          class="culmen-select__search culmen-phone-field__search"
          aria-label={t("phoneField.search")}
          placeholder={t("phoneField.search")}
        />
        <SelectList class="culmen-select__list" aria-label={props.label}>
          <For each={items()} keyed={(item) => item.value}>
            {(item) => (
              <SelectItem
                class="culmen-select__item culmen-phone-field__item"
                value={item().value}
                label={item().label}
              >
                <span class="culmen-phone-field__name">{item().label}</span>
                <span class="culmen-phone-field__code" dir="ltr">
                  +{callingCode(props.numbers, item().value)}
                </span>
              </SelectItem>
            )}
          </For>
        </SelectList>
        <SelectEmpty class="culmen-select__empty">{t("phoneField.empty")}</SelectEmpty>
      </SelectContent>
    </UiSelect>
  );
}
