import "@culmen/css/table.css";
import { For } from "solid-js";
import { Table } from "./table.tsx";

const invoices = [
  { id: "INV-001", status: "Paid", amount: "$250.00" },
  { id: "INV-002", status: "Pending", amount: "$150.00" },
];

export function Example() {
  return (
    <div role="region" aria-label="Recent invoices" tabindex="0" style={{ "overflow-x": "auto" }}>
      <Table.Root>
        <Table.Caption>Recent invoices</Table.Caption>
        <Table.Head>
          <Table.Row>
            <Table.Header>Invoice</Table.Header>
            <Table.Header>Status</Table.Header>
            <Table.Header align="end">Amount</Table.Header>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          <For each={invoices} keyed={(invoice) => invoice.id}>
            {(invoice) => (
              <Table.Row>
                <Table.Cell>{invoice().id}</Table.Cell>
                <Table.Cell>{invoice().status}</Table.Cell>
                <Table.Cell align="end">{invoice().amount}</Table.Cell>
              </Table.Row>
            )}
          </For>
        </Table.Body>
      </Table.Root>
    </div>
  );
}
