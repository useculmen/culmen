import { createJobList } from "@culmen/core/engines/jobs";
import type { JSX } from "@solidjs/web";
import { onCleanup, onSettled } from "solid-js";
import { offerDesk } from "../assistant/actions.ts";
import { createAssistant } from "../assistant/assistant.ts";
import { DeskContext, type Desk } from "./context.ts";
import { createCustomers } from "./customers.ts";
import { createOrderExport } from "./export-orders.ts";
import { createNotifications } from "./notifications.ts";
import { createOrders } from "./orders.ts";
import { createRoute } from "./route.ts";
import { createView } from "./views.ts";

export function DeskProvider(props: { children: JSX.Element }) {
  const jobs = createJobList();
  const desk: Desk = {
    ...createRoute(),
    jobs,
    notifications: createNotifications(),
    customers: createCustomers(),
    orders: createOrders(),
    orderExport: createOrderExport(jobs),
    view: createView(),
    assistant: createAssistant(),
  };
  onSettled(() => offerDesk(desk));
  onCleanup(desk.orderExport.close);
  return <DeskContext value={desk}>{props.children}</DeskContext>;
}
