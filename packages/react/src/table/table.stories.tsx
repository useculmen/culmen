import "@culmen/css/table.css";
import spec from "@culmen/core/specs/table";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Table } from "./index.ts";

const invoices = [
  { id: "INV-001", status: "Paid", method: "Card", amount: "$250.00" },
  { id: "INV-002", status: "Pending", method: "Transfer", amount: "$150.00" },
  { id: "INV-003", status: "Unpaid", method: "Card", amount: "$350.00" },
];

const meta = {
  title: "Components/Data display/Table",
  component: Table.Root,
  parameters: { spec },
  render: (args) => (
    <div
      role="region"
      aria-label="Recent invoices"
      tabIndex={0}
      style={{ inlineSize: "23rem", overflowX: "auto" }}
    >
      <Table.Root {...args}>
        <Table.Caption>Recent invoices</Table.Caption>
        <Table.Head>
          <Table.Row>
            <Table.Header>Invoice</Table.Header>
            <Table.Header>Status</Table.Header>
            <Table.Header>Method</Table.Header>
            <Table.Header align="end">Amount</Table.Header>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {invoices.map((invoice) => (
            <Table.Row key={invoice.id} selected={invoice.id === "INV-002"}>
              <Table.Cell>{invoice.id}</Table.Cell>
              <Table.Cell>{invoice.status}</Table.Cell>
              <Table.Cell>{invoice.method}</Table.Cell>
              <Table.Cell align="end">{invoice.amount}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
        <Table.Foot>
          <Table.Row>
            <Table.Header scope="row" colSpan={3}>
              Total
            </Table.Header>
            <Table.Cell align="end">$750.00</Table.Cell>
          </Table.Row>
        </Table.Foot>
      </Table.Root>
    </div>
  ),
} satisfies Meta<typeof Table.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Comfortable: Story = {};

export const Compact: Story = { args: { density: "compact" } };

export const StickyHeader: Story = {
  args: { stickyHeader: true },
  render: (args) => (
    <div
      role="region"
      aria-label="All invoices"
      tabIndex={0}
      style={{
        inlineSize: "23rem",
        blockSize: "16rem",
        overflow: "auto",
        background: "var(--culmen-color-bg-surface)",
      }}
    >
      <Table.Root {...args}>
        <Table.Head>
          <Table.Row>
            <Table.Header>Invoice</Table.Header>
            <Table.Header align="end">Amount</Table.Header>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {Array.from({ length: 30 }, (_, index) => index + 1).map((number) => (
            <Table.Row key={number}>
              <Table.Cell>INV-{String(number).padStart(3, "0")}</Table.Cell>
              <Table.Cell align="end">${number * 50}.00</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </div>
  ),
};
