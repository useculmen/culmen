import { defineAction } from "@culmen/core/engines/bridge";
import { offerGrid } from "@culmen/core/engines/grid";
import { columns } from "../desk/columns.tsx";
import type { Desk } from "../desk/context.ts";
import { groupings, savedViews, viewNamed } from "../desk/views.ts";

export const offerDesk = ({ orders, view, go, assistant }: Desk) =>
  assistant.operator.offer({
    showView: defineAction(
      {
        summary: "Open the list of orders in a saved view",
        inputs: {
          view: {
            type: "option",
            options: savedViews.map((saved) => saved.view),
            required: true,
            holds: "The saved view",
          },
        },
        effect: "change",
      },
      async (inputs, { change }) => {
        go({ page: "orders" });
        const { filters, sorts, groupBy } = viewNamed(inputs.view);
        await change(view.state, { view: inputs.view, filters, sorts, groupBy });
      },
    ),
    groupBy: defineAction(
      {
        summary: "Put the orders in groups by a column. Empty text removes the groups",
        inputs: {
          key: {
            type: "option",
            options: groupings.map(({ value }) => value),
            required: true,
            holds: "The key of the column",
          },
        },
        effect: "change",
      },
      async ({ key }, { change }) => {
        go({ page: "orders" });
        await change(view.state, { ...view.state.read(), groupBy: key || null });
      },
    ),
    emailCustomers: defineAction(
      {
        summary: "Email the customers of these orders",
        inputs: {
          orders: { type: "list", of: "string", required: true, holds: "The ids of the orders" },
          message: { type: "string", required: true, holds: "What the email says" },
        },
        effect: "consequential",
      },
      ({ orders: ids, message }) => {
        for (const id of ids)
          orders.log(id, { title: "The assistant emailed the customer", detail: message });
        return { sent: ids.length };
      },
    ),
    ...offerGrid({ source: orders.source, columns, staged: orders.staged, view: view.state }),
  });
