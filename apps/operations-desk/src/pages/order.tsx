import "@culmen/css/activity-log.css";
import "@culmen/css/alert-dialog.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/change-history.css";
import "@culmen/css/change-review.css";
import "@culmen/css/link.css";
import "@culmen/css/stack.css";
import "@culmen/css/table.css";
import { deliveryIcon, packageIcon, type IconSource } from "@culmen/icons";
import { ActivityLog } from "@culmen/solid/activity-log";
import { AlertDialog } from "@culmen/solid/alert-dialog";
import { Button } from "@culmen/solid/button";
import { ChangeHistory } from "@culmen/solid/change-history";
import { ChangeReview } from "@culmen/solid/change-review";
import { Heading } from "@culmen/solid/heading";
import { Link } from "@culmen/solid/link";
import { Stack } from "@culmen/solid/stack";
import { Table } from "@culmen/solid/table";
import { toast } from "@culmen/solid/toast";
import { flush, For, Show, useContext } from "solid-js";
import { columns, StatusBadge } from "../desk/columns.tsx";
import { DeskContext } from "../desk/context.ts";
import { showDay, showMoney } from "../desk/format.ts";
import type { Order, Status } from "../desk/sample.ts";
import { Details } from "./details.tsx";
import { DeskHeader } from "./title.tsx";

const nextSteps: Partial<Record<Status, { label: string; status: Status; icon: IconSource }>> = {
  "To pack": { label: "Mark as packed", status: "Packed", icon: packageIcon },
  Packed: { label: "Mark as shipped", status: "Shipped", icon: deliveryIcon },
};

const fields = columns.map(({ key, header, type }) => {
  return { name: key, label: header, type: type === "date" ? type : "text" } as const;
});

const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();

export function OrderPage(props: { order: Order }) {
  const { orders, customers, linkTo } = useContext(DeskContext);
  const customer = () => customers.all().find(({ id }) => id === props.order.customerId)!;
  const proposed = () => orders.waiting().filter(({ target }) => target === props.order.id);
  const next = () => nextSteps[props.order.status];
  let page!: HTMLDivElement;
  const setStatus = async (status: Status) => {
    const { id } = props.order;
    if (!(await orders.update(id, "status", status))) {
      toast.error(`${id} did not change. Try again.`);
      return;
    }
    flush();
    if (!next()) page.querySelector("h1")?.focus();
    toast.success(`${id} is now ${status.toLowerCase()}`);
  };
  const settle = async (settled: Promise<unknown>) => {
    await settled;
    flush();
    if (proposed().length === 0) page.querySelector("h1")?.focus();
  };
  return (
    <div class="scroll" ref={(element) => (page = element)}>
      <Stack class="record" gap="6">
        <DeskHeader
          title={`Order ${props.order.id}`}
          status={<StatusBadge status={props.order.status} />}
          description={`Placed on ${showDay(props.order.placed)}. Ship by ${showDay(props.order.shipBy)}.`}
          actions={
            <Show when={next()}>
              {(step) => (
                <>
                  <Button startIcon={step().icon} onClick={() => void setStatus(step().status)}>
                    {step().label}
                  </Button>
                  <AlertDialog.Root>
                    <AlertDialog.Trigger variant="outline" danger>
                      Cancel order
                    </AlertDialog.Trigger>
                    <AlertDialog.Content
                      finalFocus={() => (next() ? undefined : page.querySelector("h1"))}
                    >
                      <AlertDialog.Title>{`Cancel order ${props.order.id}?`}</AlertDialog.Title>
                      <AlertDialog.Description>
                        {`${customer().name} gets ${showMoney(props.order.total)} back. This cannot be undone.`}
                      </AlertDialog.Description>
                      <AlertDialog.Actions>
                        <AlertDialog.Close variant="outline">Keep order</AlertDialog.Close>
                        <AlertDialog.Close danger onClick={() => void setStatus("Cancelled")}>
                          Cancel order
                        </AlertDialog.Close>
                      </AlertDialog.Actions>
                    </AlertDialog.Content>
                  </AlertDialog.Root>
                </>
              )}
            </Show>
          }
        />
        <Show when={proposed().length > 0}>
          <ChangeReview
            changes={proposed()}
            onKeep={(ids) => void settle(orders.staged.keep(ids))}
            onUndo={(ids) => void settle(orders.staged.undo(ids))}
          />
        </Show>
        <div class="columns">
          <Stack gap="8">
            <Stack as="section" aria-labelledby="items">
              <Heading id="items" size="md">
                Items
              </Heading>
              <Table.Root>
                <Table.Caption>{`Items in order ${props.order.id}`}</Table.Caption>
                <Table.Head>
                  <Table.Row>
                    <Table.Header>Item</Table.Header>
                    <Table.Header align="end">Quantity</Table.Header>
                    <Table.Header align="end">Amount</Table.Header>
                  </Table.Row>
                </Table.Head>
                <Table.Body>
                  <For each={props.order.items} keyed={(item) => item.sku}>
                    {(item) => (
                      <Table.Row>
                        <Table.Cell>{item().name}</Table.Cell>
                        <Table.Cell align="end">{item().quantity}</Table.Cell>
                        <Table.Cell align="end">
                          {showMoney(item().price * item().quantity)}
                        </Table.Cell>
                      </Table.Row>
                    )}
                  </For>
                </Table.Body>
                <Table.Foot>
                  <Table.Row>
                    <Table.Header scope="row">Total</Table.Header>
                    <Table.Cell />
                    <Table.Cell align="end">{showMoney(props.order.total)}</Table.Cell>
                  </Table.Row>
                </Table.Foot>
              </Table.Root>
            </Stack>
            <Stack as="section" aria-labelledby="timeline">
              <Heading id="timeline" size="md">
                Timeline
              </Heading>
              <Show when={orders.emailLogOf(props.order.id).length > 0}>
                <ActivityLog
                  aria-labelledby="timeline"
                  entries={orders.emailLogOf(props.order.id)}
                  onUndo={({ id }) => void orders.undoEmails([id!])}
                  onExtend={({ id }) => void orders.holdEmails([id!])}
                />
              </Show>
              <ChangeHistory
                label="Order history"
                entries={orders.historyOf(props.order.id)}
                fields={fields}
                timeZone={timeZone}
                onRestore={(id) => orders.restore(props.order.id, id)}
              />
            </Stack>
          </Stack>
          <Stack gap="4">
            <Details
              title="Customer"
              items={[
                {
                  term: "Name",
                  details: (
                    <Link {...linkTo({ page: "customer", id: customer().id })}>
                      {customer().name}
                    </Link>
                  ),
                },
                { term: "Email", details: customer().email },
                { term: "City", details: customer().city },
              ]}
            />
            <Details
              title="Delivery"
              items={[
                { term: "Method", details: props.order.delivery },
                { term: "Packer", details: props.order.packer || "Nobody yet" },
                { term: "Note", details: props.order.note || "None" },
              ]}
            />
          </Stack>
        </div>
      </Stack>
    </div>
  );
}
