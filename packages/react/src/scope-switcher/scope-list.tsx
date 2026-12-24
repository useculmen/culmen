"use client";

import {
  attributeChange,
  fold,
  scopeChoices,
  scopeSwitcherMessages,
  searchableScopes,
  type ChangeDetails,
  type Choice,
  type Scope,
} from "@culmen/core";
import { addIcon } from "@culmen/icons";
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
} from "@ui-sdk/react/select";
import { useEffect, useState } from "react";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ScopeLabel } from "./scope-label.tsx";
import type { ScopeListProps } from "./types.ts";

const create = "culmen:create";

const matches = (
  item: { value: string; label: string; keywords?: readonly string[] },
  query: string,
) =>
  item.value !== create &&
  [item.label, ...(item.keywords ?? [])].some((text) => fold(text).includes(fold(query.trim())));

function ScopeOption({ scope }: { scope: Scope }) {
  return (
    <SelectItem
      className="culmen-select__item culmen-scope-switcher__item"
      value={scope.value}
      label={scope.label}
      disabled={scope.disabled ?? false}
    >
      <ScopeLabel {...scope} />
    </SelectItem>
  );
}

export function ScopeList({
  anchor,
  label,
  scopes,
  current,
  createLabel,
  open,
  onClose,
  onPick,
  onCreate,
}: ScopeListProps) {
  const { t } = useMessages(scopeSwitcherMessages);
  const [controller] = useState(createSelectController<string>);
  useEffect(() => {
    if (open) controller.open();
    else controller.close();
  }, [controller, open]);
  const createText = createLabel ?? t("scopeSwitcher.create");
  const entries = scopeChoices(scopes);
  const byValue = new Map(scopes.map((scope) => [scope.value, scope]));
  const option = ({ value }: Choice) => {
    const scope = byValue.get(value);
    return scope && <ScopeOption key={value} scope={scope} />;
  };
  const options = (
    <>
      {entries.map((entry) =>
        "type" in entry ? (
          <SelectGroup key={`group ${entry.label}`} className="culmen-select__group">
            <SelectGroupLabel className="culmen-select__group-label">
              {entry.label}
            </SelectGroupLabel>
            {entry.items.map(option)}
          </SelectGroup>
        ) : (
          option(entry)
        ),
      )}
      {onCreate && (
        <>
          <SelectSeparator className="culmen-scope-switcher__separator" />
          <SelectItem
            className="culmen-select__item culmen-scope-switcher__create"
            value={create}
            label={createText}
          >
            <Icon icon={addIcon} decorative />
            {createText}
          </SelectItem>
        </>
      )}
    </>
  );
  return (
    <UiSelect<string>
      controller={controller}
      items={onCreate ? [...entries, { value: create, label: createText }] : entries}
      filter={matches}
      value={current}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      onValueChange={(value: string | null, details: ChangeDetails) => {
        if (value === create) {
          details.cancel();
          onClose();
          onCreate?.();
        } else if (value !== null) onPick(value, attributeChange(details));
      }}
    >
      <SelectContent
        className="culmen-select__content culmen-scope-switcher__content"
        anchor={anchor}
        align="start"
        finalFocus={() => anchor}
        aria-label={label}
      >
        {scopes.length > searchableScopes ? (
          <>
            <SelectInput
              className="culmen-select__search"
              aria-label={t("scopeSwitcher.search")}
              placeholder={t("scopeSwitcher.search")}
            />
            <SelectList aria-label={label}>{options}</SelectList>
            <SelectEmpty className="culmen-select__empty">{t("scopeSwitcher.empty")}</SelectEmpty>
          </>
        ) : (
          options
        )}
      </SelectContent>
    </UiSelect>
  );
}
