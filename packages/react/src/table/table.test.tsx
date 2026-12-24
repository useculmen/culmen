import "@culmen/css/table.css";
import { describeTable, tableFixture } from "@culmen/conformance/table";
import { expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Table } from "./index.ts";

describeTable(({ class: className, ...props }, container) =>
  mount(
    <Table.Root {...props} className={className}>
      <Table.Caption>{tableFixture.caption}</Table.Caption>
      <Table.Head>
        <Table.Row>
          <Table.Header>{tableFixture.columns[0]}</Table.Header>
          <Table.Header>{tableFixture.columns[1]}</Table.Header>
          <Table.Header align="end">{tableFixture.columns[2]}</Table.Header>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {tableFixture.rows.map((row) => (
          <Table.Row key={row.invoice} selected={row.selected}>
            <Table.Cell>{row.invoice}</Table.Cell>
            <Table.Cell>{row.status}</Table.Cell>
            <Table.Cell align="end">{row.amount}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
      <Table.Foot>
        <Table.Row>
          <Table.Header scope="row" colSpan={2}>
            {tableFixture.total.label}
          </Table.Header>
          <Table.Cell align="end">{tableFixture.total.amount}</Table.Cell>
        </Table.Row>
      </Table.Foot>
    </Table.Root>,
    container,
  ),
);

test("draws a whole table from rows, with text in every cell and none for a missing field", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(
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
    />,
    container,
  );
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
