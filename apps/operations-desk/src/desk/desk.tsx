import type { JSX } from "@solidjs/web";
import { onSettled } from "solid-js";
import { offerDesk } from "../assistant/actions.ts";
import { createAssistant } from "../assistant/assistant.ts";
import { DeskContext, type Desk } from "./context.ts";
import { createOrders } from "./orders.ts";
import { createRoute } from "./route.ts";
import { createView } from "./views.ts";

export function DeskProvider(props: { children: JSX.Element }) {
  const desk: Desk = {
    ...createRoute(),
    orders: createOrders(),
    view: createView(),
    assistant: createAssistant(),
  };
  onSettled(() => offerDesk(desk));
  return <DeskContext value={desk}>{props.children}</DeskContext>;
}
