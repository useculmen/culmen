import "@culmen/css/table.css";
import { describeTable, tableFixture } from "@culmen/conformance/table";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { expect, test } from "vitest";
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

test("draws a whole table from rows, with text in every cell and none for a missing field", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Table
        caption="Bookings"
        density="compact"
        columns={[
          { key: "city", header: "City" },
          { key: "paid", header: "Paid" },
          { key: "guests", header: "Guests", align: "end" },
        ]}
        rows={[
          { city: "<b>Oslo</b>", paid: false, guests: 0 },
          { city: "Rome", guests: null },
        ]}
      />
    ),
    container,
  );
  flush();
  const table = container.querySelector("table")!;
  expect(table.caption!.textContent).toBe("Bookings");
  expect(table.dataset["density"]).toBe("compact");
  expect([...table.rows].map(({ cells }) => [...cells].map((cell) => cell.textContent))).toEqual([
    ["City", "Paid", "Guests"],
    ["<b>Oslo</b>", "false", "0"],
    ["Rome", "", ""],
  ]);
  expect(table.rows[1]!.cells[2]!.dataset["align"]).toBe("end");
  dispose();
  container.remove();
});
