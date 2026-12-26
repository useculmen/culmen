"use client";

import { attributeChange, phoneFieldMessages, type ChangeDetails } from "@culmen/core";
import { callingCode, countryScore, phoneCountries } from "@culmen/core/phone";
import {
  createSelectController,
  Select as UiSelect,
  SelectContent,
  SelectEmpty,
  SelectInput,
  SelectItem,
  SelectList,
} from "@ui-sdk/react/select";
import { memo, useEffect, useMemo, useState } from "react";
import { useMessages } from "../locale/locale.tsx";
import { sameProps } from "../use-kept.ts";
import type { CountryListProps } from "./types.ts";

const CountryList = memo(function CountryList({
  anchor,
  label,
  numbers,
  countries,
  chosen,
  open,
  onClose,
  onPick,
  finalFocus,
}: CountryListProps) {
  const { t, locale } = useMessages(phoneFieldMessages);
  const [controller] = useState(createSelectController<string, false>);
  useEffect(() => {
    if (open) controller.open();
    else controller.close();
  }, [controller, open]);
  const items = useMemo(
    () => phoneCountries(numbers, locale, countries),
    [numbers, locale, countries],
  );
  return (
    <UiSelect<string, false>
      controller={controller}
      items={items}
      filter={countryScore}
      value={chosen}
      onOpenChange={(next) => !next && onClose()}
      onValueChange={(country: string | null, details: ChangeDetails) =>
        country !== null && onPick(country, attributeChange(details))
      }
    >
      <SelectContent
        className="culmen-select__content culmen-phone-field__content"
        anchor={anchor}
        align="start"
        finalFocus={finalFocus}
        aria-label={label}
      >
        <SelectInput
          className="culmen-select__search culmen-phone-field__search"
          aria-label={t("phoneField.search")}
          placeholder={t("phoneField.search")}
        />
        <SelectList className="culmen-select__list" aria-label={label}>
          {items.map((item) => (
            <SelectItem
              key={item.value}
              className="culmen-select__item culmen-phone-field__item"
              value={item.value}
              label={item.label}
            >
              <span className="culmen-phone-field__name">{item.label}</span>
              <span className="culmen-phone-field__code" dir="ltr">
                {`+${callingCode(numbers, item.value)}`}
              </span>
            </SelectItem>
          ))}
        </SelectList>
        <SelectEmpty className="culmen-select__empty">{t("phoneField.empty")}</SelectEmpty>
      </SelectContent>
    </UiSelect>
  );
}, sameProps);

export function Countries(props: CountryListProps) {
  return <CountryList {...props} />;
}
