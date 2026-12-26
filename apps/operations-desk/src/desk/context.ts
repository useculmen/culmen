import type { AppState } from "@culmen/core/engines/bridge";
import type { RecordView } from "@culmen/core/engines/records";
import { createContext } from "solid-js";
import type { Assistant } from "../assistant/assistant.ts";
import type { Orders } from "./orders.ts";
import type { RouteState } from "./route.ts";

export interface Desk extends RouteState {
  orders: Orders;
  view: AppState<RecordView>;
  assistant: Assistant;
}

export const DeskContext = createContext<Desk>();
