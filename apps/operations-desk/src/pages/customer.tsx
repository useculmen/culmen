import "@culmen/css/card.css";
import "@culmen/css/data-table.css";
import "@culmen/css/link.css";
import "@culmen/css/stack.css";
import "@culmen/css/stat.css";
import { Card } from "@culmen/solid/card";
import { DataTable } from "@culmen/solid/data-table";
import { Link } from "@culmen/solid/link";
import { Stack } from "@culmen/solid/stack";
import { Stat } from "@culmen/solid/stat";
import { useContext } from "solid-js";
import { StatusBadge } from "../desk/columns.tsx";
import { DeskContext } from "../desk/context.ts";
import { showDay, showMoney } from "../desk/format.ts";
import type { Customer } from "../desk/sample.ts";
import { Details } from "./details.tsx";
import { DeskHeader } from "./title.tsx";

export function CustomerPage(props: { customer: Customer }) {
  const { orders, linkTo } = useContext(DeskContext);
  const theirs = () => orders.all().filter(({ customerId }) => customerId === props.customer.id);
  const spent = () =>
    theirs()
      .filter(({ status }) => status !== "Cancelled")
      .reduce((sum, { total }) => sum + total, 0);
  return (
    <div class="scroll">
      <Stack class="record" gap="6">
        <DeskHeader title={props.customer.name} />
        <div class="columns">
          <DataTable
            class="one-line"
            caption={`Orders of ${props.customer.name}`}
            data={theirs()}
            getRowId={({ id }) => id}
            defaultSort={{ key: "placed", direction: "descending" }}
            defaultPageSize={10}
            columns={[
              {
                key: "id",
                header: "Order",
                sortable: true,
                cell: (order) => (
                  <Link {...linkTo({ page: "order", id: order.id })}>{order.id}</Link>
                ),
              },
              {
                key: "status",
                header: "Status",
                cell: (order) => <StatusBadge status={order.status} />,
              },
              {
                key: "placed",
                header: "Placed",
                sortable: true,
                cell: ({ placed }) => showDay(placed),
              },
              {
                key: "total",
                header: "Total",
                align: "end",
                sortable: true,
                cell: ({ total }) => showMoney(total),
              },
            ]}
          />
          <Stack gap="4">
            <Details
              title="Contact"
              items={[
                { term: "Email", details: props.customer.email },
                { term: "Phone", details: props.customer.phone },
                { term: "City", details: props.customer.city },
                { term: "Country", details: props.customer.country },
                {
                  term: "Customer since",
                  details: props.customer.joined && showDay(props.customer.joined),
                },
                {
                  term: "Yearly spend",
                  details: props.customer.spend !== undefined && showMoney(props.customer.spend),
                },
              ].filter(({ details }) => details)}
            />
            <Card>
              <Stat.Root>
                <Stat.Label>Spent</Stat.Label>
                <Stat.Value>{showMoney(spent())}</Stat.Value>
              </Stat.Root>
            </Card>
          </Stack>
        </div>
      </Stack>
    </div>
  );
}
