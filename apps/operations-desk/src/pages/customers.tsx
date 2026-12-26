import "@culmen/css/data-import.css";
import "@culmen/css/data-table.css";
import "@culmen/css/dialog.css";
import "@culmen/css/input-group.css";
import "@culmen/css/link.css";
import "@culmen/css/stack.css";
import "@culmen/css/visually-hidden.css";
import { DataImport } from "@culmen/solid/data-import";
import { DataTable } from "@culmen/solid/data-table";
import { Dialog } from "@culmen/solid/dialog";
import { Icon } from "@culmen/solid/icon";
import { InputGroup } from "@culmen/solid/input-group";
import { Link } from "@culmen/solid/link";
import { Stack } from "@culmen/solid/stack";
import { VisuallyHidden } from "@culmen/solid/visually-hidden";
import { createMemo, createSignal, useContext } from "solid-js";
import { DeskContext } from "../desk/context.ts";
import { customerFields } from "../desk/customers.ts";
import { showDay, showMoney } from "../desk/format.ts";
import { DeskHeader } from "./title.tsx";

export function CustomersPage() {
  const { orders, customers, jobs, linkTo } = useContext(DeskContext);
  const [query, setQuery] = createSignal("");
  const everyone = createMemo(() => {
    const people = customers.all();
    const totals = new Map(people.map(({ id }) => [id, { orders: 0, spent: 0, latest: "" }]));
    for (const { customerId, status, total, placed } of orders.all()) {
      const sum = totals.get(customerId)!;
      sum.orders += 1;
      if (status !== "Cancelled") sum.spent += total;
      if (placed > sum.latest) sum.latest = placed;
    }
    return people.map((customer) => ({ ...customer, ...totals.get(customer.id)! }));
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
        <DeskHeader
          title="Customers"
          actions={
            <>
              <Dialog.Root>
                <Dialog.Trigger variant="outline" size="sm">
                  Import customers
                </Dialog.Trigger>
                <Dialog.Content size="lg">
                  <Dialog.Title>Import customers</Dialog.Title>
                  <DataImport
                    label="Import customers"
                    fields={customerFields}
                    onImport={customers.save}
                    list={jobs}
                    headingLevel={3}
                  />
                </Dialog.Content>
              </Dialog.Root>
              <InputGroup
                label={<VisuallyHidden>Search customers</VisuallyHidden>}
                placeholder="Search customers"
                type="search"
                size="sm"
                start={<Icon icon="search" decorative />}
                value={query()}
                onValueChange={setQuery}
              />
            </>
          }
        />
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
              cell: (row) => <Link {...linkTo({ page: "customer", id: row.id })}>{row.name}</Link>,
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
              cell: ({ latest }) => latest && showDay(latest),
            },
          ]}
        />
      </Stack>
    </div>
  );
}
