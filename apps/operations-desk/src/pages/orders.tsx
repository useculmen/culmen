import "@culmen/css/change-review.css";
import "@culmen/css/data-grid.css";
import "@culmen/css/record-list.css";
import { ChangeReview } from "@culmen/solid/change-review";
import { DataGrid } from "@culmen/solid/data-grid";
import { RecordList } from "@culmen/solid/record-list";
import { useContext } from "solid-js";
import { columns } from "../desk/columns.tsx";
import { DeskContext } from "../desk/context.ts";
import type { Order } from "../desk/sample.ts";
import { filterFields, groupings, savedViews, searchKeys } from "../desk/views.ts";
import { DeskHeader } from "./title.tsx";

export function OrdersPage() {
  const { orders, view, linkTo, assistant } = useContext(DeskContext);
  const linkedColumns = columns.map((column) =>
    column.key === "id"
      ? { ...column, href: ({ id }: Order) => linkTo({ page: "order", id }) }
      : column,
  );
  return (
    <div class="orders">
      <DeskHeader title="Orders" />
      <ChangeReview staged={assistant.operator.changes} />
      <RecordList
        grid
        label="Orders"
        source={orders.source}
        columns={linkedColumns}
        views={savedViews}
        view={view.read()}
        onViewChange={view.write}
        fields={filterFields}
        searchKeys={searchKeys}
        groupings={groupings}
      >
        {(grid) => <DataGrid {...grid} staged={orders.staged} />}
      </RecordList>
    </div>
  );
}
