import { connectRows } from "@culmen/core/engines/grid";
import { connectPivot } from "@culmen/core/engines/pivot";
import type { Order } from "./ten-million.ts";

export const startOrders = () => {
  const worker = new Worker(new URL("./ten-million.worker.ts", import.meta.url), {
    type: "module",
  });
  return {
    rows: connectRows<Order>(worker),
    pivot: connectPivot(worker),
    stop: () => worker.terminate(),
  };
};
