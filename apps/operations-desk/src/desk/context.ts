import { createContext } from "solid-js";
import type { Assistant } from "../assistant/assistant.ts";
import type { Orders } from "./orders.ts";
import type { RouteState } from "./route.ts";
import type { ViewState } from "./views.ts";

export interface Desk extends RouteState {
  orders: Orders;
  view: ViewState;
  assistant: Assistant;
}

export const DeskContext = createContext<Desk>();
