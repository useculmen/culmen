import { For } from "solid-js";
import type { JSX } from "@solidjs/web";
import { DescriptionList } from "../description-list/description-list.tsx";
import { Table } from "../table/table.tsx";

export interface FoldedRowProps<C extends { key: string; header: string; nowrap?: boolean }> {
  class?: string;
  columns: readonly C[];
  width: number;
  level?: number | undefined;
  selected?: boolean;
  children: (column: C) => JSX.Element;
}

export function FoldedRow<C extends { key: string; header: string; nowrap?: boolean }>(
  props: FoldedRowProps<C>,
) {
  return (
    <Table.Row
      class={["culmen-data-table__folded", props.class]}
      selected={props.selected ?? false}
    >
      <Table.Cell colspan={props.width}>
        <DescriptionList.Root
          class="culmen-data-table__fields"
          style={props.level === undefined ? undefined : { "--data-table-level": props.level }}
        >
          <For each={props.columns}>
            {(column) => (
              <DescriptionList.Item
                term={column.header}
                data-nowrap={column.nowrap ? "" : undefined}
              >
                {props.children(column)}
              </DescriptionList.Item>
            )}
          </For>
        </DescriptionList.Root>
      </Table.Cell>
    </Table.Row>
  );
}
