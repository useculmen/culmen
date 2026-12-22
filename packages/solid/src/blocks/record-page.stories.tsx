import "@culmen/css/activity-log.css";
import "@culmen/css/alert-dialog.css";
import "@culmen/css/app-shell.css";
import "@culmen/css/badge.css";
import "@culmen/css/breadcrumb.css";
import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/description-list.css";
import "@culmen/css/heading.css";
import "@culmen/css/link.css";
import "@culmen/css/stack.css";
import "@culmen/css/table.css";
import "@culmen/css/text.css";
import type { ActivityEntry } from "@culmen/core";
import type { JSX } from "@solidjs/web";
import { createSignal, For, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ActivityLog } from "../activity-log/activity-log.tsx";
import { AlertDialog } from "../alert-dialog/alert-dialog.tsx";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Badge } from "../badge/badge.tsx";
import { Breadcrumb } from "../breadcrumb/breadcrumb.tsx";
import { Button } from "../button/button.tsx";
import { Card } from "../card/card.tsx";
import { DescriptionList } from "../description-list/description-list.tsx";
import { Heading } from "../heading/heading.tsx";
import { Link } from "../link/link.tsx";
import { Stack } from "../stack/stack.tsx";
import { Table } from "../table/table.tsx";
import { Text } from "../text/text.tsx";
import { withIcons } from "../story-support/icons.tsx";

const statusVariant = { Packed: "accent", Shipped: "success", Cancelled: "danger" } as const;

type Status = keyof typeof statusVariant;

interface Item {
  sku: string;
  name: string;
  quantity: number;
  price: number;
}

const items: Item[] = [
  { sku: "TP-30-GRN", name: "Trail pack 30 L, green", quantity: 1, price: 45 },
  { sku: "RT-2", name: "Ridge tent, two person", quantity: 1, price: 90 },
  { sku: "CB-1L", name: "Canyon bottle 1 L", quantity: 2, price: 15 },
  { sku: "SS-1", name: "Summit stove", quantity: 1, price: 35 },
];

const deliveryPrice = 8;
const tax = 16.64;
const itemsCount = items.reduce((sum, { quantity }) => sum + quantity, 0);
const itemsTotal = items.reduce((sum, { quantity, price }) => sum + quantity * price, 0);

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const paid = usd.format(itemsTotal + deliveryPrice + tax);

const history: ActivityEntry[] = [
  { title: "Mona Castillo placed the order", time: "Mar 9, 10:42" },
  { title: "Payment received", detail: `${paid} by card`, time: "Mar 9, 10:43", tone: "success" },
  {
    title: "Omar Haddad changed the address",
    detail: "The customer asked for delivery to their office.",
    time: "Mar 10, 09:15",
  },
  { title: "Ada Okafor packed 5 items", detail: "One parcel, 6.4 kg", time: "Mar 11, 14:20" },
];

const shippedEntry: ActivityEntry = {
  title: "You marked the order as shipped",
  time: "Mar 12, 11:05",
  tone: "success",
};

const cancelledEntry: ActivityEntry = {
  title: "You cancelled the order",
  detail: `The refund of ${paid} has started.`,
  time: "Mar 12, 11:05",
  tone: "danger",
};

const latest = { Packed: [], Shipped: [shippedEntry], Cancelled: [cancelledEntry] };

const fields = {
  "--culmen-description-list-term-size": "5rem",
  "--culmen-description-list-column-size": "8rem",
};

const columnGap = "var(--culmen-space-6)";

function Details(props: { title: string; children: JSX.Element }) {
  return (
    <Card.Root>
      <Card.Title level={2}>{props.title}</Card.Title>
      <DescriptionList.Root style={fields}>{props.children}</DescriptionList.Root>
    </Card.Root>
  );
}

