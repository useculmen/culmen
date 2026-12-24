import { isFilledFilter } from "../../filter.ts";
import { dataGridMessages } from "../../messages/data-grid.ts";
import { translateGroup } from "../../translate.ts";
import { defineAction, type AppState, type OfferedAction } from "../bridge/offers.ts";
import type { StagedChanges } from "../operate/index.ts";
import { gridActions } from "./actions.ts";
import { cellValue, columnOptions, columnType, readCell, type GridTranslate } from "./columns.ts";
import type { RowSource } from "./source.ts";
import type { GridColumn, GridView } from "./view.ts";

type Arrangement = Pick<GridView, "filters" | "sorts" | "groupBy">;

export interface GridOffer<T extends object, V extends Arrangement> {
  source: RowSource<T>;
  columns: readonly GridColumn<T>[];
  staged: StagedChanges;
  view: AppState<V>;
  t?: GridTranslate;
}

const mostRows = 100;

const about = <T extends object>(column: GridColumn<T>) => {
  const type = columnType(column);
  const choices = columnOptions(column).map(({ value }) => value);
  return `${column.key} (${column.header}, ${type === "choice" ? choices.join(" | ") : type === "date" ? "YYYY-MM-DD" : type})`;
};

const keyOf = <T extends object>(columns: readonly GridColumn<T>[]) => ({
  type: "option" as const,
  options: columns.map(({ key }) => key),
  required: true as const,
  holds: `The key of the column. ${columns.map(about).join(", ")}`,
});

const arrangementOf = ({ filters, sorts, groupBy }: Arrangement): Arrangement => ({
  filters,
  sorts,
  groupBy,
});

export const offerGrid = <T extends object, V extends Arrangement>({
  source,
  columns,
  staged,
  view,
  t = translateGroup(dataGridMessages),
}: GridOffer<T, V>): Record<string, OfferedAction> => {
  const { readRows, sort, filter, editCells } = gridActions;
  const editable = columns.filter((column) => column.editable);
  const sortable = columns.filter((column) => column.sortable);
  const changeCells = {
    ...editCells,
    summary:
      "Propose new values for cells. The grid shows each one until the person keeps or undoes it",
    inputs: {
      cells: {
        ...editCells.inputs.cells,
        of: { ...editCells.inputs.cells.of, key: keyOf(editable) },
      },
    },
  } as const;
  return {
    readRows: defineAction(
      {
        ...readRows,
        summary: `Read rows in the order the grid shows them, with their ids, the total number that match the filters, and the values that wait for the person. The most in one call is ${mostRows}`,
      },
      async ({ offset = 0, limit }, { signal }) => {
        const { filters, sorts, groupBy } = view.read();
        const page = await source.query(
          { filters, sorts, groupBy, offset, limit: Math.min(limit, mostRows) },
          signal,
        );
        return {
          total: page.total,
          filters,
          sorts,
          groupBy,
          rows: page.rows.map(({ id, data }) => {
            const waiting = columns.flatMap(({ key }) => {
              const change = staged.waitingAt(id, key);
              return change ? [[key, change.after]] : [];
            });
            return {
              rowId: id,
              ...Object.fromEntries(columns.map((column) => [column.key, cellValue(column, data)])),
              ...(waiting.length > 0 && { waitingForPerson: Object.fromEntries(waiting) }),
            };
          }),
        };
      },
    ),
    ...(sortable.length > 0 && {
      sort: defineAction(
        {
          ...sort,
          inputs: {
            sorts: {
              ...sort.inputs.sorts,
              of: { ...sort.inputs.sorts.of, key: keyOf(sortable) },
            },
          },
        },
        ({ sorts }, { change }) => change(view, { ...view.read(), sorts }),
      ),
    }),
    filter: defineAction(
      {
        ...filter,
        inputs: {
          filters: {
            ...filter.inputs.filters,
            of: { ...filter.inputs.filters.of, key: keyOf(columns) },
          },
        },
      },
      async ({ filters }, { change, signal }) => {
        const unfilled = filters.find((entry) => !isFilledFilter(entry));
        if (unfilled)
          throw new Error(`The filter on ${unfilled.key} has the wrong number of values.`);
        await change(view, { ...view.read(), filters });
        const { total } = await source.query(
          { ...arrangementOf(view.read()), offset: 0, limit: 0 },
          signal,
        );
        return { total };
      },
    ),
    ...(source.get &&
      editable.length > 0 && {
        editCells: defineAction(changeCells, async ({ cells }, { stage, signal }) => {
          const ids = [...new Set(cells.map(({ rowId }) => rowId))];
          const rows = new Map((await source.get!(ids, signal)).map((row) => [row.id, row]));
          const problems: string[] = [];
          const changes = cells.flatMap(({ rowId, key, value }) => {
            const column = editable.find((entry) => entry.key === key)!;
            const row = rows.get(rowId);
            if (!row) {
              problems.push(`There is no row ${rowId}.`);
              return [];
            }
            const isLocked = typeof column.editable === "function" && !column.editable(row.data);
            const reading = isLocked
              ? { problem: "This cell is read-only." }
              : readCell(column, value, row.data, t);
            if ("problem" in reading) {
              problems.push(`${rowId} ${key}: ${reading.problem}`);
              return [];
            }
            const before = cellValue(column, row.data);
            return [{ target: rowId, key, label: column.header, before, after: reading.value }];
          });
          if (problems.length > 0) throw new Error(problems.join(" "));
          stage(staged, changes);
        }),
      }),
  };
};
