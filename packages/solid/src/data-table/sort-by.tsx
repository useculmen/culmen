import { dataTableMessages } from "@culmen/core";
import { sortChoices, sortOfValue, type DataTableSort } from "@culmen/core/data-table";
import { For } from "solid-js";
import { useMessages } from "../locale/locale.tsx";

export interface SortByProps {
  choice: ReturnType<typeof sortChoices>;
  onSort: (sort: DataTableSort | null, event: Event) => void;
}

export function SortBy(props: SortByProps) {
  const { t } = useMessages(dataTableMessages);
  return (
    <label class="culmen-data-table__sort-by">
      {t("dataTable.sortBy")}
      <span
        class="culmen-native-select"
        data-size="sm"
        data-choices={[
          t("dataTable.sortNone"),
          ...props.choice.choices.map(({ label, column }) => t(label, { column })),
        ].join("\n")}
      >
        <select
          class="culmen-native-select__input"
          value={props.choice.value}
          onChange={(event) => {
            props.onSort(sortOfValue(event.currentTarget.value), event);
            event.currentTarget.value = props.choice.value;
          }}
        >
          <option value="">{t("dataTable.sortNone")}</option>
          <For each={props.choice.choices} keyed={({ value }) => value}>
            {(choice) => (
              <option value={choice().value} selected={choice().value === props.choice.value}>
                {t(choice().label, { column: choice().column })}
              </option>
            )}
          </For>
        </select>
      </span>
    </label>
  );
}
