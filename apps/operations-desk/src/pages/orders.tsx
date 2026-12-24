import "@culmen/css/button.css";
import "@culmen/css/change-review.css";
import "@culmen/css/data-grid.css";
import "@culmen/css/filter-bar.css";
import "@culmen/css/native-select.css";
import "@culmen/css/stack.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import "@culmen/css/visually-hidden.css";
import { matchesFilters } from "@culmen/core/filter";
import { Button } from "@culmen/solid/button";
import { ChangeReview } from "@culmen/solid/change-review";
import { DataGrid } from "@culmen/solid/data-grid";
import { FilterBar } from "@culmen/solid/filter-bar";
import { NativeSelect } from "@culmen/solid/native-select";
import { Stack } from "@culmen/solid/stack";
import { Toggle } from "@culmen/solid/toggle";
import { ToggleGroup } from "@culmen/solid/toggle-group";
import { VisuallyHidden } from "@culmen/solid/visually-hidden";
import { For, Show, useContext } from "solid-js";
import { columns } from "../desk/columns.tsx";
import { DeskContext } from "../desk/context.ts";
import type { Order } from "../desk/sample.ts";
import { filterFields, groupings, savedViews } from "../desk/views.ts";
import { PageTitle } from "./title.tsx";

export function OrdersPage() {
  const { orders, view, linkTo, assistant } = useContext(DeskContext);
  const linkedColumns = columns.map((column) =>
    column.key === "id"
      ? { ...column, href: ({ id }: Order) => linkTo({ page: "order", id }) }
      : column,
  );
  const found = () =>
    orders
      .all()
      .filter((order) => matchesFilters((key) => order[key as keyof Order], view.shown().filters))
      .length;
  return (
    <div class="orders">
      <Stack direction="row" align="center" justify="between" gap="3" wrap>
        <PageTitle>Orders</PageTitle>
        <ToggleGroup
          aria-label="Saved views"
          value={[view.saved().view]}
          deselectable={false}
          onValueChange={([value]: string[]) => value && view.open(value)}
        >
          <For each={savedViews}>
            {(saved) => (
              <Toggle variant="outline" value={saved.view}>
                {saved.label}
              </Toggle>
            )}
          </For>
        </ToggleGroup>
      </Stack>
      <Stack direction="row" align="start" gap="3" wrap>
        <div class="groups">
          <NativeSelect
            label={<VisuallyHidden>Groups</VisuallyHidden>}
            size="sm"
            value={view.shown().groupBy ?? ""}
            items={groupings}
            onValueChange={view.setGroup}
          />
        </div>
        <FilterBar
          class="filters"
          aria-label="Order filters"
          fields={filterFields}
          filters={view.shown().filters}
          resultCount={found()}
          onFiltersChange={view.setFilters}
        />
        <Show when={view.isChanged()}>
          <Button variant="ghost" size="sm" onClick={view.reset}>
            Reset view
          </Button>
        </Show>
      </Stack>
      <ChangeReview staged={assistant.operator.changes} />
      <DataGrid
        aria-label={`Orders, ${view.saved().label}`}
        source={orders.source}
        columns={linkedColumns}
        staged={orders.staged}
        filters={view.shown().filters}
        sort={view.shown().sorts[0] ?? null}
        groupBy={view.shown().groupBy}
        empty="No order matches these filters."
        onSortChange={view.setSort}
      />
    </div>
  );
}