function RecordPage(props: { status?: Status; inlineSize?: string }) {
  const [status, setStatus] = createSignal<Status>(untrack(() => props.status ?? "Packed"));
  let title!: HTMLHeadingElement;

  const isPacked = () => status() === "Packed";

  return (
    <AppShell.Root>
      <div
        style={{
          "inline-size": props.inlineSize ?? "min(78rem, 100vw)",
          "box-sizing": "border-box",
          padding: "var(--culmen-space-4)",
        }}
      >
        <Breadcrumb.Root>
          <Breadcrumb.Item href="#">Orders</Breadcrumb.Item>
          <Breadcrumb.Item current>SO-6088</Breadcrumb.Item>
        </Breadcrumb.Root>
        <AppShell.Main style={{ "padding-block-start": "var(--culmen-space-3)" }}>
          <Stack gap="6">
            <Stack as="header" direction="row" align="center" justify="between" gap="4" wrap>
              <Stack gap="1">
                <Stack direction="row" align="center" gap="3" wrap>
                  <Heading
                    ref={(element: HTMLHeadingElement) => (title = element)}
                    level={1}
                    size="xl"
                    tabindex="-1"
                    style={{ outline: "none" }}
                  >
                    Order SO-6088
                  </Heading>
                  <Badge variant={statusVariant[status()]}>{status()}</Badge>
                </Stack>
                <Text as="p" tone="muted">
                  Placed on March 9, 2026. Ship by March 13.
                </Text>
              </Stack>
              <Stack direction="row" gap="2" wrap>
                <Show when={isPacked()}>
                  <Button
                    startIcon="delivery"
                    onClick={() => {
                      setStatus("Shipped");
                      title.focus();
                    }}
                  >
                    Mark as shipped
                  </Button>
                </Show>
                <Button variant="outline" startIcon="print" onClick={() => print()}>
                  Print
                </Button>
                <AlertDialog.Root>
                  <Show when={isPacked()}>
                    <AlertDialog.Trigger variant="outline" danger>
                      Cancel order
                    </AlertDialog.Trigger>
                  </Show>
                  <AlertDialog.Content finalFocus={() => (isPacked() ? undefined : title)}>
                    <AlertDialog.Title>Cancel order SO-6088?</AlertDialog.Title>
                    <AlertDialog.Description>
                      {`Mona Castillo gets ${paid} back on the same card. This cannot be undone.`}
                    </AlertDialog.Description>
                    <AlertDialog.Actions>
                      <AlertDialog.Close variant="outline">Keep order</AlertDialog.Close>
                      <AlertDialog.Close danger onClick={() => setStatus("Cancelled")}>
                        Cancel order
                      </AlertDialog.Close>
                    </AlertDialog.Actions>
                  </AlertDialog.Content>
                </AlertDialog.Root>
              </Stack>
            </Stack>
            <div style={{ display: "flex", "flex-wrap": "wrap", gap: columnGap }}>
              <Stack gap="8" style={{ flex: "999 1 min(100%, 32rem)" }}>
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
                      <For each={items}>
                        {(item) => (
                          <Table.Row>
                            <Table.Cell>
                              <Stack gap="0">
                                <Text>{item.name}</Text>
                                <Text size="sm" tone="muted">
                                  {`${item.sku}, ${usd.format(item.price)} each`}
                                </Text>
                              </Stack>
                            </Table.Cell>
                            <Table.Cell align="end">{item.quantity}</Table.Cell>
                            <Table.Cell align="end">
                              {usd.format(item.quantity * item.price)}
                            </Table.Cell>
                          </Table.Row>
                        )}
                      </For>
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
                <Stack as="section" aria-labelledby="order-timeline">
                  <Heading id="order-timeline" size="md">
                    Timeline
                  </Heading>
                  <ActivityLog
                    aria-labelledby="order-timeline"
                    entries={[...history, ...latest[status()]]}
                  />
                </Stack>
              </Stack>
              <Stack gap="4" style={{ flex: "1 1 min(100%, 20rem)" }}>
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
                <Details title="Payment">
                  <DescriptionList.Item term="Status">
                    {status() === "Cancelled" ? "Refund started" : "Paid on March 9, 2026"}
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
  decorators: [withIcons],
  parameters: {
    screenshot: { width: 1280, height: 860 },
    layout: "fullscreen",
    docs: { story: { height: "54rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const RecordOrder: Story = { render: () => <RecordPage /> };

export const RecordOrderShipped: Story = { render: () => <RecordPage status="Shipped" /> };

export const RecordOrderCancelled: Story = { render: () => <RecordPage status="Cancelled" /> };

export const RecordPhone: Story = {
  parameters: {
    screenshot: { width: 392, height: 1500 },
    docs: { story: { height: "48rem" } },
  },
  render: () => <RecordPage inlineSize="22.5rem" />,
};
