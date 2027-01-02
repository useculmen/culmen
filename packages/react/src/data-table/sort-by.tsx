"use client";

import { dataTableMessages, type ChangeDetails } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { sortOfValue, type DataTableSort, type sortChoices } from "@culmen/core/data-table";
import { useMessages } from "../locale/locale.tsx";

interface SortByProps {
  choice: ReturnType<typeof sortChoices>;
  onSort: (sort: DataTableSort | null, details: ChangeDetails) => void;
}

export function SortBy({ choice, onSort }: SortByProps) {
  const { t } = useMessages(dataTableMessages);
  return (
    <label className="culmen-data-table__sort-by">
      {t("dataTable.sortBy")}
      <span
        className="culmen-native-select"
        data-size="sm"
        data-choices={[
          t("dataTable.sortNone"),
          ...choice.choices.map(({ label, column }) => t(label, { column })),
        ].join("\n")}
      >
        <select
          className="culmen-native-select__input"
          value={choice.value}
          onChange={({ currentTarget, nativeEvent }) =>
            onSort(sortOfValue(currentTarget.value), changeFrom("item-press", nativeEvent))
          }
        >
          <option value="">{t("dataTable.sortNone")}</option>
          {choice.choices.map(({ value, label, column }) => (
            <option key={value} value={value}>
              {t(label, { column })}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}
