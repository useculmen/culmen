import type { AppState } from "@culmen/core/engines/bridge";
import type { JobList } from "@culmen/core/engines/jobs";
import type { RecordView } from "@culmen/core/engines/records";
import { createContext } from "solid-js";
import type { Assistant } from "../assistant/assistant.ts";
import type { createCustomers } from "./customers.ts";
import type { createOrderExport } from "./export-orders.ts";
import type { createNotifications } from "./notifications.ts";
import type { Orders } from "./orders.ts";
import type { RouteState } from "./route.ts";

export interface Desk extends RouteState {
  jobs: JobList;
  notifications: ReturnType<typeof createNotifications>;
  customers: ReturnType<typeof createCustomers>;
  orders: Orders;
  orderExport: ReturnType<typeof createOrderExport>;
  view: AppState<RecordView>;
  assistant: Assistant;
}

export const DeskContext = createContext<Desk>();
