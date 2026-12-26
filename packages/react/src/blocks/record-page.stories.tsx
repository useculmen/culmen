import "@culmen/css/alert-dialog.css";
import "@culmen/css/app-shell.css";
import "@culmen/css/badge.css";
import "@culmen/css/breadcrumb.css";
import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/change-history.css";
import "@culmen/css/description-list.css";
import "@culmen/css/heading.css";
import "@culmen/css/link.css";
import "@culmen/css/stack.css";
import "@culmen/css/table.css";
import "@culmen/css/text.css";
import {
  deliveryPrice,
  history,
  items,
  itemsCount,
  itemsTotal,
  latest,
  paid,
  statusVariant,
  tax,
  usd,
  type Status,
} from "@culmen/conformance/samples/record-page";
import { memo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AlertDialog } from "../alert-dialog/index.ts";
import { AppShell } from "../app-shell/index.ts";
import { Badge } from "../badge/badge.tsx";
import { Breadcrumb } from "../breadcrumb/index.ts";
import { Button } from "../button/button.tsx";
import { Card } from "../card/index.ts";
import { ChangeHistory } from "../change-history/index.ts";
import { DescriptionList } from "../description-list/index.ts";
import { Heading } from "../heading/heading.tsx";
import { Link } from "../link/link.tsx";
import { Stack } from "../stack/stack.tsx";
import { Table } from "../table/index.ts";
import { Text } from "../text/text.tsx";

const fields = {
  "--culmen-description-list-term-size": "5rem",
  "--culmen-description-list-column-size": "8rem",
} as CSSProperties;

const columnGap = "var(--culmen-space-6)";

function Details({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card.Root>
      <Card.Title level={2}>{title}</Card.Title>
      <DescriptionList.Root style={fields}>{children}</DescriptionList.Root>
    </Card.Root>
  );
}

const OrderItems = memo(function OrderItems() {
  return (
    <Stack as="section" aria-labelledby="order-items">
      <Heading id="order-items" size="md">
        Items
      </Heading>
      <Table.Root>
        <Table.Caption>Items in order SO-6088, before delivery and tax</Table.Caption>
        <Table.Head>
          <Table.Row>
            <Table.Header>Item</Table.Header>
            <Table.Header align="end">Quantity</Table.Header>
            <Table.Header align="end">Amount</Table.Header>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          <>
            {items.map((item) => (
              <Table.Row key={item.sku}>
                <Table.Cell>
                  <Stack gap="0">
                    <Text>{item.name}</Text>
                    <Text size="sm" tone="muted">
                      {`${item.sku}, ${usd.format(item.price)} each`}
                    </Text>
                  </Stack>
                </Table.Cell>
                <Table.Cell align="end">{item.quantity}</Table.Cell>
                <Table.Cell align="end">{usd.format(item.quantity * item.price)}</Table.Cell>
              </Table.Row>
            ))}
          </>
        </Table.Body>
        <Table.Foot>
          <Table.Row>
            <Table.Header scope="row">Total</Table.Header>
            <Table.Cell align="end">{itemsCount}</Table.Cell>
            <Table.Cell align="end">{usd.format(itemsTotal)}</Table.Cell>
          </Table.Row>
        </Table.Foot>
      </Table.Root>
    </Stack>
  );
});

const Recipient = memo(function Recipient() {
  return (
    <>
      <Details title="Customer">
        <DescriptionList.Item term="Name">Mona Castillo</DescriptionList.Item>
        <DescriptionList.Item term="Email">
          <Link href="mailto:mona@example.com">mona@example.com</Link>
        </DescriptionList.Item>
        <DescriptionList.Item term="Phone">
          <Link href="tel:+15550100142">+1 555 010 0142</Link>
        </DescriptionList.Item>
      </Details>
      <Details title="Delivery">
        <DescriptionList.Item term="Address">
          Castillo Design
          <br />
          48 Harbor Lane, Floor 2
          <br />
          Fairview 00412
        </DescriptionList.Item>
        <DescriptionList.Item term="Method">Standard, 3 to 5 days</DescriptionList.Item>
      </Details>
    </>
  );
});

