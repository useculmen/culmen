import { defineAction } from "@culmen/core/engines/bridge";
import { offerGrid } from "@culmen/core/engines/grid";
import { changeRecordView, recordFilters, recordView } from "@culmen/core/engines/records";
import { columns } from "../desk/columns.tsx";
import type { Desk } from "../desk/context.ts";
import { groupings, savedViews, searchKeys } from "../desk/views.ts";

export const offerDesk = ({ orders, view, go, assistant }: Desk) =>
  assistant.operator.offer({
    showView: defineAction(
      {
        summary: "Open the list of orders in a saved view",
        inputs: {
          view: {
            type: "option",
            options: savedViews.map(({ id }) => id),
            required: true,
            holds: "The saved view",
          },
        },
        effect: "change",
      },
      async (inputs, { change }) => {
        go({ page: "orders" });
        await change(view, recordView(savedViews, inputs.view));
      },
    ),
    groupBy: defineAction(
      {
        summary: "Put the orders in groups by a column. Empty text removes the groups",
        inputs: {
          key: {
            type: "option",
            options: ["", ...groupings],
            required: true,
            holds: "The key of the column",
          },
        },
        effect: "change",
      },
      async ({ key }, { change }) => {
        go({ page: "orders" });
        await change(view, changeRecordView(view.read(), { groupBy: key || null }));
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
      ({ orders: ids, message }) => ({ sent: ids.length, request: orders.email(ids, message) }),
    ),
    ...offerGrid({
      source: orders.source,
      columns,
      staged: orders.staged,
      view,
      filtersOf: (shown) => recordFilters(shown, searchKeys),
      changeView: changeRecordView,
    }),
  });
