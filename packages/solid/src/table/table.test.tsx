import "@culmen/css/table.css";
import { describeTable, tableFixture } from "@culmen/conformance/table";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { Table } from "./table.tsx";

describeTable((props, container) => {
  const dispose = render(
    () => (
      <Table.Root {...props}>
        <Table.Caption>{tableFixture.caption}</Table.Caption>
        <Table.Head>
          <Table.Row>
            <Table.Header>{tableFixture.columns[0]}</Table.Header>
            <Table.Header>{tableFixture.columns[1]}</Table.Header>
            <Table.Header align="end">{tableFixture.columns[2]}</Table.Header>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          <For each={tableFixture.rows}>
            {(row) => (
              <Table.Row selected={row.selected}>
                <Table.Cell>{row.invoice}</Table.Cell>
                <Table.Cell>{row.status}</Table.Cell>
                <Table.Cell align="end">{row.amount}</Table.Cell>
              </Table.Row>
            )}
          </For>
        </Table.Body>
        <Table.Foot>
          <Table.Row>
            <Table.Header scope="row" colspan={2}>
              {tableFixture.total.label}
            </Table.Header>
            <Table.Cell align="end">{tableFixture.total.amount}</Table.Cell>
          </Table.Row>
        </Table.Foot>
      </Table.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
