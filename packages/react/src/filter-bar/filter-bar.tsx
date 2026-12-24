"use client";

import type { ChangeDetails } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { isFilledFilter, withFilter, type GridFilter } from "@culmen/core/filter";
import { memo, useLayoutEffect, useRef, useState } from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { speakQuietly } from "../speak.ts";
import { useKept } from "../use-kept.ts";
import { FieldFilter } from "./field-filter.tsx";
import { messages } from "./messages.ts";
import type { FilterBarProps } from "./types.ts";

const KeptFieldFilter = memo(FieldFilter);

interface Latest {
  filters: readonly GridFilter[];
  onFiltersChange: FilterBarProps["onFiltersChange"];
}

const createFilterActions = (setOwn: (filters: readonly GridFilter[]) => void) => {
  let latest: Latest = { filters: [], onFiltersChange: undefined };
  const change = (next: GridFilter[], details: ChangeDetails) => {
    latest.onFiltersChange?.(next, details);
    if (!details.canceled) setOwn(next);
  };
  return {
    follow: (next: Latest) => {
      latest = next;
    },
    change,
    changeField: (key: string, next: GridFilter | null, details: ChangeDetails) =>
      change(withFilter(latest.filters, key, next), details),
  };
};

export function FilterBar({
  fields: givenFields,
  filters: givenFilters,
  defaultFilters = [],
  onFiltersChange,
  resultCount,
  className,
  ...rest
}: FilterBarProps) {
  const { t } = useMessages(messages);
  const [own, setOwn] = useState(defaultFilters);
  const [actions] = useState(() => createFilterActions(setOwn));
  const fields = useKept(givenFields);
  const current = givenFilters ?? own;
  const filters = useKept(current);
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => actions.follow({ filters: current, onFiltersChange }));
  const shown = (key: string) =>
    filters.find((filter) => filter.key === key && isFilledFilter(filter));

  return (
    <div
      role="group"
      aria-label={t("filterBar.label")}
      {...rest}
      className={classes("culmen-filter-bar", className)}
    >
      <ul ref={list} className="culmen-filter-bar__list" role="list">
        {fields.map((field) => (
          <KeptFieldFilter
            key={field.key}
            field={field}
            filter={shown(field.key)}
            onChange={actions.changeField}
          />
        ))}
      </ul>
      {fields.some(({ key }) => shown(key)) && (
        <Button
          className="culmen-filter-bar__clear"
          variant="ghost"
          size="sm"
          onClick={({ nativeEvent }) => {
            const details = changeFrom("clear-press", nativeEvent);
            actions.change(
              current.filter((filter) => !fields.some(({ key }) => key === filter.key)),
              details,
            );
            if (details.canceled) return;
            list.current?.querySelector<HTMLElement>(".culmen-filter-bar__trigger")?.focus();
          }}
        >
          {t("filterBar.clear")}
        </Button>
      )}
      {resultCount !== undefined && (
        <span className="culmen-filter-bar__count" role="status" ref={speakQuietly}>
          {t("filterBar.results", { count: resultCount })}
        </span>
      )}
    </div>
  );
}