function RecordPage({ status: given = "Packed" }: { status?: Status }) {
  const [status, setStatus] = useState<Status>(given);
  const title = useRef<HTMLHeadingElement>(null);
  const isPacked = status === "Packed";

  return (
    <AppShell.Root>
      <div
        style={{
          boxSizing: "border-box",
          inlineSize: "100%",
          maxInlineSize: "80rem",
          marginInline: "auto",
          padding: "var(--culmen-space-4)",
        }}
      >
        <Breadcrumb.Root>
          <Breadcrumb.Item href="#">Orders</Breadcrumb.Item>
          <Breadcrumb.Item current>SO-6088</Breadcrumb.Item>
        </Breadcrumb.Root>
        <AppShell.Main style={{ paddingBlockStart: "var(--culmen-space-3)" }}>
          <Stack gap="6">
            <Stack as="header" direction="row" align="center" justify="between" gap="4" wrap>
              <Stack gap="1">
                <Stack direction="row" align="center" gap="3" wrap>
                  <Heading
                    ref={title}
                    level={1}
                    size="xl"
                    tabIndex={-1}
                    style={{ outline: "none" }}
                  >
                    Order SO-6088
                  </Heading>
                  <Badge variant={statusVariant[status]}>{status}</Badge>
                </Stack>
                <Text as="p" tone="muted">
                  Placed on March 9, 2026. Ship by March 13.
                </Text>
              </Stack>
              <Stack direction="row" gap="2" wrap>
                {isPacked && (
                  <Button
                    startIcon="delivery"
                    onClick={() => {
                      setStatus("Shipped");
                      title.current?.focus();
                    }}
                  >
                    Mark as shipped
                  </Button>
                )}
                <Button variant="outline" startIcon="print" onClick={() => print()}>
                  Print
                </Button>
                <AlertDialog.Root>
                  {isPacked && (
                    <AlertDialog.Trigger variant="outline" danger>
                      Cancel order
                    </AlertDialog.Trigger>
                  )}
                  <AlertDialog.Content finalFocus={() => (isPacked ? undefined : title.current!)}>
                    <AlertDialog.Title>Cancel order SO-6088?</AlertDialog.Title>
                    <AlertDialog.Description>
                      {`Mona Castillo gets ${paid} back on the same card. This cannot be undone.`}
                    </AlertDialog.Description>
                    <AlertDialog.Actions>
                      <AlertDialog.Close variant="outline">Keep order</AlertDialog.Close>
                      <AlertDialog.Close
                        danger
                        onClick={() => flushSync(() => setStatus("Cancelled"))}
                      >
                        Cancel order
                      </AlertDialog.Close>
                    </AlertDialog.Actions>
                  </AlertDialog.Content>
                </AlertDialog.Root>
              </Stack>
            </Stack>
            <div style={{ display: "flex", flexWrap: "wrap", gap: columnGap }}>
              <Stack gap="8" style={{ flex: "999 1 min(100%, 32rem)" }}>
                <OrderItems />
                <Stack as="section" aria-labelledby="order-timeline">
                  <Heading id="order-timeline" size="md">
                    Timeline
                  </Heading>
                  <ChangeHistory label="Order history" entries={[...history, ...latest[status]]} />
                </Stack>
              </Stack>
              <Stack gap="4" style={{ flex: "1 1 min(100%, 20rem)" }}>
                <Recipient />
                <Details title="Payment">
                  <DescriptionList.Item term="Status">
                    {status === "Cancelled" ? "Refund started" : "Paid on March 9, 2026"}
                  </DescriptionList.Item>
                  <DescriptionList.Item term="Method">Card ending in 4242</DescriptionList.Item>
                  <DescriptionList.Item term="Items">{usd.format(itemsTotal)}</DescriptionList.Item>
                  <DescriptionList.Item term="Delivery">
                    {usd.format(deliveryPrice)}
                  </DescriptionList.Item>
                  <DescriptionList.Item term="Tax">{usd.format(tax)}</DescriptionList.Item>
                  <DescriptionList.Item term="Total">
                    <Text weight="semibold">{paid}</Text>
                  </DescriptionList.Item>
                </Details>
              </Stack>
            </div>
          </Stack>
        </AppShell.Main>
      </div>
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Record page",
  parameters: {
    screenshot: { width: 1280, height: 860 },
    layout: "fullscreen",
    docs: { story: { height: "54rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const RecordOrder: Story = {
  parameters: { screenshot: { width: 1280, height: 1000 }, phoneHeight: 1730 },
  render: () => <RecordPage />,
};

export const RecordOrderShipped: Story = {
  parameters: { screenshot: { width: 1280, height: 1110 } },
  render: () => <RecordPage status="Shipped" />,
};

export const RecordOrderCancelled: Story = {
  parameters: { screenshot: { width: 1280, height: 1130 } },
  render: () => <RecordPage status="Cancelled" />,
};
