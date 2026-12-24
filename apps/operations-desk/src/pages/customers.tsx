import "@culmen/css/data-table.css";
import "@culmen/css/input-group.css";
import "@culmen/css/link.css";
import "@culmen/css/stack.css";
import "@culmen/css/visually-hidden.css";
import { DataTable } from "@culmen/solid/data-table";
import { Icon } from "@culmen/solid/icon";
import { InputGroup } from "@culmen/solid/input-group";
import { Link } from "@culmen/solid/link";
import { Stack } from "@culmen/solid/stack";
import { VisuallyHidden } from "@culmen/solid/visually-hidden";
import { createMemo, createSignal, useContext } from "solid-js";
import { DeskContext } from "../desk/context.ts";
import { addressOf } from "../desk/route.ts";
import { showDay, showMoney } from "../desk/format.ts";
import { customers } from "../desk/sample.ts";
import { PageTitle } from "./title.tsx";

export function CustomersPage() {
  const { orders } = useContext(DeskContext);
  const [query, setQuery] = createSignal("");
  const everyone = createMemo(() => {
    const totals = new Map(customers.map(({ id }) => [id, { orders: 0, spent: 0, latest: "" }]));
    for (const { customerId, status, total, placed } of orders.all()) {
      const sum = totals.get(customerId)!;
      sum.orders += 1;
      if (status !== "Cancelled") sum.spent += total;
      if (placed > sum.latest) sum.latest = placed;
    }
    return customers.map((customer) => ({ ...customer, ...totals.get(customer.id)! }));
  });
  const shown = createMemo(() => {
    const text = query().trim().toLowerCase();
    return everyone().filter(({ name, email, city }) =>
      [name, email, city].some((value) => value.toLowerCase().includes(text)),
    );
  });
  return (
    <div class="scroll">
      <Stack gap="4">
        <Stack direction="row" align="center" justify="between" gap="3" wrap>
          <PageTitle>Customers</PageTitle>
          <InputGroup
            label={<VisuallyHidden>Search customers</VisuallyHidden>}
            placeholder="Search customers"
            type="search"
            size="sm"
            start={<Icon icon="search" decorative />}
            value={query()}
            onValueChange={setQuery}
          />
        </Stack>
        <DataTable
          class="one-line"
          caption="Customers"
          data={shown()}
          getRowId={({ id }) => id}
          defaultSort={{ key: "spent", direction: "descending" }}
          defaultPageSize={15}
          empty="No customer matches this search."
          columns={[
            {
              key: "name",
              header: "Name",
              sortable: true,
              cell: (row) => (
                <Link href={addressOf({ page: "customer", id: row.id })}>{row.name}</Link>
              ),
            },
            { key: "email", header: "Email" },
            { key: "city", header: "City", sortable: true },
            { key: "orders", header: "Orders", align: "end", sortable: true },
            {
              key: "spent",
              header: "Spent",
              align: "end",
              sortable: true,
              cell: ({ spent }) => showMoney(spent),
            },
            {
              key: "latest",
              header: "Last order",
              align: "end",
              sortable: true,
              cell: ({ latest }) => showDay(latest),
            },
          ]}
        />
      </Stack>
    </div>
  );
}
